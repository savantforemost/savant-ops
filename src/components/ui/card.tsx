import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Analytics card (Figma "Chart / …" frames). */
export function Panel({
  title,
  description,
  children,
  className,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("flex min-w-0 flex-col gap-2 rounded-card bg-panel p-4", className)}>
      <div>
        <h2 className="text-title font-medium text-fg">{title}</h2>
        {description && <p className="mt-2 text-caption text-fg-muted">{description}</p>}
      </div>
      {children}
    </section>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-card bg-muted", className)} aria-hidden />;
}
