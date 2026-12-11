import { PageContent, PageHeader } from "./page-header";

/** Placeholder for screens that are designed in Figma but not built yet. */
export function ComingSoon({ title, description }: { title: string; description: string }) {
  return (
    <PageContent>
      <PageHeader title={title} description={description} />
      <div className="flex h-64 items-center justify-center rounded-card bg-panel text-body-sm text-fg-muted">
        This screen is not built yet.
      </div>
    </PageContent>
  );
}
