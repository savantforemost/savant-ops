"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ListScreen } from "@/components/list/list-screen";
import { RecordPage } from "@/components/record/record-page";
import { Badge } from "@/components/ui/badge";
import type { Column } from "@/components/ui/data-table";
import { KeyValueCard } from "@/components/ui/key-value-card";
import { optionsOf, transactionStatus, transactionTypeLabel } from "@/config/statuses";
import { api, type Transaction } from "@/lib/api";
import { formatDateTime, formatNaira } from "@/lib/format";

const columns: Column<Transaction>[] = [
  { key: "id", header: "Transaction", width: "w-40", cell: (t) => t.id },
  { key: "job", header: "Job", width: "w-35", cell: (t) => t.jobId },
  { key: "type", header: "Type", width: "w-40", cell: (t) => transactionTypeLabel[t.type] },
  { key: "amount", header: "Amount", width: "w-42.5", cell: (t) => formatNaira(t.amount) },
  { key: "status", header: "Status", width: "w-41.5", cell: (t) => <Badge {...transactionStatus[t.status]} /> },
  { key: "updated", header: "Updated", cell: (t) => formatDateTime(t.updatedAt) },
];

export function PaymentsView() {
  const router = useRouter();
  return (
    <ListScreen
      title="Payments"
      description="Monitor payments, payouts and refunds."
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
    />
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
              ["Amount", formatNaira(t.amount)],
              ["Status", transactionStatus[t.status].label],
              ["Currency", t.currency],
              ["Provider", t.provider ?? "Not assigned"],
              ["Job", <Link key="j" href={`/jobs/${t.jobId}`} className="hover:underline">{t.jobId}</Link>],
            ]}
          />
          <KeyValueCard
            title="Money movement"
            rows={[
              [transactionTypeLabel[t.type], formatNaira(t.amount)],
              ["Release status", t.releaseStatus],
              ["Commission", `${t.commission}%`],
              ...(t.type === "pro_payout" ? [] : [["Pro payout", formatNaira(t.proPayout)] as [string, string]]),
            ]}
          />
        </>
      )}
      footer={(t) => (
        <div className="rounded-card border border-border bg-surface p-6">
          <h2 className="text-title font-medium text-fg">Double-entry ledger</h2>
          <p className="mt-1 text-body-sm text-fg-muted">
            Immutable append-only debits and credits recorded for this escrow account.
          </p>
          {!t.ledgerEntries || t.ledgerEntries.length === 0 ? (
            <p className="mt-4 text-body-sm text-fg-muted">No ledger entries recorded yet.</p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-ui">
                <thead>
                  <tr className="border-b border-border text-caption text-fg-muted">
                    <th className="py-2 pr-4 font-medium">Entry</th>
                    <th className="py-2 pr-4 font-medium">Account</th>
                    <th className="py-2 pr-4 font-medium">Amount</th>
                    <th className="py-2 font-medium">Recorded</th>
                  </tr>
                </thead>
                <tbody>
                  {t.ledgerEntries.map((entry) => (
                    <tr key={entry.id} className="border-b border-border last:border-0">
                      <td className="py-2.5 pr-4">
                        <Badge
                          label={entry.entryType}
                          tone={entry.entryType === "CREDIT" ? "success" : "info"}
                        />
                      </td>
                      <td className="py-2.5 pr-4 font-medium text-fg">{entry.accountType}</td>
                      <td className="py-2.5 pr-4 font-numeric text-fg">{formatNaira(entry.amount)}</td>
                      <td className="py-2.5 text-fg-muted">{formatDateTime(entry.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    />
  );
}
