import type { ReactNode } from "react";

/** Grey record card with label / value rows (Figma record pages). */
export function KeyValueCard({ title, rows }: { title: string; rows: [label: string, value: ReactNode][] }) {
  return (
    <section className="flex min-w-0 flex-col rounded-card bg-muted p-4 sm:p-5">
      <h2 className="mb-1 text-h4 font-normal text-fg">{title}</h2>
      <dl>
        {rows.map(([label, value]) => (
          <div
            key={label}
            className="flex min-h-11.5 flex-col justify-center gap-0.5 border-b border-border py-2.5 last:border-b-0 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
          >
            <dt className="shrink-0 text-caption text-fg-muted sm:text-ui">{label}</dt>
            <dd className="min-w-0 [overflow-wrap:anywhere] text-body-sm font-medium text-fg sm:text-right">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
