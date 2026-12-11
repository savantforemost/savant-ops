"use client";

import { create } from "zustand";

/**
 * Bumped after every successful mutation so that all mounted queries refetch
 * (see useApi). Simple, and correct for both the mock and the real API.
 */
interface DataState {
  version: number;
  invalidate: () => void;
}

export const useDataStore = create<DataState>()((set) => ({
  version: 0,
  invalidate: () => set((s) => ({ version: s.version + 1 })),
}));
