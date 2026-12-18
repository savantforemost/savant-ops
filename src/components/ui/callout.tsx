import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Lavender information banner (records) or amber warning (dialogs). */
export function Callout({ tone = "info", children, icon }: { tone?: "info" | "warning"; children: ReactNode; icon?: ReactNode }) {
  return (
    <div
      className={cn(
        "flex items-start gap-2 rounded-card sm:items-center",
        tone === "info" ? "bg-lav p-3 text-body-sm text-brand sm:px-3.5 sm:py-3.5" : "bg-warning-bg px-3 py-2.5 text-caption text-warning",
      )}
    >
      {icon}
      <p className="min-w-0 [overflow-wrap:anywhere]">{children}</p>
    </div>
  );
}
