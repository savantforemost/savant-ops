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

const id = (base: string) => (value: string) => `${base}/${encodeURIComponent(value)}`;

/**
 * Every backend route in one place, so aligning with the real API is a
 * one-file change. List endpoints take `page`, `pageSize`, `search` and the
 * filter arrays from types.ts as repeated query parameters
 * (`?status=open&status=expired`).
 */
export const endpoints = {
  me: "/admin/me",
  search: "/admin/search", // GET ?q=&limit=

  overview: "/admin/overview",
  recentRequests: "/admin/overview/recent-requests",

  users: "/admin/users", // GET list, POST create
  user: id("/admin/users"), // GET, DELETE { reason, confirmId }
  suspendUser: (userId: string) => `${id("/admin/users")(userId)}/suspend`, // POST { reason }
  restoreUser: (userId: string) => `${id("/admin/users")(userId)}/restore`, // POST { reason }

  professionals: "/admin/professionals",
  professional: id("/admin/professionals"),
  certification: (proId: string) => `${id("/admin/professionals")(proId)}/certification`, // POST grant, DELETE revoke; { reason }

  identityChecks: "/admin/identity-checks",
  identityCheck: id("/admin/identity-checks"),

  jobs: "/admin/jobs",
  job: id("/admin/jobs"),

  services: "/admin/services",
  service: id("/admin/services"),

  transactions: "/admin/transactions",
  transaction: id("/admin/transactions"),

  disputes: "/admin/disputes",
  dispute: id("/admin/disputes"),

  supportCases: "/admin/support-cases",
  supportCase: id("/admin/support-cases"),

  auditEvents: "/admin/audit-events",
  auditEvent: id("/admin/audit-events"),

  workspace: "/admin/settings/workspace",
  administrators: "/admin/administrators", // GET list
  invitations: "/admin/administrators/invitations", // POST { name, email, role }
  administrator: id("/admin/administrators"), // PATCH { role }, DELETE { reason }
  sessions: "/admin/sessions",
} as const;
