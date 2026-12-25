'use client';

import { Input, Segmented, Select, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { BadgeCheck, ExternalLink, Plus } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { AdminProListItem, ProCategory, ProStatus } from '@wedora/shared-types';
import { ErrorState } from '@/components/ui/state-feedback';
import { WedoraButton } from '@/components/ui/wedora-button';
import { useAdminPros } from '@/hooks/use-pros';
import { formatDate } from '@/lib/format';
import { PRO_CATEGORIES, proPhotoSrc } from '@/lib/pros';
import { formatRupeesShort } from '@/lib/venues';

const STATUS_COLOR: Record<ProStatus, string> = { DRAFT: 'default', PUBLISHED: 'green', ARCHIVED: 'volcano' };

export default function AdminProsPage() {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const [category, setCategory] = useState<ProCategory | 'ALL'>('ALL');
  const [status, setStatus] = useState<ProStatus | undefined>();
  const { data, isLoading, isError, error, refetch } = useAdminPros({
    page,
    limit: 20,
    q: q || undefined,
    status,
    category: category === 'ALL' ? undefined : category,
  });

  const columns: ColumnsType<AdminProListItem> = [
    {
      title: 'Listing',
      key: 'name',
      render: (_, p) => {
        const cover = proPhotoSrc(p.coverPhotoUrl);
        const Icon = PRO_CATEGORIES[p.category].icon;
        return (
          <div className="flex items-center gap-3">
            <div className="h-12 w-16 shrink-0 overflow-hidden rounded-lg bg-subtle">
              {cover ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={cover} alt="" className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full items-center justify-center">
                  <Icon className="h-5 w-5 text-gold/60" />
                </div>
              )}
            </div>
            <div>
              <p className="flex items-center gap-1 font-semibold text-ink">
                {p.name}
                {p.isVerified ? <BadgeCheck className="h-4 w-4 text-gold" /> : null}
              </p>
              <p className="text-xs text-ink-muted">
                {p.categoryLabel} · {[p.area, p.city].filter(Boolean).join(', ')}
              </p>
            </div>
          </div>
        );
      },
    },
    { title: 'From', key: 'price', render: (_, p) => (p.startingPriceRupees !== null ? `${formatRupeesShort(p.startingPriceRupees)} ${p.priceUnitLabel}` : '—') },
    { title: 'Photos', dataIndex: 'photoCount', key: 'photos' },
    { title: 'Map pin', key: 'pin', render: (_, p) => (p.latitude !== null ? <Tag color="blue">Set</Tag> : <Tag>Missing</Tag>) },
    { title: 'Enquiries', dataIndex: 'enquiryCount', key: 'enq' },
    { title: 'Status', key: 'status', render: (_, p) => <Tag color={STATUS_COLOR[p.status]}>{p.status}</Tag> },
    { title: 'Updated', key: 'updated', render: (_, p) => <span className="text-xs">{formatDate(p.updatedAt)}</span> },
    {
      title: '',
      key: 'view',
      render: (_, p) =>
        p.status === 'PUBLISHED' ? (
          <a href={`${PRO_CATEGORIES[p.category].path}/${p.slug}`} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} aria-label="Open public page">
            <ExternalLink className="h-4 w-4 text-ink-muted hover:text-primary" />
          </a>
        ) : null,
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Typography.Title level={3} className="!mb-1 !font-serif">
            Photographers, Makeup &amp; Caterers
          </Typography.Title>
          <Typography.Text type="secondary">Add wedding pros, their portfolio, films, menus and packages, and publish them.</Typography.Text>
        </div>
        <Link href={`/super-admin/pros/new${category === 'ALL' ? '' : `?category=${category}`}`}>
          <WedoraButton>
            <Plus className="h-4 w-4" /> Add listing
          </WedoraButton>
        </Link>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Segmented
          value={category}
          onChange={(v) => {
            setCategory(v as ProCategory | 'ALL');
            setPage(1);
          }}
          options={[
            { value: 'ALL', label: 'All' },
            { value: 'PHOTOGRAPHY', label: 'Photography' },
            { value: 'MAKEUP', label: 'Makeup' },
            { value: 'CATERING', label: 'Catering' },
            { value: 'MUSIC', label: 'Music' },
          ]}
        />
        <Input.Search allowClear placeholder="Search name, city or area" onSearch={(v) => { setQ(v.trim()); setPage(1); }} className="max-w-sm" />
        <Select
          allowClear
          placeholder="All statuses"
          value={status}
          onChange={(v) => { setStatus(v); setPage(1); }}
          className="w-44"
          options={[
            { value: 'DRAFT', label: 'Draft' },
            { value: 'PUBLISHED', label: 'Published' },
            { value: 'ARCHIVED', label: 'Archived' },
          ]}
        />
      </div>
      {isError ? (
        <ErrorState message={error instanceof Error ? error.message : 'Could not load listings'} onRetry={() => void refetch()} />
      ) : (
        <Table<AdminProListItem>
          rowKey="id"
          loading={isLoading}
          columns={columns}
          dataSource={data?.items ?? []}
          scroll={{ x: 900 }}
          onRow={(p) => ({ onClick: () => router.push(`/super-admin/pros/${p.id}`), className: 'cursor-pointer' })}
          pagination={{ current: page, pageSize: 20, total: data?.meta.totalItems ?? 0, onChange: setPage, showSizeChanger: false }}
          locale={{ emptyText: 'No listings yet. Add the first one.' }}
        />
      )}
    </div>
  );
}
