'use client';

import { Input, Select, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { BadgeCheck, Building2, ExternalLink, Plus } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { AdminVenueListItem, VenueStatus } from '@wedora/shared-types';
import { ErrorState } from '@/components/ui/state-feedback';
import { WedoraButton } from '@/components/ui/wedora-button';
import { useAdminVenues } from '@/hooks/use-venues';
import { formatDate } from '@/lib/format';
import { formatRupeesShort, venueCapacity, venuePhotoSrc } from '@/lib/venues';

const STATUS_COLOR: Record<VenueStatus, string> = { DRAFT: 'default', PUBLISHED: 'green', ARCHIVED: 'volcano' };

export default function AdminVenuesPage() {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<VenueStatus | undefined>();
  const { data, isLoading, isError, error, refetch } = useAdminVenues({ page, limit: 20, q: q || undefined, status });

  const columns: ColumnsType<AdminVenueListItem> = [
    {
      title: 'Venue',
      key: 'name',
      render: (_, v) => {
        const cover = venuePhotoSrc(v.coverPhotoUrl);
        return (
          <div className="flex items-center gap-3">
            <div className="h-12 w-16 shrink-0 overflow-hidden rounded-lg bg-subtle">
              {cover ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={cover} alt="" className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full items-center justify-center">
                  <Building2 className="h-5 w-5 text-gold/60" />
                </div>
              )}
            </div>
            <div>
              <p className="flex items-center gap-1 font-semibold text-ink">
                {v.name}
                {v.isVerified ? <BadgeCheck className="h-4 w-4 text-gold" /> : null}
              </p>
              <p className="text-xs text-ink-muted">
                {v.venueTypeLabel} · {[v.area, v.city].filter(Boolean).join(', ')}
              </p>
            </div>
          </div>
        );
      },
    },
    { title: 'Capacity', key: 'capacity', render: (_, v) => <span className="text-xs">{venueCapacity(v)}</span> },
    { title: 'Rent', key: 'rent', render: (_, v) => formatRupeesShort(v.rentalPriceRupees) },
    { title: 'Photos', dataIndex: 'photoCount', key: 'photos' },
    { title: 'Map pin', key: 'pin', render: (_, v) => (v.latitude !== null ? <Tag color="blue">Set</Tag> : <Tag>Missing</Tag>) },
    { title: 'Enquiries', dataIndex: 'enquiryCount', key: 'enq' },
    { title: 'Status', key: 'status', render: (_, v) => <Tag color={STATUS_COLOR[v.status]}>{v.status}</Tag> },
    { title: 'Updated', key: 'updated', render: (_, v) => <span className="text-xs">{formatDate(v.updatedAt)}</span> },
    {
      title: '',
      key: 'view',
      render: (_, v) =>
        v.status === 'PUBLISHED' ? (
          <a href={`/venues/${v.slug}`} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} aria-label="Open public page">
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
            Event Halls &amp; Venues
          </Typography.Title>
          <Typography.Text type="secondary">Add venues, pin them on the map, and publish them to the directory.</Typography.Text>
        </div>
        <Link href="/super-admin/venues/new">
          <WedoraButton>
            <Plus className="h-4 w-4" /> Add venue
          </WedoraButton>
        </Link>
      </div>
      <div className="flex flex-wrap gap-2">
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
        <ErrorState message={error instanceof Error ? error.message : 'Could not load venues'} onRetry={() => void refetch()} />
      ) : (
        <Table<AdminVenueListItem>
          rowKey="id"
          loading={isLoading}
          columns={columns}
          dataSource={data?.items ?? []}
          scroll={{ x: 900 }}
          onRow={(v) => ({ onClick: () => router.push(`/super-admin/venues/${v.id}`), className: 'cursor-pointer' })}
          pagination={{ current: page, pageSize: 20, total: data?.meta.totalItems ?? 0, onChange: setPage, showSizeChanger: false }}
          locale={{ emptyText: 'No venues yet. Add the first one.' }}
        />
      )}
    </div>
  );
}
