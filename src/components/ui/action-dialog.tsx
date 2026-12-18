"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { Check } from "lucide-react";
import { useDataStore } from "@/stores/data-store";
import { Button, CloseButton } from "./button";
import { Modal } from "./modal";

export interface ActionDialogProps<V, R> {
  open: boolean;
  onClose: () => void;
  title: string;
  description: ReactNode;
  /** Amber note above the fields, e.g. why deletion may be blocked. */
  warning?: ReactNode;
  initialValues: V;
  fields: (values: V, set: (patch: Partial<V>) => void) => ReactNode;
  /** The confirm button stays disabled until this returns true. */
  isValid: (values: V) => boolean;
  confirmLabel: string;
  tone?: "primary" | "danger";
  submit: (values: V) => Promise<R>;
  success: (result: R, values: V) => { title: string; description: ReactNode };
  failureTitle: string;
  /** "Done" or "Return to record". */
  doneLabel?: string;
  /** Runs when the success state is dismissed, before data is refreshed. */
  onDone?: (result: R) => void;
}

/**
 * Confirm → submit → result, for every admin action (Figma sections 04 & 08).
 * Data is refreshed when the result is dismissed, so the record behind the
 * dialog does not change (or disappear) while the result is on screen.
 */
export function ActionDialog<V, R>(props: ActionDialogProps<V, R>) {
  return (
    <Modal open={props.open} onClose={props.onClose} label={props.title}>
      <ActionDialogBody {...props} />
    </Modal>
  );
}

type Phase<R> = { kind: "form" } | { kind: "submitting" } | { kind: "success"; result: R } | { kind: "failure"; message: string };

function ActionDialogBody<V, R>({
  onClose,
  title,
  description,
  warning,
  initialValues,
  fields,
  isValid,
  confirmLabel,
  tone = "primary",
  submit,
  success,
  failureTitle,
  doneLabel = "Done",
  onDone,
}: ActionDialogProps<V, R>) {
  const invalidate = useDataStore((s) => s.invalidate);
  const [values, setValues] = useState(initialValues);
  const [phase, setPhase] = useState<Phase<R>>({ kind: "form" });

  const set = (patch: Partial<V>) => setValues((v) => ({ ...v, ...patch }));

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!isValid(values) || phase.kind === "submitting") return;
    setPhase({ kind: "submitting" });
    try {
      setPhase({ kind: "success", result: await submit(values) });
    } catch (error) {
      setPhase({ kind: "failure", message: error instanceof Error ? error.message : "Something went wrong." });
    }
  };

  const dismiss = () => {
    if (phase.kind === "success") {
      onDone?.(phase.result);
      invalidate();
    }
    onClose();
  };

  if (phase.kind === "success" || phase.kind === "failure") {
    const ok = phase.kind === "success";
    const copy = ok ? success(phase.result, values) : { title: failureTitle, description: phase.message };
    return (
      <Shell title={copy.title} onClose={dismiss}>
        <p className="[overflow-wrap:anywhere] text-ui text-fg-muted">{copy.description}</p>
        <div
          role="status"
          className={
            ok
              ? "mt-5 flex min-h-10.5 items-center gap-2 rounded-card bg-success-bg px-3 py-2 text-caption font-medium text-success"
              : "mt-5 flex min-h-10.5 items-center gap-2 rounded-card bg-danger-bg px-3 py-2 text-caption font-medium text-danger"
          }
        >
          {ok ? <Check className="size-3.5 shrink-0" strokeWidth={2.5} aria-hidden /> : <span aria-hidden className="w-3.5 shrink-0 text-center font-semibold">!</span>}
          {ok ? "Completed" : "Action unsuccessful"}
        </div>
        <Button variant="primary" size="lg" className="mt-5 w-full sm:w-auto" onClick={dismiss} autoFocus>
          {doneLabel}
        </Button>
      </Shell>
    );
  }

  const submitting = phase.kind === "submitting";
  return (
    <Shell title={title} onClose={onClose}>
      <form onSubmit={onSubmit} className="flex flex-col">
        <p className="[overflow-wrap:anywhere] text-ui text-fg-muted">{description}</p>
        {warning && <div className="mt-5 rounded-card bg-warning-bg px-3 py-2.5 text-caption text-warning">{warning}</div>}
        <div className="mt-5 flex flex-col gap-4">{fields(values, set)}</div>
        <div className="mt-5 flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end sm:pt-5">
          <Button size="lg" className="w-full sm:w-auto" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" size="lg" className="w-full sm:w-auto" variant={tone} disabled={!isValid(values) || submitting}>
            {submitting ? "Working…" : confirmLabel}
          </Button>
        </div>
      </form>
    </Shell>
  );
}

function Shell({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="max-h-[calc(100dvh-1.5rem)] w-[min(var(--spacing-dialog),calc(100vw-1.5rem))] overflow-y-auto overscroll-contain rounded-confirm bg-white p-5 sm:max-h-[calc(100dvh-2rem)] sm:w-[min(var(--spacing-dialog),calc(100vw-2rem))] sm:p-7">
      <div className="mb-3 flex items-start justify-between gap-3 sm:gap-4">
        <h2 className="min-w-0 [overflow-wrap:anywhere] text-h4 font-normal tracking-normal text-fg sm:text-h3">{title}</h2>
        <CloseButton onClick={onClose} />
      </div>
      {children}
    </div>
  );
}

/** The "Reason for change" field shared by every audited action. */
export const reasonPlaceholder = "Enter a reason for the audit record";
export const hasReason = (v: { reason: string }) => v.reason.trim().length > 0;
