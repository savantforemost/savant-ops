"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck, CheckCircle2, RefreshCw } from "lucide-react";
import { api } from "@/lib/api";
import type { OpsNotificationItem, OpsNotificationsResponse } from "@/lib/api/services/notifications";
import { cn } from "@/lib/cn";
import { formatDateTime } from "@/lib/format";
import { useDataStore } from "@/stores/data-store";
import { useSessionStore } from "@/stores/session-store";

const CATEGORY_LABEL: Record<OpsNotificationItem["category"], string> = {
  KYC: "KYC",
  DISPUTE: "Dispute",
  TRANSFER: "Transfer",
  PAYMENT: "Payment hold",
  JOB: "Job",
};

const SEVERITY_DOT: Record<OpsNotificationItem["severity"], string> = {
  critical: "bg-danger",
  warning: "bg-warning",
  info: "bg-brand",
};

function seenStorageKey(env: string) {
  return `savant-ops-seen-notifications:${env}`;
}

function readSeenIds(env: string): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = window.localStorage.getItem(seenStorageKey(env));
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.filter((v): v is string => typeof v === "string")) : new Set();
  } catch {
    return new Set();
  }
}

function writeSeenIds(env: string, ids: Set<string>) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(seenStorageKey(env), JSON.stringify(Array.from(ids).slice(-200)));
  } catch {
    // Ignore storage quota errors
  }
}

export function NotificationsBell() {
  const router = useRouter();
  const apiEnv = useSessionStore((s) => s.apiEnv);
  const dataVersion = useDataStore((s) => s.version);
  const [open, setOpen] = useState(false);
  const [refreshNonce, setRefreshNonce] = useState(0);
  const requestKey = `${apiEnv}:${dataVersion}:${refreshNonce}`;
  const [settledKey, setSettledKey] = useState<string | null>(null);
  const loading = settledKey !== requestKey;
  const [data, setData] = useState<OpsNotificationsResponse | null>(null);
  const [seenIds, setSeenIds] = useState<Set<string>>(() => readSeenIds(apiEnv));
  const [seenEnv, setSeenEnv] = useState(apiEnv);
  const containerRef = useRef<HTMLDivElement>(null);

  if (apiEnv !== seenEnv) {
    setSeenEnv(apiEnv);
    setSeenIds(readSeenIds(apiEnv));
  }

  const load = useCallback(() => {
    setRefreshNonce((n) => n + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        const res = await api.notifications.list();
        if (!cancelled) setData(res);
      } catch {
        // Non-blocking: topbar bell fails silently if session is transitioning
      } finally {
        if (!cancelled) setSettledKey(requestKey);
      }
    };
    void run();
    const timer = window.setInterval(() => {
      setRefreshNonce((n) => n + 1);
    }, 60_000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [requestKey]);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const items = useMemo(() => data?.items ?? [], [data]);
  const total = data?.total ?? 0;
  const unseenItems = useMemo(() => items.filter((i) => !seenIds.has(i.id)), [items, seenIds]);
  const unseenCount = unseenItems.length;
  const unseenCritical = unseenItems.some((i) => i.severity === "critical");

  function markSeen(ids: string[]) {
    if (ids.length === 0) return;
    setSeenIds((prev) => {
      const next = new Set(prev);
      for (const id of ids) next.add(id);
      writeSeenIds(apiEnv, next);
      return next;
    });
  }

  function handleToggle() {
    const next = !open;
    setOpen(next);
    if (next) void load();
  }

  function handleSelect(item: OpsNotificationItem) {
    markSeen([item.id]);
    setOpen(false);
    router.push(item.actionHref);
  }

  function handleMarkAllSeen() {
    markSeen(items.map((i) => i.id));
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={handleToggle}
        aria-label={unseenCount > 0 ? `Notifications (${unseenCount} unread)` : "Notifications"}
        aria-expanded={open}
        aria-haspopup="dialog"
        className="relative flex size-9 shrink-0 items-center justify-center rounded-card text-fg-muted hover:bg-muted hover:text-fg sm:size-7.5"
      >
        <Bell className="size-4.5" strokeWidth={1.75} aria-hidden />
        {unseenCount > 0 && (
          <span
            className={cn(
              "absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-pill px-1 text-[10px] font-semibold text-white",
              unseenCritical ? "bg-danger" : "bg-brand",
            )}
          >
            {unseenCount > 99 ? "99+" : unseenCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Actionable notifications"
          className="fixed inset-x-3 top-[calc(var(--spacing-topbar)+0.25rem)] z-40 overflow-hidden rounded-card border border-border bg-surface shadow-lg sm:absolute sm:inset-x-auto sm:top-full sm:right-0 sm:mt-2 sm:w-96 sm:max-w-[calc(100vw-2rem)]"
        >
          <div className="flex items-center justify-between gap-2 border-b border-border px-3.5 py-3 sm:px-4">
            <div className="min-w-0">
              <p className="text-ui font-semibold text-fg">Action queue</p>
              <p className="text-caption text-fg-muted">
                {total === 0
                  ? "All clear for your assigned roles"
                  : `${total} ${total === 1 ? "item needs" : "items need"} attention${unseenCount > 0 ? ` · ${unseenCount} unread` : " · all read"}`}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {unseenCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllSeen}
                  title="Mark all as read"
                  aria-label="Mark all as read"
                  className="flex size-7 items-center justify-center rounded-card text-fg-muted hover:bg-muted hover:text-fg"
                >
                  <CheckCheck className="size-3.5" aria-hidden />
                </button>
              )}
              <button
                type="button"
                onClick={() => void load()}
                disabled={loading}
                aria-label="Refresh notifications"
                className="flex size-7 items-center justify-center rounded-card text-fg-muted hover:bg-muted hover:text-fg disabled:opacity-50"
              >
                <RefreshCw className={cn("size-3.5", loading && "animate-spin")} aria-hidden />
              </button>
            </div>
          </div>

          <div className="max-h-[min(24rem,calc(100dvh-var(--spacing-topbar)-7rem))] overflow-y-auto overscroll-contain divide-y divide-border sm:max-h-96">
            {items.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 px-6 py-10 text-center">
                <CheckCircle2 className="size-6 text-fg-muted" strokeWidth={1.5} aria-hidden />
                <p className="text-ui font-medium text-fg">Nothing pending</p>
                <p className="text-caption text-fg-muted">
                  New KYC checks, disputes, and failed transfers for your roles will appear here.
                </p>
              </div>
            ) : (
              items.map((item) => {
                const isSeen = seenIds.has(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item)}
                    className={cn(
                      "flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/70",
                      isSeen && "opacity-65",
                    )}
                  >
                    <span
                      className={cn(
                        "mt-1.5 size-2 shrink-0 rounded-pill",
                        isSeen ? "bg-border" : SEVERITY_DOT[item.severity],
                      )}
                      aria-hidden
                    />
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className={cn("truncate text-ui text-fg", isSeen ? "font-normal" : "font-semibold")}>
                          {item.title}
                        </span>
                        <span className="shrink-0 rounded-pill bg-muted px-2 py-0.5 text-[10px] font-medium text-fg-muted">
                          {CATEGORY_LABEL[item.category]}
                        </span>
                      </div>
                      <p className="line-clamp-2 text-caption text-fg-muted">{item.message}</p>
                      <p className="text-[11px] text-fg-muted/80">{formatDateTime(item.createdAt)}</p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
