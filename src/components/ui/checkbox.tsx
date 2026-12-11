"use client";

import { useEffect, useRef, type InputHTMLAttributes } from "react";
import { Check, Minus } from "lucide-react";

export function Checkbox({
  indeterminate = false,
  ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & { indeterminate?: boolean }) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate;
  }, [indeterminate]);

  return (
    <span className="relative inline-flex size-4 shrink-0">
      <input
        ref={ref}
        type="checkbox"
        className="peer size-4 cursor-pointer appearance-none rounded-xs border border-border-strong bg-white checked:border-brand checked:bg-brand indeterminate:border-brand indeterminate:bg-brand"
        {...props}
      />
      <Check
        className="pointer-events-none absolute inset-0 m-auto hidden size-3 text-white peer-checked:block"
        strokeWidth={3}
        aria-hidden
      />
      <Minus
        className="pointer-events-none absolute inset-0 m-auto hidden size-3 text-white peer-indeterminate:block"
        strokeWidth={3}
        aria-hidden
      />
    </span>
  );
}
