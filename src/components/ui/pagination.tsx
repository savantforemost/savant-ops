import { ChevronLeft, ChevronRight } from "lucide-react";

export function Pagination({
  page,
  pageSize,
  total,
  onPageChange,
}: {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  return (
    <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-3 gap-y-1.5 px-1 py-2 text-caption text-fg-muted sm:px-2.5 sm:text-ui">
      <div className="flex items-center gap-1 sm:gap-2">
        <button
          type="button"
          aria-label="Previous page"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="rounded-card p-2 hover:bg-muted disabled:opacity-40 sm:p-1"
        >
          <ChevronLeft className="size-3.5" aria-hidden />
        </button>
        <span className="px-1 whitespace-nowrap">
          {page} / {pages}
        </span>
        <button
          type="button"
          aria-label="Next page"
          disabled={page >= pages}
          onClick={() => onPageChange(page + 1)}
          className="rounded-card p-2 hover:bg-muted disabled:opacity-40 sm:p-1"
        >
          <ChevronRight className="size-3.5" aria-hidden />
        </button>
      </div>
      <span className="whitespace-nowrap">
        {total} {total === 1 ? "record" : "records"}
      </span>
      <span className="hidden font-medium whitespace-nowrap sm:inline">{pageSize} rows</span>
    </div>
  );
}
