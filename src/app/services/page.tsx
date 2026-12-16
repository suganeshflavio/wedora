import type { Metadata } from 'next';
import { Mandala } from '@/components/brand/ornaments';
import { PublicFooter, PublicHeader } from '@/components/brand/public-chrome';
import { FullServicesCatalog } from '@/components/brand/services-showcase';

export const metadata: Metadata = {
  title: 'Wedding Services & Features',
  description:
    'Explore Inviting Cards, DJ & Music, Photography, Catering, Event Halls, Beauticians, Makeup Artists, and Event Planners on Wedora.',
};

export default function ServicesShowcasePage() {
  return (
    <div className="wedora-rangoli-bg relative min-h-screen overflow-x-hidden bg-canvas text-ink">
      <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden">
        <Mandala className="wedora-spin-slow absolute -left-36 top-28 h-[26rem] w-[26rem] opacity-[0.06]" />
        <Mandala className="wedora-spin-slow absolute -right-32 bottom-16 h-[24rem] w-[24rem] opacity-[0.06]" />
      </div>

      <PublicHeader activeRoute="/services" />
      <main className="relative">
        <FullServicesCatalog />
      </main>
      <PublicFooter activeRoute="/services" />
    </div>
  );
}
