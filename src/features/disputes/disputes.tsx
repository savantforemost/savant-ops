"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ListScreen } from "@/components/list/list-screen";
import { RecordPage } from "@/components/record/record-page";
import { useCan } from "@/components/session/session-provider";
import { ActionDialog } from "@/components/ui/action-dialog";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Column } from "@/components/ui/data-table";
import { Select, TextArea, TextInput } from "@/components/ui/field";
import { KeyValueCard } from "@/components/ui/key-value-card";
import { caseStatus, optionsOf } from "@/config/statuses";
import { api, type Dispute } from "@/lib/api";

const evidence = (d: Dispute) => (d.evidenceHoursRemaining === null ? "Closed" : `${d.evidenceHoursRemaining}h remaining`);

const columns: Column<Dispute>[] = [
  { key: "id", header: "Case ID", width: "w-35", cell: (d) => d.id },
  { key: "job", header: "Job", width: "w-35", cell: (d) => d.jobId },
  {
    key: "raisedBy",
    header: "Raised by",
    width: "w-48",
    cell: (d) => (
      <span className="flex items-center gap-2">
        <Avatar name={d.clientName} src={d.clientAvatarUrl} />
        <span className="truncate">{d.clientName}</span>
      </span>
    ),
  },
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
  const canResolve = useCan("disputes.resolve");
  const [resolving, setResolving] = useState<Dispute | null>(null);

  return (
    <>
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
        footer={(d) =>
          canResolve && d.status !== "resolved" ? (
            <div className="flex sm:justify-end">
              <Button variant="primary" size="lg" className="w-full sm:w-auto" onClick={() => setResolving(d)}>
                Resolve dispute
              </Button>
            </div>
          ) : null
        }
      />

      {resolving && (
        <ActionDialog
          open
          onClose={() => setResolving(null)}
          title="Resolve dispute"
          description={`Issue a binding escrow ruling for dispute ${resolving.id}.`}
          initialValues={{
            resolutionType: "FULL_CLIENT" as "FULL_PRO" | "FULL_CLIENT" | "SPLIT",
            proShareNaira: "",
            clientRefundNaira: "",
            resolutionNotes: "",
          }}
          fields={(v, set) => (
            <>
              <Select
                label="Ruling"
                placeholder="Select ruling"
                value={v.resolutionType}
                options={[
                  { value: "FULL_CLIENT", label: "Full refund to Client", description: "Refunds 100% of locked escrow to the client." },
                  { value: "FULL_PRO", label: "Full payout to Pro", description: "Releases escrow to the Pro (minus commission)." },
                  { value: "SPLIT", label: "Split settlement", description: "Divide locked escrow between Pro and Client." },
                ]}
                onChange={(resolutionType) =>
                  set({ resolutionType: resolutionType as "FULL_PRO" | "FULL_CLIENT" | "SPLIT" })
                }
              />
              {v.resolutionType === "SPLIT" && (
                <>
                  <TextInput
                    label="Pro share (major currency units)"
                    type="number"
                    min="0"
                    placeholder="0"
                    value={v.proShareNaira}
                    onChange={(e) => set({ proShareNaira: e.target.value })}
                    required
                  />
                  <TextInput
                    label="Client refund (major currency units)"
                    type="number"
                    min="0"
                    placeholder="0"
                    value={v.clientRefundNaira}
                    onChange={(e) => set({ clientRefundNaira: e.target.value })}
                    required
                  />
                </>
              )}
              <TextArea
                label="Resolution notes"
                placeholder="Document the evidence and rationale for this ruling…"
                value={v.resolutionNotes}
                onChange={(e) => set({ resolutionNotes: e.target.value })}
                required
              />
            </>
          )}
          isValid={(v) =>
            v.resolutionNotes.trim().length >= 5 &&
            (v.resolutionType !== "SPLIT" || (v.proShareNaira !== "" && v.clientRefundNaira !== ""))
          }
          confirmLabel="Confirm ruling"
          submit={(v) =>
            api.disputes.resolve(resolving.id, {
              resolutionType: v.resolutionType,
              resolutionNotes: v.resolutionNotes.trim(),
              ...(v.resolutionType === "SPLIT"
                ? {
                    proShareSubunits: String(Math.round(Number(v.proShareNaira) * 100)),
                    clientRefundSubunits: String(Math.round(Number(v.clientRefundNaira) * 100)),
                  }
                : {}),
            })
          }
          success={() => ({
            title: "Dispute resolved",
            description: "The escrow settlement has been queued and recorded in the audit log.",
          })}
          failureTitle="Could not resolve dispute"
        />
      )}
    </>
  );
}
