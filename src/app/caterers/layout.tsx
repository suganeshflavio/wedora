import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { ProsPageChrome } from '@/components/pros/pros-page-chrome';

export const metadata: Metadata = {
  title: 'Wedding Caterers near you',
  description: 'Find wedding caterers near you, from banana leaf feasts to live counters. Compare menus and per-plate prices, check open dates and send an enquiry on Wedora.',
};

export default function Layout({ children }: { children: ReactNode }) {
  return <ProsPageChrome category="CATERING">{children}</ProsPageChrome>;
}
