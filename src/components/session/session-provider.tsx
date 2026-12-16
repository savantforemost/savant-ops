"use client";

import { createContext, use, useEffect, useState, type ReactNode } from "react";
import { api, type CurrentAdmin } from "@/lib/api";
import { USE_MOCKS } from "@/lib/api/config";
import { clearHttpCache } from "@/lib/api/http";
import { can, type Permission } from "@/lib/permissions";
import { useDataStore } from "@/stores/data-store";
import { useSessionStore } from "@/stores/session-store";
import { AdminLogin } from "./admin-login";

const SessionContext = createContext<CurrentAdmin | null>(null);

/**
 * Loads the signed-in administrator (GET /users/me in live mode, or mock role in mock mode).
 * Only re-verifies when apiEnv or token changes — never unmounts the shell on ordinary data mutations.
 */
export function SessionProvider({ children }: { children: ReactNode }) {
  const mockRole = useSessionStore((s) => s.mockRole);
  const apiEnv = useSessionStore((s) => s.apiEnv);
  const token = useSessionStore((s) => s.tokens[s.apiEnv]);
  const hydrated = useSessionStore((s) => s.hydrated);
  const signOut = useSessionStore((s) => s.signOut);
  const invalidate = useDataStore((s) => s.invalidate);

  const [admin, setAdmin] = useState<CurrentAdmin | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [authError, setAuthError] = useState<Error | null>(null);

  useEffect(() => {
    void useSessionStore.persist.rehydrate();
  }, []);

  // Whenever the admin switches Staging <-> Production or token changes, clear cache and refresh queries.
  useEffect(() => {
    if (hydrated) {
      clearHttpCache();
      invalidate();
    }
  }, [apiEnv, token, hydrated, invalidate]);

  useEffect(() => {
    let cancelled = false;
    if (!USE_MOCKS && (!hydrated || !token)) {
      setAdmin(null);
      setAuthError(null);
      setVerifying(false);
      return;
    }

    setVerifying(true);
    setAuthError(null);
    api.session.getCurrentAdmin().then(
      (profile) => {
        if (!cancelled) {
          setAdmin(profile);
          setVerifying(false);
        }
      },
      (err: Error) => {
        if (!cancelled) {
          setAdmin(null);
          setAuthError(err);
          setVerifying(false);
          if (!USE_MOCKS && token) signOut();
        }
      },
    );
    return () => {
      cancelled = true;
    };
  }, [mockRole, apiEnv, token, hydrated, signOut]);

  if (!USE_MOCKS) {
    if (!hydrated) {
      return <div className="min-h-dvh bg-canvas" />;
    }
    if (!token || authError) {
      return <AdminLogin />;
    }
    if (!admin || admin.roles.length === 0) {
      return (
        <div className="flex min-h-dvh items-center justify-center bg-canvas text-ui text-fg-muted">
          {verifying ? "Verifying administrator session…" : "Loading workspace…"}
        </div>
      );
    }
  }

  return <SessionContext value={admin}>{children}</SessionContext>;
}

/** `null` while the session is loading; treat as no permissions. */
export const useCurrentAdmin = () => use(SessionContext);

export function useCan(permission: Permission) {
  return can(useCurrentAdmin()?.roles, permission);
}
