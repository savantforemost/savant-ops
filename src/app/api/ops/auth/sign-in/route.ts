import { NextRequest, NextResponse } from "next/server";
import {
  clearAuthCookies,
  extractErrorMeta,
  getBackendBaseUrl,
  hasAdminRole,
  parseBffEnv,
  setAuthCookies,
  unwrapEnvelope,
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

  const upstream = await fetch(`${baseUrl}/auth/sign-in`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email: typeof body.email === "string" ? body.email.trim().toLowerCase() : "",
      ...(typeof body.pin === "string" && body.pin ? { pin: body.pin.trim() } : {}),
      ...(typeof body.password === "string" && body.password ? { password: body.password } : {}),
      deviceFingerprint: "savant-ops-web-console",
    }),
    cache: "no-store",
  });

  const text = await upstream.text();
  let raw: unknown;
  try {
    raw = text ? JSON.parse(text) : undefined;
  } catch {
    raw = { message: text || "Upstream sign-in error" };
  }

  if (!upstream.ok) {
    return NextResponse.json(raw ?? { message: "Sign-in failed" }, { status: upstream.status });
  }

  const data = unwrapEnvelope<BackendSignInPayload>(raw);
  const accessToken = typeof data?.accessToken === "string" ? data.accessToken.trim() : "";
  const refreshToken = typeof data?.refreshToken === "string" ? data.refreshToken.trim() : undefined;
  if (data?.status !== "AUTHENTICATED" || !accessToken || !data.user) {
    return NextResponse.json(
      {
        message:
          data?.status === "OTP_REQUIRED"
            ? "This device requires OTP verification. Sign in with PIN or verify this device first."
            : "Sign-in did not complete. Please check your credentials.",
      },
      { status: 401 },
    );
  }

  // Strictly block non-admin accounts server-side before setting ANY cookie.
  if (!hasAdminRole(data.user.role, data.user.roles)) {
    const denied = NextResponse.json(
      { message: "This account is not an administrator account." },
      { status: 403 },
    );
    clearAuthCookies(denied, env);
    return denied;
  }

  // Verify the newly issued token against /users/me before storing cookies so a
  // backend rejection (e.g. revoked session or invalid JWT) is surfaced instead
  // of returning 200 and silently bouncing back to the login screen.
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
      console.warn("[ops-bff] sign-in token rejected by /users/me", {
        env,
        status: meRes.status,
        tokenParts: accessToken.split(".").length,
        hasBearerPrefix: /^Bearer\s+/i.test(accessToken),
        hasRefreshToken: Boolean(refreshToken),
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
      return rejected;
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
    return failed;
  }

  // Return ONLY the user profile — raw JWTs never leave the server (HttpOnly cookies only).
  const res = NextResponse.json({
    success: true,
    data: {
      status: "AUTHENTICATED",
      user: data.user,
    },
  });
  setAuthCookies(res, env, accessToken, refreshToken);
  return res;
}
