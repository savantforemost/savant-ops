"use client";

import { useRouter } from "next/navigation";
import { ListScreen } from "@/components/list/list-screen";
import { RecordPage } from "@/components/record/record-page";
import { Badge } from "@/components/ui/badge";
import { Callout } from "@/components/ui/callout";
import type { Column } from "@/components/ui/data-table";
import { KeyValueCard } from "@/components/ui/key-value-card";
import { identityResult, optionsOf, providerStatusLabel } from "@/config/statuses";
import { api, type IdentityCheck } from "@/lib/api";
import { formatDateTime } from "@/lib/format";

const columns: Column<IdentityCheck>[] = [
  { key: "account", header: "Account", width: "w-52.5", cell: (c) => c.subjectName },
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
  return (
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
              ["Manual override", "Not available"],
            ]}
          />
        </>
      )}
      footer={() => (
        <Callout>
          This is a read-only provider result. Do not expose raw NIN, BVN or biometric images to general admin roles.
        </Callout>
      )}
    />
  );
}
