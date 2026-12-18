"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { DonutChart } from "@/components/charts/donut-chart";
import { LineChart, type SeriesColors } from "@/components/charts/line-chart";
import { PageContent, PageHeader } from "@/components/layout/page-header";
import { ButtonLink } from "@/components/ui/button";
import { Panel, Skeleton } from "@/components/ui/card";
import { Drawer } from "@/components/ui/drawer";
import { ErrorState } from "@/components/ui/error-state";
import { Pagination } from "@/components/ui/pagination";
import { useApi } from "@/hooks/use-api";
import { api, type Metric, type Overview } from "@/lib/api";
import { formatDateTime, formatNumber, formatPeriod } from "@/lib/format";

const colors: SeriesColors = {
  requests: { stroke: "stroke-chart-requests", fill: "bg-chart-requests" },
  offers: { stroke: "stroke-chart-offers", fill: "bg-chart-offers" },
  verified: { stroke: "stroke-chart-verified", fill: "bg-chart-verified" },
  failed: { stroke: "stroke-chart-failed", fill: "bg-chart-failed" },
  marketplace: { stroke: "stroke-chart-marketplace", fill: "bg-chart-marketplace" },
  direct: { stroke: "stroke-chart-direct", fill: "bg-chart-direct" },
};

export function OverviewView() {
  const { data, error, isLoading, refetch } = useApi(() => api.overview.getOverview());

  return (
    <PageContent>
      <PageHeader
        title="Overview"
        description={data ? `Marketplace activity · ${formatPeriod(data.period.from, data.period.to)}` : "Marketplace activity"}
      />
      {error && <ErrorState error={error} onRetry={refetch} />}
      {isLoading && !data ? <OverviewSkeleton /> : data && <OverviewContent data={data} />}
    </PageContent>
  );
}

function OverviewContent({ data }: { data: Overview }) {
  const { metrics } = data;
  const openTotal = data.openRequestsByType.reduce((s, x) => s + x.value, 0);
  const { data: riskData } = useApi(() => api.riskFlags.list().catch(() => null), []);
  const [riskDrawerOpen, setRiskDrawerOpen] = useState(false);
  const [riskPage, setRiskPage] = useState(1);

  return (
    <>
      <div className="grid grid-cols-2 gap-2 sm:gap-1.5 xl:grid-cols-4">
        {[metrics.registeredUsers, metrics.verifiedProfessionals, metrics.openRequests, metrics.awaitingPayment].map((m) => (
          <MetricCard key={m.label} metric={m} />
        ))}
      </div>

      <div className="grid gap-1.5 lg:grid-cols-2">
        <Panel title="Requests and offers" description="Daily marketplace activity">
          <LineChart series={data.requestsAndOffers} colors={colors} />
        </Panel>
        <Panel title="Identity verification" description="Checks completed over the last 7 days">
          <LineChart series={data.identityVerification} colors={colors} />
        </Panel>

        <Panel title="Open requests by booking type" description={`${openTotal} open requests · snapshot`}>
          <div className="flex flex-col items-center gap-5 py-2 sm:flex-row sm:gap-7.5 sm:pl-3 lg:flex-col lg:gap-5 lg:pl-0 xl:flex-row xl:gap-7.5 xl:pl-3">
            <DonutChart slices={data.openRequestsByType} colors={colors} centerLabel="open" />
            <ul className="flex w-full max-w-75 flex-col gap-3 sm:gap-4.5">
              {data.openRequestsByType.map((slice) => (
                <li key={slice.key} className="flex min-h-8.5 items-center gap-2.25">
                  <span className={`h-5 w-1 shrink-0 ${colors[slice.key]?.fill}`} aria-hidden />
                  <span className="min-w-0 flex-1 text-ui text-fg">{slice.label}</span>
                  <span className="shrink-0 text-ui font-medium whitespace-nowrap text-fg">
                    {slice.value} · {openTotal ? Math.round((slice.value / openTotal) * 100) : 0}%
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </Panel>

        <Panel title="Needs attention" description="Operational exceptions that require review">
          <ul className="flex flex-col">
            {data.needsAttention.map((item) => (
              <li key={item.key}>
                <Link href={item.href} className="flex min-h-11.25 items-center gap-3 rounded-card px-1 py-1.5 hover:bg-muted">
                  <span className="min-w-0 flex-1 text-body-sm text-fg">{item.label}</span>
                  <span className="shrink-0 text-stat font-medium text-brand">{item.count}</span>
                  <ChevronRight className="size-4 shrink-0 text-fg-muted" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      {riskData && (
        <Panel
          title="Risk & suspicious activity"
          description={
            riskData.total === 0
              ? "No active payout holds, repeated KYC failures, or high-dispute flags"
              : `${riskData.total} active flag${riskData.total === 1 ? "" : "s"}${riskData.criticalCount > 0 ? ` · ${riskData.criticalCount} critical` : ""}`
          }
        >
          {riskData.items.length === 0 ? (
            <p className="py-2 text-body-sm text-fg-muted">All clear — no suspicious activity detected.</p>
          ) : (
            <>
              <ul className="divide-y divide-border">
                {riskData.items.slice(0, 5).map((flag) => (
                  <li key={flag.id}>
                    <Link
                      href={flag.actionHref}
                      className="flex items-start justify-between gap-3 rounded-card px-2 py-2.5 hover:bg-muted sm:items-center"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span
                            className={`shrink-0 text-caption font-semibold uppercase ${
                              flag.severity === "critical"
                                ? "text-danger"
                                : flag.severity === "warning"
                                  ? "text-pending"
                                  : "text-fg-muted"
                            }`}
                          >
                            {flag.severity}
                          </span>
                          <span className="min-w-0 line-clamp-2 text-ui font-medium text-fg sm:truncate">{flag.title}</span>
                        </div>
                        <p className="mt-0.5 line-clamp-2 text-caption text-fg-muted sm:truncate">
                          {flag.detail} · {formatDateTime(flag.detectedAt)}
                        </p>
                      </div>
                      <ChevronRight className="mt-0.5 size-4 shrink-0 text-fg-muted sm:mt-0" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
              {riskData.items.length > 5 && (
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setRiskPage(1);
                      setRiskDrawerOpen(true);
                    }}
                    className="text-caption font-medium text-brand hover:underline"
                  >
                    See all ({riskData.items.length})
                  </button>
                </div>
              )}
            </>
          )}
        </Panel>
      )}

      <Drawer
        open={riskDrawerOpen}
        onClose={() => setRiskDrawerOpen(false)}
        title="Risk & suspicious activity"
      >
        {riskData && (
          <div className="space-y-3">
            <div className="rounded-card bg-muted px-3 py-2 sm:px-4">
              {riskData.items
                .slice((riskPage - 1) * 10, riskPage * 10)
                .map((flag) => (
                  <Link
                    key={flag.id}
                    href={flag.actionHref}
                    onClick={() => setRiskDrawerOpen(false)}
                    className="flex items-start justify-between gap-3 border-b border-border py-2.5 last:border-0 hover:opacity-80 sm:items-center"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span
                          className={`shrink-0 text-caption font-semibold uppercase ${
                            flag.severity === "critical"
                              ? "text-danger"
                              : flag.severity === "warning"
                                ? "text-pending"
                                : "text-fg-muted"
                          }`}
                        >
                          {flag.severity}
                        </span>
                        <span className="min-w-0 line-clamp-2 text-ui font-medium text-fg sm:truncate">{flag.title}</span>
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-caption text-fg-muted sm:truncate">
                        {flag.detail} · {formatDateTime(flag.detectedAt)}
                      </p>
                    </div>
                    <ChevronRight className="mt-0.5 size-4 shrink-0 text-fg-muted sm:mt-0" aria-hidden />
                  </Link>
                ))}
            </div>
            <Pagination
              page={riskPage}
              pageSize={10}
              total={riskData.items.length}
              onPageChange={setRiskPage}
            />
          </div>
        )}
      </Drawer>

      <div>
        <ButtonLink href="/overview/recent-requests" className="w-full sm:w-auto">
          View recent requests
        </ButtonLink>
      </div>
    </>
  );
}

function MetricCard({ metric }: { metric: Metric }) {
  return (
    <div className="flex min-h-24 flex-col justify-between gap-1 rounded-card bg-muted px-3 py-2.5 sm:min-h-26 sm:gap-1.25 sm:px-4 sm:py-3">
      <span className="text-caption font-medium text-fg-muted sm:text-ui">{metric.label}</span>
      <span className="font-numeric text-h3 font-medium text-fg sm:text-metric">{formatNumber(metric.value)}</span>
      <span className="text-caption leading-snug text-fg-muted">{metric.caption}</span>
    </div>
  );
}

function OverviewSkeleton() {
  return (
    <>
      <div className="grid grid-cols-2 gap-2 sm:gap-1.5 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-24 sm:h-26" />
        ))}
      </div>
      <div className="grid gap-1.5 lg:grid-cols-2">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-65.5" />
        ))}
      </div>
    </>
  );
}
