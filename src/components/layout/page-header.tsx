import type { ReactNode } from "react";

export function PageHeader({ title, description }: { title: string; description?: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <h1 className="text-display font-medium text-fg">{title}</h1>
      {description && <p className="text-lead text-fg-muted">{description}</p>}
    </div>
  );
}

/** Standard workspace content area: matches the Figma "Content" frame padding and gap. */
export function PageContent({ children }: { children: ReactNode }) {
  return <div className="flex flex-col gap-5 px-6 pt-8 pb-7.5 xl:px-gutter">{children}</div>;
}
