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
      <div className="flex h-full flex-col overflow-y-auto bg-white p-6">
        <div className="mb-6 flex items-center justify-between gap-4">
          <h2 className="text-title font-medium text-fg">{title}</h2>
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
        <div key={label} className="grid min-h-15.5 grid-cols-[157px_1fr] items-center gap-3 text-body-sm">
          <dt className="text-ui text-fg-muted">{label}</dt>
          <dd className="text-fg">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function DrawerSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-border pt-6">
      <h3 className="text-overline font-medium tracking-wide text-fg-muted uppercase">{title}</h3>
      {children}
    </section>
  );
}
