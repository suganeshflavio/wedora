'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { EmptyState, LoadingState } from '@/components/ui/state-feedback';
import { WedoraButton } from '@/components/ui/wedora-button';
import { useHydrated, useSessionToken } from '@/hooks/use-session-token';

/** Shows a sign-in prompt instead of the page when there is no session yet. */
export function SignInGate({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  const pathname = usePathname();
  const hydrated = useHydrated();
  const signedIn = useSessionToken();
  const state = !hydrated ? 'checking' : signedIn ? 'in' : 'out';

  if (state === 'checking') return <LoadingState />;
  if (state === 'out') {
    return (
      <EmptyState
        title={title}
        description={description}
        action={
          <Link href={`/signin?next=${encodeURIComponent(pathname)}`}>
            <WedoraButton>Sign in</WedoraButton>
          </Link>
        }
      />
    );
  }
  return <>{children}</>;
}
