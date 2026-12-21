"use client";

import { useEffect, useMemo, useState } from "react";
import { LineChart } from "@/components/charts/line-chart";
import { useCurrentAdmin } from "@/components/session/session-provider";
import { Button } from "@/components/ui/button";
import { Drawer } from "@/components/ui/drawer";
import { KeyValueCard } from "@/components/ui/key-value-card";
import { useApi } from "@/hooks/use-api";
import { api } from "@/lib/api";
import { subunitsToMajor } from "@/lib/api/services/analytics";
import { formatMoney, formatNumber } from "@/lib/format";
import { useSessionStore } from "@/stores/session-store";

type RangeDays = 7 | 30 | 90;
type SeriesPeriod = "daily" | "weekly" | "monthly";

const CHART_COLORS = {
  gmv: { stroke: "stroke-brand", fill: "bg-brand" },
  revenue: { stroke: "stroke-success", fill: "bg-success" },
};

export function FinanceAnalyticsDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const admin = useCurrentAdmin();
  const activeMarket = useSessionStore((s) => s.activeMarket);
  const isSuperAdmin = admin?.role === "super_admin";
  const [rangeDays, setRangeDays] = useState<RangeDays>(30);
  const [period, setPeriod] = useState<SeriesPeriod>("daily");
  const [currencies, setCurrencies] = useState<Array<{ country: string; currency: string }>>([]);
  const [selectedCurrency, setSelectedCurrency] = useState<string>("");

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    api.settings
      .listPricingSettings()
      .then((rows) => {
        if (cancelled) return;
        const mapped = rows.map((r) => ({ country: r.country, currency: r.currency }));
        setCurrencies(mapped);
        if (!selectedCurrency && mapped.length > 0) {
          const fromMarket = activeMarket ? mapped.find((m) => m.country === activeMarket)?.currency : undefined;
          setSelectedCurrency(fromMarket ?? mapped[0].currency);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [open, activeMarket, selectedCurrency]);

  const { from, to } = useMemo(() => {
    const end = new Date();
    const start = new Date(end.getTime() - rangeDays * 86_400_000);
    return { from: start.toISOString(), to: end.toISOString() };
  }, [rangeDays]);

  const { data: dashboard } = useApi(
    () =>
      open && selectedCurrency
        ? api.analytics.getDashboard({ from, to, currency: selectedCurrency })
        : Promise.resolve(null),
    [open, selectedCurrency, from, to],
  );

  const { data: seriesData } = useApi(
    () =>
      open && selectedCurrency
        ? api.analytics.getRevenueSeries({ period, from, to, currency: selectedCurrency })
        : Promise.resolve(null),
    [open, selectedCurrency, period, from, to],
  );

  const { data: platformRevenue } = useApi(
    () =>
      open && selectedCurrency && isSuperAdmin
        ? api.analytics.getPlatformRevenue(selectedCurrency)
        : Promise.resolve(null),
    [open, selectedCurrency, isSuperAdmin],
  );

  const chartSeries = useMemo(() => {
    const pts = seriesData?.series ?? [];
    const cur = selectedCurrency || "NGN";
    return [
      {
        key: "gmv",
        label: "GMV",
        points: pts.map((p) => ({ date: p.date, value: subunitsToMajor(p.gmvSubunits, cur) })),
      },
      {
        key: "revenue",
        label: "Revenue",
        points: pts.map((p) => ({ date: p.date, value: subunitsToMajor(p.revenueSubunits, cur) })),
      },
    ];
  }, [seriesData, selectedCurrency]);

  const cur = selectedCurrency || dashboard?.currency || "";
  const fmt = (subunits: string | undefined) => (cur ? formatMoney(subunitsToMajor(subunits, cur), cur) : "—");

  return (
    <Drawer open={open} onClose={onClose} title="Finance analytics">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {([7, 30, 90] as const).map((days) => (
              <Button
                key={days}
                size="md"
                variant={rangeDays === days ? "primary" : "neutral"}
                onClick={() => setRangeDays(days)}
              >
                {days}d
              </Button>
            ))}
          </div>
          {currencies.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {currencies.map((m) => (
                <Button
                  key={`${m.country}-${m.currency}`}
                  size="md"
                  variant={selectedCurrency === m.currency ? "primary" : "neutral"}
                  onClick={() => setSelectedCurrency(m.currency)}
                >
                  {m.currency}
                </Button>
              ))}
            </div>
          )}
        </div>

        <section className="rounded-card bg-muted p-4 sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-h4 font-normal text-fg">GMV & revenue trend</h3>
            <div className="flex items-center gap-1">
              {(["daily", "weekly", "monthly"] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPeriod(p)}
                  className={`rounded-pill px-2 py-0.5 text-caption font-medium capitalize ${
                    period === p ? "bg-surface text-fg" : "text-fg-muted hover:text-fg"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
          <LineChart series={chartSeries} colors={CHART_COLORS} />
        </section>

        {dashboard && (
          <KeyValueCard
            title={`Period summary (${rangeDays} days)`}
            rows={[
              ["GMV", fmt(dashboard.gmvSubunits)],
              ["Revenue (commission)", fmt(dashboard.revenueSubunits)],
              ["Gateway fees", fmt(dashboard.gatewayFeesSubunits)],
              ["Net revenue", fmt(dashboard.netRevenueSubunits)],
              ["Payouts disbursed", fmt(dashboard.payoutsSubunits)],
              ["Refunds issued", fmt(dashboard.refundsSubunits)],
              ["Active held funds", fmt(dashboard.activeHeldSubunits)],
              ["Transactions", formatNumber(dashboard.transactionCount)],
              ["Completed jobs", formatNumber(dashboard.completedJobCount)],
              ["Average job value", fmt(dashboard.averageJobValueSubunits)],
              ...(platformRevenue
                ? ([["All-time commission (ledger)", fmt(platformRevenue.totalCommissionSubunits)]] as [string, string][])
                : []),
            ]}
          />
        )}
      </div>
    </Drawer>
  );
}
