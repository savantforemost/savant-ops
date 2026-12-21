import * as analytics from "./services/analytics";
import * as notifications from "./services/notifications";
import * as overview from "./services/overview";
import * as professionals from "./services/professionals";
import * as records from "./services/records";
import * as riskFlags from "./services/risk-flags";
import { search } from "./services/search";
import * as serverLogs from "./services/server-logs";
import * as session from "./services/session";
import * as settings from "./services/settings";
import * as users from "./services/users";

/**
 * The only entry point components should use for data.
 * Each service returns mock data until NEXT_PUBLIC_API_URL is configured.
 */
export const api = {
  session,
  search,
  overview,
  analytics,
  notifications,
  riskFlags,
  users,
  professionals,
  identityChecks: records.identityChecks,
  jobs: records.jobs,
  categories: records.categories,
  services: records.services,
  transactions: records.transactions,
  transfers: records.transfers,
  disputes: records.disputes,
  supportCases: records.supportCases,
  auditEvents: records.auditEvents,
  serverLogs,
  settings,
};

export { ApiError, setAuthTokenGetter } from "./http";
export { USE_MOCKS } from "./config";
export type * from "./types";
