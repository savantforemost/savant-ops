/**
 * API configuration.
 *
 * While the backend is not ready the app runs on in-memory mock data.
 * To switch to the real API, set in `.env.local`:
 *
 *   NEXT_PUBLIC_API_URL=https://api.example.com
 *   NEXT_PUBLIC_USE_MOCKS=false
 */
export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ?? "";

export const USE_MOCKS = process.env.NEXT_PUBLIC_USE_MOCKS !== "false" || API_BASE_URL === "";

/** Every backend route in one place, so aligning with the real API is a one-file change. */
export const endpoints = {
  overview: "/admin/overview",
  users: "/admin/users",
  user: (id: string) => `/admin/users/${encodeURIComponent(id)}`,
} as const;
