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
              // A payout's own amount is the first row; don't repeat it.
              ...(t.type === "pro_payout" ? [] : [["Pro payout", formatNaira(t.proPayout)] as [string, string]]),
            ]}
          />
        </>
      )}
    />
  );
}
