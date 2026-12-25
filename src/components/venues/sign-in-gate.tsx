'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { EmptyState, LoadingState } from '@/components/ui/state-feedback';
import { WedoraButton } from '@/components/ui/wedora-button';
import { getStoredAccessToken } from '@/services/api-client';

/** Shows a sign-in prompt instead of the page when there is no session yet. */
export function SignInGate({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  const pathname = usePathname();
  const [state, setState] = useState<'checking' | 'in' | 'out'>('checking');
  useEffect(() => setState(getStoredAccessToken() ? 'in' : 'out'), []);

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
