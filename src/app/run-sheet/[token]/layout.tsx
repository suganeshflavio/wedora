import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'Wedding day run sheet',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

export default function RunSheetLayout({ children }: { children: ReactNode }) {
  return <div className="min-h-screen bg-canvas">{children}</div>;
}
