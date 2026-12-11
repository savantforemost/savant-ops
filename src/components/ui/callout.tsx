import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Lavender information banner (records) or amber warning (dialogs). */
export function Callout({ tone = "info", children, icon }: { tone?: "info" | "warning"; children: ReactNode; icon?: ReactNode }) {
  return (
    <div
      className={cn(
        "flex items-center gap-2 rounded-card",
        tone === "info" ? "bg-lav px-3.5 py-3.5 text-body-sm text-brand" : "bg-warning-bg px-3 py-2.5 text-caption text-warning",
      )}
    >
      {icon}
      <p>{children}</p>
    </div>
  );
}
