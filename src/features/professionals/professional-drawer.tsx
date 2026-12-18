"use client";

import { useState } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Button, ButtonLink } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/card";
import { Drawer, DrawerRows } from "@/components/ui/drawer";
import { ErrorState } from "@/components/ui/error-state";
import { Tabs } from "@/components/ui/tabs";
import { useCan } from "@/components/session/session-provider";
import { proStatus, proTier } from "@/config/statuses";
import { useApi } from "@/hooks/use-api";
import { api, type Professional } from "@/lib/api";
import { formatDateTimeLong } from "@/lib/format";
import { GrantCertificationDialog, RevokeCertificationDialog } from "./certification-dialogs";
import { canBeCertified, readiness, serviceArea } from "./shared";

export type DrawerTab = "details" | "activity";

export function ProfessionalDrawer({
  proId,
  initialTab = "details",
  onClose,
  showRecordLink = true,
}: {
  proId: string | null;
  initialTab?: DrawerTab;
  onClose: () => void;
  showRecordLink?: boolean;
}) {
  return (
    <Drawer open={!!proId} onClose={onClose} title={proId ?? ""}>
      {proId && <Body proId={proId} initialTab={initialTab} showRecordLink={showRecordLink} onClose={onClose} />}
    </Drawer>
  );
}

function Body({
  proId,
  initialTab,
  showRecordLink,
  onClose,
}: {
  proId: string;
  initialTab: DrawerTab;
  showRecordLink: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<DrawerTab>(initialTab);
  const [dialog, setDialog] = useState<"grant" | "revoke" | null>(null);
  const canCertify = useCan("certification.manage");
  const { data: pro, error, refetch } = useApi(() => api.professionals.getProfessional(proId), [proId]);

  if (error) return <ErrorState error={error} onRetry={refetch} />;
  if (!pro) return <Skeleton className="h-96" />;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex min-w-0 items-center gap-3">
        <Avatar name={pro.name} src={pro.avatarUrl} size="lg" />
        <div className="min-w-0 flex-1">
          <p className="[overflow-wrap:anywhere] text-h4 font-normal text-fg sm:text-h3">{pro.name}</p>
          <p className="mt-1 [overflow-wrap:anywhere] text-ui text-fg-muted">
            {pro.service} · {serviceArea(pro)}
          </p>
        </div>
      </div>
      <div className="border-b border-border pb-1">
        <Tabs
          label="Professional record"
          value={tab}
          onChange={setTab}
          options={[
            { value: "details", label: "Details" },
            { value: "activity", label: "Activity" },
          ]}
        />
      </div>

      {tab === "details" ? (
        <>
          <DrawerRows
            rows={[
              ["Status", proStatus[pro.status].label],
              ["Tier", proTier[pro.tier].label],
              ["Service", pro.service],
              ["Service area", serviceArea(pro)],
              ["Readiness", readiness(pro)],
              ["Commission", `${pro.commission}%`],
            ]}
          />
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            {canCertify && canBeCertified(pro) && (
              <Button variant="primary" size="lg" className="w-full sm:w-auto" onClick={() => setDialog("grant")}>
                Grant Savant Certified
              </Button>
            )}
            {canCertify && pro.tier === "savant_certified" && (
              <Button variant="danger" size="lg" className="w-full sm:w-auto" onClick={() => setDialog("revoke")}>
                Revoke certification
              </Button>
            )}
            {showRecordLink && (
              <ButtonLink href={`/professionals/${pro.id}`} size="lg" className="w-full sm:w-auto" onClick={onClose}>
                Open full record
              </ButtonLink>
            )}
          </div>
        </>
      ) : (
        <Timeline pro={pro} />
      )}

      <GrantCertificationDialog pro={pro} open={dialog === "grant"} onClose={() => setDialog(null)} />
      <RevokeCertificationDialog pro={pro} open={dialog === "revoke"} onClose={() => setDialog(null)} />
    </div>
  );
}

function Timeline({ pro }: { pro: Professional }) {
  return (
    <ol className="flex flex-col">
      {pro.activity.map((entry) => (
        <li key={entry.id} className="relative pb-5 pl-6.5">
          <span className="absolute top-1.5 left-0.5 size-2 rounded-pill bg-border-strong" aria-hidden />
          <span className="absolute top-5 bottom-3 left-1.5 w-px bg-border" aria-hidden />
          <p className="text-caption text-fg-muted">{formatDateTimeLong(entry.at)}</p>
          <p className="mt-2 break-words text-body-sm font-medium text-fg">{entry.title}</p>
          <p className="mt-1 break-words text-ui text-fg-muted">{entry.actor}</p>
          {entry.note && <p className="mt-3 break-words rounded-card bg-muted px-3 py-3 text-ui text-fg">{entry.note}</p>}
        </li>
      ))}
    </ol>
  );
}
