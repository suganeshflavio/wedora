import type { ButtonHTMLAttributes, ReactNode } from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'gold' | 'outline' | 'ghost';

interface WedoraButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-primary text-white hover:bg-primary-hover shadow-[0_8px_20px_-8px_rgba(155,107,67,0.55)]',
  secondary:
    'bg-secondary text-white hover:bg-secondary-hover shadow-[0_8px_20px_-8px_rgba(125,38,61,0.45)]',
  gold:
    'bg-gold text-[#17120F] font-semibold hover:bg-gold-light shadow-[0_8px_24px_-8px_rgba(214,186,119,0.5)]',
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
