"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useState } from "react";
import { PageContent } from "@/components/layout/page-header";
import { BackButton, CardGrid, PersonHeader, ReadOnlyBanner, RecordStatus, useDetailCrumb } from "@/components/record/record";
import { useCan, useCurrentAdmin } from "@/components/session/session-provider";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { KeyValueCard } from "@/components/ui/key-value-card";
import { accountStatusLabel, identityStatusLabel } from "@/config/statuses";
import { useApi } from "@/hooks/use-api";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { DeleteUserDialog, RestoreUserDialog, SuspendUserDialog } from "./user-dialogs";

type Dialog = "suspend" | "restore" | "delete" | null;

export function UserRecord({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const viewer = useCurrentAdmin()?.role === "support_agent";
  const canSuspend = useCan("accounts.suspend");
  const canDelete = useCan("users.manage");
  const [dialog, setDialog] = useState<Dialog>(null);
  const { data: user, error, refetch } = useApi(() => api.users.getUser(id), [id]);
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
          (canSuspend || canDelete) && (
            <>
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
              ["Linked devices", "Restricted"],
              ["Consent records", "Restricted"],
            ]}
          />
        </CardGrid>
      )}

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
    </PageContent>
  );
}
