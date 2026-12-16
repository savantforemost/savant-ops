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
  const signOut = useSessionStore((s) => s.signOut);
  const invalidate = useDataStore((s) => s.invalidate);

  useEffect(() => {
    void useSessionStore.persist.rehydrate();
  }, []);

  // Whenever the admin switches Staging <-> Production, invalidate all mounted queries.
  useEffect(() => {
    if (hydrated) invalidate();
  }, [apiEnv, token, hydrated, invalidate]);

  const shouldFetch = USE_MOCKS || (hydrated && !!token);
  const { data, error, isLoading } = useApi(
    () => (shouldFetch ? api.session.getCurrentAdmin() : Promise.resolve(null)),
    [mockRole, apiEnv, token, shouldFetch],
  );

  // If the stored token is expired, revoked, or belongs to a non-admin account, wipe it immediately.
  useEffect(() => {
    if (!USE_MOCKS && hydrated && token && error) {
      signOut();
    }
  }, [hydrated, token, error, signOut]);

  if (!USE_MOCKS) {
    // Wait for store hydration before rendering anything — prevents any shell flash.
    if (!hydrated) {
      return <div className="min-h-dvh bg-canvas" />;
    }
    // No token or verification failed (expired / non-admin) -> strictly render login only.
    if (!token || error) {
      return <AdminLogin />;
    }
    // Never mount the admin layout until /users/me has confirmed valid administrator roles.
    if (isLoading || !data || data.roles.length === 0) {
      return (
        <div className="flex min-h-dvh items-center justify-center bg-canvas text-ui text-fg-muted">
          Verifying administrator session…
        </div>
      );
    }
  }

  return <SessionContext value={data ?? null}>{children}</SessionContext>;
}

/** `null` while the session is loading; treat as no permissions. */
export const useCurrentAdmin = () => use(SessionContext);

export function useCan(permission: Permission) {
  return can(useCurrentAdmin()?.roles, permission);
}
