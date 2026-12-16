"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { DEFAULT_API_ENV, setActiveEnv, type ApiEnv } from "@/lib/api/config";
import { setAuthTokenGetter, setRefreshTokenHandler, setUnauthorizedHandler } from "@/lib/api/http";
import { refreshAdminToken } from "@/lib/api/services/session";
import { setMockRole as applyMockRole } from "@/lib/api/mock/session";
import type { AdminRole } from "@/lib/api/types";

interface SessionState {
  /** Mock-only role preview. */
  mockRole: AdminRole;
  setMockRole: (role: AdminRole) => void;

  /** Active backend environment (staging vs production). */
  apiEnv: ApiEnv;
  setApiEnv: (env: ApiEnv) => void;

  /** Isolated access tokens per environment so staging & prod sessions never mix. */
  tokens: Record<ApiEnv, string | null>;
  refreshTokens: Record<ApiEnv, string | null>;
  setToken: (env: ApiEnv, token: string | null, refreshToken?: string | null) => void;
  signOut: () => void;

  /** Hydrated flag so we don't flash login before reading persisted session. */
  hydrated: boolean;
  setHydrated: (v: boolean) => void;
}

export const useSessionStore = create<SessionState>()(
  persist(
    (set, get) => ({
      mockRole: "super_admin",
      setMockRole: (role) => {
        applyMockRole(role);
        set({ mockRole: role });
      },

      apiEnv: DEFAULT_API_ENV,
      setApiEnv: (env) => {
        setActiveEnv(env);
        set({ apiEnv: env });
      },

      tokens: { staging: null, production: null },
      refreshTokens: { staging: null, production: null },
      setToken: (env, token, refreshToken) =>
        set((s) => ({
          tokens: { ...s.tokens, [env]: token },
          refreshTokens:
            refreshToken !== undefined
              ? { ...s.refreshTokens, [env]: refreshToken }
              : s.refreshTokens,
        })),
      signOut: () =>
        set((s) => ({
          tokens: { ...s.tokens, [s.apiEnv]: null },
          refreshTokens: { ...s.refreshTokens, [s.apiEnv]: null },
        })),

      hydrated: false,
      setHydrated: (hydrated) => set({ hydrated }),
    }),
    {
      name: "savant-admin-session-v2",
      skipHydration: true,
      partialize: (s) => ({
        mockRole: s.mockRole,
        apiEnv: s.apiEnv,
        tokens: s.tokens,
        refreshTokens: s.refreshTokens,
      }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          applyMockRole(state.mockRole);
          // If completely signed out, always reset to DEFAULT_API_ENV so a user cannot get stuck
          // on a previously selected environment now that the switcher lives inside the app.
          const hasAnyToken = Boolean(state.tokens.staging || state.tokens.production);
          const env = hasAnyToken ? state.apiEnv : DEFAULT_API_ENV;
          state.setApiEnv(env);
          state.setHydrated(true);
        }
      },
    },
  ),
);

setAuthTokenGetter(() => {
  const s = useSessionStore.getState();
  return s.tokens[s.apiEnv];
});

setRefreshTokenHandler(async () => {
  const s = useSessionStore.getState();
  const env = s.apiEnv;
  const rt = s.refreshTokens?.[env];
  if (!rt) return null;
  const rotated = await refreshAdminToken(rt);
  if (!rotated) return null;
  s.setToken(env, rotated.accessToken, rotated.refreshToken);
  return rotated.accessToken;
});

setUnauthorizedHandler(() => {
  useSessionStore.getState().signOut();
});
