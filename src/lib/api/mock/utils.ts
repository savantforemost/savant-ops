import { ApiError } from "../http";
import type { ListParams, Paginated } from "../types";

/** Simulated network latency so loading states are visible during development. */
export function delay<T>(value: T, ms = 300): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(structuredClone(value)), ms));
}

/** Rejects after the same latency, like a failed request. */
export function fail(message: string, status: number, code?: string): Promise<never> {
  return new Promise((_, reject) => setTimeout(() => reject(new ApiError(message, status, { code, message })), 300));
}

export function paginate<T>(items: T[], { page = 1, pageSize = 25 }: ListParams): Paginated<T> {
  const start = (page - 1) * pageSize;
  return { items: items.slice(start, start + pageSize), total: items.length, page, pageSize };
}

export function notFound(what: string): Promise<never> {
  return fail(`${what} not found`, 404, "not_found");
}

/** An empty or missing filter matches everything. */
export const inList = <T>(values: T[] | undefined, value: T) => !values?.length || values.includes(value);

/** Case-insensitive search across the given fields. */
export function matches(search: string | undefined, ...fields: (string | null | undefined)[]) {
  const q = search?.trim().toLowerCase();
  return !q || fields.some((f) => f?.toLowerCase().includes(q));
}

/**
 * Mock clock. The example records are dated in the week of 21–27 Nov 2026
 * (as in Figma), so "now" starts on 27 Nov 2026 at 15:00 Lagos time and
 * runs forward from page load. New records then land inside that week and
 * show up on the Overview charts.
 */
const MOCK_START = Date.parse("2026-11-27T15:00:00+01:00");
const loadedAt = Date.now();
export const mockNow = () => new Date(MOCK_START + (Date.now() - loadedAt));
export const nowIso = () => mockNow().toISOString();

/** "USR-00390" style IDs: next number after the highest existing one. */
export function nextId(prefix: string, existing: string[], width = 5) {
  const max = existing.reduce((m, id) => Math.max(m, Number(id.split("-")[1]) || 0), 0);
  return `${prefix}-${String(max + 1).padStart(width, "0")}`;
}
