"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { ChevronRight, LogOut, PanelLeft, Settings } from "lucide-react";
import { useCurrentAdmin } from "@/components/session/session-provider";
import { GlobalSearch } from "./global-search";
import { NotificationsBell } from "./notifications-bell";
import { MarketSwitcher } from "./market-switcher";
import { findNavItem } from "@/config/navigation";
import { ENV_API_URLS, USE_MOCKS, type ApiEnv } from "@/lib/api/config";
import { cn } from "@/lib/cn";
import { useSessionStore } from "@/stores/session-store";
import { useUiStore } from "@/stores/ui-store";

export function Topbar() {
  const toggleSidebar = useUiStore((s) => s.toggleSidebar);
  const collapsed = useUiStore((s) => s.sidebarCollapsed);
  const admin = useCurrentAdmin();
  const apiEnv = useSessionStore((s) => s.apiEnv);
  const setApiEnv = useSessionStore((s) => s.setApiEnv);
  const signOut = useSessionStore((s) => s.signOut);
  const toggleLabel = collapsed ? "Expand sidebar" : "Collapse sidebar";

  const envs: { value: ApiEnv; label: string }[] = [
    { value: "staging", label: "Staging" },
    { value: "production", label: "Prod" },
  ];

  return (
    <header className="flex h-topbar shrink-0 items-center justify-between gap-4 px-7">
      <div className="flex h-control min-w-0 items-center gap-2">
        <span className="group relative">
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label={toggleLabel}
            className="flex size-7.5 items-center justify-center rounded-card text-fg-muted hover:bg-muted hover:text-fg"
          >
            <PanelLeft className="size-4.5" strokeWidth={1.75} aria-hidden />
          </button>
          <span
            role="tooltip"
            className="pointer-events-none absolute top-full left-0 z-30 mt-1.5 hidden rounded-card bg-tooltip px-2.5 py-2 text-caption whitespace-nowrap text-white group-focus-within:block group-hover:block"
          >
            {toggleLabel}
          </span>
        </span>
        <Suspense fallback={<Breadcrumb pathname={null} />}>
          <ActiveBreadcrumb />
        </Suspense>
      </div>

      <Suspense fallback={<div className="h-control w-full max-w-82.5" />}>
        <GlobalSearch placeholder={admin?.roles.length === 1 && admin.role === "support_agent" ? "Search users, jobs, professionals…" : "Search users, jobs, professionals…"} />
      </Suspense>

      <div className="flex h-control items-center gap-2.5">
        {!USE_MOCKS && admin && <MarketSwitcher />}
        {!USE_MOCKS && (
          <div
            role="group"
            aria-label="Backend environment"
            className="flex items-center rounded-pill bg-muted p-0.5"
          >
            {envs.map((item) => {
              const active = apiEnv === item.value;
              const disabled = !ENV_API_URLS[item.value];
              return (
                <button
                  key={item.value}
                  type="button"
                  disabled={disabled}
                  onClick={() => setApiEnv(item.value)}
                  className={cn(
                    "rounded-pill px-2.5 py-1 text-caption font-medium transition-colors",
                    active && item.value === "production" && "bg-danger text-white",
                    active && item.value === "staging" && "bg-surface text-fg shadow-xs",
                    !active && "text-fg-muted hover:text-fg",
                    disabled && "cursor-not-allowed opacity-40",
                  )}
                  title={ENV_API_URLS[item.value] || "Not configured"}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        )}
        <NotificationsBell />
        <Link
          href="/settings"
          aria-label="Settings"
          className="flex size-7.5 items-center justify-center rounded-card text-fg-muted hover:bg-muted hover:text-fg"
        >
          <Settings className="size-4.5" strokeWidth={1.75} aria-hidden />
        </Link>
        {!USE_MOCKS && admin && (
          <button
            type="button"
            onClick={signOut}
            aria-label="Sign out"
            title="Sign out"
            className="flex size-7.5 items-center justify-center rounded-card text-fg-muted hover:bg-muted hover:text-fg"
          >
            <LogOut className="size-4" strokeWidth={1.75} aria-hidden />
          </button>
        )}
        <span
          className="flex size-7 items-center justify-center rounded-pill bg-lav text-ui font-medium text-brand"
          aria-label={admin ? `Signed in as ${admin.name}` : undefined}
          title={admin?.name}
        >
          {admin?.name.charAt(0) ?? ""}
        </span>
      </div>
    </header>
  );
}

function ActiveBreadcrumb() {
  return <Breadcrumb pathname={usePathname()} />;
}

function Breadcrumb({ pathname }: { pathname: string | null }) {
  const section = findNavItem(pathname);
  const detail = useUiStore((s) => s.detailCrumb);
  const isDetail = !!section && !!detail && pathname !== section.href;

  return (
    <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-ui">
      <span className="text-fg-muted">Admin</span>
      {section && (
        <>
          <ChevronRight className="size-3 shrink-0 text-fg-muted" aria-hidden />
          {isDetail ? (
            <Link href={section.href} className="truncate text-fg-muted hover:text-fg">
              {section.label}
            </Link>
          ) : (
            <span className="truncate font-medium text-fg" aria-current="page">
              {section.label}
            </span>
          )}
        </>
      )}
      {isDetail && (
        <>
          <ChevronRight className="size-3 shrink-0 text-fg-muted" aria-hidden />
          <span className="truncate font-medium text-fg" aria-current="page">
            {detail}
          </span>
        </>
      )}
    </nav>
  );
}
