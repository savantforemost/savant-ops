/**
 * API configuration.
 *
 * All URLs come from NEXT_PUBLIC_* environment variables (never hardcoded in components).
 * Supports runtime switching between Staging and Production with isolated sessions.
 */

export type ApiEnv = "staging" | "production";

const cleanUrl = (v?: string) => (v ?? "").trim().replace(/\/$/, "");

export const ENV_API_URLS: Record<ApiEnv, string> = {
  staging: cleanUrl(process.env.NEXT_PUBLIC_STAGING_API_URL) || cleanUrl(process.env.NEXT_PUBLIC_API_URL),
  production: cleanUrl(process.env.NEXT_PUBLIC_PROD_API_URL),
};

export const DEFAULT_API_ENV: ApiEnv =
  process.env.NEXT_PUBLIC_DEFAULT_ENV === "production" ? "production" : "staging";

let activeEnv: ApiEnv = DEFAULT_API_ENV;

export function getActiveEnv(): ApiEnv {
  return activeEnv;
}

export function setActiveEnv(env: ApiEnv) {
  activeEnv = env;
}

/** Active market filter applied at the BFF proxy level ("ALL" = every market, or ISO-2 code like "NG"). */
let activeMarket = "ALL";

export function getActiveMarket(): string {
  return activeMarket;
}

export function setActiveMarket(market: string) {
  const normalized = market.trim().toUpperCase();
  activeMarket = normalized === "" || normalized === "ALL" ? "ALL" : normalized;
}

export function getActiveApiBaseUrl(): string {
  return ENV_API_URLS[activeEnv] || ENV_API_URLS.staging || ENV_API_URLS.production;
}

export const API_BASE_URL = getActiveApiBaseUrl();

export const USE_MOCKS =
  process.env.NEXT_PUBLIC_USE_MOCKS !== "false" || (!ENV_API_URLS.staging && !ENV_API_URLS.production);

const id = (base: string) => (value: string) => `${base}/${encodeURIComponent(value)}`;

/**
 * Backend routes matching savantbackend (/api/v1 prefix comes from the env base URL).
 */
export const endpoints = {
  signIn: "/auth/sign-in",
  me: "/users/me",
  search: "/admin/search",

  overview: "/admin/overview",
  notifications: "/admin/notifications",
  riskFlags: "/admin/risk-flags",
  recentRequests: "/admin/jobs",

  users: "/admin/users",
  user: id("/admin/users"),
  userRole: (userId: string) => `${id("/admin/users")(userId)}/role`,
  suspendUser: (userId: string) => `${id("/admin/users")(userId)}/suspend`,
  restoreUser: (userId: string) => `${id("/admin/users")(userId)}/unsuspend`,

  professionals: "/admin/pros",
  professional: id("/admin/pros"),
  certification: (proId: string) => `${id("/admin/pros")(proId)}/certify`,

  identityChecks: "/admin/users/kyc/verifications",
  identityCheck: id("/admin/users/kyc/verifications"),
  reviewIdentityCheck: (kycId: string) => `${id("/admin/users/kyc/verifications")(kycId)}/review`,

  jobs: "/admin/jobs",
  job: id("/admin/jobs"),

  categories: "/catalog/categories",
  category: id("/catalog/categories"),
  services: "/catalog/services",
  service: id("/catalog/services"),
  bulkServiceFloor: "/catalog/services/bulk-floor",

  transactions: "/admin/transactions",
  transaction: id("/admin/transactions"),
  analyticsDashboard: "/admin/analytics/dashboard",
  analyticsRevenueSeries: "/admin/analytics/revenue-series",
  platformRevenue: "/wallet/revenue",
  transfers: "/admin/transfers",
  retryTransfer: (transferId: string) => `/admin/transfers/${encodeURIComponent(transferId)}/retry`,

  disputes: "/admin/disputes",
  dispute: id("/admin/disputes"),
  resolveDispute: (disputeId: string) => `/trust/disputes/${encodeURIComponent(disputeId)}/resolve`,

  supportCases: "/admin/support-cases",
  supportCase: id("/admin/support-cases"),

  auditEvents: "/admin/audit-logs",
  auditEvent: id("/admin/audit-logs"),
  auditEntity: (targetType: string, targetId: string) =>
    `/admin/audit-logs/entity/${encodeURIComponent(targetType)}/${encodeURIComponent(targetId)}`,
  auditActor: (actorId: string) => `/admin/audit-logs/actor/${encodeURIComponent(actorId)}`,
  serverLogs: "/admin/server-logs",

  pricingSettings: "/admin/settings",
  countryPricingSettings: (country: string) => `/admin/settings/${encodeURIComponent(country.toUpperCase())}`,

  workspace: "/admin/settings/NG",
  administrators: "/admin/users",
  invitations: "/admin/administrators/invitations",
  administrator: id("/admin/users"),
  sessions: "/users/me/sessions",
} as const;
