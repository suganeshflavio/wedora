'use client';

import { Tag, Typography } from 'antd';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { AdminProForm } from '@/components/pros/admin-pro-form';
import { ErrorState, LoadingState } from '@/components/ui/state-feedback';
import { useAdminPro } from '@/hooks/use-pros';
import { PRO_CATEGORIES } from '@/lib/pros';

export default function EditProPage() {
  const { proId } = useParams<{ proId: string }>();
  const { data: pro, isLoading, isError, refetch } = useAdminPro(proId);

  return (
    <div className="space-y-4">
      <Link href="/super-admin/pros" className="inline-flex items-center gap-1 text-sm text-ink-secondary hover:text-primary">
        <ArrowLeft className="h-4 w-4" /> Photographers &amp; Makeup
      </Link>
      {isLoading ? (
        <LoadingState label="Loading…" />
      ) : isError || !pro ? (
        <ErrorState message="Could not load this listing" onRetry={() => void refetch()} />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <Typography.Title level={3} className="!mb-0 !font-serif">
              {pro.name}
            </Typography.Title>
            <Tag>{pro.categoryLabel}</Tag>
            <Tag color={pro.status === 'PUBLISHED' ? 'green' : pro.status === 'ARCHIVED' ? 'volcano' : 'default'}>{pro.status}</Tag>
            {pro.status === 'PUBLISHED' ? (
              <a href={`${PRO_CATEGORIES[pro.category].path}/${pro.slug}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm text-primary">
                View public page <ExternalLink className="h-3.5 w-3.5" />
              </a>
            ) : null}
          </div>
          <AdminProForm key={pro.updatedAt} pro={pro} />
        </>
      )}
    </div>
  );
}
