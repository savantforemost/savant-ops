import type { ReactNode } from "react";

export function PageHeader({ title, description }: { title: string; description?: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1 sm:gap-1.5">
      <h1 className="[overflow-wrap:anywhere] text-h2 font-medium text-fg sm:text-h1 lg:text-display">{title}</h1>
      {description && <p className="text-body-sm text-fg-muted sm:text-lead">{description}</p>}
    </div>
  );
}

/**
 * Standard workspace content area: a 1056px column centred in the workspace,
 * matching the Figma "Content" frame in both expanded and compact navigation.
 */
export function PageContent({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-[calc(var(--spacing-content)+3rem)] flex-col gap-4 px-4 pt-5 pb-6 sm:gap-5 sm:px-6 sm:pt-7 sm:pb-7.5 lg:pt-8">
      {children}
    </div>
  );
}
