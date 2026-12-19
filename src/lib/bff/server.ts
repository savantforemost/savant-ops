import { createHash, randomUUID } from "node:crypto";
import type { NextRequest, NextResponse } from "next/server";

export type BffEnv = "staging" | "production";
export const DEFAULT_DEVICE_FINGERPRINT = "savant-ops-web-console";

const ADMIN_ROLES = new Set([
  "SUPER_ADMIN",
  "FINANCE_ADMIN",
  "COMPLIANCE_OFFICER",
  "DISPUTE_ARBITRATOR",
  "SUPPORT_AGENT",
]);

const cleanUrl = (v?: string) => (v ?? "").trim().replace(/\/$/, "");

export function parseBffEnv(raw?: string | null): BffEnv {
  if (raw === "production") return "production";
  if (raw === "staging") return "staging";
  return process.env.NEXT_PUBLIC_DEFAULT_ENV === "production" ? "production" : "staging";
}

export function getBackendBaseUrl(env: BffEnv): string {
  if (env === "production") {
    return cleanUrl(process.env.OPS_PROD_API_URL || process.env.NEXT_PUBLIC_PROD_API_URL);
  }
  return cleanUrl(
    process.env.OPS_STAGING_API_URL ||
      process.env.NEXT_PUBLIC_STAGING_API_URL ||
      process.env.NEXT_PUBLIC_API_URL,
  );
}

export function accessCookieName(env: BffEnv): string {
  return `savant_ops_at_${env}`;
}

export function refreshCookieName(env: BffEnv): string {
  return `savant_ops_rt_${env}`;
}

export function deviceFingerprintCookieName(env: BffEnv): string {
  return `savant_ops_dfp_${env}`;
}

export function getDeviceFingerprint(req: NextRequest, env: BffEnv): string {
  const existing = req.cookies.get(deviceFingerprintCookieName(env))?.value?.trim();
  return existing || DEFAULT_DEVICE_FINGERPRINT;
}

export function createFreshDeviceFingerprint(): string {
  return `savant-ops-${randomUUID()}`;
}

export function setDeviceFingerprintCookie(res: NextResponse, env: BffEnv, fingerprint: string) {
  res.cookies.set(deviceFingerprintCookieName(env), fingerprint, {
    httpOnly: true,
    secure: isProdRuntime,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
}

export function hasAdminRole(primary?: string | null, extra?: string[] | null): boolean {
  const all = [primary, ...(Array.isArray(extra) ? extra : [])];
  return all.some((r) => typeof r === "string" && ADMIN_ROLES.has(r));
}

const isProdRuntime = process.env.NODE_ENV === "production";

export function setAuthCookies(
  res: NextResponse,
  env: BffEnv,
  accessToken: string,
  refreshToken?: string | null,
) {
  res.cookies.set(accessCookieName(env), accessToken, {
    httpOnly: true,
    secure: isProdRuntime,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30, // Cookie persists; backend enforces 15m JWT expiry & BFF refreshes silently
  });
  if (refreshToken) {
    res.cookies.set(refreshCookieName(env), refreshToken, {
      httpOnly: true,
      secure: isProdRuntime,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
  }
}

export function clearAuthCookies(res: NextResponse, env: BffEnv) {
  res.cookies.set(accessCookieName(env), "", {
    httpOnly: true,
    secure: isProdRuntime,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  res.cookies.set(refreshCookieName(env), "", {
    httpOnly: true,
    secure: isProdRuntime,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export function unwrapEnvelope<T>(raw: unknown): T {
  if (raw && typeof raw === "object" && "success" in raw && "data" in raw) {
    return (raw as { data: T }).data;
  }
  return raw as T;
}

export function extractErrorMeta(raw: unknown): { message: string | null; requestId: string | null } {
  if (!raw || typeof raw !== "object") return { message: null, requestId: null };
  const rec = raw as { message?: unknown; requestId?: unknown };
  const message = Array.isArray(rec.message)
    ? rec.message.map(String).join("; ")
    : typeof rec.message === "string"
      ? rec.message
      : null;
  const requestId = typeof rec.requestId === "string" ? rec.requestId : null;
  return { message, requestId };
}

export type RefreshResult = { accessToken: string; refreshToken: string | null } | null;

interface RefreshCacheState {
  inflight: Map<string, Promise<RefreshResult>>;
  recent: Map<string, { result: RefreshResult; expiresAt: number }>;
}

const globalForRefresh = globalThis as typeof globalThis & {
  __savantOpsRefreshState?: RefreshCacheState;
};

function getRefreshState(): RefreshCacheState {
  if (!globalForRefresh.__savantOpsRefreshState) {
    globalForRefresh.__savantOpsRefreshState = {
      inflight: new Map(),
      recent: new Map(),
    };
  }
  return globalForRefresh.__savantOpsRefreshState;
}

function refreshCacheKey(env: BffEnv, refreshToken: string): string {
  const hash = createHash("sha256").update(refreshToken).digest("hex");
  return `${env}:${hash}`;
}

/**
 * Rotates an expired access token via POST /auth/refresh.
 * Deduplicates concurrent refreshes for the same refresh token (plus a short
 * post-completion grace window) so parallel API requests never replay a
 * just-rotated refresh token and trigger backend reuse-detection lockouts.
 */
export async function refreshTokensServerSide(
  env: BffEnv,
  refreshToken: string,
  deviceFingerprint = DEFAULT_DEVICE_FINGERPRINT,
): Promise<RefreshResult> {
  const baseUrl = getBackendBaseUrl(env);
  if (!baseUrl) return null;

  const state = getRefreshState();
  const key = refreshCacheKey(env, refreshToken);
  const now = Date.now();

  const cached = state.recent.get(key);
  if (cached && cached.expiresAt > now) {
    return cached.result;
  }
  if (cached) {
    state.recent.delete(key);
  }

  const existing = state.inflight.get(key);
  if (existing) {
    return existing;
  }

  let cacheable = true;
  const task: Promise<RefreshResult> = (async () => {
    try {
      const upstream = await fetch(`${baseUrl}/auth/refresh`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          refreshToken,
          deviceFingerprint,
        }),
        cache: "no-store",
      });
      const text = await upstream.text();
      let raw: unknown;
      try {
        raw = text ? JSON.parse(text) : undefined;
      } catch {
        raw = undefined;
      }
      if (!upstream.ok) {
        console.warn("[ops-bff] token refresh failed", {
          env,
          status: upstream.status,
          ...extractErrorMeta(raw),
        });
        return null;
      }
      const data = unwrapEnvelope<{ accessToken?: unknown; refreshToken?: unknown }>(raw);
      if (typeof data?.accessToken !== "string" || !data.accessToken.trim()) return null;
      const nextRefresh =
        typeof data.refreshToken === "string" && data.refreshToken.trim()
          ? data.refreshToken.trim()
          : refreshToken;
      return {
        accessToken: data.accessToken.trim(),
        refreshToken: nextRefresh,
      };
    } catch (err) {
      cacheable = false;
      console.warn("[ops-bff] token refresh network error", {
        env,
        message: err instanceof Error ? err.message : String(err),
      });
      return null;
    }
  })();

  state.inflight.set(key, task);
  try {
    const result = await task;
    if (cacheable) {
      // Prune expired cache entries before storing the new one.
      const completedAt = Date.now();
      for (const [k, entry] of state.recent) {
        if (entry.expiresAt <= completedAt) state.recent.delete(k);
      }
      state.recent.set(key, {
        result,
        expiresAt: completedAt + (result ? 15_000 : 5_000),
      });
    }
    return result;
  } finally {
    state.inflight.delete(key);
  }
}
