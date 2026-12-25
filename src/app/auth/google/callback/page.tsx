'use client';

import { useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { AuthPageLayout } from '@/components/auth/auth-page-layout';
import { GoogleSignInButton } from '@/components/auth/google-sign-in-button';
import { LoadingState } from '@/components/ui/state-feedback';
import { resolvePostSignInPath } from '@/lib/post-sign-in';
import { setStoredAccessToken } from '@/services/api-client';
import { fetchCurrentPrincipal } from '@/services/auth.service';

/** The API redirects here after Google sign-in with `#token=...&next=...` or `#error=...`. */
export default function GoogleCallbackPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const handled = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [retryPath, setRetryPath] = useState<string | null>(null);

  useEffect(() => {
    if (handled.current) return;
    handled.current = true;

    const params = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    // Drop the token from the address bar / history right away
    window.history.replaceState(null, '', window.location.pathname);

    const token = params.get('token');
    const next = params.get('next');
    setRetryPath(next);
    if (!token) {
      setError(params.get('error') ?? 'Google sign-in failed. Please try again.');
      return;
    }

    setStoredAccessToken(token);
    void (async () => {
      try {
        await queryClient.invalidateQueries();
        const principal = await fetchCurrentPrincipal();
        router.replace(await resolvePostSignInPath(principal, next));
      } catch {
        setStoredAccessToken(null);
        setError('We signed you in with Google but could not load your account. Please try again.');
      }
    })();
  }, [queryClient, router]);

  if (!error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas p-6">
        <div className="w-full max-w-md">
          <LoadingState label="Signing you in with Google..." />
        </div>
      </div>
    );
  }

  return (
    <AuthPageLayout title="Google Sign-In" subtitle="We couldn't sign you in">
      <div className="space-y-4">
        <p className="rounded-xl border border-secondary/30 bg-secondary/10 px-3 py-2 text-sm text-secondary">
          {error}
        </p>
        <GoogleSignInButton nextPath={retryPath} />
        <div className="text-center text-sm">
          <Link href={`/signin${retryPath ? `?next=${encodeURIComponent(retryPath)}` : ''}`} className="font-medium text-primary hover:underline">
            Sign in another way
          </Link>
        </div>
      </div>
    </AuthPageLayout>
  );
}
