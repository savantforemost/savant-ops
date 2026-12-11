import * as overview from "./services/overview";
import * as users from "./services/users";

/**
 * The only entry point components should use for data.
 * Each service returns mock data until NEXT_PUBLIC_API_URL is configured.
 */
export const api = { overview, users };

export { ApiError, setAuthTokenGetter } from "./http";
export { USE_MOCKS } from "./config";
export type * from "./types";
