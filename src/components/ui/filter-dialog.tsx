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
    <div className="w-[min(540px,calc(100vw-2rem))] rounded-popover bg-white p-5">
      <div className="flex items-center justify-between border-b border-border pb-4">
        <h2 className="text-h4 font-normal text-fg">{title}</h2>
        <CloseButton onClick={onClose} />
      </div>
      <div className="flex gap-5 py-4.5">
        <div role="tablist" aria-orientation="vertical" aria-label="Filter categories" className="flex h-61 w-38.5 shrink-0 flex-col gap-1 rounded-card bg-panel p-2">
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
                  "flex h-9 items-center justify-between rounded-card px-2 text-left text-ui",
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
          <fieldset className="flex max-h-61 flex-1 flex-col gap-1 overflow-y-auto">
            <legend className="sr-only">{category.label}</legend>
            {category.options.map((opt) => (
              <label key={opt.value} className="flex h-9 cursor-pointer items-center gap-2.5 rounded-card px-2 text-body-sm text-fg hover:bg-panel">
                <Checkbox checked={draft[category.key]?.includes(opt.value) ?? false} onChange={() => toggle(category.key, opt.value)} />
                {opt.label}
              </label>
            ))}
          </fieldset>
        )}
      </div>
      <div className="flex justify-end gap-2 border-t border-border pt-4.5">
        <Button size="lg" onClick={() => setDraft({})} disabled={count(draft) === 0}>
          Reset
        </Button>
        <Button
          size="lg"
          variant="primary"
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
    <div className="flex flex-wrap items-center gap-2.5">
      {chips.map((chip) => (
        <span key={`${chip.key}:${chip.value}`} className="inline-flex h-7.5 items-center gap-2 rounded-card bg-lav pr-1.5 pl-2.5 text-ui text-brand">
          {chip.label}
          <button
            type="button"
            aria-label={`Remove filter ${chip.label}`}
            onClick={() => onChange({ ...value, [chip.key]: value[chip.key].filter((v) => v !== chip.value) })}
            className="rounded-xs p-0.5 hover:bg-nav-active"
          >
            <X className="size-3.5" aria-hidden />
          </button>
        </span>
      ))}
      <Button onClick={() => onChange({})}>Clear filters</Button>
    </div>
  );
}
