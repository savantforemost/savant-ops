import { Check, CircleExclamationPoint, Clock, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

export type Tone = "success" | "danger" | "pending" | "warning" | "info" | "neutral";

const toneClass: Record<Tone, string> = {
  success: "bg-success-bg text-success",
  danger: "bg-danger-bg text-danger",
  pending: "bg-pending-bg text-pending",
  warning: "bg-warning-bg text-warning",
  info: "bg-info-bg text-info",
  neutral: "bg-neutral-bg text-neutral",
};

const toneIcon: Record<Tone, LucideIcon> = {
  success: Check,
  danger: CircleExclamationPoint,
  pending: Clock,
  warning: Clock,
  info: Clock,
  neutral: Clock,
};

export interface BadgeSpec {
  label: string;
  tone: Tone;
  /** Overrides the tone's default icon (e.g. the shield on "Savant Certified"). */
  icon?: LucideIcon;
}

export function Badge({ label, tone, icon }: BadgeSpec) {
  const Icon = icon ?? toneIcon[tone];
  return (
    <span className={cn("inline-flex h-6.5 items-center gap-1.25 rounded-pill px-2 text-caption font-medium whitespace-nowrap", toneClass[tone])}>
      <Icon className="size-3.25 shrink-0" strokeWidth={2.25} aria-hidden />
      {label}
    </span>
  );
}

