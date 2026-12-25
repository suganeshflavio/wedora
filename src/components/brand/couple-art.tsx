/* eslint-disable @next/next/no-img-element -- small static decorative image; no optimisation needed */

/**
 * Line-art wedding couple (groom in safa, bride in dupatta) in a dotted ring with a floral wreath.
 * Original artwork drawn for Wedora (/public/brand/couple-line-art.svg, generated line art). Decorative.
 * In dark mode it sits on a cream disc so the purple/pink lines stay readable.
 */
export function CoupleArt({ className = '' }: { className?: string }) {
  return (
    <span aria-hidden className={`pointer-events-none inline-block rounded-full dark:bg-[#FFF6EA] dark:p-[6%] dark:shadow-[var(--shadow-gold)] ${className}`}>
      <img src="/brand/couple-line-art.svg" alt="" width={248} height={248} className="h-full w-full object-contain" draggable={false} />
    </span>
  );
}
