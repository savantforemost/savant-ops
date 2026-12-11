"use client";

import { ActionDialog, hasReason, reasonPlaceholder } from "@/components/ui/action-dialog";
import { TextArea } from "@/components/ui/field";
import { api, type Professional } from "@/lib/api";

interface Props {
  pro: Professional;
  open: boolean;
  onClose: () => void;
}

export function GrantCertificationDialog({ pro, ...props }: Props) {
  return (
    <ActionDialog
      {...props}
      title="Grant Savant Certified?"
      description={`Grant the gold shield badge to ${pro.name}. Future commission is 20% instead of ${pro.commission}%.`}
      initialValues={{ reason: "" }}
      fields={(v, set) => (
        <TextArea label="Reason for change" placeholder={reasonPlaceholder} value={v.reason} onChange={(e) => set({ reason: e.target.value })} required />
      )}
      isValid={hasReason}
      confirmLabel="Grant certification"
      submit={(v) => api.professionals.grantCertification(pro.id, v.reason)}
      success={() => ({ title: "Certification granted", description: `${pro.name} now has Savant Certified status.` })}
      failureTitle="Could not grant certification"
      doneLabel="Return to record"
    />
  );
}

export function RevokeCertificationDialog({ pro, ...props }: Props) {
  return (
    <ActionDialog
      {...props}
      title="Revoke certification?"
      description={`Remove the Savant Certified badge from ${pro.name}. Future commission returns to the independent rate.`}
      initialValues={{ reason: "" }}
      fields={(v, set) => (
        <TextArea label="Reason for change" placeholder={reasonPlaceholder} value={v.reason} onChange={(e) => set({ reason: e.target.value })} required />
      )}
      isValid={hasReason}
      confirmLabel="Revoke certification"
      tone="danger"
      submit={(v) => api.professionals.revokeCertification(pro.id, v.reason)}
      success={() => ({ title: "Certification revoked", description: `${pro.name}’s Savant Certified status has been revoked.` })}
      failureTitle="Could not revoke certification"
      doneLabel="Return to record"
    />
  );
}
