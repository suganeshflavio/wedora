import type { ReactNode } from 'react';

interface WedoraCardProps {
  children: ReactNode;
  className?: string;
  highlighted?: boolean;
}

export function WedoraCard({
  children,
  className = '',
  highlighted = false,
}: WedoraCardProps) {
  return (
    <div
      className={`rounded-2xl border bg-surface p-6 transition-all duration-200 ${
        highlighted
          ? 'border-border-gold/70 shadow-[var(--shadow-gold)]'
          : 'border-border-subtle shadow-[var(--shadow-soft)]'
      } ${className}`}
    >
      {children}
    </div>
  );
}
