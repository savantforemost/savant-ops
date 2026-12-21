"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useDataStore } from "@/stores/data-store";

interface Settled<T> {
  key: string;
  data: T | undefined;
  error: Error | undefined;
}

interface CacheEntry {
  data: unknown;
  expiresAt: number;
  version: number;
}

/** Default window during which repeated tab/page switches are served instantly from memory. */
const DEFAULT_STALE_MS = 30_000;
const MAX_CACHE_ENTRIES = 100;

const sharedCache = new Map<string, CacheEntry>();

function readFresh<T>(store: Map<string, CacheEntry>, key: string, version: number): T | undefined {
  const entry = store.get(key);
  if (!entry) return undefined;
  if (entry.version !== version || entry.expiresAt <= Date.now()) {
    store.delete(key);
    return undefined;
  }
  return entry.data as T;
}

function writeCache(store: Map<string, CacheEntry>, key: string, version: number, data: unknown, staleMs: number): void {
  if (store.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = store.keys().next().value;
    if (oldestKey !== undefined) store.delete(oldestKey);
  }
  store.set(key, { data, expiresAt: Date.now() + staleMs, version });
}

export interface UseApiOptions {
  /** Optional explicit cache key to share cached responses across route navigations. */
  cacheKey?: string;
  /** How long (ms) a cached response stays fresh. Defaults to 30s. Set 0 to disable caching. */
  staleMs?: number;
}

/**
 * Data-fetching hook for client components with in-memory TTL caching.
 * - By default each hook instance owns its own cache, so two hooks with the same `deps`
 *   (e.g. `[id]`) never collide, while switching tabs or pages inside the same screen is
 *   served instantly from memory with zero extra API requests.
 * - Any mutation calling `useDataStore().invalidate()` bumps `version`, invalidating cached entries.
 * - Calling `refetch()` bypasses the cache for the current key.
 */
export function useApi<T>(fetcher: () => Promise<T>, deps: unknown[] = [], options?: UseApiOptions) {
  const staleMs = options?.staleMs ?? DEFAULT_STALE_MS;
  const version = useDataStore((s) => s.version);
  const [nonce, setNonce] = useState(0);
  const localCacheRef = useRef<Map<string, CacheEntry> | null>(null);
  if (!localCacheRef.current) {
    localCacheRef.current = new Map();
  }

  const store = options?.cacheKey ? sharedCache : localCacheRef.current;
  const baseKey = options?.cacheKey ? `${options.cacheKey}::${JSON.stringify(deps)}` : JSON.stringify(deps);
  const key = `${baseKey}::v${version}::n${nonce}`;

  const [settled, setSettled] = useState<Settled<T>>({ key: "", data: undefined, error: undefined });

  useEffect(() => {
    let cancelled = false;
    const forceRefresh = nonce > 0;

    if (!forceRefresh && staleMs > 0) {
      const cached = readFresh<T>(store, baseKey, version);
      if (cached !== undefined) {
        setSettled({ key, data: cached, error: undefined });
        return;
      }
    }

    fetcher().then(
      (data) => {
        if (staleMs > 0) {
          writeCache(store, baseKey, version, data, staleMs);
        }
        if (!cancelled) {
          setSettled({ key, data, error: undefined });
        }
      },
      (error: Error) => {
        if (!cancelled) {
          setSettled((s) => ({ key, data: s.data, error }));
        }
      },
    );

    return () => {
      cancelled = true;
    };
    // `key` captures every dependency of the request.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const refetch = useCallback(() => {
    store.delete(baseKey);
    setNonce((n) => n + 1);
  }, [store, baseKey]);

  return { data: settled.data, error: settled.error, isLoading: settled.key !== key, refetch };
}
