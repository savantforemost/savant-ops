"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect } from "react";
import { ChevronDown } from "lucide-react";
import { findNavItem, navigation } from "@/config/navigation";
import { cn } from "@/lib/cn";
import { useUiStore } from "@/stores/ui-store";

export function Sidebar() {
  const collapsed = useUiStore((s) => s.sidebarCollapsed);

  useEffect(() => {
    void useUiStore.persist.rehydrate();
  }, []);

  return (
    <aside
      className={cn(
        "sticky top-0 flex h-dvh shrink-0 flex-col gap-0.5 border-r border-border bg-sidebar px-2 pt-4.5 pb-4 transition-[width] duration-200",
        collapsed ? "w-sidebar-compact" : "w-sidebar",
      )}
    >
      <WorkspaceSwitcher collapsed={collapsed} />
      <Suspense fallback={<NavList activeHref={undefined} collapsed={collapsed} />}>
        <ActiveNavList collapsed={collapsed} />
      </Suspense>
      <div className="mt-auto flex flex-col justify-end px-2.5 pt-3">
        <span className="truncate text-ui font-medium text-fg" title="Nigeria · NGN">
          {collapsed ? "NG" : "Nigeria · NGN"}
        </span>
      </div>
    </aside>
  );
}

function WorkspaceSwitcher({ collapsed }: { collapsed: boolean }) {
  return (
    <button
      type="button"
      className={cn(
        "flex h-11.5 items-center gap-2.5 rounded-control text-left hover:bg-muted",
        collapsed ? "justify-center px-0" : "px-2.5",
      )}
      aria-label="Switch workspace"
    >
      <span className="flex size-7.5 shrink-0 items-center justify-center rounded-mark bg-lav text-stat font-medium text-brand">
        s.
      </span>
      {!collapsed && (
        <>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-title font-medium text-fg">Savant</span>
            <span className="text-micro text-fg-muted">Super admin</span>
          </span>
          <ChevronDown className="size-3.75 text-fg-muted" aria-hidden />
        </>
      )}
    </button>
  );
}

function ActiveNavList({ collapsed }: { collapsed: boolean }) {
  const pathname = usePathname();
  return <NavList activeHref={findNavItem(pathname)?.href} collapsed={collapsed} />;
}

function NavList({ activeHref, collapsed }: { activeHref: string | undefined; collapsed: boolean }) {
  return (
    <nav aria-label="Main" className="flex flex-col gap-0.5">
      {navigation.map((group, i) => (
        <div key={group.label ?? i} className="flex flex-col gap-0.5">
          {group.label &&
            (collapsed ? (
              <div className="mx-2.5 my-2.5 h-px bg-border" aria-hidden />
            ) : (
              <div className="h-7.5 px-2.5 pt-2.5 text-overline font-medium tracking-wide text-fg-muted uppercase">
                {group.label}
              </div>
            ))}
          {group.items.map(({ href, label, icon: Icon }) => {
            const active = href === activeHref;
            return (
              <Link
                key={href}
                href={href}
                title={collapsed ? label : undefined}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-nav-item items-center gap-2.5 rounded-control text-body-sm font-medium transition-colors",
                  collapsed ? "justify-center px-0" : "px-2.5",
                  active ? "bg-nav-active text-brand" : "text-fg hover:bg-muted",
                )}
              >
                <Icon className="size-4.5 shrink-0" strokeWidth={1.75} aria-hidden />
                {!collapsed && <span className="truncate">{label}</span>}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
