import type { ReactNode } from "react";

/** Grey record card with label / value rows (Figma record pages). */
export function KeyValueCard({ title, rows }: { title: string; rows: [label: string, value: ReactNode][] }) {
  return (
    <section className="flex min-w-0 flex-col rounded-card bg-muted px-5 pt-5 pb-5">
      <h2 className="mb-1 text-h4 font-normal text-fg">{title}</h2>
      <dl>
        {rows.map(([label, value]) => (
          <div key={label} className="flex min-h-11.5 items-center justify-between gap-4 border-b border-border">
            <dt className="text-ui text-fg-muted">{label}</dt>
            <dd className="text-right text-body-sm font-medium text-fg">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
