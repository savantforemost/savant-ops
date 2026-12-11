import { USE_MOCKS } from "../config";
import { http, type Query } from "../http";
import { delay, notFound, paginate } from "../mock/utils";
import type { ListParams, Paginated } from "../types";

/** List + get for read-only record types, backed by mock rows or the API. */
export function resource<T extends { id: string }, P extends ListParams>(config: {
  label: string;
  listPath: string;
  itemPath: (id: string) => string;
  rows: () => T[];
  filter: (item: T, params: P) => boolean;
}) {
  return {
    list(params = {} as P): Promise<Paginated<T>> {
      if (USE_MOCKS) return delay(paginate(config.rows().filter((item) => config.filter(item, params)), params));
      return http<Paginated<T>>(config.listPath, { query: params as unknown as Query });
    },
    get(id: string): Promise<T> {
      if (USE_MOCKS) {
        const item = config.rows().find((row) => row.id === id);
        return item ? delay(item) : notFound(config.label);
      }
      return http<T>(config.itemPath(id));
    },
  };
}
