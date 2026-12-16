import { NextRequest, NextResponse } from "next/server";
import {
  accessCookieName,
  clearAuthCookies,
  getBackendBaseUrl,
  parseBffEnv,
  refreshCookieName,
  refreshTokensServerSide,
  setAuthCookies,
} from "@/lib/bff/server";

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

  const subPath = path.map(encodeURIComponent).join("/");
  const search = req.nextUrl.search;
  const targetUrl = `${baseUrl}/${subPath}${search}`;

  let accessToken = req.cookies.get(accessCookieName(env))?.value;
  const refreshToken = req.cookies.get(refreshCookieName(env))?.value;

  if (!accessToken && !refreshToken) {
    return NextResponse.json({ message: "Not authenticated" }, { status: 401 });
  }

  let rotated: { accessToken: string; refreshToken: string | null } | null = null;
  if (!accessToken && refreshToken) {
    rotated = await refreshTokensServerSide(env, refreshToken);
    if (!rotated) {
      const unauth = NextResponse.json({ message: "Session expired" }, { status: 401 });
      clearAuthCookies(unauth, env);
      return unauth;
    }
    accessToken = rotated.accessToken;
  }

  const method = req.method.toUpperCase();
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

  let upstream = await forward(accessToken!);

  // Silent server-side 401 refresh: rotate HttpOnly cookies & retry transparently
  if (upstream.status === 401 && refreshToken && !rotated) {
    const nextTokens = await refreshTokensServerSide(env, refreshToken);
    if (nextTokens) {
      rotated = nextTokens;
      accessToken = nextTokens.accessToken;
      upstream = await forward(accessToken);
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
