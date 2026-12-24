import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { ProsPageChrome } from '@/components/pros/pros-page-chrome';

export const metadata: Metadata = {
  title: 'Bridal Makeup Artists near you',
  description: 'Find bridal makeup artists near you. See looks, packages, trials and open dates, and send an enquiry on Wedora.',
};

export default function Layout({ children }: { children: ReactNode }) {
  return <ProsPageChrome category="MAKEUP">{children}</ProsPageChrome>;
}
