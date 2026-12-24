'use client';

import { App, Rate, Select, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import Link from 'next/link';
import { useState } from 'react';
import type { AdminProReviewItem } from '@wedora/shared-types';
import { ErrorState } from '@/components/ui/state-feedback';
import { useAdminProReviews, useSetProReviewStatus } from '@/hooks/use-pros';
import { formatDateTime } from '@/lib/format';
import { PRO_CATEGORIES } from '@/lib/pros';

type Status = 'VISIBLE' | 'HIDDEN';

export default function AdminProReviewsPage() {
  const { message } = App.useApp();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<Status | undefined>();
  const { data, isLoading, isError, refetch } = useAdminProReviews({ page, limit: 20, status });
  const setReviewStatus = useSetProReviewStatus();

  const toggle = (r: AdminProReviewItem) => {
    const next: Status = r.status === 'VISIBLE' ? 'HIDDEN' : 'VISIBLE';
    setReviewStatus.mutate(
      { id: r.id, status: next },
      {
        onSuccess: () => void message.success(next === 'HIDDEN' ? 'Review hidden' : 'Review visible again'),
        onError: (e) => void message.error(e instanceof Error ? e.message : 'Could not update'),
      },
    );
  };

  const columns: ColumnsType<AdminProReviewItem> = [
    { title: 'Posted', key: 'created', render: (_, r) => <span className="text-xs">{formatDateTime(r.createdAt)}</span> },
    {
      title: 'Pro',
      key: 'pro',
      render: (_, r) => (
        <Link href={`${PRO_CATEGORIES[r.pro.category].path}/${r.pro.slug}#reviews`} target="_blank" className="font-medium">
          {r.pro.name}
          <span className="block text-xs text-ink-muted">{r.pro.categoryLabel} · {r.pro.city}</span>
        </Link>
      ),
    },
    {
      title: 'Reviewer',
      key: 'user',
      render: (_, r) => (
        <div className="text-xs">
          <p className="text-sm font-medium text-ink">{r.user?.fullName ?? r.reviewerName}</p>
          {r.user?.email ? <p className="text-ink-muted">{r.user.email}</p> : null}
        </div>
      ),
    },
    {
      title: 'Review',
      key: 'review',
      render: (_, r) => (
        <div className="max-w-md text-xs text-ink-secondary">
          <Rate disabled value={r.rating} className="text-xs" />
          {r.title ? <p className="font-semibold text-ink">{r.title}</p> : null}
          {r.body ? <p className="line-clamp-4">{r.body}</p> : null}
        </div>
      ),
    },
    {
      title: 'Status',
      key: 'status',
      render: (_, r) => <Tag color={r.status === 'VISIBLE' ? 'green' : 'default'}>{r.status === 'VISIBLE' ? 'Visible' : 'Hidden'}</Tag>,
    },
    {
      title: '',
      key: 'action',
      render: (_, r) => (
        <button type="button" disabled={setReviewStatus.isPending} onClick={() => toggle(r)} className="cursor-pointer text-sm font-medium text-primary">
          {r.status === 'VISIBLE' ? 'Hide' : 'Show'}
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div>
        <Typography.Title level={3} className="!mb-1 !font-serif">
          Photographer &amp; makeup reviews
        </Typography.Title>
        <Typography.Text type="secondary">
          Reviews come from couples whose enquiry was marked Booked, after their wedding. Hide anything abusive or off-topic; the rating updates straight away.
        </Typography.Text>
      </div>
      <Select
        allowClear
        placeholder="All reviews"
        value={status}
        onChange={(v) => {
          setStatus(v);
          setPage(1);
        }}
        className="w-52"
        options={[
          { value: 'VISIBLE', label: 'Visible' },
          { value: 'HIDDEN', label: 'Hidden' },
        ]}
      />
      {isError ? (
        <ErrorState message="Could not load reviews" onRetry={() => void refetch()} />
      ) : (
        <Table<AdminProReviewItem>
          rowKey="id"
          loading={isLoading}
          columns={columns}
          dataSource={data?.items ?? []}
          scroll={{ x: 900 }}
          pagination={{ current: page, pageSize: 20, total: data?.meta.totalItems ?? 0, onChange: setPage, showSizeChanger: false }}
          locale={{ emptyText: 'No reviews yet' }}
        />
      )}
    </div>
  );
}
