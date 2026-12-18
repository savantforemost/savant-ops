"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { Check, ChevronDown, LogOut } from "lucide-react";
import { useCurrentAdmin } from "@/components/session/session-provider";
import { CloseButton } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { findNavItem, navigation } from "@/config/navigation";
import { USE_MOCKS, type AdminRole } from "@/lib/api";
import { cn } from "@/lib/cn";
import { roleLabel, roles, roleTitle, showInNav } from "@/lib/permissions";
import { useSessionStore } from "@/stores/session-store";
import { useUiStore } from "@/stores/ui-store";
import { BackendEnvSwitch } from "./env-switcher";
import { MarketSwitcher } from "./market-switcher";

export function Sidebar() {
  const collapsed = useUiStore((s) => s.sidebarCollapsed);
  const mobileNavOpen = useUiStore((s) => s.mobileNavOpen);
  const setMobileNavOpen = useUiStore((s) => s.setMobileNavOpen);
  const signOut = useSessionStore((s) => s.signOut);
  const admin = useCurrentAdmin();
  const role = admin?.role;
  const userRoles = admin?.roles;
  const closeMobile = useCallback(() => setMobileNavOpen(false), [setMobileNavOpen]);

  useEffect(() => {
    void useUiStore.persist.rehydrate();
  }, []);

  useEffect(() => {
    if (!mobileNavOpen) return;
    const mq = window.matchMedia("(min-width: 1024px)");
    const onChange = () => {
      if (mq.matches) setMobileNavOpen(false);
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [mobileNavOpen, setMobileNavOpen]);

  return (
    <>
      <aside
        className={cn(
          "sticky top-0 hidden h-dvh shrink-0 flex-col gap-0.5 border-r border-border bg-sidebar px-2 pt-4.5 pb-4 transition-[width] duration-200 lg:flex",
          collapsed ? "w-sidebar-compact" : "w-sidebar",
        )}
      >
        <WorkspaceMenu collapsed={collapsed} role={role} userRoles={userRoles} />
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <Suspense fallback={<NavList activeHref={undefined} collapsed={collapsed} userRoles={userRoles} />}>
            <ActiveNavList collapsed={collapsed} userRoles={userRoles} />
          </Suspense>
        </div>
        {!collapsed && (
          <div className="mt-auto flex flex-col justify-end px-2.5 pt-3">
            <MarketsFooter />
          </div>
        )}
      </aside>

      <Modal open={mobileNavOpen} onClose={closeMobile} label="Navigation menu" placement="left">
        <aside className="flex h-full flex-col gap-0.5 border-r border-border bg-sidebar px-2.5 pt-3.5 pb-4">
          <div className="flex items-center gap-1.5">
            <div className="min-w-0 flex-1">
              <WorkspaceMenu collapsed={false} role={role} userRoles={userRoles} onNavigate={closeMobile} />
            </div>
            <CloseButton onClick={closeMobile} label="Close navigation menu" />
          </div>

          {!USE_MOCKS && admin && (
            <div className="my-2 flex flex-col gap-2 border-y border-border px-1 py-2.5">
              <BackendEnvSwitch fullWidth />
              <MarketSwitcher fullWidth align="left" />
            </div>
          )}

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            <Suspense fallback={<NavList activeHref={undefined} collapsed={false} userRoles={userRoles} onNavigate={closeMobile} />}>
              <ActiveNavList collapsed={false} userRoles={userRoles} onNavigate={closeMobile} />
            </Suspense>
          </div>

          <div className="mt-auto flex flex-col gap-2 border-t border-border px-1 pt-3">
            {!USE_MOCKS && admin && (
              <button
                type="button"
                onClick={() => {
                  closeMobile();
                  signOut();
                }}
                className="flex h-9 w-full items-center gap-2 rounded-control px-2 text-left text-body-sm font-medium text-fg-muted hover:bg-muted hover:text-fg"
              >
                <LogOut className="size-4 shrink-0" strokeWidth={1.75} aria-hidden />
                Sign out
              </button>
            )}
            <div className="px-1.5">
              <MarketsFooter />
            </div>
          </div>
        </aside>
      </Modal>
    </>
  );
}

function MarketsFooter() {
  const [label, setLabel] = useState("Multi-market");
  useEffect(() => {
    let cancelled = false;
    import("@/lib/api").then(({ api }) =>
      api.settings
        .listPricingSettings()
        .then((rows) => {
          if (cancelled || rows.length === 0) return;
          if (rows.length === 1) {
            setLabel(`${rows[0].country} · ${rows[0].currency}`);
          } else {
            setLabel(`${rows.length} markets (${rows.map((r) => r.country).join(", ")})`);
          }
        })
        .catch(() => {}),
    );
    return () => {
      cancelled = true;
    };
  }, []);
  return <span className="truncate text-caption font-medium text-fg-muted">{label}</span>;
}

function WorkspaceMenu({
  collapsed,
  role,
  userRoles,
  onNavigate,
}: {
  collapsed: boolean;
  role: AdminRole | undefined;
  userRoles: AdminRole[] | undefined;
  onNavigate?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const setMockRole = useSessionStore((s) => s.setMockRole);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const item = "flex h-9 w-full items-center rounded-card bg-panel px-2 text-left text-ui text-fg hover:bg-muted";

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Workspace menu"
        className={cn(
          "flex h-11.5 w-full items-center gap-2.5 rounded-control text-left hover:bg-muted",
          collapsed ? "justify-center px-0" : "px-2.5",
        )}
      >
        <span className="flex size-7.5 shrink-0 items-center justify-center rounded-mark bg-lav text-stat font-medium text-brand">
          s.
        </span>
        {!collapsed && (
          <>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-title font-medium text-fg">Savant</span>
              <span className="truncate text-micro text-fg-muted">{role ? roleTitle[role] : " "}</span>
            </span>
            <ChevronDown className="size-3.75 shrink-0 text-fg-muted" aria-hidden />
          </>
        )}
      </button>

      {open && (
        <div role="menu" className="absolute top-full left-0 z-20 mt-1 flex max-h-[calc(100dvh-5rem)] w-62 max-w-[calc(100vw-2rem)] flex-col gap-2 overflow-y-auto overscroll-contain rounded-popover bg-white p-3 shadow-menu">
          <div className="border-b border-border px-1.5 pt-1 pb-3">
            <p className="text-body-sm font-medium text-fg">Savant administration</p>
            <p className="mt-1 text-overline tracking-wide text-fg-muted">{role ? roleLabel[role] : ""}</p>
          </div>
          {showInNav(userRoles, "/settings") && (
            <Link
              role="menuitem"
              href="/settings"
              className={item}
              onClick={() => {
                setOpen(false);
                onNavigate?.();
              }}
            >
              Settings
            </Link>
          )}
          {showInNav(userRoles, "/audit-log") && (
            <Link
              role="menuitem"
              href="/audit-log"
              className={item}
              onClick={() => {
                setOpen(false);
                onNavigate?.();
              }}
            >
              Audit log
            </Link>
          )}
          {USE_MOCKS && (
            <div className="border-t border-border pt-2.5">
              <p className="px-1.5 pb-1.5 text-overline tracking-wide text-fg-muted uppercase">Preview as (mock data)</p>
              {roles.map((r) => (
                <button
                  key={r}
                  type="button"
                  role="menuitemradio"
                  aria-checked={r === role}
                  onClick={() => {
                    setMockRole(r);
                    setOpen(false);
                  }}
                  className="flex h-8 w-full items-center justify-between rounded-card px-2 text-left text-ui text-fg hover:bg-panel"
                >
                  {roleTitle[r]}
                  {r === role && <Check className="size-3.5 text-brand" aria-hidden />}
                </button>
              ))}
            </div>
          )}
          <button type="button" role="menuitem" className={item} onClick={() => setOpen(false)}>
            Close menu
          </button>
        </div>
      )}
    </div>
  );
}

function ActiveNavList({
  collapsed,
  userRoles,
  onNavigate,
}: {
  collapsed: boolean;
  userRoles: AdminRole[] | undefined;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const prevPath = useRef(pathname);
  useEffect(() => {
    if (pathname !== prevPath.current) {
      prevPath.current = pathname;
      onNavigate?.();
    }
  }, [pathname, onNavigate]);
  return <NavList activeHref={findNavItem(pathname)?.href} collapsed={collapsed} userRoles={userRoles} onNavigate={onNavigate} />;
}

function NavList({
  activeHref,
  collapsed,
  userRoles,
  onNavigate,
}: {
  activeHref: string | undefined;
  collapsed: boolean;
  userRoles: AdminRole[] | undefined;
  onNavigate?: () => void;
}) {
  // Nothing is listed until the session (and so the roles) are known.
  const groups = navigation
    .map((g) => ({ ...g, items: g.items.filter((i) => showInNav(userRoles, i.href)) }))
    .filter((g) => g.items.length > 0);

  return (
    <nav aria-label="Main" className="flex flex-col gap-0.5">
      {groups.map((group, i) => (
        <div key={group.label ?? i} className="flex flex-col gap-0.5">
          {group.label &&
            groups.length > 1 &&
            (collapsed ? (
              <div className="h-4" aria-hidden />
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
                onClick={onNavigate}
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
