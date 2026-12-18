"use client";

import { useState } from "react";
import { ListScreen } from "@/components/list/list-screen";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/card";
import type { Column } from "@/components/ui/data-table";
import { Drawer, DrawerRows, DrawerSection } from "@/components/ui/drawer";
import { ErrorState } from "@/components/ui/error-state";
import { auditCategoryLabel, auditResult, optionsOf } from "@/config/statuses";
import { useApi } from "@/hooks/use-api";
import { api, type AuditEvent } from "@/lib/api";
import { formatDateTime, formatDateTimeLong } from "@/lib/format";
import { roleLabel } from "@/lib/permissions";

const columns: Column<AuditEvent>[] = [
  { key: "event", header: "Event", width: "w-63.5", cell: (e) => e.event },
  { key: "actor", header: "Actor", width: "w-42.5", cell: (e) => e.actor.name },
  { key: "target", header: "Target", width: "w-50", cell: (e) => e.target.id },
  { key: "result", header: "Result", width: "w-37.5", cell: (e) => <Badge {...auditResult[e.result]} /> },
  { key: "time", header: "Time", cell: (e) => formatDateTime(e.at) },
];

export function AuditLogView() {
  const [openId, setOpenId] = useState<string | null>(null);
  return (
    <>
      <ListScreen
        title="Audit log"
        description="Review administrative activity and changes to records."
        entity="activity"
        tabs={[
          { value: "all", label: "All activity" },
          { value: "certification", label: "Certification", params: { category: ["certification"] } },
          { value: "account_access", label: "Account access", params: { category: ["account_access"] } },
        ]}
        filters={[
          { key: "category", label: "Category", options: optionsOf(auditCategoryLabel) },
          { key: "result", label: "Result", options: optionsOf(auditResult) },
        ]}
        fetch={api.auditEvents.list}
        columns={columns}
        rowId={(e) => e.id}
        rowLabel={(e) => `${e.event} on ${e.target.id}`}
        onRowClick={(e) => setOpenId(e.id)}
      />
      <Drawer open={!!openId} onClose={() => setOpenId(null)} title="Audit event">
        {openId && <AuditEventBody id={openId} />}
      </Drawer>
    </>
  );
}

function AuditEventBody({ id }: { id: string }) {
  const { data: event, error, refetch } = useApi(() => api.auditEvents.get(id), [id]);
  if (error) return <ErrorState error={error} onRetry={refetch} />;
  if (!event) return <Skeleton className="h-96" />;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="[overflow-wrap:anywhere] text-h4 font-normal text-fg sm:text-h3">{event.event}</p>
        <p className="mt-3 text-ui text-fg-muted">{formatDateTimeLong(event.at)}</p>
      </div>
      <DrawerSection title="Overview">
        <DrawerRows
          rows={[
            ["Actor", event.actor.name],
            ["Role", roleLabel[event.actor.role]],
            ["Target", `${event.target.id} · ${event.target.label}`],
            ["Event ID", event.id],
            ["Result", event.result === "success" ? "Success" : "Failed"],
          ]}
        />
      </DrawerSection>
      <DrawerSection title="Changes">
        <DrawerRows rows={[...event.changes.map((c) => [c.label, c.value] as [string, string]), ["Reason", event.reason ?? "—"]]} />
      </DrawerSection>
    </div>
  );
}
