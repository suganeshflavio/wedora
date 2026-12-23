import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { VenuesPageChrome } from '@/components/venues/venues-page-chrome';

export const metadata: Metadata = {
  title: 'Marriage Halls & Wedding Venues near you',
  description:
    'Find marriage halls, banquet halls, lawns and resorts near you. Compare capacity, rent and plate prices, check booked dates and send an enquiry on Wedora.',
};

export default function VenuesLayout({ children }: { children: ReactNode }) {
  return <VenuesPageChrome>{children}</VenuesPageChrome>;
}
