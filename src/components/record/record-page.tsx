"use client";

import { use, type ReactNode } from "react";
import { PageContent } from "@/components/layout/page-header";
import { useApi } from "@/hooks/use-api";
import { BackButton, CardGrid, RecordHeader, RecordStatus, useDetailCrumb } from "./record";

/**
 * Title-first record page (jobs, payments, disputes, support, identity
 * checks, services): title, subtitle, back button, two cards, then a banner
 * or an action.
 */
export function RecordPage<T>({
  params,
  fetch,
  what,
  back,
  crumb,
  title,
  subtitle,
  cards,
  footer,
}: {
  params: Promise<{ id: string }>;
  fetch: (id: string) => Promise<T>;
  /** Singular noun for "… not found". */
  what: string;
  back: { href: string; label: string };
  crumb: (record: T) => string;
  title: (record: T) => string;
  subtitle: (record: T) => string;
  cards: (record: T) => ReactNode;
  footer?: (record: T) => ReactNode;
}) {
  const { id } = use(params);
  const { data, error, refetch } = useApi(() => fetch(decodeURIComponent(id)), [id]);
  useDetailCrumb(data ? crumb(data) : undefined);

  const backButton = <BackButton href={back.href} label={back.label} />;
  if (!data) return <RecordStatus error={error} onRetry={refetch} back={backButton} what={what} />;

  return (
    <PageContent>
      <RecordHeader title={title(data)} subtitle={subtitle(data)} back={backButton} />
      <CardGrid>{cards(data)}</CardGrid>
      {footer?.(data)}
    </PageContent>
  );
}

/** Action whose flow is not designed yet: shown, but disabled. */
export function PlannedAction({ children }: { children: ReactNode }) {
  return (
    <button
      type="button"
      disabled
      title="Not available yet"
      className="inline-flex h-9.5 items-center self-start rounded-control bg-muted px-3.5 text-body-sm font-medium text-fg opacity-50"
    >
      {children}
    </button>
  );
}
