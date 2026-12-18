"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Skeleton } from "./card";
import { Checkbox } from "./checkbox";

export interface Column<T> {
  key: string;
  header: string;
  /** Tailwind width class, e.g. "w-44". */
  width?: string;
  cell: (row: T) => ReactNode;
}

export interface Selection {
  selected: Set<string>;
  onChange: (next: Set<string>) => void;
}

export function DataTable<T>({
  columns,
  rows,
  isLoading,
  rowId,
  rowLabel,
  onRowClick,
  selection,
  empty = "No records match this view.",
  minWidth = "min-w-225",
}: {
  columns: Column<T>[];
  rows: T[] | undefined;
  isLoading: boolean;
  rowId: (row: T) => string;
  /** Accessible name for the row's open / select controls. */
  rowLabel: (row: T) => string;
  onRowClick?: (row: T) => void;
  selection?: Selection;
  empty?: string;
  minWidth?: string;
}) {
  const items = rows ?? [];
  const ids = items.map(rowId);
  const allSelected = !!selection && ids.length > 0 && ids.every((id) => selection.selected.has(id));
  const someSelected = !!selection && ids.some((id) => selection.selected.has(id));
  const colCount = columns.length + (selection ? 1 : 0);

  const toggle = (id: string) => {
    if (!selection) return;
    const next = new Set(selection.selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    selection.onChange(next);
  };

  const primaryCol = columns[0];
  const actionCol = columns.find((c) => c !== primaryCol && c.header === "");
  const trailingCol = !actionCol ? columns.find((c) => c !== primaryCol && (c.key === "status" || c.key === "result")) : undefined;
  const headerRightCol = actionCol ?? trailingCol;
  const detailCols = columns.filter((c) => c !== primaryCol && c !== headerRightCol && c.header !== "");

  return (
    <>
      <div className="md:hidden">
        {selection && (
          <div className="mb-2.5 flex items-center justify-between border-b border-border px-1 pb-2.5 text-caption text-fg-muted">
            <label className="flex cursor-pointer items-center gap-2">
              <Checkbox
                aria-label="Select all rows on this page"
                checked={allSelected}
                indeterminate={someSelected && !allSelected}
                onChange={() => selection.onChange(allSelected ? new Set() : new Set(ids))}
                disabled={ids.length === 0}
              />
              <span>Select all</span>
            </label>
            {selection.selected.size > 0 && <span className="font-medium text-fg">{selection.selected.size} selected</span>}
          </div>
        )}
        {isLoading && !rows ? (
          <div className="flex flex-col gap-2.5" aria-busy="true">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-32 w-full" />
            ))}
          </div>
        ) : rows && items.length === 0 ? (
          <p className="rounded-card border border-border px-4 py-10 text-center text-body-sm text-fg-muted">{empty}</p>
        ) : (
          <div className="flex flex-col gap-2.5" aria-busy={isLoading}>
            {items.map((row) => {
              const id = rowId(row);
              const selected = selection?.selected.has(id) ?? false;
              return (
                <div
                  key={id}
                  role={onRowClick ? "button" : undefined}
                  tabIndex={onRowClick ? 0 : undefined}
                  aria-label={onRowClick ? `Open ${rowLabel(row)}` : undefined}
                  onClick={onRowClick && (() => onRowClick(row))}
                  onKeyDown={
                    onRowClick &&
                    ((e) => {
                      if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) {
                        e.preventDefault();
                        onRowClick(row);
                      }
                    })
                  }
                  className={cn(
                    "rounded-card border border-border bg-canvas p-3.5",
                    onRowClick && "cursor-pointer transition-colors hover:bg-surface active:bg-muted",
                    selected && "border-brand/40 bg-row-selected hover:bg-row-selected",
                  )}
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex min-w-0 flex-1 items-center gap-2.5">
                      {selection && (
                        <span className="flex shrink-0" onClick={(e) => e.stopPropagation()}>
                          <Checkbox aria-label={`Select ${rowLabel(row)}`} checked={selected} onChange={() => toggle(id)} />
                        </span>
                      )}
                      {primaryCol && (
                        <div className="min-w-0 flex-1 [overflow-wrap:anywhere] text-body-sm font-medium text-fg [&>*]:min-w-0">
                          {primaryCol.cell(row)}
                        </div>
                      )}
                    </div>
                    {headerRightCol && (
                      <div className="shrink-0" onClick={actionCol ? (e) => e.stopPropagation() : undefined}>
                        {headerRightCol.cell(row)}
                      </div>
                    )}
                  </div>
                  {detailCols.length > 0 && (
                    <dl className="mt-3 flex flex-col gap-2 border-t border-border/70 pt-2.5">
                      {detailCols.map((col) => (
                        <div key={col.key} className="flex items-start justify-between gap-3 text-ui">
                          <dt className="shrink-0 text-caption text-fg-muted">{col.header}</dt>
                          <dd className="min-w-0 text-right [overflow-wrap:anywhere] text-fg [&>*]:min-w-0 [&>*]:justify-end">
                            {col.cell(row)}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="hidden overflow-x-auto overscroll-x-contain md:block">
        <table className={cn("w-full border-collapse text-left", minWidth)}>
          <thead>
            <tr className="h-10 border-b border-border">
              {selection && (
                <th className="w-8 pl-2">
                  <Checkbox
                    aria-label="Select all rows on this page"
                    checked={allSelected}
                    indeterminate={someSelected && !allSelected}
                    onChange={() => selection.onChange(allSelected ? new Set() : new Set(ids))}
                    disabled={ids.length === 0}
                  />
                </th>
              )}
              {columns.map((col) => (
                <th key={col.key} scope="col" className={cn("px-2.5 text-caption font-medium whitespace-nowrap text-fg-muted", col.width)}>
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody aria-busy={isLoading}>
            {isLoading && !rows
              ? Array.from({ length: 6 }, (_, i) => (
                  <tr key={i} className="h-row border-b border-border">
                    {Array.from({ length: colCount }, (_, j) => (
                      <td key={j} className="px-2.5">
                        <Skeleton className="h-4 w-3/4" />
                      </td>
                    ))}
                  </tr>
                ))
              : items.map((row) => {
                  const id = rowId(row);
                  const selected = selection?.selected.has(id) ?? false;
                  return (
                    <tr
                      key={id}
                      onClick={onRowClick && (() => onRowClick(row))}
                      onKeyDown={
                        onRowClick &&
                        ((e) => {
                          if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) {
                            e.preventDefault();
                            onRowClick(row);
                          }
                        })
                      }
                      tabIndex={onRowClick ? 0 : undefined}
                      aria-label={onRowClick ? `Open ${rowLabel(row)}` : undefined}
                      className={cn(
                        "h-row border-b border-border text-body-sm text-fg",
                        onRowClick && "cursor-pointer hover:bg-surface focus-visible:-outline-offset-2",
                        selected && "bg-row-selected hover:bg-row-selected",
                      )}
                    >
                      {selection && (
                        <td className="pl-2" onClick={(e) => e.stopPropagation()}>
                          <Checkbox aria-label={`Select ${rowLabel(row)}`} checked={selected} onChange={() => toggle(id)} />
                        </td>
                      )}
                      {columns.map((col) => (
                        <td key={col.key} className="px-2.5 py-2 align-middle">
                          {col.cell(row)}
                        </td>
                      ))}
                    </tr>
                  );
                })}
            {rows && items.length === 0 && (
              <tr>
                <td colSpan={colCount} className="py-12 text-center text-body-sm text-fg-muted">
                  {empty}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
