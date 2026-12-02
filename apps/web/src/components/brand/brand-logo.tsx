import Image from 'next/image';
import Link from 'next/link';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  href?: string;
  variant?: 'framed' | 'transparent';
}

const SIZE_MAP = {
  sm: 32,
  md: 42,
  lg: 56,
} as const;

export function BrandLogo({
  size = 'md',
  showWordmark = true,
  href = '/',
  variant = 'framed',
}: BrandLogoProps) {
  const px = SIZE_MAP[size];

  const content = (
    <span className="inline-flex items-center gap-3 select-none">
      <span
        className={`relative inline-flex items-center justify-center rounded-xl overflow-hidden transition-transform duration-200 hover:scale-[1.02] ${
          variant === 'framed'
            ? 'border border-border-gold/40 bg-subtle shadow-sm'
            : 'bg-transparent'
        }`}
        style={{ width: px, height: px }}
      >
        <Image
          src="/brand/logo-mark.svg"
          alt="Wedora emblem"
          width={px}
          height={px}
          className="object-contain p-0.5"
          priority
        />
      </span>
      {showWordmark && (
        <span className="flex flex-col leading-none">
          <span className="font-serif text-2xl font-semibold tracking-wide text-ink">
            Wedora
          </span>
          <span className="text-[10px] font-medium uppercase tracking-[0.22em] text-gold">
            Connect &amp; Dreams
          </span>
        </span>
      )}
    </span>
  );

  if (!href) {
    return content;
  }

  return (
    <Link href={href} className="inline-flex items-center focus:outline-none">
      {content}
    </Link>
  );
}
