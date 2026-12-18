import { Button } from "./button";

export function ErrorState({ error, onRetry }: { error: Error; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-start gap-3 rounded-card bg-danger-bg p-4 text-body-sm text-danger">
      <p className="min-w-0 [overflow-wrap:anywhere]">Could not load data: {error.message}</p>
      {onRetry && <Button onClick={onRetry}>Try again</Button>}
    </div>
  );
}
