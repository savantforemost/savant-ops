/**
 * Domain types shared by the UI and the API layer.
 * Shapes are inferred from the Figma designs; align them with the backend
 * contract once it is published.
 */

export type ID = string;

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ListParams {
  page?: number;
  pageSize?: number;
  search?: string;
}

/* ---------- Users ---------- */

export type UserStatus = "verified" | "active" | "pending" | "suspended";

export interface User {
  id: ID; // e.g. USR-00382
  name: string;
  avatarUrl?: string;
  /** Masked contact, e.g. "•••4021". The admin UI never receives full PII. */
  contact: string;
  status: UserStatus;
  location: string;
  joinedAt: string; // ISO date
}

export interface ListUsersParams extends ListParams {
  status?: UserStatus;
}

/* ---------- Overview ---------- */

export interface Metric {
  label: string;
  value: number;
  caption: string;
}

export interface SeriesPoint {
  date: string; // ISO date
  value: number;
}

export interface ChartSeries {
  key: string;
  label: string;
  points: SeriesPoint[];
}

export interface BreakdownSlice {
  key: string;
  label: string;
  value: number;
}

export interface AttentionItem {
  key: string;
  label: string;
  count: number;
  href: string;
}

export interface Overview {
  period: { from: string; to: string };
  metrics: {
    registeredUsers: Metric;
    verifiedProfessionals: Metric;
    openRequests: Metric;
    awaitingPayment: Metric;
  };
  requestsAndOffers: ChartSeries[];
  identityVerification: ChartSeries[];
  openRequestsByType: BreakdownSlice[];
  needsAttention: AttentionItem[];
}
