import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'List your wedding business on Wedora',
  description: 'Wedding planners, marriage halls, photographers, makeup artists, caterers and DJs: join Wedora to manage weddings and get found by couples near you.',
};

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
