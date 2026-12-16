"use client";

import { createContext, use, useEffect, type ReactNode } from "react";
import { useApi } from "@/hooks/use-api";
import { api, type CurrentAdmin } from "@/lib/api";
import { USE_MOCKS } from "@/lib/api/config";
import { can, type Permission } from "@/lib/permissions";
import { useDataStore } from "@/stores/data-store";
import { useSessionStore } from "@/stores/session-store";
import { AdminLogin } from "./admin-login";

const SessionContext = createContext<CurrentAdmin | null>(null);

/**
 * Loads the signed-in administrator (GET /users/me in live mode, or mock role in mock mode).
 * Renders the AdminLogin screen automatically when live mode has no token for the active env.
 */
export function SessionProvider({ children }: { children: ReactNode }) {
  const mockRole = useSessionStore((s) => s.mockRole);
  const apiEnv = useSessionStore((s) => s.apiEnv);
  const token = useSessionStore((s) => s.tokens[s.apiEnv]);
  const hydrated = useSessionStore((s) => s.hydrated);
  const invalidate = useDataStore((s) => s.invalidate);

  useEffect(() => {
    void useSessionStore.persist.rehydrate();
  }, []);

  // Whenever the admin switches Staging <-> Production, invalidate all mounted queries.
  useEffect(() => {
    if (hydrated) invalidate();
  }, [apiEnv, token, hydrated, invalidate]);

  const shouldFetch = USE_MOCKS || (hydrated && !!token);
  const { data } = useApi(
    () => (shouldFetch ? api.session.getCurrentAdmin() : Promise.resolve(null)),
    [mockRole, apiEnv, token, shouldFetch],
  );

  if (!USE_MOCKS && hydrated && !token) {
    return <AdminLogin />;
  }

  return <SessionContext value={data ?? null}>{children}</SessionContext>;
}

/** `null` while the session is loading; treat as no permissions. */
export const useCurrentAdmin = () => use(SessionContext);

export function useCan(permission: Permission) {
  return can(useCurrentAdmin()?.roles, permission);
}
