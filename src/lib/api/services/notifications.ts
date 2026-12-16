import { endpoints, USE_MOCKS } from "../config";
import { http } from "../http";
import { delay } from "../mock/utils";

export interface OpsNotificationItem {
  id: string;
  category: "KYC" | "DISPUTE" | "TRANSFER" | "PAYMENT" | "JOB";
  severity: "critical" | "warning" | "info";
  title: string;
  message: string;
  actionHref: string;
  resourceId: string;
  createdAt: string;
}

export interface OpsNotificationsResponse {
  total: number;
  criticalCount: number;
  items: OpsNotificationItem[];
  generatedAt: string;
}

export async function list(): Promise<OpsNotificationsResponse> {
  if (USE_MOCKS) {
    return delay({
      total: 0,
      criticalCount: 0,
      items: [],
      generatedAt: new Date().toISOString(),
    });
  }
  return http<OpsNotificationsResponse>(endpoints.notifications);
}
