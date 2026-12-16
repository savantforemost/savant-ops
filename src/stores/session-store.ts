"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { DEFAULT_API_ENV, setActiveEnv, setActiveMarket, type ApiEnv } from "@/lib/api/config";
import { clearHttpCache, setUnauthorizedHandler } from "@/lib/api/http";
import { signOutAdmin } from "@/lib/api/services/session";
import { setMockRole as applyMockRole } from "@/lib/api/mock/session";
import type { AdminRole } from "@/lib/api/types";
import { useDataStore } from "./data-store";

interface SessionState {
  /** Mock-only role preview. */
  mockRole: AdminRole;
  setMockRole: (role: AdminRole) => void;

  /** Active backend environment (staging vs production). */
  apiEnv: ApiEnv;
  setApiEnv: (env: ApiEnv) => void;

  /** Active market filter injected at the BFF proxy level ("ALL" or ISO-2 country code like "NG"). */
  activeMarket: string;
  setActiveMarket: (market: string) => void;

  /** Incremented on sign-in / sign-out so SessionProvider re-checks the HttpOnly cookie session. */
  sessionNonce: number;
  markSignedIn: () => void;
  signOut: () => void;

  /** Hydrated flag so we don't flash login before reading persisted preferences. */
  hydrated: boolean;
  setHydrated: (v: boolean) => void;
}

export const useSessionStore = create<SessionState>()(
  persist(
    (set) => ({
      mockRole: "super_admin",
      setMockRole: (role) => {
        applyMockRole(role);
        set({ mockRole: role });
      },

      apiEnv: DEFAULT_API_ENV,
      setApiEnv: (env) => {
        setActiveEnv(env);
        clearHttpCache();
        set({ apiEnv: env });
      },

      activeMarket: "ALL",
      setActiveMarket: (market) => {
        const normalized = market.trim().toUpperCase() || "ALL";
        setActiveMarket(normalized);
        clearHttpCache();
        set({ activeMarket: normalized });
        useDataStore.getState().invalidate();
      },

      sessionNonce: 0,
      markSignedIn: () => {
        clearHttpCache();
        set((s) => ({ sessionNonce: s.sessionNonce + 1 }));
      },
      signOut: () => {
        clearHttpCache();
        void signOutAdmin();
        set((s) => ({ sessionNonce: s.sessionNonce + 1 }));
      },

      hydrated: false,
      setHydrated: (hydrated) => set({ hydrated }),
    }),
    {
      name: "savant-admin-prefs-v3",
      skipHydration: true,
      partialize: (s) => ({
        mockRole: s.mockRole,
        apiEnv: s.apiEnv,
        activeMarket: s.activeMarket,
      }),
      onRehydrateStorage: () => (state) => {
        // Purge any legacy localStorage JWTs from v2 now that tokens live in HttpOnly cookies.
        if (typeof window !== "undefined") {
          try {
            window.localStorage.removeItem("savant-admin-session-v2");
          } catch {
            // ignore
          }
        }
        if (state) {
          applyMockRole(state.mockRole);
          setActiveEnv(state.apiEnv);
          setActiveMarket(state.activeMarket ?? "ALL");
          state.setHydrated(true);
        }
      },
    },
  ),
);

setUnauthorizedHandler(() => {
  useSessionStore.getState().signOut();
});
