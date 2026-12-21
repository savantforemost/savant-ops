import { endpoints, USE_MOCKS } from "../config";
import { http } from "../http";
import { delay } from "../mock/utils";

export type ServerLogLevel = "info" | "warn" | "error";
export type ServerLogSource = "http" | "app";

export interface ServerLogEntry {
  id: number;
  timestamp: string;
  level: ServerLogLevel;
  source: ServerLogSource;
  context?: string;
  message: string;
  requestId?: string;
  userId?: string;
  userName?: string;
  userEmail?: string;
  userRole?: string;
  ip?: string;
  userAgent?: string;
  appPlatform?: string;
  appVersion?: string;
  method?: string;
  route?: string;
  path?: string;
  status?: number;
  durationMs?: number;
  errorType?: string;
  errorMessage?: string;
  validationErrors?: string[];
  stack?: string;
}

export interface ServerLogsResponse {
  items: ServerLogEntry[];
  totalBuffered: number;
}

export async function list(params: {
  level?: ServerLogLevel;
  source?: ServerLogSource;
  userId?: string;
  search?: string;
  limit?: number;
} = {}): Promise<ServerLogsResponse> {
  if (USE_MOCKS) {
    return delay({ items: [], totalBuffered: 0 });
  }
  return http<ServerLogsResponse>(endpoints.serverLogs, {
    query: {
      level: params.level,
      source: params.source,
      userId: params.userId?.trim() || undefined,
      search: params.search?.trim() || undefined,
      limit: params.limit ?? 150,
    },
  });
}
