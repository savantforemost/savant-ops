"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { ChevronRight, LogOut, Menu, PanelLeft, Search, Settings } from "lucide-react";
import { useCurrentAdmin } from "@/components/session/session-provider";
import { CloseButton } from "@/components/ui/button";
import { BackendEnvSwitch } from "./env-switcher";
import { GlobalSearch } from "./global-search";
import { NotificationsBell } from "./notifications-bell";
import { MarketSwitcher } from "./market-switcher";
import { findNavItem } from "@/config/navigation";
import { USE_MOCKS } from "@/lib/api/config";
import { useSessionStore } from "@/stores/session-store";
import { useUiStore } from "@/stores/ui-store";

export function Topbar() {
  const toggleSidebar = useUiStore((s) => s.toggleSidebar);
  const collapsed = useUiStore((s) => s.sidebarCollapsed);
  const mobileNavOpen = useUiStore((s) => s.mobileNavOpen);
  const setMobileNavOpen = useUiStore((s) => s.setMobileNavOpen);
  const admin = useCurrentAdmin();
  const apiEnv = useSessionStore((s) => s.apiEnv);
  const signOut = useSessionStore((s) => s.signOut);
  const [searchOpen, setSearchOpen] = useState(false);
  const toggleLabel = collapsed ? "Expand sidebar" : "Collapse sidebar";
  const searchPlaceholder = "Search users, jobs, professionals…";

  useEffect(() => {
    if (!searchOpen) return;
    const mq = window.matchMedia("(min-width: 768px)");
    const onChange = () => {
      if (mq.matches) setSearchOpen(false);
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [searchOpen]);

  return (
    <header className="sticky top-0 z-20 flex h-topbar shrink-0 items-center justify-between gap-2 border-b border-border bg-canvas px-3 sm:gap-3 sm:px-5 lg:relative lg:border-b-0 lg:bg-transparent lg:gap-4 xl:px-7">
      <div className="flex h-control min-w-0 flex-1 items-center gap-1.5 sm:gap-2 lg:flex-initial lg:max-w-44 xl:max-w-72 2xl:max-w-none">
        <button
          type="button"
          onClick={() => setMobileNavOpen(true)}
          aria-label="Open navigation menu"
          aria-expanded={mobileNavOpen}
          className="flex size-9 shrink-0 items-center justify-center rounded-card text-fg-muted hover:bg-muted hover:text-fg lg:hidden"
        >
          <Menu className="size-4.5" strokeWidth={1.75} aria-hidden />
        </button>

        <span className="group relative hidden lg:inline-flex">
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

      <div className="hidden min-w-0 flex-1 justify-center md:flex">
        <Suspense fallback={<div className="h-control w-full max-w-82.5" />}>
          <GlobalSearch placeholder={searchPlaceholder} className="max-w-64 lg:max-w-60 xl:max-w-82.5" />
        </Suspense>
      </div>

      <div className="flex h-control shrink-0 items-center gap-1 sm:gap-1.5 xl:gap-2.5">
        {!USE_MOCKS && apiEnv === "production" && (
          <span className="shrink-0 rounded-pill bg-danger px-2 py-0.5 text-overline font-medium text-white lg:hidden">
            Prod
          </span>
        )}
        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          aria-label="Open search"
          className="flex size-9 shrink-0 items-center justify-center rounded-card text-fg-muted hover:bg-muted hover:text-fg md:hidden"
        >
          <Search className="size-4.5" strokeWidth={1.75} aria-hidden />
        </button>
        {!USE_MOCKS && admin && (
          <div className="hidden lg:block">
            <MarketSwitcher compact />
          </div>
        )}
        {!USE_MOCKS && (
          <div className="hidden lg:block">
            <BackendEnvSwitch />
          </div>
        )}
        <NotificationsBell />
        <Link
          href="/settings"
          aria-label="Settings"
          className="hidden size-9 shrink-0 items-center justify-center rounded-card text-fg-muted hover:bg-muted hover:text-fg sm:flex sm:size-7.5"
        >
          <Settings className="size-4.5" strokeWidth={1.75} aria-hidden />
        </Link>
        {!USE_MOCKS && admin && (
          <button
            type="button"
            onClick={() => signOut()}
            aria-label="Sign out"
            title="Sign out"
            className="hidden size-9 shrink-0 items-center justify-center rounded-card text-fg-muted hover:bg-muted hover:text-fg sm:flex sm:size-7.5"
          >
            <LogOut className="size-4" strokeWidth={1.75} aria-hidden />
          </button>
        )}
        <span
          className="flex size-7 shrink-0 items-center justify-center rounded-pill bg-lav text-ui font-medium text-brand"
          aria-label={admin ? `Signed in as ${admin.name}` : undefined}
          title={admin?.name}
        >
          {admin?.name.charAt(0) ?? ""}
        </span>
      </div>

      {searchOpen && (
        <div className="absolute inset-0 z-30 flex items-center gap-2 bg-canvas px-3 sm:px-5 md:hidden">
          <Suspense fallback={<div className="h-control flex-1" />}>
            <GlobalSearch
              placeholder={searchPlaceholder}
              autoFocus
              className="max-w-none"
              onDismiss={() => setSearchOpen(false)}
            />
          </Suspense>
          <CloseButton onClick={() => setSearchOpen(false)} label="Close search" />
        </div>
      )}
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
    <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-ui sm:gap-2">
      <span className={section ? "hidden shrink-0 text-fg-muted sm:inline" : "truncate font-medium text-fg"}>
        Admin
      </span>
      {section && (
        <>
          <ChevronRight className="hidden size-3 shrink-0 text-fg-muted sm:block" aria-hidden />
          {isDetail ? (
            <Link href={section.href} className="hidden truncate text-fg-muted hover:text-fg sm:inline">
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
          <ChevronRight className="hidden size-3 shrink-0 text-fg-muted sm:block" aria-hidden />
          <span className="truncate font-medium text-fg" aria-current="page">
            {detail}
          </span>
        </>
      )}
    </nav>
  );
}
