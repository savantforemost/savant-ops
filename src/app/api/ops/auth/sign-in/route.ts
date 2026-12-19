import { NextRequest, NextResponse } from "next/server";
import {
  clearAuthCookies,
  createFreshDeviceFingerprint,
  extractErrorMeta,
  getBackendBaseUrl,
  getDeviceFingerprint,
  hasAdminRole,
  parseBffEnv,
  setAuthCookies,
  setDeviceFingerprintCookie,
  unwrapEnvelope,
  type BffEnv,
} from "@/lib/bff/server";

interface BackendSignInPayload {
  status?: string;
  accessToken?: string;
  refreshToken?: string;
  user?: {
    id: string;
    fullName: string;
    email: string | null;
    role: string;
    roles?: string[];
  };
}

interface Credentials {
  email: string;
  pin?: string;
  password?: string;
}

type AttemptResult =
  | {
      kind: "ok";
      user: NonNullable<BackendSignInPayload["user"]>;
      accessToken: string;
      refreshToken?: string;
      deviceFingerprint: string;
    }
  | {
      kind: "revoked";
      status: number;
      meta: { message: string | null; requestId: string | null };
      tokenParts: number;
      hasBearerPrefix: boolean;
      hasRefreshToken: boolean;
    }
  | {
      kind: "error";
      response: NextResponse;
    };

async function attemptSignIn(
  baseUrl: string,
  env: BffEnv,
  creds: Credentials,
  deviceFingerprint: string,
): Promise<AttemptResult> {
  let upstream: Response;
  try {
    upstream = await fetch(`${baseUrl}/auth/sign-in`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: creds.email,
        ...(creds.pin ? { pin: creds.pin } : {}),
        ...(creds.password ? { password: creds.password } : {}),
        deviceFingerprint,
      }),
      cache: "no-store",
    });
  } catch (err) {
    console.warn("[ops-bff] sign-in upstream network error", {
      env,
      message: err instanceof Error ? err.message : String(err),
    });
    return {
      kind: "error",
      response: NextResponse.json(
        { message: "Could not reach backend API. Check your network connection and retry." },
        { status: 502 },
      ),
    };
  }

  const text = await upstream.text();
  let raw: unknown;
  try {
    raw = text ? JSON.parse(text) : undefined;
  } catch {
    raw = { message: text || "Upstream sign-in error" };
  }

  if (!upstream.ok) {
    return {
      kind: "error",
      response: NextResponse.json(raw ?? { message: "Sign-in failed" }, { status: upstream.status }),
    };
  }

  const data = unwrapEnvelope<BackendSignInPayload>(raw);
  const accessToken = typeof data?.accessToken === "string" ? data.accessToken.trim() : "";
  const refreshToken = typeof data?.refreshToken === "string" ? data.refreshToken.trim() : undefined;
  if (data?.status !== "AUTHENTICATED" || !accessToken || !data.user) {
    return {
      kind: "error",
      response: NextResponse.json(
        {
          message:
            data?.status === "OTP_REQUIRED"
              ? "This device requires OTP verification. Sign in with PIN or verify this device first."
              : "Sign-in did not complete. Please check your credentials.",
        },
        { status: 401 },
      ),
    };
  }

  // Strictly block non-admin accounts server-side before setting ANY cookie.
  if (!hasAdminRole(data.user.role, data.user.roles)) {
    const denied = NextResponse.json(
      { message: "This account is not an administrator account." },
      { status: 403 },
    );
    clearAuthCookies(denied, env);
    return { kind: "error", response: denied };
  }

  // Verify the newly issued token against /users/me before storing cookies so a
  // backend rejection (e.g. revoked session row) is caught immediately.
  try {
    const meRes = await fetch(`${baseUrl}/users/me`, {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      cache: "no-store",
    });
    if (!meRes.ok) {
      const meText = await meRes.text();
      let meRaw: unknown;
      try {
        meRaw = meText ? JSON.parse(meText) : undefined;
      } catch {
        meRaw = undefined;
      }
      const meta = extractErrorMeta(meRaw);
      const tokenParts = accessToken.split(".").length;
      const hasBearerPrefix = /^Bearer\s+/i.test(accessToken);
      const hasRefreshToken = Boolean(refreshToken);

      if (meRes.status === 401 && /revoked/i.test(meta.message ?? "")) {
        return {
          kind: "revoked",
          status: meRes.status,
          meta,
          tokenParts,
          hasBearerPrefix,
          hasRefreshToken,
        };
      }

      console.warn("[ops-bff] sign-in token rejected by /users/me", {
        env,
        status: meRes.status,
        tokenParts,
        hasBearerPrefix,
        hasRefreshToken,
        ...meta,
      });
      const rejected = NextResponse.json(
        {
          message: meta.message
            ? `Session verification failed: ${meta.message}`
            : `Session verification failed (HTTP ${meRes.status}).`,
          ...(meta.requestId ? { requestId: meta.requestId } : {}),
        },
        { status: meRes.status },
      );
      clearAuthCookies(rejected, env);
      return { kind: "error", response: rejected };
    }
  } catch (err) {
    console.warn("[ops-bff] sign-in /users/me verification network error", {
      env,
      message: err instanceof Error ? err.message : String(err),
    });
    const failed = NextResponse.json(
      { message: "Could not verify the new session with the backend API. Please try again." },
      { status: 502 },
    );
    clearAuthCookies(failed, env);
    return { kind: "error", response: failed };
  }

  return {
    kind: "ok",
    user: data.user,
    accessToken,
    refreshToken,
    deviceFingerprint,
  };
}

export async function POST(req: NextRequest) {
  const env = parseBffEnv(req.headers.get("x-ops-env"));
  const baseUrl = getBackendBaseUrl(env);
  if (!baseUrl) {
    return NextResponse.json(
      { message: `Backend API URL is not configured for ${env}.` },
      { status: 500 },
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ message: "Invalid JSON body." }, { status: 400 });
  }

  const creds: Credentials = {
    email: typeof body.email === "string" ? body.email.trim().toLowerCase() : "",
    ...(typeof body.pin === "string" && body.pin ? { pin: body.pin.trim() } : {}),
    ...(typeof body.password === "string" && body.password ? { password: body.password } : {}),
  };

  const initialFingerprint = getDeviceFingerprint(req, env);
  let result = await attemptSignIn(baseUrl, env, creds, initialFingerprint);

  // If the backend returned a revoked session row for this deviceFingerprint
  // (e.g. after a refresh-token reuse lockout left the fingerprint's session revoked),
  // retry once with a fresh per-browser fingerprint so a clean session row is created.
  if (result.kind === "revoked") {
    const freshFingerprint = createFreshDeviceFingerprint();
    console.warn("[ops-bff] sign-in session revoked for device fingerprint; retrying with fresh fingerprint", {
      env,
      ...result.meta,
    });
    result = await attemptSignIn(baseUrl, env, creds, freshFingerprint);
    if (result.kind === "revoked") {
      console.warn("[ops-bff] sign-in token still rejected by /users/me after fresh fingerprint", {
        env,
        status: result.status,
        tokenParts: result.tokenParts,
        hasBearerPrefix: result.hasBearerPrefix,
        hasRefreshToken: result.hasRefreshToken,
        ...result.meta,
      });
      const rejected = NextResponse.json(
        {
          message: result.meta.message
            ? `Session verification failed: ${result.meta.message}`
            : `Session verification failed (HTTP ${result.status}).`,
          ...(result.meta.requestId ? { requestId: result.meta.requestId } : {}),
        },
        { status: result.status },
      );
      clearAuthCookies(rejected, env);
      return rejected;
    }
  }

  if (result.kind === "error") {
    return result.response;
  }

  // Return ONLY the user profile — raw JWTs never leave the server (HttpOnly cookies only).
  const res = NextResponse.json({
    success: true,
    data: {
      status: "AUTHENTICATED",
      user: result.user,
    },
  });
  setDeviceFingerprintCookie(res, env, result.deviceFingerprint);
  setAuthCookies(res, env, result.accessToken, result.refreshToken);
  return res;
}
