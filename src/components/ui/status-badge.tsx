import { Check, CircleExclamationPoint, Clock, type LucideIcon } from "lucide-react";
import type { UserStatus } from "@/lib/api";
import { cn } from "@/lib/cn";

const styles: Record<UserStatus, { label: string; icon: LucideIcon; className: string }> = {
  verified: { label: "Verified", icon: Check, className: "bg-success-bg text-success" },
  active: { label: "Active", icon: Check, className: "bg-success-bg text-success" },
  pending: { label: "Pending", icon: Clock, className: "bg-pending-bg text-pending" },
  suspended: { label: "Suspended", icon: CircleExclamationPoint, className: "bg-danger-bg text-danger" },
};

export function StatusBadge({ status }: { status: UserStatus }) {
  const { label, icon: Icon, className } = styles[status];
  return (
    <span className={cn("inline-flex h-6.5 items-center gap-1.25 rounded-pill px-2 text-caption font-medium", className)}>
      <Icon className="size-3.25" strokeWidth={2.25} aria-hidden />
      {label}
    </span>
  );
}

export const statusLabel = (status: UserStatus) => styles[status].label;
