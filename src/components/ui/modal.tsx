"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Native <dialog> shown with showModal(): focus trapping, Escape to close and
 * an inert page behind it come from the browser.
 */
export function Modal({
  open,
  onClose,
  children,
  label,
  placement = "center",
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  label: string;
  /** "right" docks the dialog to the right edge as a full-height drawer. */
  placement?: "center" | "right";
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
    // Also runs when Next.js hides this route (React Activity), so a modal
    // left open on the previous page cannot block the next one.
    return () => {
      if (dialog.open) dialog.close();
    };
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-label={label}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        // A click on the backdrop targets the <dialog> element itself.
        if (e.target === e.currentTarget) onClose();
      }}
      className={cn(
        "bg-transparent p-0 text-fg backdrop:bg-overlay",
        placement === "center" ? "m-auto max-h-[calc(100dvh-2rem)]" : "my-0 mr-0 ml-auto h-dvh max-h-dvh w-[min(var(--spacing-drawer),100vw)] max-w-none",
      )}
    >
      {open && children}
    </dialog>
  );
}
