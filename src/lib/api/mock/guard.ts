import { can, type Permission } from "@/lib/permissions";
import type { AuditEvent } from "../types";
import { db } from "./db";
import { mockCurrentAdmin } from "./session";
import { fail, nextId, nowIso } from "./utils";

/** Mirrors the backend: reject actions the current role may not perform. */
export function forbidden(permission: Permission): Promise<never> | null {
  return can(mockCurrentAdmin().role, permission)
    ? null
    : fail("You do not have permission to perform this action.", 403, "forbidden");
}

export function requireReason(reason: string | undefined): Promise<never> | null {
  return reason?.trim() ? null : fail("Enter a reason for the audit record.", 422, "reason_required");
}

/** Every mock mutation writes an audit event, as the backend will. */
export function recordAudit(event: Omit<AuditEvent, "id" | "actor" | "at" | "result"> & { result?: AuditEvent["result"] }) {
  const admin = mockCurrentAdmin();
  db.auditEvents.unshift({
    id: nextId("EVT", db.auditEvents.map((e) => e.id)),
    actor: { name: admin.name, role: admin.role },
    at: nowIso(),
    result: "success",
    ...event,
  });
}
