import type { ButtonHTMLAttributes, ComponentProps } from "react";
import Link from "next/link";
import { cn } from "@/lib/cn";

type Variant = "neutral" | "primary" | "danger";
type Size = "md" | "lg";

const base =
  "inline-flex shrink-0 items-center justify-center gap-1.75 rounded-control font-medium whitespace-nowrap transition-colors disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50";

const variants: Record<Variant, string> = {
  neutral: "bg-muted text-fg hover:bg-border",
  primary: "bg-brand text-white hover:bg-brand-deep",
  danger: "bg-danger text-white hover:brightness-90",
};

/** md: toolbar buttons (34px). lg: page and dialog actions (38px). */
const sizes: Record<Size, string> = {
  md: "h-control px-3 text-ui",
  lg: "h-9.5 px-3.5 text-body-sm",
};

interface StyleProps {
  variant?: Variant;
  size?: Size;
}

export function Button({
  variant = "neutral",
  size = "md",
  className,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & StyleProps) {
  return <button type={type} className={cn(base, variants[variant], sizes[size], className)} {...props} />;
}

export function ButtonLink({ variant = "neutral", size = "md", className, ...props }: ComponentProps<typeof Link> & StyleProps) {
  return <Link className={cn(base, variants[variant], sizes[size], className)} {...props} />;
}

/** Square icon button used to close dialogs and drawers. */
export function CloseButton({ onClick, label = "Close" }: { onClick: () => void; label?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="flex size-8 shrink-0 items-center justify-center rounded-card bg-muted text-fg-muted hover:bg-border hover:text-fg"
    >
      <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden>
        <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    </button>
  );
}
