'use client';

import { Typography } from 'antd';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import type { ProCategory } from '@wedora/shared-types';
import { AdminProForm } from '@/components/pros/admin-pro-form';
import { PRO_CATEGORY_LIST } from '@/lib/pros';

function NewPro() {
  const params = useSearchParams();
  const raw = params.get('category') as ProCategory | null;
  const category: ProCategory = raw && PRO_CATEGORY_LIST.includes(raw) ? raw : 'PHOTOGRAPHY';
  return <AdminProForm category={category} />;
}

export default function NewProPage() {
  return (
    <div className="space-y-4">
      <Link href="/super-admin/pros" className="inline-flex items-center gap-1 text-sm text-ink-secondary hover:text-primary">
        <ArrowLeft className="h-4 w-4" /> Wedding pros
      </Link>
      <Typography.Title level={3} className="!font-serif">
        Add a listing
      </Typography.Title>
      <Suspense>
        <NewPro />
      </Suspense>
    </div>
  );
}
