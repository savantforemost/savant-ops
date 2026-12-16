"use client";

import Link from "next/link";
import { use, useState } from "react";
import { PageContent } from "@/components/layout/page-header";
import { BackButton, CardGrid, PersonHeader, RecordStatus, useDetailCrumb } from "@/components/record/record";
import { useCan } from "@/components/session/session-provider";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { KeyValueCard } from "@/components/ui/key-value-card";
import { proKind, proTier } from "@/config/statuses";
import { useApi } from "@/hooks/use-api";
import { api, type Professional } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { GrantCertificationDialog, RevokeCertificationDialog } from "./certification-dialogs";
import { ProfessionalDrawer } from "./professional-drawer";
import { canBeCertified, checklistDone, checklistTotal, readiness, serviceArea } from "./shared";

export function ProfessionalRecord({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const canCertify = useCan("certification.manage");
  const canManagePricing = useCan("pricing.manage");
  const canManageCatalog = useCan("catalog.manage");
  const canReviewKyc = useCan("kyc.review");
  const [dialog, setDialog] = useState<"grant" | "revoke" | null>(null);
  const [activityOpen, setActivityOpen] = useState(false);
  const { data: pro, error, refetch } = useApi(() => api.professionals.getProfessional(id), [id]);
  useDetailCrumb(pro?.name);

  const back = <BackButton href="/professionals" label="Back to professionals" />;
  if (!pro) return <RecordStatus error={error} onRetry={refetch} back={back} what="Professional" />;

  const certified = pro.tier === "savant_certified";
  const draft = pro.status === "draft";

  return (
    <PageContent>
      {back}
      <PersonHeader
        name={pro.name}
        avatarUrl={pro.avatarUrl}
        subtitle={`${pro.id} · ${proKind[pro.tier]} · ${proTier[pro.tier].label}`}
        status={
          draft
            ? { text: `Draft · ${readiness(pro)}`, tone: "neutral" }
            : { text: `Verified · ${proTier[pro.tier].label}`, tone: "success" }
        }
        actions={
          <>
            {canCertify && canBeCertified(pro) && (
              <Button variant="primary" size="lg" onClick={() => setDialog("grant")}>
                Grant Savant Certified
              </Button>
            )}
            {canCertify && certified ? (
              <Button variant="danger" size="lg" onClick={() => setDialog("revoke")}>
                Revoke certification
              </Button>
            ) : (
              <Button size="lg" onClick={() => setActivityOpen(true)}>
                View activity
              </Button>
            )}
          </>
        }
      />

      <CardGrid>
        <KeyValueCard
          title="Professional profile"
          rows={[
            [
              "User account",
              <Link key="user" href={`/users/${pro.userId}`} className="text-brand hover:underline">
                View user →
              </Link>,
            ],
            [
              "Service",
              canManageCatalog && pro.service !== "—" ? (
                <Link key="svc" href="/service-catalogue" className="text-brand hover:underline">
                  {pro.service}
                </Link>
              ) : (
                pro.service
              ),
            ],
            ["Service area", serviceArea(pro)],
            ["Status", pro.status.toUpperCase()],
            ["Availability", pro.isOnline ? "Online" : "Offline"],
            ["Tier", proTier[pro.tier].label],
            [
              "Commission",
              canManagePricing ? (
                <Link key="comm" href="/settings" className="text-brand hover:underline">
                  {pro.commission}% →
                </Link>
              ) : (
                `${pro.commission}%`
              ),
            ],
          ]}
        />
        {certified && pro.certification ? (
          <KeyValueCard
            title="Certification details"
            rows={[
              ["Granted by", pro.certification.grantedBy],
              ["Granted on", formatDate(pro.certification.grantedAt)],
              ["Identity check", pro.checklist.identityCheck ? "Verified" : "Pending"],
              ["Readiness", readiness(pro)],
            ]}
          />
        ) : (
          <Checklist pro={pro} canReviewKyc={canReviewKyc} />
        )}
      </CardGrid>

      <Callout>{banner(pro)}</Callout>

      <GrantCertificationDialog pro={pro} open={dialog === "grant"} onClose={() => setDialog(null)} />
      <RevokeCertificationDialog pro={pro} open={dialog === "revoke"} onClose={() => setDialog(null)} />
      <ProfessionalDrawer proId={activityOpen ? pro.id : null} initialTab="activity" showRecordLink={false} onClose={() => setActivityOpen(false)} />
    </PageContent>
  );
}

function Checklist({ pro, canReviewKyc }: { pro: Professional; canReviewKyc: boolean }) {
  const state = (done: boolean) => (done ? "Complete" : "Incomplete");
  return (
    <KeyValueCard
      title="Go-live checklist"
      rows={[
        ["Trade service", state(pro.checklist.tradeService)],
        ["Service area", state(pro.checklist.serviceArea)],
        ["Identity check", pro.latestKycId && canReviewKyc ? (
          <Link key="kyc" href={`/identity-checks/${pro.latestKycId}`} className="text-brand hover:underline">
            {state(pro.checklist.identityCheck)} · Inspect →
          </Link>
        ) : (
          <Link key="kyc-u" href={`/users/${pro.userId}`} className="text-brand hover:underline">
            {state(pro.checklist.identityCheck)} →
          </Link>
        )],
        ["Payout account", state(pro.checklist.payoutAccount)],
        ["Readiness", `${checklistDone(pro)} of ${checklistTotal(pro)} complete`],
      ]}
    />
  );
}

function banner(pro: Professional) {
  if (pro.tier === "savant_certified") {
    return "Revocation removes the Savant Certified badge. Review the reason and the effect on future commission before confirming.";
  }
  if (pro.status === "draft") {
    return "Draft profiles go live once every checklist item is complete. Certification is available after the professional is VERIFIED.";
  }
  return "Only SUPER_ADMIN can grant Savant Certified status. The professional must already be VERIFIED. Certification changes the commission to 20%.";
}
