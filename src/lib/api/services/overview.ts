import { endpoints, USE_MOCKS } from "../config";
import { http } from "../http";
import { db } from "../mock/db";
import { delay, mockNow, paginate } from "../mock/utils";
import type { ChartSeries, Job, ListParams, Overview, Paginated } from "../types";

export function getOverview(): Promise<Overview> {
  if (USE_MOCKS) return delay(computeOverview());
  return http<Overview>(endpoints.overview);
}

/** Newest marketplace requests for the "Recent requests" screen. */
export function listRecentRequests(params: ListParams = {}): Promise<Paginated<Job>> {
  if (USE_MOCKS) {
    const recent = [...db.jobs].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 3);
    return delay(paginate(recent, params));
  }
  return http<Paginated<Job>>(endpoints.recentRequests, { query: { ...params } });
}

/* ---------- Mock: calculate the overview from the mock records ---------- */

const DAYS = 7;
const lagosDay = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" }); // YYYY-MM-DD

/** The last seven calendar days (Lagos time), oldest first. */
function lastWeek(): string[] {
  const today = mockNow().getTime();
  return Array.from({ length: DAYS }, (_, i) => lagosDay.format(new Date(today - (DAYS - 1 - i) * 86_400_000)));
}

const dayOf = (iso: string) => lagosDay.format(new Date(iso));

function daily<T>(days: string[], key: string, label: string, rows: T[], date: (row: T) => string, amount: (row: T) => number = () => 1): ChartSeries {
  return {
    key,
    label,
    points: days.map((d) => ({ date: d, value: rows.filter((r) => dayOf(date(r)) === d).reduce((sum, r) => sum + amount(r), 0) })),
  };
}

function computeOverview(): Overview {
  const days = lastWeek();
  const open = db.jobs.filter((j) => j.status === "open" || j.status === "offers_received");
  const verifiedPros = db.professionals.filter((p) => p.status === "verified");
  const certified = verifiedPros.filter((p) => p.tier === "savant_certified").length;
  const direct = open.filter((j) => j.bookingType === "direct").length;
  const checks = (result: string) => db.identityChecks.filter((c) => c.result === result);

  return {
    period: { from: days[0], to: days[DAYS - 1] },
    metrics: {
      registeredUsers: { label: "Registered users", value: db.users.length, caption: "All registered accounts" },
      verifiedProfessionals: {
        label: "Verified professionals",
        value: verifiedPros.length,
        caption: `${certified} certified professional${certified === 1 ? "" : "s"}`,
      },
      openRequests: { label: "Open requests", value: open.length, caption: `${direct} direct booking${direct === 1 ? "" : "s"}` },
      awaitingPayment: {
        label: "Awaiting payment",
        value: db.jobs.filter((j) => j.status === "waiting_for_payment").length,
        caption: "Accepted offers",
      },
    },
    requestsAndOffers: [
      daily(days, "requests", "Requests", db.jobs, (j) => j.createdAt),
      daily(days, "offers", "Offers", db.jobs, (j) => j.createdAt, (j) => j.offers),
    ],
    identityVerification: [
      daily(days, "verified", "Verified", checks("verified"), (c) => c.updatedAt),
      daily(days, "failed", "Failed", checks("failed"), (c) => c.updatedAt),
    ],
    openRequestsByType: [
      { key: "marketplace", label: "Marketplace", value: open.length - direct },
      { key: "direct", label: "Direct bookings", value: direct },
    ],
    needsAttention: [
      { key: "identity-failures", label: "Identity check failures", count: checks("failed").length, href: "/identity-checks" },
      {
        key: "incomplete-pros",
        label: "Incomplete Pro profiles",
        count: db.professionals.filter((p) => p.status === "draft").length,
        href: "/professionals",
      },
      { key: "expiring-bookings", label: "Direct bookings expiring", count: direct, href: "/jobs" },
    ],
  };
}
