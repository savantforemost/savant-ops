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
      <div className="grid grid-cols-2 gap-1.5 xl:grid-cols-4">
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
          <div className="flex items-center gap-7.5 py-2 pl-3">
            <DonutChart slices={data.openRequestsByType} colors={colors} centerLabel="open" />
            <ul className="flex w-full max-w-75 flex-col gap-4.5">
              {data.openRequestsByType.map((slice) => (
                <li key={slice.key} className="flex h-8.5 items-center gap-2.25">
                  <span className={`h-5 w-1 ${colors[slice.key]?.fill}`} aria-hidden />
                  <span className="flex-1 text-ui text-fg">{slice.label}</span>
                  <span className="text-ui font-medium text-fg">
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
                <Link href={item.href} className="flex h-11.25 items-center gap-3 rounded-card px-1 hover:bg-muted">
                  <span className="flex-1 text-body-sm text-fg">{item.label}</span>
                  <span className="text-stat font-medium text-brand">{item.count}</span>
                  <ChevronRight className="size-4 text-fg-muted" aria-hidden />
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
                      className="flex items-center justify-between gap-3 rounded-card px-2 py-2.5 hover:bg-muted"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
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
                          <span className="truncate text-ui font-medium text-fg">{flag.title}</span>
                        </div>
                        <p className="mt-0.5 truncate text-caption text-fg-muted">
                          {flag.detail} · {formatDateTime(flag.detectedAt)}
                        </p>
                      </div>
                      <ChevronRight className="size-4 shrink-0 text-fg-muted" aria-hidden />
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
            <div className="rounded-card bg-muted px-4 py-2">
              {riskData.items
                .slice((riskPage - 1) * 10, riskPage * 10)
                .map((flag) => (
                  <Link
                    key={flag.id}
                    href={flag.actionHref}
                    onClick={() => setRiskDrawerOpen(false)}
                    className="flex items-center justify-between gap-3 border-b border-border py-2.5 last:border-0 hover:opacity-80"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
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
                        <span className="truncate text-ui font-medium text-fg">{flag.title}</span>
                      </div>
                      <p className="mt-0.5 truncate text-caption text-fg-muted">
                        {flag.detail} · {formatDateTime(flag.detectedAt)}
                      </p>
                    </div>
                    <ChevronRight className="size-4 shrink-0 text-fg-muted" aria-hidden />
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
        <ButtonLink href="/overview/recent-requests">View recent requests</ButtonLink>
      </div>
    </>
  );
}

function MetricCard({ metric }: { metric: Metric }) {
  return (
    <div className="flex h-26 flex-col gap-1.25 rounded-card bg-muted px-4 py-3">
      <span className="text-ui font-medium text-fg-muted">{metric.label}</span>
      <span className="text-metric font-medium text-fg">{formatNumber(metric.value)}</span>
      <span className="text-caption text-fg-muted">{metric.caption}</span>
    </div>
  );
}

function OverviewSkeleton() {
  return (
    <>
      <div className="grid grid-cols-2 gap-1.5 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-26" />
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
