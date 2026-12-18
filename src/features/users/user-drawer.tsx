"use client";

import { useState } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Button, ButtonLink } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/card";
import { Drawer, DrawerRows } from "@/components/ui/drawer";
import { ErrorState } from "@/components/ui/error-state";
import { useCan } from "@/components/session/session-provider";
import { accountStatusLabel, identityStatusLabel } from "@/config/statuses";
import { useApi } from "@/hooks/use-api";
import { api } from "@/lib/api";
import { DeleteUserDialog } from "./user-dialogs";

export function UserDrawer({ userId, onClose }: { userId: string | null; onClose: () => void }) {
  return (
    <Drawer open={!!userId} onClose={onClose} title="User details">
      {userId && <UserDrawerBody userId={userId} onClose={onClose} />}
    </Drawer>
  );
}

function UserDrawerBody({ userId, onClose }: { userId: string; onClose: () => void }) {
  const canDelete = useCan("users.manage");
  const [deleting, setDeleting] = useState(false);
  const { data: user, error, refetch } = useApi(() => api.users.getUser(userId), [userId]);

  if (error) return <ErrorState error={error} onRetry={refetch} />;
  if (!user) return <Skeleton className="h-80" />;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex min-w-0 items-center gap-3">
        <Avatar name={user.name} src={user.avatarUrl} size="lg" />
        <div className="min-w-0 flex-1">
          <p className="[overflow-wrap:anywhere] text-h4 font-normal text-fg sm:text-h3">{user.name}</p>
          <p className="mt-1 [overflow-wrap:anywhere] text-ui text-fg-muted">{user.email}</p>
        </div>
      </div>
      <DrawerRows
        rows={[
          ["Account ID", user.id],
          ["Identity status", identityStatusLabel[user.identityStatus]],
          ["Open requests", user.openRequests],
          ["Account status", accountStatusLabel[user.accountStatus]],
        ]}
      />
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        {canDelete && (
          <Button variant="danger" size="lg" className="w-full sm:w-auto" onClick={() => setDeleting(true)}>
            Delete user
          </Button>
        )}
        <ButtonLink href={`/users/${user.id}`} size="lg" className="w-full sm:w-auto" onClick={onClose}>
          Open full record
        </ButtonLink>
      </div>
      <DeleteUserDialog user={user} open={deleting} onClose={() => setDeleting(false)} onDeleted={onClose} />
    </div>
  );
}
