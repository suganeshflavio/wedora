'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { AuthPageLayout } from '@/components/auth/auth-page-layout';
import { BrideEmblem } from '@/components/brand/illustrations';
import { GuestOtpCard } from '@/components/guest/guest-otp-card';
import { LoadingState } from '@/components/ui/state-feedback';
import { useCurrentPrincipal } from '@/hooks/use-auth';
import { resolvePostSignInPath } from '@/lib/post-sign-in';
import { fetchCurrentPrincipal } from '@/services/auth.service';
import { getStoredAccessToken } from '@/services/api-client';

/** Safe in-app path from ?next=, or null. */
const safeNext = (raw: string | null) => (raw && raw.startsWith('/') && !raw.startsWith('//') ? raw : null);

/**
 * Sign-in for couples, families and guests: email code or Google, then straight back to the page they came from
 * (an enquiry, a shortlist…). Staff and Super Admins use the password console at /login.
 */
function SignInContent() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get('next'));
  const [hasToken, setHasToken] = useState(false);
  useEffect(() => setHasToken(Boolean(getStoredAccessToken())), []);
  const { data: principal } = useCurrentPrincipal(hasToken);
  const [leaving, setLeaving] = useState(false);

  const goOn = async (user: { globalRole: Parameters<typeof resolvePostSignInPath>[0]['globalRole'] }) => {
    setLeaving(true);
    const path = await resolvePostSignInPath(user, next);
    router.replace(path === '/' ? '/guest/events' : path);
  };

  useEffect(() => {
    if (principal && !leaving) void goOn(principal);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [principal]);

  if (leaving) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas p-6">
        <div className="w-full max-w-md">
          <LoadingState label="Signing you in…" />
        </div>
      </div>
    );
  }

  return (
    <AuthPageLayout
      emblem={<BrideEmblem animated className="h-full w-full" />}
      title="Sign in to Wedora"
      subtitle="Shortlist favourites, send enquiries and join weddings. No password needed."
      footer={
        <>
          Wedding planner, venue team or Wedora admin?{' '}
          <Link href={`/login${next ? `?next=${encodeURIComponent(next)}` : ''}`} className="font-medium text-primary hover:underline">
            Console sign in
          </Link>
        </>
      }
    >
      <div className="space-y-4">
        <GuestOtpCard
          purpose="LOGIN"
          heading="Continue with email or Google"
          subtitle="We will email you a 6-digit code. New to Wedora? This creates your account."
          onVerified={() => void fetchCurrentPrincipal().then(goOn).catch(() => router.replace(next ?? '/guest/events'))}
        />
      </div>
    </AuthPageLayout>
  );
}

export default function SignInPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <SignInContent />
    </Suspense>
  );
}
