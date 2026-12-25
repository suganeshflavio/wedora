import type { ReactNode } from 'react';
import { AlertTriangle, Inbox } from 'lucide-react';
import { WeddingLoader } from './wedding-loader';

export function LoadingState({ label }: { label?: string }) {
  return (
    <div className="rounded-2xl border border-border-subtle bg-surface p-8">
      <WeddingLoader label={label && label !== 'Loading...' ? label : undefined} />
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border-gold/50 bg-surface-tinted p-10 text-center">
      <div className="rounded-full bg-subtle p-3">
        <Inbox className="h-6 w-6 text-gold" />
      </div>
      <h3 className="font-serif text-xl font-semibold text-ink">{title}</h3>
      <p className="max-w-md text-sm text-ink-secondary">{description}</p>
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}

export function ErrorState({
  title = 'Something went wrong',
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-secondary/30 bg-surface p-10 text-center">
      <div className="rounded-full bg-secondary/10 p-3">
        <AlertTriangle className="h-6 w-6 text-secondary" />
      </div>
      <h3 className="font-serif text-xl font-semibold text-ink">{title}</h3>
      <p className="max-w-md text-sm text-ink-secondary">{message}</p>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="mt-2 rounded-xl border border-border-gold px-4 py-2 text-xs font-semibold text-ink hover:bg-subtle cursor-pointer"
        >
          Try Again
        </button>
      ) : null}
    </div>
  );
}
