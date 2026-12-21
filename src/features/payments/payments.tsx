"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { BarChart3, RefreshCw } from "lucide-react";
import { ListScreen } from "@/components/list/list-screen";
import { RecordPage } from "@/components/record/record-page";
import { useCan } from "@/components/session/session-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Column } from "@/components/ui/data-table";
import { Drawer } from "@/components/ui/drawer";
import { KeyValueCard } from "@/components/ui/key-value-card";
import { optionsOf, transactionStatus, transactionTypeLabel } from "@/config/statuses";
import { useApi } from "@/hooks/use-api";
import { api, type Transaction } from "@/lib/api";
import type { AdminTransferEvent } from "@/lib/api/services/records";
import { formatDateTime, formatMoney } from "@/lib/format";
import { FinanceAnalyticsDrawer } from "./finance-analytics-drawer";

const columns: Column<Transaction>[] = [
  { key: "id", header: "Transaction", width: "w-40", cell: (t) => t.id },
  { key: "job", header: "Job", width: "w-35", cell: (t) => t.jobId },
  { key: "type", header: "Type", width: "w-40", cell: (t) => transactionTypeLabel[t.type] },
  { key: "amount", header: "Amount", width: "w-42.5", cell: (t) => formatMoney(t.amount, t.currency) },
  { key: "status", header: "Status", width: "w-41.5", cell: (t) => <Badge {...transactionStatus[t.status]} /> },
  { key: "updated", header: "Updated", cell: (t) => formatDateTime(t.updatedAt) },
];

export function PaymentsView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const canRetry = useCan("pricing.manage");
  const queueParam = searchParams.get("queue");
  const [lastQueueParam, setLastQueueParam] = useState<string | null>(queueParam);
  const [queueOpen, setQueueOpen] = useState(queueParam === "transfers");
  const [analyticsOpen, setAnalyticsOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<AdminTransferEvent["status"] | "ALL">(
    queueParam === "transfers" ? "FAILED" : "ALL",
  );

  if (queueParam !== lastQueueParam) {
    setLastQueueParam(queueParam);
    if (queueParam === "transfers") {
      setQueueOpen(true);
      setStatusFilter("FAILED");
    }
  }
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const { data: transferPage, refetch: refetchTransfers } = useApi(
    () =>
      queueOpen
        ? api.transfers.list({ status: statusFilter === "ALL" ? undefined : statusFilter, limit: 50 })
        : Promise.resolve({ items: [] as AdminTransferEvent[], total: 0, page: 1, limit: 50 }),
    [queueOpen, statusFilter],
  );

  async function handleRetry(id: string) {
    setRetryingId(id);
    try {
      await api.transfers.retry(id);
      refetchTransfers();
    } finally {
      setRetryingId(null);
    }
  }

  return (
    <>
      <ListScreen
        title="Payments"
        description="Monitor escrow accounts, payouts, refunds, and transfer outbox health."
        entity="records"
        tabs={[
          { value: "all", label: "All records" },
          { value: "open", label: "Open", params: { status: ["held", "pending", "failed"] } },
          { value: "resolved", label: "Resolved", params: { status: ["refunded"] } },
        ]}
        filters={[
          { key: "status", label: "Status", options: optionsOf(transactionStatus) },
          { key: "type", label: "Type", options: optionsOf(transactionTypeLabel) },
        ]}
        fetch={api.transactions.list}
        columns={columns}
        rowId={(t) => t.id}
        rowLabel={(t) => t.id}
        onRowClick={(t) => router.push(`/payments/${t.id}`)}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {canRetry && (
              <Button variant="neutral" onClick={() => setAnalyticsOpen(true)}>
                <BarChart3 className="size-3.75" aria-hidden />
                Analytics
              </Button>
            )}
            <Button variant="neutral" onClick={() => setQueueOpen(true)}>
              <RefreshCw className="size-3.75" aria-hidden />
              Transfer queue
            </Button>
          </div>
        }
      />

      <FinanceAnalyticsDrawer open={analyticsOpen} onClose={() => setAnalyticsOpen(false)} />

      <Drawer open={queueOpen} onClose={() => setQueueOpen(false)} title="Transfer & refund queue">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {(["ALL", "FAILED", "PENDING", "PROCESSING", "DISPATCHED"] as const).map((s) => (
              <Button
                key={s}
                size="md"
                variant={statusFilter === s ? "primary" : "neutral"}
                onClick={() => setStatusFilter(s)}
              >
                {s === "ALL" ? "All" : s}
              </Button>
            ))}
          </div>

          {!transferPage || transferPage.items.length === 0 ? (
            <p className="text-body-sm text-fg-muted">No transfer events match this filter.</p>
          ) : (
            <div className="space-y-2.5">
              {transferPage.items.map((ev) => {
                const amountDisplay =
                  ev.amountSubunits && ev.currency
                    ? `${ev.currency} ${(Number(ev.amountSubunits) / (ev.currency === "RWF" ? 1 : 100)).toLocaleString()}`
                    : "—";
                const tone =
                  ev.status === "DISPATCHED"
                    ? "success"
                    : ev.status === "FAILED"
                      ? "danger"
                      : "pending";
                return (
                  <div key={ev.id} className="space-y-2 rounded-card border border-border bg-surface p-3 sm:p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-ui font-medium text-fg">{ev.eventType}</span>
                      <Badge label={ev.status} tone={tone} />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-caption text-fg-muted">
                      <span>Amount: <strong className="font-numeric text-fg">{amountDisplay}</strong></span>
                      <span>Retries: {ev.retryCount}</span>
                    </div>
                    {ev.jobId && (
                      <p className="truncate text-caption text-fg-muted">
                        Job:{" "}
                        <Link href={`/jobs/${ev.jobId}`} className="text-brand hover:underline">
                          {ev.jobId}
                        </Link>
                      </p>
                    )}
                    {ev.lastError && (
                      <p className="rounded-card bg-danger-bg px-2.5 py-2 [overflow-wrap:anywhere] text-caption text-danger">
                        {ev.lastError}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-caption text-fg-muted">
                      <span>{formatDateTime(ev.createdAt)}</span>
                      {canRetry && ev.status === "FAILED" && (
                        <Button
                          size="md"
                          variant="primary"
                          disabled={retryingId === ev.id}
                          onClick={() => handleRetry(ev.id)}
                        >
                          {retryingId === ev.id ? "Retrying…" : "Retry now"}
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </Drawer>
    </>
  );
}

export function TransactionRecord({ params }: { params: Promise<{ id: string }> }) {
  return (
    <RecordPage
      params={params}
      fetch={api.transactions.get}
      what="Transaction"
      back={{ href: "/payments", label: "Back to payments" }}
      crumb={(t) => t.id}
      title={(t) => t.id}
      subtitle={(t) => `${transactionTypeLabel[t.type]} · ${t.jobId}`}
      cards={(t) => (
        <>
          <KeyValueCard
            title="Transaction details"
            rows={[
              ["Amount", formatMoney(t.amount, t.currency)],
              ["Status", transactionStatus[t.status].label],
              ["Currency", t.currency],
              ["Provider", t.provider ?? "Not assigned"],
              ["Job", <Link key="j" href={`/jobs/${t.jobId}`} className="hover:underline">{t.jobId}</Link>],
            ]}
          />
          <KeyValueCard
            title="Money movement"
            rows={[
              [transactionTypeLabel[t.type], formatMoney(t.amount, t.currency)],
              ["Release status", t.releaseStatus],
              ["Commission", `${t.commission}%`],
              ...(t.type === "pro_payout" ? [] : [["Pro payout", formatMoney(t.proPayout, t.currency)] as [string, string]]),
            ]}
          />
        </>
      )}
      footer={(t) => (
        <section className="flex min-w-0 flex-col rounded-card bg-muted p-4 sm:p-5">
          <h2 className="mb-1 text-h4 font-normal text-fg">Double-entry ledger</h2>
          <p className="text-body-sm text-fg-muted">
            Immutable append-only debits and credits recorded for this escrow account.
          </p>
          {!t.ledgerEntries || t.ledgerEntries.length === 0 ? (
            <p className="mt-4 text-body-sm text-fg-muted">No ledger entries recorded yet.</p>
          ) : (
            <>
              <div className="mt-3 divide-y divide-border sm:hidden">
                {t.ledgerEntries.map((entry) => (
                  <div key={entry.id} className="flex flex-col gap-1.5 py-3 first:pt-1 last:pb-0">
                    <div className="flex items-center justify-between gap-2">
                      <Badge
                        label={entry.entryType}
                        tone={entry.entryType === "CREDIT" ? "success" : "info"}
                      />
                      <span className="font-numeric text-body-sm font-medium text-fg">
                        {formatMoney(entry.amount, entry.currency)}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 text-caption">
                      <span className="font-medium text-fg">{entry.accountType}</span>
                      <span className="text-fg-muted">{formatDateTime(entry.createdAt)}</span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-4 hidden overflow-x-auto sm:block">
                <table className="w-full min-w-125 text-left text-ui">
                  <thead>
                    <tr className="border-b border-border text-caption text-fg-muted">
                      <th className="py-2 pr-4 font-medium whitespace-nowrap">Entry</th>
                      <th className="py-2 pr-4 font-medium whitespace-nowrap">Account</th>
                      <th className="py-2 pr-4 font-medium whitespace-nowrap">Amount</th>
                      <th className="py-2 font-medium whitespace-nowrap">Recorded</th>
                    </tr>
                  </thead>
                  <tbody>
                    {t.ledgerEntries.map((entry) => (
                      <tr key={entry.id} className="border-b border-border last:border-0">
                        <td className="py-2.5 pr-4 whitespace-nowrap">
                          <Badge
                            label={entry.entryType}
                            tone={entry.entryType === "CREDIT" ? "success" : "info"}
                          />
                        </td>
                        <td className="py-2.5 pr-4 font-medium text-fg">{entry.accountType}</td>
                        <td className="py-2.5 pr-4 font-numeric whitespace-nowrap text-fg">{formatMoney(entry.amount, entry.currency)}</td>
                        <td className="py-2.5 whitespace-nowrap text-fg-muted">{formatDateTime(entry.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      )}
    />
  );
}
