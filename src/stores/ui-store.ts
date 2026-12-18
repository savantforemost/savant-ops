"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

interface UiState {
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;
  /** Mobile navigation drawer (< lg). Not persisted. */
  mobileNavOpen: boolean;
  setMobileNavOpen: (open: boolean) => void;
  /** Last breadcrumb on record pages, e.g. "Musa Abdullahi". Not persisted. */
  detailCrumb: string | null;
  setDetailCrumb: (label: string | null) => void;
}

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      sidebarCollapsed: false,
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      mobileNavOpen: false,
      setMobileNavOpen: (mobileNavOpen) => set({ mobileNavOpen }),
      detailCrumb: null,
      setDetailCrumb: (detailCrumb) => set({ detailCrumb }),
    }),
    {
      name: "savant-admin-ui",
      partialize: (s) => ({ sidebarCollapsed: s.sidebarCollapsed }),
      // Rehydrated after mount (see Sidebar), so server and first client render match.
      skipHydration: true,
    },
  ),
);
