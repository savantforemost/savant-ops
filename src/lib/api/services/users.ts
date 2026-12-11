import { endpoints, USE_MOCKS } from "../config";
import { http } from "../http";
import { db } from "../mock/db";
import { forbidden, recordAudit, requireReason } from "../mock/guard";
import { delay, fail, inList, matches, nextId, notFound, nowIso, paginate } from "../mock/utils";
import type { CreateUserInput, DeleteUserInput, ListUsersParams, Paginated, User } from "../types";

export function listUsers(params: ListUsersParams = {}): Promise<Paginated<User>> {
  if (USE_MOCKS) {
    const items = db.users.filter(
      (u) =>
        inList(params.status, u.status) &&
        inList(params.identityStatus, u.identityStatus) &&
        inList(params.location, u.location ?? "") &&
        matches(params.search, u.name, u.id, u.location),
    );
    return delay(paginate(items, params));
  }
  return http<Paginated<User>>(endpoints.users, { query: { ...params } });
}

export function getUser(id: string): Promise<User> {
  if (USE_MOCKS) {
    const user = db.users.find((u) => u.id === id);
    return user ? delay(user) : notFound("User");
  }
  return http<User>(endpoints.user(id));
}

export function createUser(input: CreateUserInput): Promise<User> {
  if (USE_MOCKS) {
    const denied = forbidden("users.manage");
    if (denied) return denied;
    const email = input.email.trim().toLowerCase();
    if (db.users.some((u) => u.email.toLowerCase() === email)) {
      return fail("An account with this email already exists. Review the email address and try again.", 409, "email_taken");
    }
    const user: User = {
      id: nextId("USR", db.users.map((u) => u.id)),
      name: input.name.trim(),
      email,
      contact: `•••${input.phone.replace(/\D/g, "").slice(-4)}`,
      status: "pending",
      accountStatus: "active",
      identityStatus: "pending",
      suspensionReason: null,
      location: null,
      market: "Nigeria",
      joinedAt: nowIso(),
      openRequests: 0,
      professionalProfileId: null,
    };
    db.users.unshift(user);
    recordAudit({ event: "User created", category: "account_access", target: { id: user.id, label: user.name }, changes: [{ label: "Account type", value: "Customer" }], reason: null });
    return delay(user);
  }
  return http<User>(endpoints.users, { method: "POST", body: input });
}

export function suspendUser(id: string, reason: string): Promise<User> {
  if (USE_MOCKS) {
    const denied = forbidden("accounts.suspend") ?? requireReason(reason);
    if (denied) return denied;
    const user = db.users.find((u) => u.id === id);
    if (!user) return notFound("User");
    user.accountStatus = "suspended";
    user.status = "suspended";
    user.suspensionReason = reason.trim();
    recordAudit({
      event: "Account suspended",
      category: "account_access",
      target: { id: user.id, label: user.name },
      changes: [
        { label: "Account status · before", value: "Active" },
        { label: "Account status · after", value: "Suspended" },
      ],
      reason: reason.trim(),
    });
    return delay(user);
  }
  return http<User>(endpoints.suspendUser(id), { method: "POST", body: { reason } });
}

export function restoreUser(id: string, reason: string): Promise<User> {
  if (USE_MOCKS) {
    const denied = forbidden("accounts.suspend") ?? requireReason(reason);
    if (denied) return denied;
    const user = db.users.find((u) => u.id === id);
    if (!user) return notFound("User");
    user.accountStatus = "active";
    user.suspensionReason = null;
    user.status = user.identityStatus === "verified" ? "verified" : user.identityStatus === "pending" ? "pending" : "active";
    recordAudit({
      event: "Account restored",
      category: "account_access",
      target: { id: user.id, label: user.name },
      changes: [
        { label: "Account status · before", value: "Suspended" },
        { label: "Account status · after", value: "Active" },
      ],
      reason: reason.trim(),
    });
    return delay(user);
  }
  return http<User>(endpoints.restoreUser(id), { method: "POST", body: { reason } });
}

export function deleteUser(id: string, input: DeleteUserInput): Promise<void> {
  if (USE_MOCKS) {
    const denied = forbidden("users.manage") ?? requireReason(input.reason);
    if (denied) return denied;
    const user = db.users.find((u) => u.id === id);
    if (!user) return notFound("User");
    if (input.confirmId.trim() !== user.id) return fail("The account ID does not match.", 422, "confirm_mismatch");
    if (user.openRequests > 0) {
      return fail("This account has an open request. Resolve outstanding obligations before deleting it.", 409, "deletion_blocked");
    }
    db.users.splice(db.users.indexOf(user), 1);
    recordAudit({ event: "User deleted", category: "account_access", target: { id: user.id, label: user.name }, changes: [], reason: input.reason.trim() });
    return delay(undefined);
  }
  return http<void>(endpoints.user(id), { method: "DELETE", body: input });
}
