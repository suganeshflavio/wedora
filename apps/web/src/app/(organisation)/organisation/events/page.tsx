'use client';

import {
  App,
  Button,
  Card,
  Input,
  Popconfirm,
  Select,
  Space,
  Table,
  Tag,
  Typography,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { Archive, CheckCircle2, Plus, QrCode, Search, Settings2 } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import type { AdminEventItem } from '@wedora/shared-types';
import { StatusBadge } from '@/components/super-admin/status-badge';
import { ErrorState } from '@/components/ui/state-feedback';
import {
  useActiveOrganisationContext,
  useArchiveOrgEvent,
  useOrgEvents,
  usePublishOrgEvent,
} from '@/hooks/use-organisation';
import { formatDate } from '@/lib/format';
import { ApiClientError } from '@/services/api-client';

export default function OrganisationEventsPage() {
  const { message } = App.useApp();
  const { current } = useActiveOrganisationContext();
  const orgId = current?.organisationId ?? '';
  const canManage = current?.role === 'ORG_OWNER' || current?.role === 'ORG_ADMIN';

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string | undefined>(undefined);

  const { data, isLoading, isError, error, refetch } = useOrgEvents(orgId || null, {
    page,
    limit,
    search: search.trim() || undefined,
    status: statusFilter,
  });

  const publishMutation = usePublishOrgEvent(orgId);
  const archiveMutation = useArchiveOrgEvent(orgId);

  const handlePublish = async (eventId: string, title: string) => {
    try {
      await publishMutation.mutateAsync(eventId);
      message.success(`"${title}" is now PUBLISHED`);
    } catch (err) {
      message.error(err instanceof ApiClientError ? err.message : 'Failed to publish event');
    }
  };

  const handleArchive = async (eventId: string, title: string) => {
    try {
      await archiveMutation.mutateAsync(eventId);
      message.success(`"${title}" archived`);
    } catch (err) {
      message.error(err instanceof ApiClientError ? err.message : 'Failed to archive event');
    }
  };

  const columns: ColumnsType<AdminEventItem> = [
    {
      title: 'Wedding Event',
      key: 'title',
      render: (_, r) => (
        <div>
          <Link
            href={`/organisation/events/${r.id}`}
            className="font-semibold text-primary hover:underline"
          >
            {r.title}
          </Link>
          <div className="text-xs text-ink-muted">
            {r.coupleNames} · {r.venueCity ?? 'Venue TBD'}
          </div>
        </div>
      ),
    },
    {
      title: 'Wedding Date',
      dataIndex: 'weddingDate',
      key: 'weddingDate',
      render: (d: string) => formatDate(d),
    },
    {
      title: 'Features',
      key: 'features',
      render: (_, r) => (
        <Space size="small">
          {r.matchmakingEnabled && <Tag color="magenta">Connect</Tag>}
          {r.giftsEnabled && <Tag color="gold">Dreams</Tag>}
        </Space>
      ),
    },
    {
      title: 'Guests / Goals',
      key: 'counts',
      render: (_, r) => (
        <span className="text-xs text-ink-secondary">
          {r.guestCount} guests · {r.giftGoalCount} goals
        </span>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status: AdminEventItem['status']) => <StatusBadge status={status} />,
    },
    {
      title: 'Actions',
      key: 'actions',
      fixed: 'right',
      width: 340,
      render: (_, r) => (
        <Space size="small" wrap>
          <Link href={`/events/${r.id}/qr-code`}>
            <Button size="small" icon={<QrCode className="h-3.5 w-3.5" />}>
              QR Links
            </Button>
          </Link>
          <Link href={`/organisation/events/${r.id}`}>
            <Button size="small" icon={<Settings2 className="h-3.5 w-3.5" />}>
              {canManage ? 'Edit & Managers' : 'View'}
            </Button>
          </Link>
          {canManage && r.status === 'DRAFT' && (
            <Button
              size="small"
              type="primary"
              icon={<CheckCircle2 className="h-3.5 w-3.5" />}
              loading={publishMutation.isPending}
              onClick={() => void handlePublish(r.id, r.title)}
            >
              Publish
            </Button>
          )}
          {canManage && r.status !== 'ARCHIVED' && (
            <Popconfirm
              title="Archive wedding event?"
              onConfirm={() => void handleArchive(r.id, r.title)}
            >
              <Button size="small" icon={<Archive className="h-3.5 w-3.5" />}>
                Archive
              </Button>
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Typography.Title level={2} className="!mb-1 !font-serif !text-3xl">
            Wedding Events
          </Typography.Title>
          <Typography.Text className="text-ink-secondary">
            {canManage
              ? 'Create, edit, publish, archive, and assign Event Managers for your weddings.'
              : 'Viewing wedding events assigned to you as Event Manager.'}
          </Typography.Text>
        </div>
        {canManage && (
          <Link href="/organisation/events/create">
            <Button type="primary" icon={<Plus className="h-4 w-4" />}>
              Create Wedding Event
            </Button>
          </Link>
        )}
      </div>

      <Card className="border-border-subtle bg-surface">
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <Input
            allowClear
            prefix={<Search className="h-4 w-4 text-ink-muted" />}
            placeholder="Search title, couple, or city..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="w-full sm:w-72"
          />
          <Select
            allowClear
            placeholder="Filter status"
            value={statusFilter}
            onChange={(v) => {
              setStatusFilter(v);
              setPage(1);
            }}
            className="w-full sm:w-44"
            options={[
              { label: 'Draft', value: 'DRAFT' },
              { label: 'Published', value: 'PUBLISHED' },
              { label: 'Archived', value: 'ARCHIVED' },
              { label: 'Cancelled', value: 'CANCELLED' },
            ]}
          />
        </div>

        {isError ? (
          <ErrorState
            message={error instanceof ApiClientError ? error.message : 'Unable to load events'}
            onRetry={() => void refetch()}
          />
        ) : (
          <Table
            rowKey="id"
            loading={isLoading}
            columns={columns}
            dataSource={data?.items ?? []}
            scroll={{ x: 880 }}
            pagination={{
              current: data?.meta.page ?? page,
              pageSize: data?.meta.limit ?? limit,
              total: data?.meta.totalItems ?? 0,
              showSizeChanger: true,
              onChange: (p, l) => {
                setPage(p);
                setLimit(l);
              },
            }}
          />
        )}
      </Card>
    </div>
  );
}
