import type { ReactNode } from 'react';
import { OrganisationShell } from '@/components/organisation/organisation-shell';

export default function OrganisationLayout({ children }: { children: ReactNode }) {
  return <OrganisationShell>{children}</OrganisationShell>;
}
