"use client";

import { useState } from "react";
import { Download, Funnel, Plus } from "lucide-react";
import { PageContent, PageHeader } from "@/components/layout/page-header";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { ErrorState } from "@/components/ui/error-state";
import { Pagination } from "@/components/ui/pagination";
import { StatusBadge } from "@/components/ui/status-badge";
import { Tabs, type TabOption } from "@/components/ui/tabs";
import { useApi } from "@/hooks/use-api";
import { api, type User, type UserStatus } from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatDate } from "@/lib/format";

type Tab = "all" | Extract<UserStatus, "verified" | "pending" | "suspended">;

const tabs: TabOption<Tab>[] = [
  { value: "all", label: "All users" },
  { value: "verified", label: "Verified" },
  { value: "pending", label: "Pending" },
  { value: "suspended", label: "Suspended" },
];

const PAGE_SIZE = 25;

const columns = [
  { label: "Name", className: "w-44.5" },
  { label: "Account ID", className: "w-35" },
  { label: "Contact", className: "w-60" },
  { label: "Status", className: "w-34.5" },
  { label: "Location", className: "w-40" },
  { label: "Joined", className: "w-42" },
];

export function UsersView() {
  const [tab, setTab] = useState<Tab>("all");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const { data, error, isLoading, refetch } = useApi(
    () => api.users.listUsers({ status: tab === "all" ? undefined : tab, page, pageSize: PAGE_SIZE }),
    [tab, page],
  );

  const rows = data?.items ?? [];
  const allSelected = rows.length > 0 && rows.every((u) => selected.has(u.id));
  const someSelected = rows.some((u) => selected.has(u.id));

  const changeTab = (next: Tab) => {
    setTab(next);
    setPage(1);
    setSelected(new Set());
  };

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const toggleAll = () => setSelected(allSelected ? new Set() : new Set(rows.map((u) => u.id)));

  return (
    <PageContent>
      <PageHeader title="Users" description="Manage individual accounts, identity status and access." />

      <div className="flex flex-wrap items-center gap-2.5">
        <div className="flex-1">
          <Tabs label="Filter users by status" options={tabs} value={tab} onChange={changeTab} />
        </div>
        {/* Filter, export and create flows are designed but not wired yet. */}
        <Button>
          <Funnel className="size-3.75" aria-hidden />
          Filter
        </Button>
        <Button>
          <Download className="size-3.75" aria-hidden />
          Export
        </Button>
        <Button variant="primary">
          <Plus className="size-3.75" aria-hidden />
          Create user
        </Button>
      </div>

      {error && <ErrorState error={error} onRetry={refetch} />}

      <div className="overflow-x-auto">
        <table className="w-full min-w-225 border-collapse text-left">
          <thead>
            <tr className="h-10 border-b border-border">
              <th className="w-8 pl-2">
                <Checkbox
                  aria-label="Select all users on this page"
                  checked={allSelected}
                  indeterminate={someSelected && !allSelected}
                  onChange={toggleAll}
                  disabled={rows.length === 0}
                />
              </th>
              {columns.map((col) => (
                <th key={col.label} className={cn("px-2.5 text-caption font-medium text-fg-muted", col.className)}>
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody aria-busy={isLoading}>
            {isLoading && !data
              ? Array.from({ length: 6 }, (_, i) => <SkeletonRow key={i} />)
              : rows.map((user) => (
                  <UserRow key={user.id} user={user} selected={selected.has(user.id)} onToggle={() => toggle(user.id)} />
                ))}
            {data && rows.length === 0 && (
              <tr>
                <td colSpan={columns.length + 1} className="py-12 text-center text-body-sm text-fg-muted">
                  No users match this filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
        {data && <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onPageChange={setPage} />}
      </div>
    </PageContent>
  );
}

function UserRow({ user, selected, onToggle }: { user: User; selected: boolean; onToggle: () => void }) {
  return (
    <tr className={cn("h-row border-b border-border text-body-sm text-fg", selected && "bg-surface")}>
      <td className="pl-2">
        <Checkbox aria-label={`Select ${user.name}`} checked={selected} onChange={onToggle} />
      </td>
      <td className="px-2.5">
        <span className="flex items-center gap-2">
          <Avatar name={user.name} src={user.avatarUrl} />
          <span className="truncate">{user.name}</span>
        </span>
      </td>
      <td className="px-2.5">{user.id}</td>
      <td className="px-2.5">{user.contact}</td>
      <td className="px-2.5">
        <StatusBadge status={user.status} />
      </td>
      <td className="px-2.5">{user.location}</td>
      <td className="px-2.5">{formatDate(user.joinedAt)}</td>
    </tr>
  );
}

function SkeletonRow() {
  return (
    <tr className="h-row border-b border-border">
      <td className="pl-2">
        <Skeleton className="size-4" />
      </td>
      {columns.map((col) => (
        <td key={col.label} className="px-2.5">
          <Skeleton className="h-4 w-3/4" />
        </td>
      ))}
    </tr>
  );
}
