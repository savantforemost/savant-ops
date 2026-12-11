/* eslint-disable @next/next/no-img-element -- avatar URLs come from the API host, which is not configured for next/image yet */
import { initials } from "@/lib/format";

export function Avatar({ name, src }: { name: string; src?: string }) {
  if (src) return <img src={src} alt="" className="size-6.5 shrink-0 rounded-pill object-cover" />;
  return (
    <span
      className="flex size-6.5 shrink-0 items-center justify-center rounded-pill bg-avatar text-overline font-medium text-brand"
      aria-hidden
    >
      {initials(name)}
    </span>
  );
}
