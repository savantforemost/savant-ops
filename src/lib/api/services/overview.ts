import { endpoints, USE_MOCKS } from "../config";
import { http } from "../http";
import { db } from "../mock/db";
import { delay, paginate } from "../mock/utils";
import type { Job, ListParams, Overview, Paginated } from "../types";

export function getOverview(): Promise<Overview> {
  if (USE_MOCKS) return delay(db.overview);
  return http<Overview>(endpoints.overview);
}

/** Newest marketplace requests for the "Recent requests" screen. */
export function listRecentRequests(params: ListParams = {}): Promise<Paginated<Job>> {
  if (USE_MOCKS) {
    const recent = [...db.jobs].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 3);
    return delay(paginate(recent, params));
  }
  return http<Paginated<Job>>(endpoints.recentRequests, { query: { ...params } });
}
