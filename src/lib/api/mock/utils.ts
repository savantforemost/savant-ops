import { ApiError } from "../http";
import type { ListParams, Paginated } from "../types";

/** Simulated network latency so loading states are visible during development. */
export function delay<T>(value: T, ms = 300): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(structuredClone(value)), ms));
}

export function paginate<T>(items: T[], { page = 1, pageSize = 25 }: ListParams): Paginated<T> {
  const start = (page - 1) * pageSize;
  return { items: items.slice(start, start + pageSize), total: items.length, page, pageSize };
}

export function notFound(what: string): never {
  throw new ApiError(`${what} not found`, 404);
}
