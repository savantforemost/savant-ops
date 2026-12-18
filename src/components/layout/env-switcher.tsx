"use client";

import { ENV_API_URLS, type ApiEnv } from "@/lib/api/config";
import { cn } from "@/lib/cn";
import { useSessionStore } from "@/stores/session-store";

const envs: { value: ApiEnv; label: string }[] = [
  { value: "staging", label: "Staging" },
  { value: "production", label: "Prod" },
];

export function BackendEnvSwitch({ fullWidth = false }: { fullWidth?: boolean }) {
  const apiEnv = useSessionStore((s) => s.apiEnv);
  const setApiEnv = useSessionStore((s) => s.setApiEnv);

  return (
    <div
      role="group"
      aria-label="Backend environment"
      className={cn(
        "items-center rounded-pill bg-muted p-0.5",
        fullWidth ? "grid w-full grid-cols-2" : "flex shrink-0",
      )}
    >
      {envs.map((item) => {
        const active = apiEnv === item.value;
        const disabled = !ENV_API_URLS[item.value];
        return (
          <button
            key={item.value}
            type="button"
            disabled={disabled}
            onClick={() => setApiEnv(item.value)}
            className={cn(
              "rounded-pill px-2.5 py-1 text-caption font-medium whitespace-nowrap transition-colors",
              fullWidth && "py-1.5 text-center",
              active && item.value === "production" && "bg-danger text-white",
              active && item.value === "staging" && "bg-surface text-fg shadow-xs",
              !active && "text-fg-muted hover:text-fg",
              disabled && "cursor-not-allowed opacity-40",
            )}
            title={ENV_API_URLS[item.value] || "Not configured"}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
