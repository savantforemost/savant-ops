import { endpoints, USE_MOCKS } from "../config";
import { http } from "../http";
import { mockCurrentAdmin } from "../mock/session";
import { delay } from "../mock/utils";
import type { CurrentAdmin } from "../types";

/** The signed-in administrator and their role. */
export function getCurrentAdmin(): Promise<CurrentAdmin> {
  if (USE_MOCKS) return delay(mockCurrentAdmin(), 0);
  return http<CurrentAdmin>(endpoints.me);
}
