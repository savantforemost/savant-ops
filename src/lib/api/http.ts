import { getActiveEnv, getActiveMarket } from "./config";

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly body?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type Scalar = string | number | boolean | undefined | null;
export type Query = Record<string, Scalar | Scalar[]>;

interface RequestOptions extends Omit<RequestInit, "body"> {
  query?: Query;
  body?: unknown;
}

let onUnauthorized: ((message?: string) => void) | null = null;

/** Kept as a no-op export for backwards compatibility; tokens now live exclusively in HttpOnly cookies. */
export function setAuthTokenGetter(_getter: () => string | null | undefined) {
  void _getter;
}

export function setUnauthorizedHandler(handler: ((message?: string) => void) | null) {
  onUnauthorized = handler;
}

function buildBffUrl(path: string, query?: Query) {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) {
    for (const v of Array.isArray(value) ? value : [value]) {
      if (v !== undefined && v !== null && v !== "") params.append(key, String(v));
    }
  }
  const qs = params.toString();
  return `/api/ops${normalized}${qs ? `?${qs}` : ""}`;
}

const GET_CACHE_TTL_MS = 15_000;
const NO_CACHE_PATHS = new Set(["/admin/server-logs", "/admin/notifications", "/users/me"]);
const getCache = new Map<string, { data: unknown; expiresAt: number }>();

/** Clear all cached GET responses (called automatically on mutations and env switches). */
export function clearHttpCache() {
  getCache.clear();
}

export async function http<T>(path: string, { query, body, headers, ...init }: RequestOptions = {}): Promise<T> {
  const method = (init.method ?? "GET").toUpperCase();
  const env = getActiveEnv();
  const market = getActiveMarket();
  const url = buildBffUrl(path, query);
  const cacheKey = `${env}::${market}::${url}`;

  if (method === "GET" && !NO_CACHE_PATHS.has(path)) {
    const cached = getCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data as T;
    }
  } else if (method !== "GET") {
    getCache.clear();
  }

  const res = await fetch(url, {
    ...init,
    method,
    credentials: "same-origin",
    headers: {
      Accept: "application/json",
      "X-Ops-Env": env,
      ...(market !== "ALL" ? { "X-Ops-Country": market } : {}),
      ...(body !== undefined && { "Content-Type": "application/json" }),
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  const text = await res.text();
  const raw = text ? safeJson(text) : undefined;

  if (!res.ok) {
    const message =
      (raw as { message?: string | string[] } | undefined)?.message ??
      `Request failed with ${res.status}`;
    const formatted = Array.isArray(message) ? message.join("; ") : String(message);
    if (res.status === 401 && path !== "/auth/sign-in" && path !== "/users/me") {
      getCache.clear();
      onUnauthorized?.(formatted);
    }
    throw new ApiError(formatted, res.status, raw);
  }

  // Unwrap savantbackend's global `{ success: true, data: ... }` envelope automatically.
  const unwrapped =
    raw && typeof raw === "object" && "success" in raw && "data" in raw
      ? (raw as { data: T }).data
      : (raw as T);

  if (method === "GET" && !NO_CACHE_PATHS.has(path)) {
    getCache.set(cacheKey, {
      data: unwrapped,
      expiresAt: Date.now() + GET_CACHE_TTL_MS,
    });
  }

  return unwrapped;
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}
