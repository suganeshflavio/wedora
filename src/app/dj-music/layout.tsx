import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { ProsPageChrome } from '@/components/pros/pros-page-chrome';

export const metadata: Metadata = {
  title: 'Wedding DJs, bands & musicians near you',
  description: 'Find wedding DJs, live bands, dhol, nadaswaram and shehnai near you. Watch performance videos, compare packages, check open dates and send an enquiry on Wedora.',
};

export default function Layout({ children }: { children: ReactNode }) {
  return <ProsPageChrome category="MUSIC">{children}</ProsPageChrome>;
}
