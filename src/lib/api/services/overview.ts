import { endpoints, USE_MOCKS } from "../config";
import { http } from "../http";
import { db } from "../mock/db";
import { delay, mockNow, paginate } from "../mock/utils";
import type { ChartSeries, Job, ListParams, Overview, Paginated } from "../types";
import { jobs as jobsResource } from "./records";

interface BackendOverview {
  users: { total: number; suspended: number; byKycTier: Record<string, number> };
  pros: { total: number; byStatus: Record<string, number> };
  jobs: { total: number; byStatus: Record<string, number> };
  disputes: { total: number; byStatus: Record<string, number> };
  transactions: { total: number; byStatus: Record<string, number> };
  generatedAt: string;
}

export async function getOverview(): Promise<Overview> {
  if (USE_MOCKS) return delay(computeOverview());
  const raw = await http<BackendOverview>(endpoints.overview);
  const today = raw.generatedAt.slice(0, 10);
  const verifiedPros = raw.pros.byStatus.VERIFIED ?? 0;
  const draftPros = raw.pros.byStatus.DRAFT ?? 0;
  const openRequests = (raw.jobs.byStatus.REQUESTED ?? 0) + (raw.jobs.byStatus.QUOTED ?? 0);
  const awaitingPayment = raw.jobs.byStatus.PAYMENT_PENDING ?? 0;
  const activeJobs = (raw.jobs.byStatus.FUNDED ?? 0) + (raw.jobs.byStatus.IN_PROGRESS ?? 0);
  const openDisputes =
    (raw.disputes.byStatus.OPENED ?? 0) +
    (raw.disputes.byStatus.EVIDENCE_PERIOD ?? 0) +
    (raw.disputes.byStatus.UNDER_REVIEW ?? 0);
  const verifiedUsers = (raw.users.byKycTier.TIER_1_VERIFIED ?? 0) + (raw.users.byKycTier.TIER_2_ENTERPRISE ?? 0);
  const unverifiedUsers = raw.users.byKycTier.TIER_0_BASIC ?? 0;

  return {
    period: { from: today, to: today },
    metrics: {
      registeredUsers: {
        label: "Registered users",
        value: raw.users.total,
        caption: `${raw.users.suspended} suspended`,
      },
      verifiedProfessionals: {
        label: "Verified professionals",
        value: verifiedPros,
        caption: `${raw.pros.total} total pro profiles`,
      },
      openRequests: {
        label: "Open requests",
        value: openRequests,
        caption: `${activeJobs} funded / in progress`,
      },
      awaitingPayment: {
        label: "Awaiting payment",
        value: awaitingPayment,
        caption: `${raw.jobs.total} total jobs`,
      },
    },
    requestsAndOffers: [
      { key: "requests", label: "Open requests", points: [{ date: today, value: openRequests }] },
      { key: "active", label: "Active / Funded", points: [{ date: today, value: activeJobs }] },
    ],
    identityVerification: [
      { key: "verified", label: "Verified (Tier 1+)", points: [{ date: today, value: verifiedUsers }] },
      { key: "unverified", label: "Unverified (Tier 0)", points: [{ date: today, value: unverifiedUsers }] },
    ],
    openRequestsByType: [
      { key: "open", label: "Open / Quoted", value: openRequests },
      { key: "active", label: "Funded / Active", value: activeJobs },
    ],
    needsAttention: [
      { key: "open-disputes", label: "Open disputes", count: openDisputes, href: "/disputes" },
      { key: "incomplete-pros", label: "Draft Pro profiles", count: draftPros, href: "/professionals" },
      { key: "awaiting-payment", label: "Awaiting payment", count: awaitingPayment, href: "/jobs" },
    ],
  };
}

/** Newest marketplace requests for the "Recent requests" screen. */
export function listRecentRequests(params: ListParams = {}): Promise<Paginated<Job>> {
  if (USE_MOCKS) {
    const recent = [...db.jobs].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 3);
    return delay(paginate(recent, params));
  }
  return jobsResource.list({ page: params.page ?? 1, pageSize: params.pageSize ?? 10, search: params.search });
}

/* ---------- Mock: calculate the overview from the mock records ---------- */

const DAYS = 7;
const lagosDay = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" });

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
