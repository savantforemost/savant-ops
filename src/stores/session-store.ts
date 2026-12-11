"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { setMockRole as applyMockRole } from "@/lib/api/mock/session";
import type { AdminRole } from "@/lib/api/types";

/**
 * Mock-only: which role the signed-in admin previews while there is no auth.
 * With the real API the role comes from GET /admin/me (see SessionProvider).
 */
interface SessionState {
  mockRole: AdminRole;
  setMockRole: (role: AdminRole) => void;
}

export const useSessionStore = create<SessionState>()(
  persist(
    (set) => ({
      mockRole: "super_admin",
      setMockRole: (role) => {
        applyMockRole(role);
        set({ mockRole: role });
      },
    }),
    {
      name: "savant-admin-session",
      skipHydration: true,
      onRehydrateStorage: () => (state) => {
        if (state) applyMockRole(state.mockRole);
      },
    },
  ),
);
