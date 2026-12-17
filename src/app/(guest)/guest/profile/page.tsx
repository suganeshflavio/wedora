'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { GuestShell } from '@/components/guest/guest-shell';
import { LoadingState } from '@/components/ui/state-feedback';

/** The old per-wedding profiles list: each wedding's profile now lives under its Me tab. */
export default function GuestProfilesRedirectPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/guest/events');
  }, [router]);

  return (
    <GuestShell>
      <LoadingState label="Opening your weddings..." />
    </GuestShell>
  );
}
