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
    <div className="flex h-11 items-center justify-between px-2.5 text-ui text-fg-muted">
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label="Previous page"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="rounded-card p-1 hover:bg-muted disabled:opacity-40"
        >
          <ChevronLeft className="size-3.5" aria-hidden />
        </button>
        <span>
          {page} / {pages}
        </span>
        <button
          type="button"
          aria-label="Next page"
          disabled={page >= pages}
          onClick={() => onPageChange(page + 1)}
          className="rounded-card p-1 hover:bg-muted disabled:opacity-40"
        >
          <ChevronRight className="size-3.5" aria-hidden />
        </button>
      </div>
      <span>
        {total} {total === 1 ? "record" : "records"}
      </span>
      <span className="font-medium">{pageSize} rows</span>
    </div>
  );
}
