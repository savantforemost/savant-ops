"use client";

import { useId, useState, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from "react";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";

const control =
  "w-full rounded-card bg-muted px-3 text-body text-fg outline-none placeholder:text-fg-muted focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-brand sm:text-body-sm";

export function Field({ label, hint, children, id }: { label: string; hint?: ReactNode; children: ReactNode; id: string }) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-ui font-medium text-fg">
        {label}
      </label>
      {children}
      {hint && <p className="text-micro text-fg-muted">{hint}</p>}
    </div>
  );
}

export function TextInput({
  label,
  hint,
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: ReactNode }) {
  const id = useId();
  return (
    <Field label={label} hint={hint} id={id}>
      <input id={id} className={cn(control, "h-10.5", className)} {...props} />
    </Field>
  );
}

export function TextArea({ label, hint, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; hint?: ReactNode }) {
  const id = useId();
  return (
    <Field label={label} hint={hint} id={id}>
      <textarea id={id} rows={2} className={cn(control, "min-h-14 resize-y py-2.5")} {...props} />
    </Field>
  );
}

export interface SelectOption<T extends string> {
  value: T;
  label: string;
  description?: string;
}

/** Dropdown with optional per-option descriptions (Figma role picker). */
export function Select<T extends string>({
  label,
  hint,
  value,
  options,
  placeholder = "Select",
  onChange,
}: {
  label: string;
  hint?: ReactNode;
  value: T | "";
  options: SelectOption<T>[];
  placeholder?: string;
  onChange: (value: T) => void;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);

  return (
    <Field label={label} hint={open ? undefined : hint} id={id}>
      <div
        className="relative"
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
        }}
      >
        <button
          id={id}
          type="button"
          aria-haspopup="listbox"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          onKeyDown={(e) => e.key === "Escape" && open && (e.stopPropagation(), setOpen(false))}
          className={cn(control, "flex h-10.5 min-w-0 items-center justify-between gap-2 text-left", !selected && "text-fg-muted")}
        >
          <span className="truncate">{selected?.label ?? placeholder}</span>
          <ChevronDown className="size-4 shrink-0 text-fg" aria-hidden />
        </button>
        {open && (
          <ul role="listbox" aria-labelledby={id} className="mt-1.5 flex max-h-60 flex-col gap-1 overflow-y-auto overscroll-contain rounded-popover border border-border bg-white p-1">
            {options.map((opt) => (
              <li key={opt.value}>
                <button
                  type="button"
                  role="option"
                  aria-selected={opt.value === value}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className="flex w-full items-start justify-between gap-3 rounded-card bg-panel px-2 py-2 text-left hover:bg-muted"
                >
                  <span className="flex flex-col gap-1">
                    <span className="text-ui font-medium text-fg">{opt.label}</span>
                    {opt.description && <span className="text-micro text-fg-muted">{opt.description}</span>}
                  </span>
                  {opt.value === value && <Check className="size-3.5 shrink-0 text-brand" aria-hidden />}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Field>
  );
}
