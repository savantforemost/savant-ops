"use client";

import { ActionDialog, hasReason, reasonPlaceholder } from "@/components/ui/action-dialog";
import { Select, TextArea, TextInput } from "@/components/ui/field";
import { api, type Administrator, type InviteAdminInput } from "@/lib/api";
import { roleDescription, roleTitle } from "@/lib/permissions";

type AssignableRole = InviteAdminInput["role"];

const roleOptions = (["administrator", "viewer"] as const).map((value) => ({
  value,
  label: roleTitle[value],
  description: roleDescription[value],
}));

const roleHint: Record<AssignableRole, string> = {
  administrator: "Review accounts and suspend or restore access. No team management or deletion.",
  viewer: "Read-only access to assigned marketplace records.",
};

interface DialogProps {
  open: boolean;
  onClose: () => void;
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function InviteAdminDialog(props: DialogProps) {
  return (
    <ActionDialog
      {...props}
      title="Create administrator"
      description="Invite a new administrator. They will set up their own password and two-factor authentication."
      initialValues={{ name: "", email: "", role: "" as AssignableRole | "" }}
      fields={(v, set) => (
        <>
          <TextInput label="Full name" placeholder="Enter full name" value={v.name} onChange={(e) => set({ name: e.target.value })} autoComplete="off" required />
          <TextInput label="Work email" type="email" placeholder="name@savant.com" value={v.email} onChange={(e) => set({ email: e.target.value })} autoComplete="off" required />
          <Select
            label="Role"
            placeholder="Select role"
            value={v.role}
            options={roleOptions}
            hint={v.role ? roleHint[v.role] : undefined}
            onChange={(role) => set({ role })}
          />
        </>
      )}
      isValid={(v) => v.name.trim().length > 1 && emailPattern.test(v.email.trim()) && v.role !== ""}
      confirmLabel="Send invitation"
      submit={(v) => api.settings.inviteAdministrator({ name: v.name, email: v.email, role: v.role as AssignableRole })}
      success={(admin) => ({
        title: "Invitation sent",
        description:
          admin.role === "viewer"
            ? `${admin.name} has been invited with read-only access. Access begins after invitation acceptance.`
            : `${admin.name} has been invited to join Savant administration. Access is pending invitation acceptance.`,
      })}
      failureTitle="Invitation not sent"
    />
  );
}

export function ChangeRoleDialog({ admin, ...props }: DialogProps & { admin: Administrator }) {
  const current = admin.role === "super_admin" ? "" : admin.role;
  return (
    <ActionDialog
      {...props}
      title="Change role"
      description={`Update access for ${admin.name}.`}
      initialValues={{ role: current as AssignableRole | "" }}
      fields={(v, set) => (
        <Select
          label="Role"
          placeholder="Select role"
          value={v.role}
          options={roleOptions}
          hint={v.role === "viewer" ? "Remove edit permissions and retain read-only access." : v.role ? roleHint[v.role] : undefined}
          onChange={(role) => set({ role })}
        />
      )}
      isValid={(v) => v.role !== "" && v.role !== admin.role}
      confirmLabel="Save role"
      submit={(v) => api.settings.changeAdministratorRole(admin.id, v.role as AssignableRole)}
      success={(updated) => ({
        title: "Role updated",
        description:
          updated.role === "viewer"
            ? `${updated.name} now has read-only access. Previous edit permissions have been revoked.`
            : `${updated.name} can now review accounts and suspend or restore access.`,
      })}
      failureTitle="Could not update role"
    />
  );
}

export function RemoveAdminDialog({ admin, onRemoved, ...props }: DialogProps & { admin: Administrator; onRemoved: () => void }) {
  return (
    <ActionDialog
      {...props}
      title="Remove administrator?"
      description={`Remove ${admin.name}’s administrative access and revoke their active sessions.`}
      warning="You cannot remove your own account or the last Super Admin. Audit history is retained."
      initialValues={{ reason: "" }}
      fields={(v, set) => (
        <TextArea label="Reason for change" placeholder={reasonPlaceholder} value={v.reason} onChange={(e) => set({ reason: e.target.value })} required />
      )}
      isValid={hasReason}
      confirmLabel="Remove admin"
      tone="danger"
      submit={(v) => api.settings.removeAdministrator(admin.id, v.reason)}
      success={() => ({
        title: "Administrator removed",
        description: `${admin.name} no longer has administrative access. Their active sessions have been revoked.`,
      })}
      failureTitle="Could not remove administrator"
      onDone={onRemoved}
    />
  );
}
