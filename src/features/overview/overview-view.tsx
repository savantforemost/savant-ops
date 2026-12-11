"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { DonutChart } from "@/components/charts/donut-chart";
import { LineChart, type SeriesColors } from "@/components/charts/line-chart";
import { PageContent, PageHeader } from "@/components/layout/page-header";
import { ButtonLink } from "@/components/ui/button";
import { Panel, Skeleton } from "@/components/ui/card";
import { ErrorState } from "@/components/ui/error-state";
import { useApi } from "@/hooks/use-api";
import { api, type Metric, type Overview } from "@/lib/api";
import { formatNumber, formatPeriod } from "@/lib/format";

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

  return (
    <>
      <div className="grid grid-cols-2 gap-1.5 xl:grid-cols-4">
        {[metrics.registeredUsers, metrics.verifiedProfessionals, metrics.openRequests, metrics.awaitingPayment].map((m) => (
          <MetricCard key={m.label} metric={m} />
        ))}
      </div>

      <div className="grid gap-1.5 lg:grid-cols-2">
        <Panel title="Requests and offers" description="Daily marketplace activity">
          <LineChart series={data.requestsAndOffers} colors={colors} max={40} />
        </Panel>
        <Panel title="Identity verification" description="Checks completed over the last 7 days">
          <LineChart series={data.identityVerification} colors={colors} max={24} />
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
