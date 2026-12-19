import { NextRequest, NextResponse } from "next/server";
import {
  accessCookieName,
  clearAuthCookies,
  extractErrorMeta,
  getBackendBaseUrl,
  getDeviceFingerprint,
  parseBffEnv,
  refreshCookieName,
  refreshTokensServerSide,
  setAuthCookies,
} from "@/lib/bff/server";

/**
 * Market-scoped admin GET endpoints that accept `?country=<ISO2>`.
 * When the ops console sends `X-Ops-Country: NG`, the proxy transparently injects
 * `?country=NG` on these routes (unless the request already specifies `country`).
 */
const MARKET_SCOPED_GET_PATHS = new Set([
  "admin/overview",
  "admin/users",
  "admin/users/kyc/verifications",
  "admin/pros",
  "admin/jobs",
  "admin/transactions",
  "admin/disputes",
]);

function parseOpsCountry(raw: string | null): string | null {
  if (!raw) return null;
  const code = raw.trim().toUpperCase();
  return /^[A-Z]{2}$/.test(code) ? code : null;
}

async function proxy(req: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  const env = parseBffEnv(req.headers.get("x-ops-env"));
  const baseUrl = getBackendBaseUrl(env);
  if (!baseUrl) {
    return NextResponse.json(
      { message: `Backend API URL is not configured for ${env}.` },
      { status: 500 },
    );
  }

  const method = req.method.toUpperCase();
  const subPath = path.map(encodeURIComponent).join("/");
  const params = new URLSearchParams(req.nextUrl.searchParams);
  const opsCountry = parseOpsCountry(req.headers.get("x-ops-country"));
  if (method === "GET" && opsCountry && MARKET_SCOPED_GET_PATHS.has(subPath) && !params.has("country")) {
    params.set("country", opsCountry);
  }
  const qs = params.toString();
  const targetUrl = `${baseUrl}/${subPath}${qs ? `?${qs}` : ""}`;

  let accessToken = req.cookies.get(accessCookieName(env))?.value;
  const refreshToken = req.cookies.get(refreshCookieName(env))?.value;
  const deviceFingerprint = getDeviceFingerprint(req, env);

  if (!accessToken && !refreshToken) {
    return NextResponse.json({ message: "Not authenticated" }, { status: 401 });
  }

  let rotated: { accessToken: string; refreshToken: string | null } | null = null;
  if (!accessToken && refreshToken) {
    rotated = await refreshTokensServerSide(env, refreshToken, deviceFingerprint);
    if (!rotated) {
      const unauth = NextResponse.json({ message: "Session expired" }, { status: 401 });
      clearAuthCookies(unauth, env);
      return unauth;
    }
    accessToken = rotated.accessToken;
  }

  const hasBody = method !== "GET" && method !== "HEAD";
  const bodyText = hasBody ? await req.text() : undefined;

  const forward = (token: string) =>
    fetch(targetUrl, {
      method,
      headers: {
        Accept: "application/json",
        ...(hasBody && bodyText ? { "Content-Type": "application/json" } : {}),
        Authorization: `Bearer ${token}`,
      },
      body: hasBody && bodyText ? bodyText : undefined,
      cache: "no-store",
    });

  let upstream: Response;
  try {
    upstream = await forward(accessToken!);
  } catch (err) {
    const cause = err instanceof Error && "cause" in err ? (err.cause as { code?: string } | undefined) : undefined;
    console.warn("[ops-bff] upstream network error", {
      env,
      subPath,
      code: cause?.code,
      message: err instanceof Error ? err.message : String(err),
    });
    return NextResponse.json(
      { message: "Could not reach backend API. Check your network connection and retry." },
      { status: 502 },
    );
  }

  // Silent server-side 401 refresh: rotate HttpOnly cookies & retry transparently
  if (upstream.status === 401 && refreshToken && !rotated) {
    const nextTokens = await refreshTokensServerSide(env, refreshToken, deviceFingerprint);
    if (nextTokens) {
      rotated = nextTokens;
      accessToken = nextTokens.accessToken;
      try {
        upstream = await forward(accessToken);
      } catch (err) {
        const cause = err instanceof Error && "cause" in err ? (err.cause as { code?: string } | undefined) : undefined;
        console.warn("[ops-bff] upstream network error after refresh", {
          env,
          subPath,
          code: cause?.code,
          message: err instanceof Error ? err.message : String(err),
        });
        return NextResponse.json(
          { message: "Could not reach backend API after refreshing session. Please retry." },
          { status: 502 },
        );
      }
    }
  }

  const respText = await upstream.text();
  let respJson: unknown;
  try {
    respJson = respText ? JSON.parse(respText) : null;
  } catch {
    respJson = { message: respText || `Upstream error ${upstream.status}` };
  }

  const res = NextResponse.json(respJson, { status: upstream.status });

  if (upstream.status === 401) {
    console.warn("[ops-bff] upstream 401", {
      env,
      subPath,
      hadRefreshToken: Boolean(refreshToken),
      refreshSucceeded: Boolean(rotated),
      ...extractErrorMeta(respJson),
    });
    clearAuthCookies(res, env);
  } else if (rotated) {
    setAuthCookies(res, env, rotated.accessToken, rotated.refreshToken);
  }

  return res;
}

export const GET = proxy;
export const POST = proxy;
export const PATCH = proxy;
export const PUT = proxy;
export const DELETE = proxy;
