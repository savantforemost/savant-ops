"use client";

import { useRouter } from "next/navigation";
import { ListScreen } from "@/components/list/list-screen";
import { RecordPage } from "@/components/record/record-page";
import { Badge } from "@/components/ui/badge";
import type { Column } from "@/components/ui/data-table";
import { KeyValueCard } from "@/components/ui/key-value-card";
import { caseStatus, optionsOf } from "@/config/statuses";
import { api, type SupportCase } from "@/lib/api";
import { formatDateTime } from "@/lib/format";

const columns: Column<SupportCase>[] = [
  { key: "id", header: "Case ID", width: "w-33.5", cell: (c) => c.id },
  { key: "requester", header: "Requester", width: "w-51", cell: (c) => c.requesterName },
  { key: "issue", header: "Issue", width: "w-62.5", cell: (c) => c.issue },
  { key: "status", header: "Status", width: "w-36.5", cell: (c) => <Badge {...caseStatus[c.status]} /> },
  { key: "channel", header: "Channel", width: "w-35", cell: (c) => c.channel },
  { key: "created", header: "Created", cell: (c) => formatDateTime(c.createdAt) },
];

export function SupportView() {
  const router = useRouter();
  return (
    <ListScreen
      title="Support"
      description="Manage support cases, callback requests and safety escalations."
      entity="records"
      tabs={[
        { value: "all", label: "All records" },
        { value: "open", label: "Open", params: { status: ["open", "in_review"] } },
        { value: "resolved", label: "Resolved", params: { status: ["resolved"] } },
      ]}
      filters={[{ key: "status", label: "Status", options: optionsOf(caseStatus) }]}
      fetch={api.supportCases.list}
      columns={columns}
      rowId={(c) => c.id}
      rowLabel={(c) => c.id}
      onRowClick={(c) => router.push(`/support/${c.id}`)}
    />
  );
}

export function SupportRecord({ params }: { params: Promise<{ id: string }> }) {
  return (
    <RecordPage
      params={params}
      fetch={api.supportCases.get}
      what="Support case"
      back={{ href: "/support", label: "Back to support" }}
      crumb={(c) => c.id}
      title={(c) => c.id}
      subtitle={(c) => c.issue}
      cards={(c) => (
        <>
          <KeyValueCard
            title="Support case"
            rows={[
              ["Requester", c.requesterName],
              ["Channel", c.channel],
              ["Issue", c.issue],
              ["Status", caseStatus[c.status].label],
              ["Created", formatDateTime(c.createdAt)],
            ]}
          />
          <KeyValueCard
            title="Next steps"
            rows={[
              ["Assignee", c.assignee ?? "Unassigned"],
              ["Contact", "Masked"],
              ["Callback SLA", c.callbackSla ?? "Not set"],
              ["Escalation", c.escalation],
            ]}
          />
        </>
      )}
    />
  );
}
