"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { Search } from "lucide-react";
import { useApi } from "@/hooks/use-api";
import { useDebounced } from "@/hooks/use-debounced";
import { api, type SearchResult, type SearchResultType } from "@/lib/api";
import { cn } from "@/lib/cn";

const groups: Record<SearchResultType, { label: string; href: (id: string) => string }> = {
  user: { label: "Users", href: (id) => `/users/${id}` },
  professional: { label: "Professionals", href: (id) => `/professionals/${id}` },
  job: { label: "Jobs", href: (id) => `/jobs/${id}` },
  identity_check: { label: "Identity checks", href: (id) => `/identity-checks/${id}` },
  service: { label: "Service catalogue", href: (id) => `/service-catalogue/${id}` },
  transaction: { label: "Payments", href: (id) => `/payments/${id}` },
  dispute: { label: "Disputes", href: (id) => `/disputes/${id}` },
  support_case: { label: "Support", href: (id) => `/support/${id}` },
};

const hrefOf = (r: SearchResult) => groups[r.type].href(encodeURIComponent(r.id));

/** Topbar search across every record type (GET /admin/search), as a combobox. */
export function GlobalSearch({
  placeholder,
  autoFocus = false,
  className,
  onDismiss,
}: {
  placeholder: string;
  autoFocus?: boolean;
  className?: string;
  onDismiss?: () => void;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const listId = useId();
  const ref = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const debounced = useDebounced(query.trim(), 200);
  const { data, isLoading } = useApi(() => api.search(debounced), [debounced]);

  const results = debounced ? (data ?? []) : [];
  const show = open && debounced.length > 0;

  // Close and clear after navigating to a result or another page.
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setQuery("");
    setOpen(false);
  }

  useEffect(() => {
    if (!show) return;
    const onPointer = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [show]);

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  const go = (r: SearchResult) => {
    setOpen(false);
    onDismiss?.();
    router.push(hrefOf(r));
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      setOpen(true);
      if (results.length) setActive((i) => (i + (e.key === "ArrowDown" ? 1 : -1) + results.length) % results.length);
    } else if (e.key === "Enter" && show && results[active]) {
      e.preventDefault();
      go(results[active]);
    } else if (e.key === "Escape") {
      if (show) setOpen(false);
      else if (query) setQuery("");
      else onDismiss?.();
    }
  };

  return (
    <div ref={ref} className={cn("relative w-full min-w-0", className ?? "max-w-82.5")}>
      <label className="flex h-control items-center gap-2 text-fg-muted">
        <Search className="size-4 shrink-0 text-brand" strokeWidth={2} aria-hidden />
        <span className="sr-only">Search</span>
        <input
          ref={inputRef}
          type="search"
          role="combobox"
          aria-expanded={show}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={show && results[active] ? `${listId}-${active}` : undefined}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
          className="min-w-0 w-full bg-transparent text-body text-fg outline-none placeholder:text-fg-muted sm:text-body-sm"
        />
      </label>

      {show && (
        <div className="fixed inset-x-3 top-[calc(var(--spacing-topbar)+0.25rem)] z-30 max-h-[min(70dvh,28rem)] overflow-y-auto overscroll-contain rounded-popover bg-white p-1.5 shadow-menu sm:inset-x-5 md:absolute md:inset-x-auto md:top-full md:right-0 md:left-0 md:mt-1">
          <ul id={listId} role="listbox" aria-label="Search results">
            {results.map((r, i) => {
              const firstOfGroup = i === 0 || results[i - 1].type !== r.type;
              return (
                <li key={`${r.type}:${r.id}`} role="presentation">
                  {firstOfGroup && (
                    <p role="presentation" className="px-2 pt-2 pb-1 text-overline font-medium tracking-wide text-fg-muted uppercase">
                      {groups[r.type].label}
                    </p>
                  )}
                  <div
                    id={`${listId}-${i}`}
                    role="option"
                    aria-selected={i === active}
                    onPointerEnter={() => setActive(i)}
                    onClick={() => go(r)}
                    className={cn("flex cursor-pointer flex-col rounded-card px-2 py-1.5", i === active && "bg-nav-active")}
                  >
                    <span className="truncate text-body-sm text-fg">{r.title}</span>
                    <span className="truncate text-caption text-fg-muted">{r.subtitle}</span>
                  </div>
                </li>
              );
            })}
          </ul>
          {results.length === 0 && (
            <p className="px-2 py-3 text-body-sm text-fg-muted">{isLoading ? "Searching…" : `No matches for “${debounced}”`}</p>
          )}
        </div>
      )}
    </div>
  );
}
