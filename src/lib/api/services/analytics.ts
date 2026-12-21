import { endpoints, USE_MOCKS } from "../config";
import { http } from "../http";
import { delay } from "../mock/utils";

export interface AnalyticsDashboard {
  currency: string;
  period: { from: string; to: string };
  gmvSubunits: string;
  revenueSubunits: string;
  gatewayFeesSubunits: string;
  netRevenueSubunits: string;
  payoutsSubunits: string;
  refundsSubunits: string;
  activeHeldSubunits: string;
  transactionCount: number;
  completedJobCount: number;
  averageJobValueSubunits: string;
}

export interface RevenueSeriesPoint {
  date: string;
  revenueSubunits: string;
  gmvSubunits: string;
  jobCount: number;
}

export interface RevenueSeries {
  currency: string;
  period: string;
  series: RevenueSeriesPoint[];
}

export interface PlatformRevenue {
  currency: string;
  totalCommissionSubunits: string;
}

/** Converts integer minor-unit string to major currency units for display. */
export function subunitsToMajor(subunits: string | number | null | undefined, currency: string): number {
  const value = Number(subunits ?? 0);
  if (!Number.isFinite(value)) return 0;
  return currency.toUpperCase() === "RWF" ? value : value / 100;
}

export async function getDashboard(params: {
  from: string;
  to: string;
  currency: string;
}): Promise<AnalyticsDashboard> {
  if (USE_MOCKS) {
    return delay({
      currency: params.currency.toUpperCase(),
      period: { from: params.from, to: params.to },
      gmvSubunits: "0",
      revenueSubunits: "0",
      gatewayFeesSubunits: "0",
      netRevenueSubunits: "0",
      payoutsSubunits: "0",
      refundsSubunits: "0",
      activeHeldSubunits: "0",
      transactionCount: 0,
      completedJobCount: 0,
      averageJobValueSubunits: "0",
    });
  }
  return http<AnalyticsDashboard>(endpoints.analyticsDashboard, {
    query: { from: params.from, to: params.to, currency: params.currency.toUpperCase() },
  });
}

export async function getRevenueSeries(params: {
  period: "daily" | "weekly" | "monthly";
  from: string;
  to: string;
  currency: string;
}): Promise<RevenueSeries> {
  if (USE_MOCKS) {
    return delay({
      currency: params.currency.toUpperCase(),
      period: params.period,
      series: [],
    });
  }
  return http<RevenueSeries>(endpoints.analyticsRevenueSeries, {
    query: {
      period: params.period,
      from: params.from,
      to: params.to,
      currency: params.currency.toUpperCase(),
    },
  });
}

export async function getPlatformRevenue(currency: string): Promise<PlatformRevenue> {
  if (USE_MOCKS) {
    return delay({
      currency: currency.toUpperCase(),
      totalCommissionSubunits: "0",
    });
  }
  return http<PlatformRevenue>(endpoints.platformRevenue, {
    query: { currency: currency.toUpperCase() },
  });
}
