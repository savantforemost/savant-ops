import { endpoints, USE_MOCKS } from "../config";
import { http } from "../http";
import { overviewFixture } from "../mock/fixtures";
import { delay } from "../mock/utils";
import type { Overview } from "../types";

export function getOverview(): Promise<Overview> {
  if (USE_MOCKS) return delay(overviewFixture);
  return http<Overview>(endpoints.overview);
}
