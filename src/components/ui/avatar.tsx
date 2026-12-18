/* eslint-disable @next/next/no-img-element -- avatar URLs come from the API host, which is not configured for next/image yet */
import { initials } from "@/lib/format";
import { cn } from "@/lib/cn";

const sizes = {
  sm: "size-6.5 text-overline", // table rows
  md: "size-7.5 text-micro", // team table
  lg: "size-12 text-title sm:size-16 sm:text-h3", // drawers
  xl: "size-14 text-h4 sm:size-22 sm:text-h2", // record pages
};

export function Avatar({ name, src, size = "sm" }: { name: string; src?: string; size?: keyof typeof sizes }) {
  if (src) return <img src={src} alt="" className={cn("shrink-0 rounded-pill object-cover", sizes[size])} />;
  return (
    <span
      className={cn("flex shrink-0 items-center justify-center rounded-pill bg-avatar font-medium text-brand", sizes[size])}
      aria-hidden
    >
      {initials(name)}
    </span>
  );
}
