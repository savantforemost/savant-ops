import type { ReactNode } from "react";

export function PageHeader({ title, description }: { title: string; description?: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <h1 className="text-display font-medium text-fg">{title}</h1>
      {description && <p className="text-lead text-fg-muted">{description}</p>}
    </div>
  );
}

/**
 * Standard workspace content area: a 1056px column centred in the workspace,
 * matching the Figma "Content" frame in both expanded and compact navigation.
 */
export function PageContent({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-[calc(var(--spacing-content)+3rem)] flex-col gap-5 px-6 pt-8 pb-7.5">
      {children}
    </div>
  );
}
