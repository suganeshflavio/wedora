import type { ButtonHTMLAttributes, ReactNode } from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'gold' | 'outline' | 'ghost';

interface WedoraButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[image:var(--brand-gradient)] text-white hover:brightness-110 shadow-[0_10px_24px_-10px_rgba(176,18,79,0.55)]',
  secondary:
    'bg-secondary text-white hover:bg-secondary-hover shadow-[0_10px_24px_-10px_rgba(94,42,140,0.5)]',
  gold:
    'bg-[image:var(--gold-sheen)] text-[#2B1420] font-semibold hover:brightness-105 shadow-[0_10px_24px_-10px_rgba(227,138,27,0.55)]',
  outline:
    'border border-border-gold bg-transparent text-ink hover:bg-surface-tinted',
  ghost: 'bg-transparent text-ink-secondary hover:bg-subtle hover:text-ink',
};

export function WedoraButton({
  variant = 'primary',
  className = '',
  children,
  type = 'button',
  ...rest
}: WedoraButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-medium transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${VARIANT_CLASSES[variant]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
