import type { ButtonHTMLAttributes, ComponentProps } from "react";
import Link from "next/link";
import { cn } from "@/lib/cn";

type Variant = "neutral" | "primary";

const base =
  "inline-flex h-control shrink-0 items-center gap-1.75 rounded-control px-3 text-ui font-medium transition-colors disabled:pointer-events-none disabled:opacity-50";

const variants: Record<Variant, string> = {
  neutral: "bg-muted text-fg hover:bg-border",
  primary: "bg-brand text-white hover:bg-brand-deep",
};

export function Button({
  variant = "neutral",
  className,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return <button type={type} className={cn(base, variants[variant], className)} {...props} />;
}

export function ButtonLink({ variant = "neutral", className, ...props }: ComponentProps<typeof Link> & { variant?: Variant }) {
  return <Link className={cn(base, variants[variant], className)} {...props} />;
}
