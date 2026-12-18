"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";
import { Button, CloseButton } from "./button";
import { Checkbox } from "./checkbox";
import { Modal } from "./modal";

export interface FilterCategory {
  key: string;
  label: string;
  options: { value: string; label: string }[];
}

export type FilterValues = Record<string, string[]>;

const count = (values: FilterValues) => Object.values(values).reduce((n, v) => n + v.length, 0);
const same = (a: FilterValues, b: FilterValues) =>
  JSON.stringify(Object.entries(a).filter(([, v]) => v.length).sort()) ===
  JSON.stringify(Object.entries(b).filter(([, v]) => v.length).sort());

/** "Filter professionals" panel: categories on the left, options on the right. */
export function FilterDialog({
  open,
  onClose,
  title,
  categories,
  value,
  onApply,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  categories: FilterCategory[];
  value: FilterValues;
  onApply: (value: FilterValues) => void;
}) {
  return (
    <Modal open={open} onClose={onClose} label={title}>
      <FilterBody title={title} categories={categories} value={value} onClose={onClose} onApply={onApply} />
    </Modal>
  );
}

function FilterBody({
  title,
  categories,
  value,
  onClose,
  onApply,
}: {
  title: string;
  categories: FilterCategory[];
  value: FilterValues;
  onClose: () => void;
  onApply: (value: FilterValues) => void;
}) {
  const [draft, setDraft] = useState<FilterValues>(value);
  const [active, setActive] = useState(categories[0]?.key);
  const category = categories.find((c) => c.key === active);

  const toggle = (key: string, option: string) =>
    setDraft((d) => {
      const current = d[key] ?? [];
      return { ...d, [key]: current.includes(option) ? current.filter((o) => o !== option) : [...current, option] };
    });

  return (
    <div className="flex max-h-[calc(100dvh-1.5rem)] w-[min(540px,calc(100vw-1.5rem))] flex-col rounded-popover bg-white p-4 sm:max-h-[calc(100dvh-2rem)] sm:w-[min(540px,calc(100vw-2rem))] sm:p-5">
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border pb-3.5 sm:pb-4">
        <h2 className="min-w-0 truncate text-h4 font-normal text-fg">{title}</h2>
        <CloseButton onClick={onClose} />
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-3 py-3.5 sm:flex-row sm:gap-5 sm:py-4.5">
        <div
          role="tablist"
          aria-label="Filter categories"
          className="no-scrollbar flex shrink-0 gap-1 overflow-x-auto rounded-card bg-panel p-1.5 sm:h-61 sm:w-38.5 sm:flex-col sm:overflow-y-auto sm:p-2"
        >
          {categories.map((c) => {
            const n = draft[c.key]?.length ?? 0;
            return (
              <button
                key={c.key}
                type="button"
                role="tab"
                aria-selected={c.key === active}
                onClick={() => setActive(c.key)}
                className={cn(
                  "flex h-9 shrink-0 items-center justify-between gap-2 rounded-card px-2.5 text-left text-ui whitespace-nowrap sm:w-full sm:px-2",
                  c.key === active ? "bg-nav-active text-brand" : "text-fg-muted hover:text-fg",
                )}
              >
                {c.label}
                {n > 0 && <span className="text-micro font-medium text-brand">{n}</span>}
              </button>
            );
          })}
        </div>
        {category && (
          <fieldset className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto overscroll-contain sm:max-h-61">
            <legend className="sr-only">{category.label}</legend>
            {category.options.map((opt) => (
              <label key={opt.value} className="flex min-h-10 cursor-pointer items-center gap-2.5 rounded-card px-2 py-1.5 text-body-sm text-fg hover:bg-panel sm:min-h-9">
                <Checkbox checked={draft[category.key]?.includes(opt.value) ?? false} onChange={() => toggle(category.key, opt.value)} />
                <span className="min-w-0 break-words">{opt.label}</span>
              </label>
            ))}
          </fieldset>
        )}
      </div>
      <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-border pt-3.5 sm:flex-row sm:justify-end sm:pt-4.5">
        <Button size="lg" className="w-full sm:w-auto" onClick={() => setDraft({})} disabled={count(draft) === 0}>
          Reset
        </Button>
        <Button
          size="lg"
          variant="primary"
          className="w-full sm:w-auto"
          disabled={same(draft, value)}
          onClick={() => {
            onApply(draft);
            onClose();
          }}
        >
          Apply filters
        </Button>
      </div>
    </div>
  );
}

/** Applied filters as removable chips, e.g. "Status: Draft ×". */
export function FilterChips({
  categories,
  value,
  onChange,
}: {
  categories: FilterCategory[];
  value: FilterValues;
  onChange: (value: FilterValues) => void;
}) {
  const chips = categories.flatMap((c) =>
    (value[c.key] ?? []).map((v) => ({ key: c.key, value: v, label: `${c.label}: ${c.options.find((o) => o.value === v)?.label ?? v}` })),
  );
  if (chips.length === 0) return null;
  return (
    <div className="flex flex-wrap items-center gap-2">
      {chips.map((chip) => (
        <span key={`${chip.key}:${chip.value}`} className="inline-flex min-h-7.5 max-w-full items-center gap-2 rounded-card bg-lav py-1 pr-1.5 pl-2.5 text-ui text-brand">
          <span className="truncate">{chip.label}</span>
          <button
            type="button"
            aria-label={`Remove filter ${chip.label}`}
            onClick={() => onChange({ ...value, [chip.key]: value[chip.key].filter((v) => v !== chip.value) })}
            className="shrink-0 rounded-xs p-0.5 hover:bg-nav-active"
          >
            <X className="size-3.5" aria-hidden />
          </button>
        </span>
      ))}
      <Button onClick={() => onChange({})}>Clear filters</Button>
    </div>
  );
}
