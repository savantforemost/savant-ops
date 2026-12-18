"use client";

import { useEffect, type ReactNode } from "react";
import { ArrowLeft, Lock } from "lucide-react";
import { PageContent } from "@/components/layout/page-header";
import { Avatar } from "@/components/ui/avatar";
import { ButtonLink } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { Skeleton } from "@/components/ui/card";
import { ErrorState } from "@/components/ui/error-state";
import { ApiError } from "@/lib/api";
import { cn } from "@/lib/cn";
import { useUiStore } from "@/stores/ui-store";

/** Sets the last breadcrumb ("Admin › Users › Ngozi Okafor") while mounted. */
export function useDetailCrumb(label: string | undefined) {
  const setDetailCrumb = useUiStore((s) => s.setDetailCrumb);
  useEffect(() => {
    setDetailCrumb(label ?? null);
    return () => setDetailCrumb(null);
  }, [label, setDetailCrumb]);
}

export function BackButton({ href, label }: { href: string; label: string }) {
  return (
    <ButtonLink href={href} size="lg" className="self-start">
      <ArrowLeft className="size-4" aria-hidden />
      {label}
    </ButtonLink>
  );
}

/** Title-first layout for jobs, payments, disputes, checks, services, support. */
export function RecordHeader({ title, subtitle, back }: { title: string; subtitle: string; back: ReactNode }) {
  return (
    <>
      <div className="flex min-w-0 flex-col gap-1.5 sm:gap-2">
        <h1 className="[overflow-wrap:anywhere] text-h2 font-medium text-fg sm:text-h1 lg:text-record">{title}</h1>
        <p className="[overflow-wrap:anywhere] text-body-sm text-fg-muted sm:text-lead">{subtitle}</p>
      </div>
      {back}
    </>
  );
}

/** Avatar-first layout for users and professionals. */
export function PersonHeader({
  name,
  avatarUrl,
  subtitle,
  status,
  actions,
}: {
  name: string;
  avatarUrl?: string;
  subtitle: string;
  status: { text: string; tone: "success" | "danger" | "neutral" };
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-5">
      <div className="flex min-w-0 items-center gap-3.5 sm:gap-4">
        <Avatar name={name} src={avatarUrl} size="xl" />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5 sm:gap-1">
          <h1 className="[overflow-wrap:anywhere] text-h3 font-medium text-fg sm:text-person">{name}</h1>
          <p className="[overflow-wrap:anywhere] text-body-sm text-fg-muted sm:text-lead">{subtitle}</p>
          <p
            className={cn(
              "text-ui font-medium",
              status.tone === "success" && "text-success",
              status.tone === "danger" && "text-danger",
              status.tone === "neutral" && "text-fg-muted",
            )}
          >
            {status.text}
          </p>
        </div>
      </div>
      {actions && <div className="flex w-full flex-wrap gap-2 sm:w-auto [&>*]:flex-1 sm:[&>*]:flex-none">{actions}</div>}
    </div>
  );
}

export function CardGrid({ children }: { children: ReactNode }) {
  return <div className="grid min-w-0 items-start gap-4 sm:gap-5 lg:grid-cols-2 lg:pr-4">{children}</div>;
}

export function ReadOnlyBanner() {
  return <Callout icon={<Lock className="size-3.75 shrink-0" aria-hidden />}>Read-only access</Callout>;
}

/** Loading, not-found and error states shared by every record page. */
export function RecordStatus({
  error,
  onRetry,
  back,
  what,
}: {
  error: Error | undefined;
  onRetry: () => void;
  back: ReactNode;
  what: string;
}) {
  if (error instanceof ApiError && error.status === 404) {
    return (
      <PageContent>
        {back}
        <div className="rounded-card bg-panel p-6">
          <h1 className="text-h4 font-medium text-fg">{what} not found</h1>
          <p className="mt-1 text-body-sm text-fg-muted">It may have been deleted, or the link is wrong.</p>
        </div>
      </PageContent>
    );
  }
  if (error) {
    return (
      <PageContent>
        {back}
        <ErrorState error={error} onRetry={onRetry} />
      </PageContent>
    );
  }
  return <RecordSkeleton />;
}

export function RecordSkeleton() {
  return (
    <PageContent>
      <Skeleton className="h-9.5 w-full max-w-48" />
      <Skeleton className="h-22 w-full max-w-96" />
      <div className="grid gap-5 lg:grid-cols-2">
        <Skeleton className="h-72" />
        <Skeleton className="h-72" />
      </div>
    </PageContent>
  );
}
