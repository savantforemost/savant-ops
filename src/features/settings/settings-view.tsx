"use client";

import { useState, type ReactNode } from "react";
import { EllipsisVertical, Plus } from "lucide-react";
import { PageContent, PageHeader } from "@/components/layout/page-header";
import { useCan, useCurrentAdmin } from "@/components/session/session-provider";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/card";
import { DataTable, type Column } from "@/components/ui/data-table";
import { Drawer, DrawerRows } from "@/components/ui/drawer";
import { ErrorState } from "@/components/ui/error-state";
import { Tabs } from "@/components/ui/tabs";
import { useApi } from "@/hooks/use-api";
import { api, type AdminSession, type Administrator } from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatLastActive } from "@/lib/format";
import { permissionRows, roleLabel, roles, roleTitle } from "@/lib/permissions";
import { ChangeRoleDialog, InviteAdminDialog, RemoveAdminDialog } from "./admin-dialogs";
import { PricingSettings } from "./pricing-settings";

type Tab = "general" | "pricing" | "team" | "sessions";

export function SettingsView() {
  const canPricing = useCan("pricing.manage");
  const canTeam = useCan("admins.manage");
  const [tab, setTab] = useState<Tab>("general");

  const options: { value: Tab; label: string }[] = [
    { value: "general", label: "General" },
    ...(canPricing ? [{ value: "pricing" as const, label: "Pricing & limits" }] : []),
    ...(canTeam ? [{ value: "team" as const, label: "Team" }] : []),
    { value: "sessions", label: "Sessions" },
  ];

  const activeTab = options.some((o) => o.value === tab) ? tab : "general";

  return (
    <PageContent>
      <PageHeader title="Settings" description="Manage workspace preferences and administrative access." />
      <div className="-mt-1 border-b border-border sm:-mt-2.5 sm:pb-6.5">
        <Tabs label="Settings sections" value={activeTab} onChange={setTab} options={options} />
      </div>
      {activeTab === "general" && <General />}
      {activeTab === "pricing" && canPricing && <PricingSettings />}
      {activeTab === "team" && canTeam && <Team />}
      {activeTab === "sessions" && <Sessions />}
    </PageContent>
  );
}

function General() {
  const admin = useCurrentAdmin();
  const { data, error, refetch } = useApi(() => api.settings.getWorkspace());
  if (error) return <ErrorState error={error} onRetry={refetch} />;
  if (!data) return <Skeleton className="h-96" />;

  const rows: [string, string, string][] = [
    ["Workspace", "Market and operating environment", `${data.market} · ${data.currency}`],
    ["Administrator access", "Current signed-in administrative role", admin ? roleLabel[admin.role] : "—"],
    ["Commission policy", "Independent / Savant Certified", `${data.commission.independent}% / ${data.commission.certified}%`],
    ["Release capabilities", "Finance, trust workflows and support tooling", data.releaseCapabilitiesEnabled ? "Enabled" : "Not enabled"],
    ["Privacy", "Restrict sensitive customer information", data.privacy],
  ];

  return (
    <dl className="-mt-2 sm:-mt-5">
      {rows.map(([title, description, value]) => (
        <div
          key={title}
          className="flex flex-col gap-1.5 border-b border-border py-4 sm:min-h-26 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:py-5"
        >
          <dt className="min-w-0">
            <p className="text-title font-medium text-fg">{title}</p>
            <p className="mt-1 text-body-sm text-fg-muted sm:mt-1.5">{description}</p>
          </dt>
          <dd className="shrink-0 text-body-sm font-medium text-fg sm:text-right sm:font-normal sm:text-fg-muted">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Team() {
  const me = useCurrentAdmin();
  const canManage = useCan("admins.manage");
  const [inviting, setInviting] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const { data, error, isLoading, refetch } = useApi(() => api.settings.listAdministrators());

  const columns: Column<Administrator>[] = [
    {
      key: "member",
      header: "Member",
      width: "w-60",
      cell: (a) => (
        <span className="flex min-w-0 items-center gap-2.5">
          <span className="flex size-6.5 shrink-0 items-center justify-center rounded-pill bg-avatar text-overline font-medium text-brand" aria-hidden>
            {a.name.charAt(0)}
          </span>
          <span className="truncate">{a.name}</span>
        </span>
      ),
    },
    { key: "role", header: "Role", width: "w-52.5", cell: (a) => roleLabel[a.role] },
    { key: "email", header: "Account", width: "w-65", cell: (a) => a.email },
    {
      key: "active",
      header: "Last active",
      width: "w-52.5",
      cell: (a) => (a.status === "invited" ? "Invitation pending" : formatLastActive(a.lastActiveAt)),
    },
    {
      key: "2fa",
      header: "2FA",
      width: "w-25",
      cell: (a) => <span className={cn(a.twoFactorEnabled && "text-success")}>{a.twoFactorEnabled ? "Enabled" : "Not set"}</span>,
    },
    {
      key: "actions",
      header: "",
      width: "w-12",
      cell: (a) =>
        a.id === me?.id ? (
          <span className="text-fg-muted" aria-label="This is you">
            —
          </span>
        ) : canManage && a.status === "active" ? (
          <button
            type="button"
            aria-label={`Manage ${a.name}`}
            onClick={(e) => {
              e.stopPropagation();
              setOpenId(a.id);
            }}
            className="flex size-7 items-center justify-center rounded-card bg-muted text-fg hover:bg-border"
          >
            <EllipsisVertical className="size-4" aria-hidden />
          </button>
        ) : null,
    },
  ];

  const open = data?.find((a) => a.id === openId) ?? null;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 sm:-mt-1">
        <h2 className="text-h4 font-normal text-fg">Administrators</h2>
        {canManage && (
          <Button variant="primary" onClick={() => setInviting(true)}>
            <Plus className="size-3.75" aria-hidden />
            Create admin
          </Button>
        )}
      </div>
      {error && <ErrorState error={error} onRetry={refetch} />}
      <DataTable
        columns={columns}
        rows={data}
        isLoading={isLoading}
        rowId={(a) => a.id}
        rowLabel={(a) => a.name}
        onRowClick={(a) => setOpenId(a.id)}
        minWidth="min-w-200"
      />
      <RolesMatrix />
      <InviteAdminDialog open={inviting} onClose={() => setInviting(false)} />
      <AdminDrawer admin={open} isSelf={open?.id === me?.id} canManage={canManage} onClose={() => setOpenId(null)} />
    </>
  );
}

function AdminDrawer({
  admin,
  isSelf,
  canManage,
  onClose,
}: {
  admin: Administrator | null;
  isSelf: boolean;
  canManage: boolean;
  onClose: () => void;
}) {
  const [dialog, setDialog] = useState<"role" | "remove" | null>(null);
  return (
    <Drawer open={!!admin} onClose={onClose} title="Administrator details">
      {admin && (
        <div className="flex flex-col gap-6">
          <div className="flex min-w-0 items-center gap-3">
            <Avatar name={admin.name} size="lg" />
            <div className="min-w-0 flex-1">
              <p className="[overflow-wrap:anywhere] text-h4 font-normal text-fg sm:text-h3">{admin.name}</p>
              <p className="mt-1 [overflow-wrap:anywhere] text-ui text-fg-muted">{admin.email}</p>
            </div>
          </div>
          <DrawerRows
            rows={[
              ["Role", roleTitle[admin.role]],
              ["Status", admin.status === "invited" ? "Invitation pending" : "Active"],
              ["Last active", formatLastActive(admin.lastActiveAt)],
              ["Two-factor authentication", admin.twoFactorEnabled ? "Enabled" : "Not set"],
            ]}
          />
          {canManage && !isSelf && admin.role !== "super_admin" && (
            <div className="flex flex-col gap-2.5 sm:items-start sm:gap-5">
              <Button size="lg" className="w-full sm:w-auto" onClick={() => setDialog("role")}>
                Change role
              </Button>
              <Button size="lg" variant="danger" className="w-full sm:w-auto" onClick={() => setDialog("remove")}>
                Remove administrator
              </Button>
            </div>
          )}
          <ChangeRoleDialog admin={admin} open={dialog === "role"} onClose={() => setDialog(null)} />
          <RemoveAdminDialog admin={admin} open={dialog === "remove"} onClose={() => setDialog(null)} onRemoved={onClose} />
        </div>
      )}
    </Drawer>
  );
}

function RolesMatrix() {
  const cell: Record<string, ReactNode> = {
    allowed: <span className="text-success">Allowed</span>,
    denied: <span className="text-fg-muted">—</span>,
    requires_permission: "Permission required",
  };
  return (
    <section className="mt-6 flex flex-col gap-2">
      <h2 className="text-h4 font-normal text-fg">Roles &amp; permissions</h2>
      <p className="text-ui text-fg-muted">Access is granted by role and enforced for each administrative operation.</p>
      <div className="mt-2 overflow-x-auto overscroll-x-contain">
        <table className="w-full min-w-185 border-collapse text-left text-ui">
          <thead>
            <tr className="h-10 bg-panel">
              <th scope="col" className="sticky left-0 z-10 min-w-44 border-r border-border bg-panel px-2.5 font-medium text-fg lg:border-r-0">
                Permission
              </th>
              {roles.map((r) => (
                <th key={r} scope="col" className="w-40 px-2.5 font-medium whitespace-nowrap text-fg">
                  {r === "super_admin" ? "Super Admin" : roleTitle[r]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {permissionRows.map((row) => (
              <tr key={row.permission} className="h-12 border-b border-border/60 last:border-b-0">
                <th scope="row" className="sticky left-0 border-r border-border bg-canvas px-2.5 font-normal text-fg lg:border-r-0">
                  {row.label}
                </th>
                {roles.map((r) => (
                  <td key={r} className="px-2.5 whitespace-nowrap">
                    {cell[row.access[r]]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Sessions() {
  const { data, error, isLoading, refetch } = useApi(() => api.settings.listSessions());
  const columns: Column<AdminSession>[] = [
    { key: "device", header: "Device", width: "w-67.5", cell: (s) => s.device },
    { key: "location", header: "Location", width: "w-57.5", cell: (s) => s.location },
    { key: "active", header: "Last active", width: "w-67.5", cell: (s) => formatLastActive(s.lastActiveAt) },
    {
      key: "status",
      header: "Status",
      cell: (s) => (s.current ? <span className="text-brand">Current session</span> : "Active"),
    },
  ];
  return (
    <>
      <div className="flex flex-col gap-2 sm:-mt-2 sm:gap-4">
        <h2 className="text-h4 font-normal text-fg">Active sessions</h2>
        <p className="text-body-sm text-fg-muted">Review signed-in devices. End an unrecognised session when the feature is available.</p>
      </div>
      {error && <ErrorState error={error} onRetry={refetch} />}
      <DataTable columns={columns} rows={data} isLoading={isLoading} rowId={(s) => s.id} rowLabel={(s) => s.device} minWidth="min-w-175" />
    </>
  );
}
