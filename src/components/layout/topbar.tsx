"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { ChevronRight, PanelLeft, Search, Settings } from "lucide-react";
import { findNavItem } from "@/config/navigation";
import { useUiStore } from "@/stores/ui-store";

export function Topbar() {
  const toggleSidebar = useUiStore((s) => s.toggleSidebar);
  const collapsed = useUiStore((s) => s.sidebarCollapsed);

  return (
    <header className="flex h-topbar shrink-0 items-center justify-between gap-6 px-7">
      <div className="flex h-control min-w-0 items-center gap-2">
        <button
          type="button"
          onClick={toggleSidebar}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="flex size-7.5 items-center justify-center rounded-card text-fg-muted hover:bg-muted hover:text-fg"
        >
          <PanelLeft className="size-4.5" strokeWidth={1.75} aria-hidden />
        </button>
        <Suspense fallback={<Breadcrumb current={undefined} />}>
          <ActiveBreadcrumb />
        </Suspense>
      </div>

      <label className="flex h-control w-full max-w-82.5 items-center gap-2 text-fg-muted">
        <Search className="size-4 shrink-0 text-brand" strokeWidth={2} aria-hidden />
        <span className="sr-only">Search</span>
        <input
          type="search"
          placeholder="Search users, jobs, professionals…"
          className="w-full bg-transparent text-body-sm text-fg outline-none placeholder:text-fg-muted"
        />
      </label>

      <div className="flex h-control items-center gap-2.5">
        <Link
          href="/settings"
          aria-label="Settings"
          className="flex size-7.5 items-center justify-center rounded-card text-fg-muted hover:bg-muted hover:text-fg"
        >
          <Settings className="size-4.5" strokeWidth={1.75} aria-hidden />
        </Link>
        <span
          className="flex size-7 items-center justify-center rounded-pill bg-lav text-ui font-medium text-brand"
          aria-label="Signed in as Admin"
        >
          A
        </span>
      </div>
    </header>
  );
}

function ActiveBreadcrumb() {
  const pathname = usePathname();
  return <Breadcrumb current={findNavItem(pathname)?.label} />;
}

function Breadcrumb({ current }: { current: string | undefined }) {
  return (
    <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-ui">
      <span className="text-fg-muted">Admin</span>
      {current && (
        <>
          <ChevronRight className="size-3 text-fg-muted" aria-hidden />
          <span className="truncate font-medium text-fg" aria-current="page">
            {current}
          </span>
        </>
      )}
    </nav>
  );
}
