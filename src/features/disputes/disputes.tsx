"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ListScreen } from "@/components/list/list-screen";
import { PlannedAction, RecordPage } from "@/components/record/record-page";
import { Badge } from "@/components/ui/badge";
import type { Column } from "@/components/ui/data-table";
import { KeyValueCard } from "@/components/ui/key-value-card";
import { caseStatus, optionsOf } from "@/config/statuses";
import { api, type Dispute } from "@/lib/api";

const evidence = (d: Dispute) => (d.evidenceHoursRemaining === null ? "Closed" : `${d.evidenceHoursRemaining}h remaining`);

const columns: Column<Dispute>[] = [
  { key: "id", header: "Case ID", width: "w-35", cell: (d) => d.id },
  { key: "job", header: "Job", width: "w-35", cell: (d) => d.jobId },
  { key: "issue", header: "Issue", width: "w-62.5", cell: (d) => d.issue },
  { key: "status", header: "Status", width: "w-39", cell: (d) => <Badge {...caseStatus[d.status]} /> },
  { key: "evidence", header: "Evidence window", width: "w-45", cell: evidence },
  { key: "assignee", header: "Assignee", cell: (d) => d.assignee ?? "Unassigned" },
];

export function DisputesView() {
  const router = useRouter();
  return (
    <ListScreen
      title="Disputes"
      description="Review dispute cases, evidence and resolutions."
      entity="records"
      tabs={[
        { value: "all", label: "All records" },
        { value: "open", label: "Open", params: { status: ["open", "in_review"] } },
        { value: "resolved", label: "Resolved", params: { status: ["resolved"] } },
      ]}
      filters={[{ key: "status", label: "Status", options: optionsOf(caseStatus) }]}
      fetch={api.disputes.list}
      columns={columns}
      rowId={(d) => d.id}
      rowLabel={(d) => d.id}
      onRowClick={(d) => router.push(`/disputes/${d.id}`)}
    />
  );
}

export function DisputeRecord({ params }: { params: Promise<{ id: string }> }) {
  return (
    <RecordPage
      params={params}
      fetch={api.disputes.get}
      what="Dispute"
      back={{ href: "/disputes", label: "Back to disputes" }}
      crumb={(d) => d.id}
      title={(d) => d.id}
      subtitle={(d) => d.issue}
      cards={(d) => (
        <>
          <KeyValueCard
            title="Case overview"
            rows={[
              ["Job", <Link key="j" href={`/jobs/${d.jobId}`} className="hover:underline">{d.jobId}</Link>],
              ["Client", d.clientName],
              ["Professional", d.professionalName],
              ["Status", caseStatus[d.status].label],
              ["Evidence window", evidence(d)],
            ]}
          />
          <KeyValueCard
            title="Evidence and resolution"
            rows={[
              ["Client statement", d.clientStatement],
              ["Pro response", d.proResponse],
              ["Funds", d.funds],
              ["Assignee", d.assignee ?? "Unassigned"],
            ]}
          />
        </>
      )}
      footer={() => <PlannedAction>Review decision</PlannedAction>}
    />
  );
}
