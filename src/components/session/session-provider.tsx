"use client";

import { createContext, use, useEffect, useState, type ReactNode } from "react";
import { api, ApiError, type CurrentAdmin } from "@/lib/api";
import { USE_MOCKS } from "@/lib/api/config";
import { clearHttpCache } from "@/lib/api/http";
import { can, type Permission } from "@/lib/permissions";
import { useDataStore } from "@/stores/data-store";
import { useSessionStore } from "@/stores/session-store";
import { AdminLogin } from "./admin-login";

const SessionContext = createContext<CurrentAdmin | null>(null);

/**
 * Loads the signed-in administrator via the Next.js HttpOnly-cookie BFF (GET /api/ops/users/me).
 * Only re-verifies when apiEnv or sessionNonce changes — never unmounts the shell on ordinary data mutations.
 */
export function SessionProvider({ children }: { children: ReactNode }) {
  const mockRole = useSessionStore((s) => s.mockRole);
  const apiEnv = useSessionStore((s) => s.apiEnv);
  const sessionNonce = useSessionStore((s) => s.sessionNonce);
  const pendingAdmin = useSessionStore((s) => s.pendingAdmin);
  const signedOut = useSessionStore((s) => s.signedOut);
  const sessionError = useSessionStore((s) => s.sessionError);
  const setSessionError = useSessionStore((s) => s.setSessionError);
  const hydrated = useSessionStore((s) => s.hydrated);
  const invalidate = useDataStore((s) => s.invalidate);

  const [admin, setAdmin] = useState<CurrentAdmin | null>(null);
  const checkKey = `${mockRole}:${apiEnv}:${sessionNonce}`;
  const [checkedKey, setCheckedKey] = useState<string | null>(null);

  useEffect(() => {
    void useSessionStore.persist.rehydrate();
  }, []);

  useEffect(() => {
    if (hydrated) {
      clearHttpCache();
      invalidate();
    }
  }, [apiEnv, sessionNonce, hydrated, invalidate]);

  useEffect(() => {
    let cancelled = false;
    if (!USE_MOCKS && (!hydrated || signedOut || pendingAdmin !== null)) return;

    api.session.getCurrentAdmin().then(
      (profile) => {
        if (!cancelled) {
          setAdmin(profile);
          setSessionError(null);
          setCheckedKey(checkKey);
        }
      },
      (err: unknown) => {
        if (!cancelled) {
          setAdmin(null);
          if (
            !USE_MOCKS &&
            err instanceof ApiError &&
            err.message &&
            err.message !== "Not authenticated" &&
            err.message !== "Session expired"
          ) {
            setSessionError(err.message);
          }
          setCheckedKey(checkKey);
        }
      },
    );
    return () => {
      cancelled = true;
    };
  }, [checkKey, hydrated, signedOut, pendingAdmin, setSessionError]);

  const activeAdmin = !USE_MOCKS && signedOut ? null : !USE_MOCKS && pendingAdmin ? pendingAdmin : admin;
  const activeChecked = !USE_MOCKS && (signedOut || pendingAdmin !== null) ? true : checkedKey === checkKey;

  if (!USE_MOCKS) {
    if (!hydrated || !activeChecked) {
      return <div className="min-h-dvh bg-canvas" />;
    }
    if (!activeAdmin || activeAdmin.roles.length === 0) {
      return <AdminLogin initialError={sessionError} />;
    }
  }

  return <SessionContext value={activeAdmin}>{children}</SessionContext>;
}

/** `null` while the session is loading; treat as no permissions. */
export const useCurrentAdmin = () => use(SessionContext);

export function useCan(permission: Permission) {
  return can(useCurrentAdmin()?.roles, permission);
}
