"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { CloseButton } from "./button";
import { Modal } from "./modal";

/** Full-height panel on the right (Figma "Record drawers", 496px). */
export function Drawer({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      label={title}
      placement="right"
    >
      <div className="flex h-full flex-col overflow-y-auto overscroll-contain bg-white p-4 sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-3 sm:mb-6 sm:gap-4">
          <h2 className="min-w-0 truncate text-title font-medium text-fg">{title}</h2>
          <CloseButton onClick={onClose} />
        </div>
        {children}
      </div>
    </Modal>
  );
}

/** Label / value rows inside drawers. */
export function DrawerRows({ rows, className }: { rows: [label: string, value: ReactNode][]; className?: string }) {
  return (
    <dl className={cn("flex flex-col", className)}>
      {rows.map(([label, value]) => (
        <div
          key={label}
          className="grid grid-cols-1 gap-1 border-b border-border/60 py-3 text-body-sm last:border-b-0 sm:min-h-15.5 sm:grid-cols-[157px_1fr] sm:items-center sm:gap-3 sm:border-b-0 sm:py-2"
        >
          <dt className="text-caption text-fg-muted sm:text-ui">{label}</dt>
          <dd className="min-w-0 [overflow-wrap:anywhere] text-fg">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function DrawerSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-border pt-4 sm:pt-6">
      <h3 className="text-overline font-medium tracking-wide text-fg-muted uppercase">{title}</h3>
      {children}
    </section>
  );
}
