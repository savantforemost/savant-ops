"use client";

import { useState, type ReactNode } from "react";
import { Download, Funnel } from "lucide-react";
import { PageContent, PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { DataTable, type Column } from "@/components/ui/data-table";
import { ErrorState } from "@/components/ui/error-state";
import { FilterChips, FilterDialog, type FilterCategory, type FilterValues } from "@/components/ui/filter-dialog";
import { Pagination } from "@/components/ui/pagination";
import { Tabs } from "@/components/ui/tabs";
import { useApi } from "@/hooks/use-api";
import { useDebounced } from "@/hooks/use-debounced";
import type { ListParams, Paginated } from "@/lib/api";
import { useUiStore } from "@/stores/ui-store";

export const PAGE_SIZE = 25;

export interface ListTab {
  value: string;
  label: string;
  /** Filters this tab applies, e.g. { status: ["draft"] }. */
  params?: FilterValues;
}

/**
 * Tab and panel filters on the same key are intersected, so "Draft" tab +
 * "Status: Verified" filter correctly returns nothing.
 */
function mergeParams(tab: FilterValues = {}, filters: FilterValues): FilterValues {
  const merged: FilterValues = { ...filters };
  for (const [key, values] of Object.entries(tab)) {
    const chosen = filters[key];
    merged[key] = chosen?.length ? values.filter((v) => chosen.includes(v)) : values;
    if (merged[key].length === 0) merged[key] = ["__none__"];
  }
  return Object.fromEntries(Object.entries(merged).filter(([, v]) => v.length));
}

export interface ListScreenProps<T, P extends ListParams> {
  title: string;
  description: string;
  /** Plural noun for the filter panel title, e.g. "professionals". */
  entity: string;
  tabs: ListTab[];
  filters?: FilterCategory[];
  fetch: (params: P) => Promise<Paginated<T>>;
  columns: Column<T>[];
  rowId: (row: T) => string;
  rowLabel: (row: T) => string;
  onRowClick?: (row: T) => void;
  /** Extra toolbar buttons after Filter and Export (e.g. "Create user"). */
  actions?: ReactNode;
  /** Hides Filter, Export and actions (Viewer role). */
  readOnly?: boolean;
  /** Shown between the header and the tabs (e.g. "Read-only access"). */
  banner?: ReactNode;
  /** Enables row checkboxes; receives the selection to render a bar. */
  selectionBar?: (selected: Set<string>, clear: () => void) => ReactNode;
  emptyText?: string;
}

export function ListScreen<T, P extends ListParams>({
  title,
  description,
  entity,
  tabs,
  filters,
  fetch,
  columns,
  rowId,
  rowLabel,
  onRowClick,
  actions,
  readOnly = false,
  banner,
  selectionBar,
  emptyText,
}: ListScreenProps<T, P>) {
  const [tab, setTab] = useState(tabs[0].value);
  const [page, setPage] = useState(1);
  const [applied, setApplied] = useState<FilterValues>({});
  const [filterOpen, setFilterOpen] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const search = useDebounced(useUiStore((s) => s.search));

  const params = {
    ...mergeParams(tabs.find((t) => t.value === tab)?.params, applied),
    search: search || undefined,
    page,
    pageSize: PAGE_SIZE,
  } as unknown as P;

  const { data, error, isLoading, refetch } = useApi(() => fetch(params), [params]);

  const reset = () => {
    setPage(1);
    setSelected(new Set());
  };

  const applyFilters = (next: FilterValues) => {
    setApplied(next);
    reset();
  };

  const showFilters = !readOnly && !!filters?.length;

  return (
    <PageContent>
      <PageHeader title={title} description={description} />
      {banner}

      <div className="flex flex-wrap items-center gap-2.5">
        <div className="min-w-0 flex-1">
          <Tabs
            label={`Filter ${entity}`}
            options={tabs}
            value={tab}
            onChange={(next) => {
              setTab(next);
              reset();
            }}
          />
        </div>
        {!readOnly && (
          <>
            {showFilters && (
              <Button onClick={() => setFilterOpen(true)}>
                <Funnel className="size-3.75" aria-hidden />
                Filter
              </Button>
            )}
            <Button disabled title="Export is not available yet">
              <Download className="size-3.75" aria-hidden />
              Export
            </Button>
            {actions}
          </>
        )}
      </div>

      {showFilters && <FilterChips categories={filters} value={applied} onChange={applyFilters} />}

      {error && <ErrorState error={error} onRetry={refetch} />}

      <div>
        <DataTable
          columns={columns}
          rows={data?.items}
          isLoading={isLoading}
          rowId={rowId}
          rowLabel={rowLabel}
          onRowClick={onRowClick}
          selection={selectionBar && !readOnly ? { selected, onChange: setSelected } : undefined}
          empty={emptyText ?? `No ${entity} match this view.`}
        />
        {data && <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onPageChange={setPage} />}
      </div>

      {showFilters && (
        <FilterDialog
          open={filterOpen}
          onClose={() => setFilterOpen(false)}
          title={`Filter ${entity}`}
          categories={filters}
          value={applied}
          onApply={applyFilters}
        />
      )}

      {selectionBar && !readOnly && selected.size > 0 && selectionBar(selected, () => setSelected(new Set()))}
    </PageContent>
  );
}
