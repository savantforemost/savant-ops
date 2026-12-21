"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useState } from "react";
import { PageContent } from "@/components/layout/page-header";
import { BackButton, CardGrid, PersonHeader, ReadOnlyBanner, RecordStatus, useDetailCrumb } from "@/components/record/record";
import { useCan, useCurrentAdmin } from "@/components/session/session-provider";
import { ActionDialog } from "@/components/ui/action-dialog";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { Drawer } from "@/components/ui/drawer";
import { KeyValueCard } from "@/components/ui/key-value-card";
import { Pagination } from "@/components/ui/pagination";
import { accountStatusLabel, identityStatusLabel } from "@/config/statuses";
import { useApi } from "@/hooks/use-api";
import { api, type AdminRole } from "@/lib/api";
import { formatDate, formatDateTime } from "@/lib/format";
import { roleDescription, roleTitle } from "@/lib/permissions";
import { DeleteUserDialog, RestoreUserDialog, SuspendUserDialog } from "./user-dialogs";

type Dialog = "suspend" | "restore" | "delete" | "roles" | null;

const ASSIGNABLE_STAFF_ROLES: AdminRole[] = [
  "super_admin",
  "finance_admin",
  "compliance_officer",
  "dispute_arbitrator",
  "support_agent",
];

function kycOutcomeText(outcome: string): { label: string; className: string } {
  switch (outcome) {
    case "PASSED":
      return { label: "Passed", className: "text-success" };
    case "FAILED":
      return { label: "Failed", className: "text-danger" };
    case "ACTION_REQUIRED":
      return { label: "Under review", className: "text-pending" };
    default:
      return { label: "Pending", className: "text-pending" };
  }
}

export function UserRecord({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const viewer = useCurrentAdmin()?.role === "support_agent";
  const canSuspend = useCan("accounts.suspend");
  const canDelete = useCan("users.manage");
  const canManageRoles = useCan("admins.manage");
  const [dialog, setDialog] = useState<Dialog>(null);
  const [listDrawer, setListDrawer] = useState<"kyc" | "sessions" | "audit" | "actor_audit" | null>(null);
  const [drawerPage, setDrawerPage] = useState(1);
  const { data: user, error, refetch } = useApi(() => api.users.getUser(id), [id]);
  const isStaffTarget = Boolean(user?.roles && user.roles.length > 0);
  const { data: entityAudit } = useApi(() => api.auditEvents.forEntity("USER", id), [id]);
  const { data: actorAudit } = useApi(
    () => (canManageRoles && isStaffTarget ? api.auditEvents.forActor(id) : Promise.resolve([])),
    [canManageRoles, isStaffTarget, id],
  );
  useDetailCrumb(user?.name);

  const back = <BackButton href="/users" label="Back to users" />;
  if (!user) return <RecordStatus error={error} onRetry={refetch} back={back} what="User" />;

  const suspended = user.accountStatus === "suspended";
  const identity = user.identityStatus === "verified" ? "ID verified" : `ID ${identityStatusLabel[user.identityStatus].toLowerCase()}`;
  const close = () => setDialog(null);

  return (
    <PageContent>
      {back}
      {viewer && <ReadOnlyBanner />}
      <PersonHeader
        name={user.name}
        avatarUrl={user.avatarUrl}
        subtitle={`${user.id} · ${suspended ? "Account suspended" : "Account details"}`}
        status={{ text: `${accountStatusLabel[user.accountStatus]} · ${identity}`, tone: suspended ? "danger" : "success" }}
        actions={
          (canSuspend || canDelete || canManageRoles) && (
            <>
              {canManageRoles && (
                <Button size="lg" variant="neutral" onClick={() => setDialog("roles")}>
                  Assign staff roles
                </Button>
              )}
              {canSuspend &&
                (suspended ? (
                  <Button size="lg" onClick={() => setDialog("restore")}>
                    Restore access
                  </Button>
                ) : (
                  <Button size="lg" variant="danger" onClick={() => setDialog("suspend")}>
                    Suspend account
                  </Button>
                ))}
              {canDelete && (
                <Button size="lg" variant="danger" onClick={() => setDialog("delete")}>
                  Delete user
                </Button>
              )}
            </>
          )
        }
      />

      {suspended ? (
        <CardGrid>
          <KeyValueCard
            title="Account information"
            rows={[
              ["Account status", "Suspended"],
              ["Reason", user.suspensionReason ?? "—"],
              ["Identity", identityStatusLabel[user.identityStatus]],
            ]}
          />
        </CardGrid>
      ) : (
        <CardGrid>
          <KeyValueCard
            title="Account information"
            rows={[
              ["Contact", user.contact],
              ["Identity status", identityStatusLabel[user.identityStatus]],
              ["Market", user.market],
              ["Joined", formatDate(user.joinedAt)],
              ["Account status", accountStatusLabel[user.accountStatus]],
              [
                "Staff roles",
                user.roles && user.roles.length > 0
                  ? user.roles.map((r) => roleTitle[r]).join(", ")
                  : "Regular user",
              ],
            ]}
          />
          <KeyValueCard
            title="Account activity"
            rows={[
              ["Open requests", user.openRequests],
              [
                "Professional profile",
                user.professionalProfileId && !viewer ? (
                  <Link href={`/professionals/${user.professionalProfileId}`} className="text-brand hover:underline">
                    {user.professionalProfileId}
                  </Link>
                ) : (
                  (user.professionalProfileId ?? "Not created")
                ),
              ],
              ["Linked devices", `${user.sessions?.filter((s) => !s.isRevoked).length ?? 0} active / ${user.sessions?.length ?? 0} total`],
              [
                "Live server logs",
                canManageRoles ? (
                  <Link href={`/server-logs?userId=${encodeURIComponent(user.id)}`} className="text-brand hover:underline">
                    Trace requests →
                  </Link>
                ) : (
                  "Super Admin only"
                ),
              ],
            ]}
          />
        </CardGrid>
      )}

      {user.bankVerifications?.length ? (
        <section className="flex min-w-0 flex-col rounded-card bg-muted p-4 sm:p-5">
          <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-h4 font-normal text-fg">Payout bank verification history</h2>
            <span className="text-caption text-fg-muted">{user.bankVerifications.length} record(s)</span>
          </div>
          <div>
            {user.bankVerifications.slice(0, 5).map((b) => {
              const scoreNum = Number(b.similarityScore);
              const isMismatch = Number.isFinite(scoreNum) && scoreNum < 92;
              return (
                <div
                  key={b.id}
                  className="flex min-h-11.5 items-center justify-between gap-4 border-b border-border py-2.5 last:border-b-0"
                >
                  <div className="min-w-0">
                    <p className="text-body-sm font-medium text-fg">
                      {b.accountName} · {b.accountNumberMasked}
                    </p>
                    <p className="truncate text-caption text-fg-muted">
                      ID name: {b.verifiedIdName} · {b.country}/{b.method}
                      {b.bankCode ? ` (${b.bankCode})` : ""} · {formatDateTime(b.createdAt)}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 text-body-sm font-semibold ${isMismatch ? "text-pending" : "text-success"}`}
                  >
                    {Number.isFinite(scoreNum) ? `${scoreNum.toFixed(0)}% match` : b.similarityScore}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      {(user.verifications?.length || user.sessions?.length) ? (
        <CardGrid>
          <section className="flex min-w-0 flex-col rounded-card bg-muted p-4 sm:p-5">
            <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-h4 font-normal text-fg">KYC verification history</h2>
              {(user.verifications?.length ?? 0) > 5 && (
                <button
                  type="button"
                  onClick={() => {
                    setDrawerPage(1);
                    setListDrawer("kyc");
                  }}
                  className="shrink-0 text-caption font-medium text-brand hover:underline"
                >
                  See all ({user.verifications!.length})
                </button>
              )}
            </div>
            {!user.verifications?.length ? (
              <p className="py-3 text-ui text-fg-muted">No KYC checks submitted yet.</p>
            ) : (
              <div>
                {user.verifications.slice(0, 5).map((v) => {
                  const status = kycOutcomeText(v.outcome);
                  return (
                  <Link
                    key={v.id}
                    href={`/identity-checks/${v.id}`}
                    className="flex min-h-11.5 items-center justify-between gap-4 border-b border-border py-2.5 transition-colors hover:opacity-80"
                  >
                    <div className="min-w-0">
                      <p className="text-body-sm font-medium text-fg">
                        {v.country} · {v.idType}
                      </p>
                      <p className="truncate text-caption text-fg-muted">
                        {v.failureReason || formatDateTime(v.createdAt)}
                      </p>
                    </div>
                    <span className={`shrink-0 text-body-sm font-semibold ${status.className}`}>
                      {status.label}
                    </span>
                  </Link>
                  );
                })}
              </div>
            )}
          </section>

          <section className="flex min-w-0 flex-col rounded-card bg-muted p-4 sm:p-5">
            <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-h4 font-normal text-fg">Device sessions</h2>
              {(user.sessions?.length ?? 0) > 5 && (
                <button
                  type="button"
                  onClick={() => {
                    setDrawerPage(1);
                    setListDrawer("sessions");
                  }}
                  className="shrink-0 text-caption font-medium text-brand hover:underline"
                >
                  See all ({user.sessions!.length})
                </button>
              )}
            </div>
            {!user.sessions?.length ? (
              <p className="py-3 text-ui text-fg-muted">No recorded sessions.</p>
            ) : (
              <div>
                {user.sessions.slice(0, 5).map((s) => (
                  <div
                    key={s.id}
                    className="flex min-h-11.5 items-center justify-between gap-4 border-b border-border py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-body-sm font-medium text-fg">
                        {s.ipAddress ?? "Unknown IP"} · {s.deviceFingerprint?.slice(0, 20) ?? "Device"}
                      </p>
                      <p className="truncate text-caption text-fg-muted">
                        Last active {formatDateTime(s.lastActiveAt)}
                      </p>
                    </div>
                    <span
                      className={
                        s.isRevoked
                          ? "shrink-0 text-body-sm font-semibold text-fg-muted"
                          : "shrink-0 text-body-sm font-semibold text-success"
                      }
                    >
                      {s.isRevoked ? "Revoked" : "Active"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </CardGrid>
      ) : null}

      <CardGrid>
        <section className="flex min-w-0 flex-col rounded-card bg-muted p-4 sm:p-5">
          <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-h4 font-normal text-fg">Audit trail</h2>
            {(entityAudit?.length ?? 0) > 5 && (
              <button
                type="button"
                onClick={() => {
                  setDrawerPage(1);
                  setListDrawer("audit");
                }}
                className="shrink-0 text-caption font-medium text-brand hover:underline"
              >
                See all ({entityAudit!.length})
              </button>
            )}
          </div>
          {!entityAudit?.length ? (
            <p className="py-3 text-ui text-fg-muted">No audit events recorded for this account.</p>
          ) : (
            <div>
              {entityAudit.slice(0, 5).map((ev) => (
                <div
                  key={ev.id}
                  className="flex min-h-11.5 items-center justify-between gap-4 border-b border-border py-2.5 last:border-0"
                >
                  <div className="min-w-0">
                    <p className="truncate text-body-sm font-medium text-fg">{ev.event}</p>
                    <p className="truncate text-caption text-fg-muted">
                      {ev.actor.name} · {formatDateTime(ev.at)}
                    </p>
                  </div>
                  <span className="shrink-0 text-body-sm font-semibold text-fg-muted">
                    {ev.reason ?? "Recorded"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {canManageRoles && isStaffTarget && (
          <section className="flex min-w-0 flex-col rounded-card bg-muted p-4 sm:p-5">
            <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-h4 font-normal text-fg">Admin actions performed</h2>
              {(actorAudit?.length ?? 0) > 5 && (
                <button
                  type="button"
                  onClick={() => {
                    setDrawerPage(1);
                    setListDrawer("actor_audit");
                  }}
                  className="shrink-0 text-caption font-medium text-brand hover:underline"
                >
                  See all ({actorAudit!.length})
                </button>
              )}
            </div>
            {!actorAudit?.length ? (
              <p className="py-3 text-ui text-fg-muted">No administrative actions recorded yet.</p>
            ) : (
              <div>
                {actorAudit.slice(0, 5).map((ev) => (
                  <div
                    key={ev.id}
                    className="flex min-h-11.5 items-center justify-between gap-4 border-b border-border py-2.5 last:border-0"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-body-sm font-medium text-fg">{ev.event}</p>
                      <p className="truncate text-caption text-fg-muted">
                        {ev.target.label} · {formatDateTime(ev.at)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </CardGrid>

      <Drawer
        open={listDrawer !== null}
        onClose={() => setListDrawer(null)}
        title={
          listDrawer === "kyc"
            ? "All KYC verification checks"
            : listDrawer === "sessions"
              ? "All device sessions"
              : listDrawer === "actor_audit"
                ? "All admin actions performed"
                : "All account audit events"
        }
      >
        {listDrawer === "kyc" && user.verifications && (
          <div className="space-y-3">
            <div className="rounded-card bg-muted px-3.5 py-2 sm:px-5">
              {user.verifications
                .slice((drawerPage - 1) * 10, drawerPage * 10)
                .map((v) => {
                  const status = kycOutcomeText(v.outcome);
                  return (
                  <Link
                    key={v.id}
                    href={`/identity-checks/${v.id}`}
                    onClick={() => setListDrawer(null)}
                    className="flex min-h-11.5 items-center justify-between gap-4 border-b border-border py-2.5 last:border-0 hover:opacity-80"
                  >
                    <div className="min-w-0">
                      <p className="text-body-sm font-medium text-fg">
                        {v.country} · {v.idType}
                      </p>
                      <p className="truncate text-caption text-fg-muted">
                        {v.failureReason || formatDateTime(v.createdAt)}
                      </p>
                    </div>
                    <span className={`shrink-0 text-body-sm font-semibold ${status.className}`}>
                      {status.label}
                    </span>
                  </Link>
                  );
                })}
            </div>
            <Pagination
              page={drawerPage}
              pageSize={10}
              total={user.verifications.length}
              onPageChange={setDrawerPage}
            />
          </div>
        )}
        {listDrawer === "sessions" && user.sessions && (
          <div className="space-y-3">
            <div className="rounded-card bg-muted px-3.5 py-2 sm:px-5">
              {user.sessions
                .slice((drawerPage - 1) * 10, drawerPage * 10)
                .map((s) => (
                  <div
                    key={s.id}
                    className="flex min-h-11.5 items-center justify-between gap-4 border-b border-border py-2.5 last:border-0"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-body-sm font-medium text-fg">
                        {s.ipAddress ?? "Unknown IP"} · {s.deviceFingerprint?.slice(0, 24) ?? "Device"}
                      </p>
                      <p className="truncate text-caption text-fg-muted">
                        Last active {formatDateTime(s.lastActiveAt)}
                      </p>
                    </div>
                    <span
                      className={
                        s.isRevoked
                          ? "shrink-0 text-body-sm font-semibold text-fg-muted"
                          : "shrink-0 text-body-sm font-semibold text-success"
                      }
                    >
                      {s.isRevoked ? "Revoked" : "Active"}
                    </span>
                  </div>
                ))}
            </div>
            <Pagination
              page={drawerPage}
              pageSize={10}
              total={user.sessions.length}
              onPageChange={setDrawerPage}
            />
          </div>
        )}
        {listDrawer === "audit" && entityAudit && (
          <div className="space-y-3">
            <div className="rounded-card bg-muted px-3.5 py-2 sm:px-5">
              {entityAudit.slice((drawerPage - 1) * 10, drawerPage * 10).map((ev) => (
                <div
                  key={ev.id}
                  className="flex min-h-11.5 items-center justify-between gap-4 border-b border-border py-2.5 last:border-0"
                >
                  <div className="min-w-0">
                    <p className="truncate text-body-sm font-medium text-fg">{ev.event}</p>
                    <p className="truncate text-caption text-fg-muted">
                      {ev.actor.name} · {formatDateTime(ev.at)}
                    </p>
                  </div>
                  <span className="shrink-0 text-body-sm font-semibold text-fg-muted">
                    {ev.reason ?? "Recorded"}
                  </span>
                </div>
              ))}
            </div>
            <Pagination
              page={drawerPage}
              pageSize={10}
              total={entityAudit.length}
              onPageChange={setDrawerPage}
            />
          </div>
        )}
        {listDrawer === "actor_audit" && actorAudit && (
          <div className="space-y-3">
            <div className="rounded-card bg-muted px-3.5 py-2 sm:px-5">
              {actorAudit.slice((drawerPage - 1) * 10, drawerPage * 10).map((ev) => (
                <div
                  key={ev.id}
                  className="flex min-h-11.5 items-center justify-between gap-4 border-b border-border py-2.5 last:border-0"
                >
                  <div className="min-w-0">
                    <p className="truncate text-body-sm font-medium text-fg">{ev.event}</p>
                    <p className="truncate text-caption text-fg-muted">
                      {ev.target.label} · {formatDateTime(ev.at)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
            <Pagination
              page={drawerPage}
              pageSize={10}
              total={actorAudit.length}
              onPageChange={setDrawerPage}
            />
          </div>
        )}
      </Drawer>

      {!viewer && (
        <Callout>
          {suspended
            ? "Suspension does not imply a financial action or permanent ban."
            : "Account suspension requires a documented reason and authorised human review. Identity records and contact details are masked."}
        </Callout>
      )}

      <SuspendUserDialog user={user} open={dialog === "suspend"} onClose={close} />
      <RestoreUserDialog user={user} open={dialog === "restore"} onClose={close} />
      <DeleteUserDialog user={user} open={dialog === "delete"} onClose={close} onDeleted={() => router.push("/users")} />
      {dialog === "roles" && (
        <ActionDialog
          open
          onClose={close}
          title="Assign staff roles"
          description={`Select one or more staff roles for ${user.name}. Uncheck all to revert to a regular user.`}
          initialValues={{ selected: (user.roles ?? []) as AdminRole[] }}
          fields={(v, set) => (
            <div className="space-y-2.5">
              {ASSIGNABLE_STAFF_ROLES.map((r) => {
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
          isValid={() => true}
          confirmLabel="Save roles"
          submit={(v) => api.users.assignUserRoles(user.id, v.selected)}
          success={(updated) => ({
            title: "Staff roles updated",
            description:
              updated.roles && updated.roles.length > 0
                ? `${updated.name} now has: ${updated.roles.map((r) => roleTitle[r]).join(", ")}.`
                : `${updated.name} is now a regular user (staff access removed).`,
          })}
          failureTitle="Could not update roles"
        />
      )}
    </PageContent>
  );
}
