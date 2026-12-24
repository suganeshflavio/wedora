import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { ProsPageChrome } from '@/components/pros/pros-page-chrome';

export const metadata: Metadata = {
  title: 'Wedding Photographers & Filmmakers near you',
  description: 'Find candid wedding photographers and filmmakers near you. See portfolios, films, packages and open dates, and send an enquiry on Wedora.',
};

export default function Layout({ children }: { children: ReactNode }) {
  return <ProsPageChrome category="PHOTOGRAPHY">{children}</ProsPageChrome>;
}
