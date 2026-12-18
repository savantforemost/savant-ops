"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ListScreen } from "@/components/list/list-screen";
import { RecordPage } from "@/components/record/record-page";
import { useCan } from "@/components/session/session-provider";
import { ActionDialog } from "@/components/ui/action-dialog";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import type { Column } from "@/components/ui/data-table";
import { Select, TextArea } from "@/components/ui/field";
import { KeyValueCard } from "@/components/ui/key-value-card";
import { identityResult, optionsOf, providerStatusLabel } from "@/config/statuses";
import { api, type IdentityCheck } from "@/lib/api";
import { formatDateTime } from "@/lib/format";

const columns: Column<IdentityCheck>[] = [
  {
    key: "account",
    header: "Account",
    width: "w-52.5",
    cell: (c) => (
      <span className="flex items-center gap-2">
        <Avatar name={c.subjectName} src={c.subjectAvatarUrl} />
        <span className="truncate">{c.subjectName}</span>
      </span>
    ),
  },
  { key: "id", header: "Reference", width: "w-38.5", cell: (c) => c.id },
  { key: "method", header: "Method", width: "w-32.5", cell: (c) => c.method },
  { key: "result", header: "Result", width: "w-37.5", cell: (c) => <Badge {...identityResult[c.result]} /> },
  { key: "provider", header: "Provider status", width: "w-55", cell: (c) => providerStatusLabel[c.providerStatus] },
  { key: "updated", header: "Updated", cell: (c) => formatDateTime(c.updatedAt) },
];

export function IdentityChecksView() {
  const router = useRouter();
  return (
    <ListScreen
      title="Identity checks"
      description="Monitor consent-based verification results. Sensitive identifiers remain masked."
      entity="checks"
      tabs={[
        { value: "all", label: "All checks" },
        { value: "pending", label: "Pending", params: { result: ["pending"] } },
        { value: "verified", label: "Verified", params: { result: ["verified"] } },
        { value: "failed", label: "Failed", params: { result: ["failed"] } },
      ]}
      filters={[
        { key: "result", label: "Result", options: optionsOf(identityResult) },
        { key: "method", label: "Method", options: [{ value: "NIN", label: "NIN" }, { value: "BVN", label: "BVN" }] },
        { key: "providerStatus", label: "Provider status", options: optionsOf(providerStatusLabel) },
      ]}
      fetch={api.identityChecks.list}
      columns={columns}
      rowId={(c) => c.id}
      rowLabel={(c) => `${c.id} for ${c.subjectName}`}
      onRowClick={(c) => router.push(`/identity-checks/${c.id}`)}
    />
  );
}

export function IdentityCheckRecord({ params }: { params: Promise<{ id: string }> }) {
  const canReview = useCan("kyc.review");
  const [reviewing, setReviewing] = useState<IdentityCheck | null>(null);

  return (
    <>
      <RecordPage
        params={params}
        fetch={api.identityChecks.get}
        what="Identity check"
        back={{ href: "/identity-checks", label: "Back to identity checks" }}
        crumb={() => "Identity check"}
        title={(c) => `Identity check · ${c.id}`}
        subtitle={(c) => `${c.subjectName} · ${c.method} verification · Provider result`}
        cards={(c) => (
          <>
            <KeyValueCard
              title="Verification result"
              rows={[
                ["Identity identifier", c.identifier],
                ["Result", identityResult[c.result].label],
                ["Consent", c.consent === "recorded" ? "Recorded" : "Pending"],
                ["Provider status", providerStatusLabel[c.providerStatus]],
                ["Last updated", formatDateTime(c.updatedAt)],
              ]}
            />
            <KeyValueCard
              title="Review information"
              rows={[
                ["Legal name", "Restricted"],
                ["Selfie match", "Provider result"],
                ["Environment", c.environment],
                ["Manual review", canReview ? "Available" : "Compliance role required"],
              ]}
            />
          </>
        )}
        footer={(c) => (
          <div className="space-y-4">
            {canReview && (
              <div className="flex sm:justify-end">
                {c.result === "verified" ? (
                  <Button variant="danger" size="lg" className="w-full sm:w-auto" onClick={() => setReviewing(c)}>
                    Revoke KYC / Force redo
                  </Button>
                ) : (
                  <Button variant="primary" size="lg" className="w-full sm:w-auto" onClick={() => setReviewing(c)}>
                    Review KYC decision
                  </Button>
                )}
              </div>
            )}
            <Callout>
              Sensitive identifiers remain masked. Approving upgrades the user to Tier 1 Verified; failing or revoking downgrades them to Tier 0 Basic and notifies them to redo KYC.
            </Callout>
          </div>
        )}
      />

      {reviewing && (
        <ActionDialog
          open
          onClose={() => setReviewing(null)}
          title={reviewing.result === "verified" ? "Revoke verified KYC" : "Compliance KYC review"}
          description={
            reviewing.result === "verified"
              ? `Revoking ${reviewing.id} marks it FAILED, downgrades the user to Tier 0 Basic, and emails them your reason so they can redo KYC.`
              : `Record a manual compliance decision for ${reviewing.id}.`
          }
          initialValues={{
            outcome: (reviewing.result === "verified" ? "FAILED" : "PASSED") as "PASSED" | "FAILED",
            reviewNotes: "",
          }}
          fields={(v, set) => (
            <>
              <Select
                label="Decision"
                placeholder="Select decision"
                value={v.outcome}
                options={[
                  { value: "PASSED", label: "Approve (PASSED)", description: "Marks KYC verified and upgrades user to Tier 1." },
                  { value: "FAILED", label: "Reject / Revoke (FAILED)", description: "Downgrades user to Tier 0 Basic and lets them redo KYC." },
                ]}
                onChange={(outcome) => set({ outcome: outcome as "PASSED" | "FAILED" })}
              />
              <TextArea
                label="Compliance review notes"
                placeholder="Explain the basis for approving, rejecting, or revoking this check (min 5 chars)…"
                value={v.reviewNotes}
                onChange={(e) => set({ reviewNotes: e.target.value })}
                required
              />
            </>
          )}
          isValid={(v) => v.reviewNotes.trim().length >= 5}
          confirmLabel={reviewing.result === "verified" ? "Revoke & notify user" : "Submit decision"}
          submit={(v) => api.identityChecks.review(reviewing.id, v)}
          success={() => ({
            title: "KYC review saved",
            description: "The verification record and user tier have been updated, and the user has been notified.",
          })}
          failureTitle="Could not submit KYC review"
        />
      )}
    </>
  );
}
