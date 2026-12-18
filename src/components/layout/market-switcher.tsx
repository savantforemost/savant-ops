"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Globe } from "lucide-react";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { useSessionStore } from "@/stores/session-store";

interface Market {
  country: string;
  currency: string;
}

/**
 * Proxy-level market filter. The selected country is sent as `X-Ops-Country`
 * and the BFF injects `?country=XX` on market-scoped admin lists/KPIs.
 * Markets come from the backend's configured country settings (never hardcoded).
 */
export function MarketSwitcher({
  compact = false,
  fullWidth = false,
  align = "right",
}: {
  /** Show just the ISO code / "All" between lg and xl to keep tight topbars airy. */
  compact?: boolean;
  fullWidth?: boolean;
  align?: "left" | "right";
} = {}) {
  const apiEnv = useSessionStore((s) => s.apiEnv);
  const activeMarket = useSessionStore((s) => s.activeMarket);
  const setActiveMarket = useSessionStore((s) => s.setActiveMarket);
  const [markets, setMarkets] = useState<Market[]>([]);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    api.settings
      .listPricingSettings()
      .then((rows) => {
        if (cancelled) return;
        setMarkets(rows.map((r) => ({ country: r.country, currency: r.currency })));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [apiEnv]);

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

  if (markets.length === 0) return null;

  const current = markets.find((m) => m.country === activeMarket);
  const label = current ? `${current.country} · ${current.currency}` : "All markets";
  const shortLabel = current ? current.country : "All";
  const choose = (value: string) => {
    setActiveMarket(value);
    setOpen(false);
  };
  const row = "flex h-8 w-full items-center justify-between rounded-card px-2 text-left text-ui text-fg hover:bg-panel";

  return (
    <div ref={ref} className={cn("relative", fullWidth && "w-full")}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Market filter"
        className={cn(
          "flex h-8 shrink-0 items-center gap-1.5 rounded-pill bg-muted px-2.5 text-caption font-medium whitespace-nowrap hover:text-fg sm:h-7.5",
          fullWidth && "w-full justify-between",
          current ? "text-brand" : "text-fg-muted",
        )}
      >
        <span className="flex min-w-0 items-center gap-1.5">
          <Globe className="size-3.5 shrink-0" aria-hidden />
          {compact ? (
            <>
              <span className="hidden xl:inline">{label}</span>
              <span className="xl:hidden">{shortLabel}</span>
            </>
          ) : (
            <span className="truncate">{label}</span>
          )}
        </span>
        <ChevronDown className="size-3 shrink-0" aria-hidden />
      </button>
      {open && (
        <div
          role="menu"
          className={cn(
            "absolute top-full z-30 mt-1 flex max-w-[calc(100vw-2rem)] flex-col rounded-popover bg-white p-2 shadow-menu",
            fullWidth ? "right-0 left-0 w-full" : "w-52",
            align === "left" ? "left-0" : "right-0",
          )}
        >
          <p className="px-2 pt-1 pb-1.5 text-overline tracking-wide text-fg-muted uppercase">Market</p>
          <button type="button" role="menuitemradio" aria-checked={!current} onClick={() => choose("ALL")} className={row}>
            All markets
            {!current && <Check className="size-3.5 text-brand" aria-hidden />}
          </button>
          {markets.map((m) => (
            <button
              key={m.country}
              type="button"
              role="menuitemradio"
              aria-checked={activeMarket === m.country}
              onClick={() => choose(m.country)}
              className={row}
            >
              {m.country} · {m.currency}
              {activeMarket === m.country && <Check className="size-3.5 text-brand" aria-hidden />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
