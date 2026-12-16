import { getActiveApiBaseUrl } from "./config";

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

let getAuthToken: () => string | null | undefined = () => null;
let onUnauthorized: (() => void) | null = null;
let onRefreshToken: (() => Promise<string | null>) | null = null;
let inflightRefresh: Promise<string | null> | null = null;

/** Register how to read the admin session token for the active environment. */
export function setAuthTokenGetter(getter: typeof getAuthToken) {
  getAuthToken = getter;
}

export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler;
}

/** Register silent access-token refresh on 401 so admins stay signed in across 15m JWT expiries. */
export function setRefreshTokenHandler(handler: (() => Promise<string | null>) | null) {
  onRefreshToken = handler;
}

function buildUrl(path: string, query?: Query) {
  const baseUrl = getActiveApiBaseUrl();
  if (!baseUrl) {
    throw new ApiError("API base URL is not configured for the selected environment.", 500);
  }
  const url = new URL(`${baseUrl}${path}`);
  for (const [key, value] of Object.entries(query ?? {})) {
    for (const v of Array.isArray(value) ? value : [value]) {
      if (v !== undefined && v !== null && v !== "") url.searchParams.append(key, String(v));
    }
  }
  return url.toString();
}

const GET_CACHE_TTL_MS = 15_000;
const NO_CACHE_PATHS = new Set(["/admin/server-logs", "/admin/notifications"]);
const getCache = new Map<string, { data: unknown; expiresAt: number }>();

/** Clear all cached GET responses (called automatically on mutations and env switches). */
export function clearHttpCache() {
  getCache.clear();
}

export async function http<T>(path: string, { query, body, headers, ...init }: RequestOptions = {}): Promise<T> {
  const method = (init.method ?? "GET").toUpperCase();
  const url = buildUrl(path, query);
  const token = getAuthToken();

  if (method === "GET" && !NO_CACHE_PATHS.has(path)) {
    const cached = getCache.get(`${url}::${token ?? ""}`);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data as T;
    }
  } else if (method !== "GET") {
    getCache.clear();
  }

  const res = await fetch(url, {
    ...init,
    method,
    headers: {
      Accept: "application/json",
      ...(body !== undefined && { "Content-Type": "application/json" }),
      ...(token && { Authorization: `Bearer ${token}` }),
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  const text = await res.text();
  const raw = text ? safeJson(text) : undefined;

  if (!res.ok) {
    if (
      res.status === 401 &&
      token &&
      path !== "/auth/sign-in" &&
      path !== "/auth/refresh" &&
      onRefreshToken &&
      !(headers && "X-Auth-Retried" in (headers as Record<string, string>))
    ) {
      if (!inflightRefresh) {
        inflightRefresh = onRefreshToken().finally(() => {
          inflightRefresh = null;
        });
      }
      const nextToken = await inflightRefresh;
      if (nextToken) {
        return http<T>(path, {
          query,
          body,
          ...init,
          headers: {
            ...(headers as Record<string, string> | undefined),
            "X-Auth-Retried": "1",
          },
        });
      }
    }
    if (res.status === 401 && token && path !== "/auth/sign-in") {
      getCache.clear();
      onUnauthorized?.();
    }
    const message =
      (raw as { message?: string | string[] } | undefined)?.message ??
      `Request failed with ${res.status}`;
    const formatted = Array.isArray(message) ? message.join("; ") : String(message);
    throw new ApiError(formatted, res.status, raw);
  }

  // Unwrap savantbackend's global `{ success: true, data: ... }` envelope automatically.
  const unwrapped =
    raw && typeof raw === "object" && "success" in raw && "data" in raw
      ? (raw as { data: T }).data
      : (raw as T);

  if (method === "GET" && !NO_CACHE_PATHS.has(path)) {
    getCache.set(`${url}::${token ?? ""}`, {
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
