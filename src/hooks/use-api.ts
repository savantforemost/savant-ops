"use client";

import { useCallback, useEffect, useState } from "react";

interface Settled<T> {
  key: string;
  data: T | undefined;
  error: Error | undefined;
}

/**
 * Minimal data-fetching hook for client components.
 * `deps` re-run the request (e.g. filters or the current page); they must be
 * JSON-serialisable. Previous data stays visible while the next request loads.
 */
export function useApi<T>(fetcher: () => Promise<T>, deps: unknown[] = []) {
  const [nonce, setNonce] = useState(0);
  const key = JSON.stringify([...deps, nonce]);
  const [settled, setSettled] = useState<Settled<T>>({ key: "", data: undefined, error: undefined });

  useEffect(() => {
    let cancelled = false;
    fetcher().then(
      (data) => !cancelled && setSettled({ key, data, error: undefined }),
      (error: Error) => !cancelled && setSettled((s) => ({ key, data: s.data, error })),
    );
    return () => {
      cancelled = true;
    };
    // `key` captures every dependency of the request.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const refetch = useCallback(() => setNonce((n) => n + 1), []);
  return { data: settled.data, error: settled.error, isLoading: settled.key !== key, refetch };
}
