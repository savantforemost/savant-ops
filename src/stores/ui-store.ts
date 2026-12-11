"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

interface UiState {
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;
  /** Last breadcrumb on record pages, e.g. "Musa Abdullahi". Not persisted. */
  detailCrumb: string | null;
  setDetailCrumb: (label: string | null) => void;
  /** Topbar search; list screens pass it to the API. Not persisted. */
  search: string;
  setSearch: (search: string) => void;
}

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      sidebarCollapsed: false,
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      detailCrumb: null,
      setDetailCrumb: (detailCrumb) => set({ detailCrumb }),
      search: "",
      setSearch: (search) => set({ search }),
    }),
    {
      name: "savant-admin-ui",
      partialize: (s) => ({ sidebarCollapsed: s.sidebarCollapsed }),
      // Rehydrated after mount (see Sidebar), so server and first client render match.
      skipHydration: true,
    },
  ),
);
