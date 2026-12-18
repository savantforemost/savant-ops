"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { RefreshCw, Search } from "lucide-react";
import { PAGE_SIZE } from "@/components/list/list-screen";
import { Button } from "@/components/ui/button";
import { Drawer } from "@/components/ui/drawer";
import { ErrorState } from "@/components/ui/error-state";
import { KeyValueCard } from "@/components/ui/key-value-card";
import { Pagination } from "@/components/ui/pagination";
import { api } from "@/lib/api";
import type { ServerLogEntry, ServerLogLevel, ServerLogSource } from "@/lib/api/services/server-logs";
import { cn } from "@/lib/cn";
import { formatDateTime } from "@/lib/format";
import { useSessionStore } from "@/stores/session-store";

const LEVEL_TEXT_CLASS: Record<ServerLogLevel, string> = {
  error: "text-danger",
  warn: "text-warning",
  info: "text-fg-muted",
};

const POLL_INTERVALS = [
  { value: 0, label: "Off" },
  { value: 2000, label: "2s" },
  { value: 5000, label: "5s" },
  { value: 10000, label: "10s" },
  { value: 30000, label: "30s" },
] as const;

export function ServerLogsView() {
  const apiEnv = useSessionStore((s) => s.apiEnv);
  const searchParams = useSearchParams();
  const [level, setLevel] = useState<ServerLogLevel | "all">("all");
  const [source, setSource] = useState<ServerLogSource | "all">("all");
  const [userIdFilter, setUserIdFilter] = useState(() => searchParams.get("userId") ?? "");
  const [search, setSearch] = useState(() => searchParams.get("search") ?? "");
  const [pollMs, setPollMs] = useState<number>(5000);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [items, setItems] = useState<ServerLogEntry[]>([]);
  const [totalBuffered, setTotalBuffered] = useState(0);
  const [lastFetchMs, setLastFetchMs] = useState<number | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [selected, setSelected] = useState<ServerLogEntry | null>(null);
  const [page, setPage] = useState(1);
  const [lastEnv, setLastEnv] = useState(apiEnv);

  if (apiEnv !== lastEnv) {
    setLastEnv(apiEnv);
    setPage(1);
  }

  const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageItems = items.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const started = performance.now();
    try {
      const res = await api.serverLogs.list({
        level: level === "all" ? undefined : level,
        source: source === "all" ? undefined : source,
        userId: userIdFilter || undefined,
        search,
        limit: 150,
      });
      setItems(res.items);
      setTotalBuffered(res.totalBuffered);
      setPage((prev) => Math.min(prev, Math.max(1, Math.ceil(res.items.length / PAGE_SIZE))));
      setLastFetchMs(Math.round(performance.now() - started));
      setLastUpdated(new Date().toLocaleTimeString());
    } catch (err) {
      setError(err instanceof Error ? err : new Error("Could not load server logs."));
    } finally {
      setLoading(false);
    }
  }, [level, source, userIdFilter, search]);

  useEffect(() => {
    void load();
  }, [load, apiEnv]);

  useEffect(() => {
    if (pollMs <= 0) return;
    const timer = window.setInterval(() => {
      void load();
    }, pollMs);
    return () => window.clearInterval(timer);
  }, [pollMs, load]);

  return (
    <div className="mx-auto w-full max-w-310 space-y-4 px-4 py-5 sm:space-y-6 sm:px-6 sm:py-6 lg:px-7">
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between sm:gap-4">
        <div className="min-w-0">
          <h1 className="text-h3 font-medium text-fg sm:text-h2">Server logs</h1>
          <p className="mt-1 break-words text-body-sm text-fg-muted">
            Live HTTP requests, warnings, and errors (Super Admin only · {items.length} of {totalBuffered} buffered
            {lastUpdated ? ` · Updated ${lastUpdated}` : ""}
            {lastFetchMs !== null ? ` (${lastFetchMs}ms)` : ""}).
          </p>
        </div>

        <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Auto-refresh interval"
            className="no-scrollbar flex max-w-full items-center gap-0.5 overflow-x-auto rounded-control bg-muted p-1 sm:gap-1"
          >
            <span className="flex shrink-0 items-center gap-1.5 px-1.5 text-caption whitespace-nowrap text-fg-muted sm:px-2">
              <span
                className={cn(
                  "size-1.75 rounded-pill",
                  pollMs > 0 ? "animate-pulse bg-success" : "bg-border",
                )}
                aria-hidden
              />
              Refresh
            </span>
            {POLL_INTERVALS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setPollMs(opt.value)}
                className={cn(
                  "shrink-0 rounded-card px-2 py-1 text-caption font-medium whitespace-nowrap transition-colors",
                  pollMs === opt.value ? "bg-surface text-fg shadow-xs" : "text-fg-muted hover:text-fg",
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <Button variant="neutral" onClick={() => void load()} disabled={loading}>
            <RefreshCw className={cn("size-3.75", loading && "animate-spin")} aria-hidden />
            Now
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">
          <div className="no-scrollbar flex max-w-full items-center gap-1 overflow-x-auto rounded-control bg-muted p-1">
            {(["all", "error", "warn", "info"] as const).map((lv) => (
              <button
                key={lv}
                type="button"
                onClick={() => {
                  setLevel(lv);
                  setPage(1);
                }}
                className={cn(
                  "shrink-0 rounded-card px-2.5 py-1 text-caption font-medium capitalize whitespace-nowrap transition-colors",
                  level === lv ? "bg-surface text-fg shadow-xs" : "text-fg-muted hover:text-fg",
                )}
              >
                {lv}
              </button>
            ))}
          </div>

          <div className="no-scrollbar flex max-w-full items-center gap-1 overflow-x-auto rounded-control bg-muted p-1">
            {(["all", "http", "app"] as const).map((src) => (
              <button
                key={src}
                type="button"
                onClick={() => {
                  setSource(src);
                  setPage(1);
                }}
                className={cn(
                  "shrink-0 rounded-card px-2.5 py-1 text-caption font-medium uppercase whitespace-nowrap transition-colors",
                  source === src ? "bg-surface text-fg shadow-xs" : "text-fg-muted hover:text-fg",
                )}
              >
                {src}
              </button>
            ))}
          </div>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-3.75 -translate-y-1/2 text-fg-muted" aria-hidden />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Filter by path, status, requestId…"
            className="h-control w-full rounded-control border border-border bg-surface pr-3 pl-9 text-body text-fg outline-none focus:border-brand sm:text-ui"
          />
        </div>
      </div>

      {userIdFilter && (
        <div className="flex items-center gap-2 text-caption">
          <span className="inline-flex items-center gap-2 rounded-pill bg-lav px-3 py-1 font-medium text-brand">
            Requests by user: {userIdFilter.slice(0, 8)}…
            <button
              type="button"
              onClick={() => {
                setUserIdFilter("");
                setPage(1);
              }}
              className="hover:underline"
              aria-label="Clear user filter"
            >
              ✕
            </button>
          </span>
        </div>
      )}

      {error ? (
        <ErrorState error={error} onRetry={() => void load()} />
      ) : (
        <div>
          <div className="overflow-hidden rounded-card border border-border bg-surface">
            {items.length === 0 ? (
              <div className="px-6 py-12 text-center text-body-sm text-fg-muted">
                {loading ? "Loading server logs…" : "No server logs match this filter."}
              </div>
            ) : (
              <div className="divide-y divide-border font-mono text-caption">
                {pageItems.map((row) => (
              <button
                key={row.id}
                type="button"
                onClick={() => setSelected(row)}
                className="flex w-full flex-wrap items-center gap-x-2 gap-y-1 px-3 py-2.5 text-left transition-colors hover:bg-muted/50 sm:px-4 md:flex-nowrap md:gap-2.5"
              >
                <span className="shrink-0 text-fg-muted">{formatDateTime(row.timestamp)}</span>
                <span className={cn("shrink-0 font-semibold uppercase", LEVEL_TEXT_CLASS[row.level])}>
                  {row.level}
                </span>
                <span className="shrink-0 font-semibold uppercase text-fg-muted">
                  {row.context || row.source}
                </span>
                {typeof row.status === "number" && (
                  <span
                    className={cn(
                      "font-semibold",
                      row.status >= 500
                        ? "text-danger"
                        : row.status >= 400
                          ? "text-warning"
                          : "text-fg",
                    )}
                  >
                    {row.status}
                  </span>
                )}
                {typeof row.durationMs === "number" && (
                  <span className="text-fg-muted">{row.durationMs}ms</span>
                )}
                <span className="order-last min-w-0 basis-full line-clamp-2 [overflow-wrap:anywhere] text-fg md:order-none md:basis-auto md:flex-1 md:line-clamp-none md:truncate">
                  {row.message}
                </span>
                {row.userId && (
                  <span className="max-w-full shrink-0 truncate font-semibold text-brand">
                    {row.userName || `user:${row.userId.slice(0, 8)}`}
                  </span>
                )}
                {row.ip && (
                  <span className="hidden shrink-0 text-[11px] text-fg-muted md:inline">
                    {row.ip}
                  </span>
                )}
                {row.requestId && (
                  <span className="hidden shrink-0 text-[11px] text-fg-muted sm:inline" title={row.requestId}>
                    req:{row.requestId.slice(0, 8)}
                  </span>
                )}
              </button>
            ))}
              </div>
            )}
          </div>
          {lastUpdated !== null && (
            <Pagination page={currentPage} pageSize={PAGE_SIZE} total={items.length} onPageChange={setPage} />
          )}
        </div>
      )}

      <Drawer
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `Log #${selected.id} · ${selected.level.toUpperCase()}` : "Log details"}
      >
        {selected && (
          <div className="space-y-4">
            <KeyValueCard
              title="From who"
              rows={[
                [
                  "User",
                  selected.userId ? (
                    <Link
                      href={`/users/${selected.userId}`}
                      onClick={() => setSelected(null)}
                      className="text-brand hover:underline"
                    >
                      {selected.userName ? `${selected.userName} (${selected.userId.slice(0, 8)})` : selected.userId}
                    </Link>
                  ) : (
                    "Unauthenticated / System"
                  ),
                ],
                ...(selected.userEmail ? ([["Email", selected.userEmail]] as [string, string][]) : []),
                ...(selected.userRole ? ([["Role", selected.userRole]] as [string, string][]) : []),
                ["IP address", selected.ip ?? "—"],
                [
                  "Client app",
                  selected.appPlatform
                    ? `${selected.appPlatform}${selected.appVersion ? ` v${selected.appVersion}` : ""}`
                    : "Web / API",
                ],
                ["User-Agent", selected.userAgent ?? "—"],
              ]}
            />

            <KeyValueCard
              title="How & what happened"
              rows={[
                ["Time", formatDateTime(selected.timestamp)],
                ["Source", selected.context ? `${selected.source.toUpperCase()} · ${selected.context}` : selected.source.toUpperCase()],
                ["Method", selected.method ?? "—"],
                ["Path", selected.path ?? "—"],
                ["Route", selected.route ?? "—"],
                ["HTTP status", selected.status !== undefined ? String(selected.status) : "—"],
                ["Duration", selected.durationMs !== undefined ? `${selected.durationMs}ms` : "—"],
                ["Request ID", selected.requestId ?? "—"],
              ]}
            />

            <section className="flex min-w-0 flex-col rounded-card bg-muted p-4 sm:p-5">
              <h2 className="mb-2 text-h4 font-normal text-fg">Message</h2>
              <p className="break-all font-mono text-caption text-fg">{selected.message}</p>
            </section>

            {selected.stack && (
              <section className="flex min-w-0 flex-col rounded-card bg-danger-bg p-4 sm:p-5">
                <h2 className="mb-2 text-h4 font-normal text-danger">Stack trace</h2>
                <pre className="overflow-x-auto font-mono text-[11px] leading-relaxed text-danger">
                  {selected.stack}
                </pre>
              </section>
            )}
          </div>
        )}
      </Drawer>
    </div>
  );
}
