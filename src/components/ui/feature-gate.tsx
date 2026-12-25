'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { EmptyState, LoadingState } from '@/components/ui/state-feedback';
import { WedoraButton } from '@/components/ui/wedora-button';
import { useFeatures } from '@/hooks/use-features';
import { FEATURE_TITLES, type FeatureKey } from '@/lib/features';

/** Renders children only while the feature is switched on in Super Admin → Features. */
export function FeatureGate({ feature, children, backHref = '/' }: { feature: FeatureKey; children: ReactNode; backHref?: string }) {
  const { isEnabled, isLoading } = useFeatures();
  if (isLoading) return <LoadingState />;
  if (!isEnabled(feature)) {
    return (
      <EmptyState
        title={`${FEATURE_TITLES[feature]} is taking a short break`}
        description="This part of Wedora is switched off for now. Please check back soon."
        action={
          <Link href={backHref}>
            <WedoraButton variant="outline">Go back</WedoraButton>
          </Link>
        }
      />
    );
  }
  return <>{children}</>;
}
