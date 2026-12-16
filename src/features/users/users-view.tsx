"use client";

import { useState } from "react";
import { Download, Plus, X } from "lucide-react";
import { ListScreen } from "@/components/list/list-screen";
import { ReadOnlyBanner } from "@/components/record/record";
import { useCan, useCurrentAdmin } from "@/components/session/session-provider";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Column } from "@/components/ui/data-table";
import { identityStatusLabel, optionsOf, userStatus } from "@/config/statuses";
import { api, type User } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { CreateUserDialog } from "./user-dialogs";
import { UserDrawer } from "./user-drawer";

const columns: Column<User>[] = [
  {
    key: "name",
    header: "Name",
    width: "w-44.5",
    cell: (u) => (
      <span className="flex items-center gap-2">
        <Avatar name={u.name} src={u.avatarUrl} />
        <span className="truncate">{u.name}</span>
      </span>
    ),
  },
  { key: "id", header: "Account ID", width: "w-35", cell: (u) => u.id },
  { key: "contact", header: "Contact", width: "w-60", cell: (u) => u.contact },
  { key: "status", header: "Status", width: "w-34.5", cell: (u) => <Badge {...userStatus[u.status]} /> },
  { key: "location", header: "Location", width: "w-40", cell: (u) => u.location ?? "—" },
  { key: "joined", header: "Joined", width: "w-42", cell: (u) => formatDate(u.joinedAt) },
];

const tabs = [
  { value: "all", label: "All users" },
  { value: "verified", label: "Verified", params: { status: ["verified"] } },
  { value: "pending", label: "Pending", params: { status: ["pending"] } },
  { value: "suspended", label: "Suspended", params: { status: ["suspended"] } },
];

const filters = [
  { key: "status", label: "Status", options: optionsOf(userStatus) },
  { key: "identityStatus", label: "Identity status", options: optionsOf(identityStatusLabel) },
  { key: "location", label: "Location", options: ["Abuja", "Enugu", "Kano", "Lagos"].map((l) => ({ value: l, label: l })) },
];

export function UsersView() {
  const viewer = useCurrentAdmin()?.role === "support_agent";
  const canCreate = useCan("users.manage");
  const [creating, setCreating] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <>
      <ListScreen
        title="Users"
        description={viewer ? "View assigned customer accounts and identity status." : "Manage individual accounts, identity status and access."}
        entity="users"
        tabs={tabs}
        filters={filters}
        fetch={api.users.listUsers}
        columns={columns}
        rowId={(u) => u.id}
        rowLabel={(u) => u.name}
        onRowClick={(u) => setOpenId(u.id)}
        readOnly={viewer}
        banner={viewer ? <ReadOnlyBanner /> : undefined}
        actions={
          canCreate && (
            <Button variant="primary" onClick={() => setCreating(true)}>
              <Plus className="size-3.75" aria-hidden />
              Create user
            </Button>
          )
        }
        selectionBar={(selected, clear) => (
          <div className="sticky bottom-4 z-10 flex h-12.5 items-center gap-5 rounded-control bg-selection-bar px-4 text-body-sm text-white">
            <span className="font-medium">{selected.size} selected</span>
            <button type="button" disabled title="Export is not available yet" className="flex items-center gap-2 opacity-50">
              <Download className="size-4" aria-hidden />
              Export selection
            </button>
            <button type="button" onClick={clear} className="flex items-center gap-2 hover:opacity-80">
              <X className="size-4" aria-hidden />
              Clear selection
            </button>
          </div>
        )}
      />
      <CreateUserDialog open={creating} onClose={() => setCreating(false)} />
      <UserDrawer userId={openId} onClose={() => setOpenId(null)} />
    </>
  );
}
