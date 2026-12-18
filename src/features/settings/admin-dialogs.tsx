"use client";

import { ActionDialog, hasReason, reasonPlaceholder } from "@/components/ui/action-dialog";
import { Select, TextArea, TextInput } from "@/components/ui/field";
import { api, type Administrator, type InviteAdminInput } from "@/lib/api";
import { roleDescription, roleTitle } from "@/lib/permissions";

type AssignableRole = InviteAdminInput["role"];

const ASSIGNABLE_ROLES: AssignableRole[] = [
  "finance_admin",
  "compliance_officer",
  "dispute_arbitrator",
  "support_agent",
];

const roleOptions = ASSIGNABLE_ROLES.map((value) => ({
  value,
  label: roleTitle[value],
  description: roleDescription[value],
}));

const roleHint: Record<AssignableRole, string> = {
  finance_admin: roleDescription.finance_admin,
  compliance_officer: roleDescription.compliance_officer,
  dispute_arbitrator: roleDescription.dispute_arbitrator,
  support_agent: roleDescription.support_agent,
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
        description: `${admin.name} has been invited as ${roleTitle[admin.role]}.`,
      })}
      failureTitle="Invitation not sent"
    />
  );
}

export function ChangeRoleDialog({ admin, ...props }: DialogProps & { admin: Administrator }) {
  const initialRoles = (admin.roles ?? [admin.role]).filter((r): r is AssignableRole => r !== "super_admin");
  return (
    <ActionDialog
      {...props}
      title="Assign roles"
      description={`Select one or more RBAC roles for ${admin.name}. They will only see pages granted by their assigned roles.`}
      initialValues={{ selected: initialRoles }}
      fields={(v, set) => (
        <div className="space-y-2.5">
          {ASSIGNABLE_ROLES.map((r) => {
            const checked = v.selected.includes(r);
            return (
              <label
                key={r}
                className="flex cursor-pointer items-start gap-3 rounded-card border border-border bg-surface p-3 hover:bg-muted"
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(e) => {
                    const next = e.target.checked
                      ? [...v.selected, r]
                      : v.selected.filter((x) => x !== r);
                    set({ selected: next });
                  }}
                  className="mt-0.5 size-4 shrink-0 accent-brand"
                />
                <span className="min-w-0">
                  <span className="block text-ui font-medium text-fg">{roleTitle[r]}</span>
                  <span className="mt-0.5 block text-caption text-fg-muted">{roleDescription[r]}</span>
                </span>
              </label>
            );
          })}
        </div>
      )}
      isValid={(v) => v.selected.length > 0}
      confirmLabel="Save roles"
      submit={(v) => api.settings.changeAdministratorRoles(admin.id, v.selected)}
      success={(updated) => ({
        title: "Roles updated",
        description: `${updated.name} now has: ${(updated.roles ?? [updated.role]).map((r) => roleTitle[r]).join(", ")}.`,
      })}
      failureTitle="Could not update roles"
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
