"use client";

import { createContext, use, useEffect, type ReactNode } from "react";
import { useApi } from "@/hooks/use-api";
import { api, type CurrentAdmin } from "@/lib/api";
import { can, type Permission } from "@/lib/permissions";
import { useSessionStore } from "@/stores/session-store";

const SessionContext = createContext<CurrentAdmin | null>(null);

/**
 * Loads the signed-in administrator (GET /admin/me). With mocks, the role
 * comes from the "Preview as" switch in the workspace menu.
 */
export function SessionProvider({ children }: { children: ReactNode }) {
  const mockRole = useSessionStore((s) => s.mockRole);

  useEffect(() => {
    void useSessionStore.persist.rehydrate();
  }, []);

  const { data } = useApi(() => api.session.getCurrentAdmin(), [mockRole]);
  return <SessionContext value={data ?? null}>{children}</SessionContext>;
}

/** `null` while the session is loading; treat as no permissions. */
export const useCurrentAdmin = () => use(SessionContext);

export function useCan(permission: Permission) {
  return can(useCurrentAdmin()?.role, permission);
}
