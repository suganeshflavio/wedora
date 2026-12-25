import type { ReactNode } from 'react';
import { FeatureGate } from '@/components/ui/feature-gate';

export default function Layout({ children }: { children: ReactNode }) {
  return <FeatureGate feature="PLANNER">{children}</FeatureGate>;
}
