import { endpoints, USE_MOCKS } from "../config";
import { http } from "../http";
import { delay } from "../mock/utils";

export interface RiskFlagItem {
  id: string;
  severity: "critical" | "warning" | "info";
  category: "SECURITY" | "KYC_FRAUD" | "DISPUTE_ABUSE";
  title: string;
  detail: string;
  userId: string | null;
  actionHref: string;
  detectedAt: string;
}

export interface RiskFlagsResponse {
  total: number;
  criticalCount: number;
  items: RiskFlagItem[];
  generatedAt: string;
}

export async function list(): Promise<RiskFlagsResponse> {
  if (USE_MOCKS) {
    return delay({
      total: 0,
      criticalCount: 0,
      items: [],
      generatedAt: new Date().toISOString(),
    });
  }
  return http<RiskFlagsResponse>(endpoints.riskFlags);
}
