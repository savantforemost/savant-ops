"use client";

import { ActionDialog, hasReason, reasonPlaceholder } from "@/components/ui/action-dialog";
import { Select, TextArea, TextInput } from "@/components/ui/field";
import { api, type User } from "@/lib/api";

interface DialogProps {
  open: boolean;
  onClose: () => void;
}

export function SuspendUserDialog({ user, ...props }: DialogProps & { user: User }) {
  return (
    <ActionDialog
      {...props}
      title="Suspend account?"
      description={`Suspend ${user.name} only after authorised human review. Record the reason.`}
      initialValues={{ reason: "" }}
      fields={(v, set) => (
        <TextArea label="Reason for change" placeholder={reasonPlaceholder} value={v.reason} onChange={(e) => set({ reason: e.target.value })} required />
      )}
      isValid={hasReason}
      confirmLabel="Suspend account"
      tone="danger"
      submit={(v) => api.users.suspendUser(user.id, v.reason)}
      success={() => ({ title: "Account suspended", description: `${user.name}’s account has been suspended.` })}
      failureTitle="Could not suspend account"
      doneLabel="Return to record"
    />
  );
}

export function RestoreUserDialog({ user, ...props }: DialogProps & { user: User }) {
  return (
    <ActionDialog
      {...props}
      title="Restore account access?"
      description={`Restore access for ${user.name} (${user.id}).`}
      initialValues={{ reason: "" }}
      fields={(v, set) => (
        <TextArea label="Reason for change" placeholder={reasonPlaceholder} value={v.reason} onChange={(e) => set({ reason: e.target.value })} required />
      )}
      isValid={hasReason}
      confirmLabel="Restore access"
      submit={(v) => api.users.restoreUser(user.id, v.reason)}
      success={() => ({ title: "Account restored", description: `${user.name} can sign in again.` })}
      failureTitle="Could not restore access"
      doneLabel="Return to record"
    />
  );
}

export function DeleteUserDialog({ user, onDeleted, ...props }: DialogProps & { user: User; onDeleted?: () => void }) {
  return (
    <ActionDialog
      {...props}
      title="Delete user account?"
      description={`Delete ${user.name}’s account (${user.id}). This is different from suspending access.`}
      warning="Deletion may be blocked by open jobs, disputes, financial obligations or required record retention."
      initialValues={{ reason: "", confirmId: "" }}
      fields={(v, set) => (
        <>
          <TextArea label="Reason for change" placeholder={reasonPlaceholder} value={v.reason} onChange={(e) => set({ reason: e.target.value })} required />
          <TextInput
            label="Confirm account ID"
            placeholder={user.id}
            hint="Confirm the account ID before continuing."
            value={v.confirmId}
            onChange={(e) => set({ confirmId: e.target.value })}
            autoComplete="off"
            required
          />
        </>
      )}
      isValid={(v) => hasReason(v) && v.confirmId.trim() === user.id}
      confirmLabel="Delete user"
      tone="danger"
      submit={(v) => api.users.deleteUser(user.id, v)}
      success={() => ({
        title: "User deleted",
        description: "The account has been removed from active access. Records required by retention policy remain protected.",
      })}
      failureTitle="Deletion blocked"
      onDone={onDeleted}
    />
  );
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function CreateUserDialog(props: DialogProps) {
  return (
    <ActionDialog
      {...props}
      title="Create user"
      description="Add a customer account. The user must complete their own identity verification."
      initialValues={{ name: "", email: "", phone: "", accountType: "customer" as const }}
      fields={(v, set) => (
        <>
          <TextInput label="Full name" placeholder="Enter full name" value={v.name} onChange={(e) => set({ name: e.target.value })} autoComplete="off" required />
          <TextInput label="Email address" type="email" placeholder="name@example.com" value={v.email} onChange={(e) => set({ email: e.target.value })} autoComplete="off" required />
          <TextInput label="Phone number" type="tel" placeholder="+234" value={v.phone} onChange={(e) => set({ phone: e.target.value })} autoComplete="off" required />
          <Select label="Account type" value={v.accountType} options={[{ value: "customer", label: "Customer" }]} onChange={(accountType) => set({ accountType })} />
        </>
      )}
      isValid={(v) => v.name.trim().length > 1 && emailPattern.test(v.email.trim()) && v.phone.replace(/\D/g, "").length >= 10}
      confirmLabel="Create user"
      submit={(v) => api.users.createUser(v)}
      success={(user) => ({
        title: "User created",
        description: `${user.name}’s account has been created. An account setup invitation is ready to send.`,
      })}
      failureTitle="Could not create user"
    />
  );
}
