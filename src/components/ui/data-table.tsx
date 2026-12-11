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

  return (
    <div className="overflow-x-auto">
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
              <th key={col.key} scope="col" className={cn("px-2.5 text-caption font-medium text-fg-muted", col.width)}>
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
                      <td key={col.key} className="px-2.5">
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
  );
}
