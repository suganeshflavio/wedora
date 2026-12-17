'use client';

import { Flame, HeartHandshake, MessageCircleHeart } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

/** One switcher for the three Wedora Connect screens, shown at the top of each. */
export function ConnectTabs({ eventId }: { eventId: string }) {
  const pathname = usePathname();
  const tabs = [
    { href: `/guest/events/${eventId}/discover`, label: 'Discover', icon: Flame, match: '/discover' },
    { href: `/guest/events/${eventId}/matches`, label: 'Matches', icon: HeartHandshake, match: '/matches' },
    { href: `/guest/events/${eventId}/chat`, label: 'Chats', icon: MessageCircleHeart, match: '/chat' },
  ];

  return (
    <nav aria-label="Wedora Connect" className="grid grid-cols-3 gap-1 rounded-2xl border border-border-subtle bg-surface p-1">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const active = pathname.endsWith(tab.match);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? 'page' : undefined}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-sm font-semibold transition-colors ${
              active ? 'bg-[image:var(--brand-gradient)] text-white' : 'text-ink-secondary hover:bg-subtle hover:text-ink'
            }`}
          >
            <Icon className="h-4 w-4" />
            <span>{tab.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
