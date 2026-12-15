'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  Alert,
  App,
  Button,
  Card,
  Form,
  Input,
  Modal,
  Select,
  Switch,
  Table,
  Tag,
  Typography,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { Plus, Search } from 'lucide-react';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import type { AdminEventItem, EventStatus } from '@wedora/shared-types';
import { adminCreateEventSchema, type AdminCreateEventInput } from '@wedora/validation';
import { StatusBadge } from '@/components/super-admin/status-badge';
import { ErrorState } from '@/components/ui/state-feedback';
import {
  useAdminGlobalEvents,
  useAdminOrganisations,
  useCreateAdminEvent,
  useUpdateAdminEventStatus,
} from '@/hooks/use-super-admin';
import { formatDate } from '@/lib/format';
import { ApiClientError } from '@/services/api-client';

export default function SuperAdminEventsPage() {
  const { message } = App.useApp();

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState('');
  const [organisationId, setOrganisationId] = useState<string | undefined>(undefined);
  const [statusFilter, setStatusFilter] = useState<string | undefined>(undefined);
  const [createOpen, setCreateOpen] = useState(false);

  const { data: orgsData } = useAdminOrganisations({ page: 1, limit: 100 });
  const { data, isLoading, isError, error, refetch } = useAdminGlobalEvents({
    page,
    limit,
    search: search.trim() || undefined,
    organisationId,
    status: statusFilter,
  });

  const createMutation = useCreateAdminEvent();
  const statusMutation = useUpdateAdminEventStatus();

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AdminCreateEventInput>({
    resolver: zodResolver(adminCreateEventSchema),
    defaultValues: {
      title: '',
      coupleNames: '',
      status: 'DRAFT',
      matchmakingEnabled: true,
      giftsEnabled: true,
      platformFeeBps: 200,
    },
  });

  const onCreateEvent = async (values: AdminCreateEventInput) => {
    try {
      await createMutation.mutateAsync(values);
      message.success('Wedding event created');
      setCreateOpen(false);
      reset();
    } catch (err) {
      message.error(err instanceof ApiClientError ? err.message : 'Failed to create event');
    }
  };

  const handleStatusChange = async (eventId: string, nextStatus: EventStatus) => {
    try {
      await statusMutation.mutateAsync({
        eventId,
        input: { status: nextStatus },
      });
      message.success(`Event updated to ${nextStatus}`);
    } catch (err) {
      message.error(err instanceof ApiClientError ? err.message : 'Failed to update event status');
    }
  };

  const columns: ColumnsType<AdminEventItem> = [
    {
      title: 'Wedding Event',
      key: 'title',
      render: (_, record) => (
        <div>
          <div className="font-semibold text-ink">{record.title}</div>
          <div className="text-xs text-ink-muted">
            {record.coupleNames} · {record.venueCity ?? 'Venue TBD'}
          </div>
        </div>
      ),
    },
    {
      title: 'Organisation',
      dataIndex: 'organisationName',
      key: 'organisationName',
      render: (orgName: string, record) => (
        <div>
          <div className="text-sm text-ink">{orgName}</div>
          <div className="text-xs text-ink-muted">/{record.organisationSlug}</div>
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
      title: 'Modules',
      key: 'modules',
      render: (_, record) => (
        <div className="flex flex-wrap gap-1">
          {record.matchmakingEnabled && <Tag color="magenta">Connect</Tag>}
          {record.giftsEnabled && <Tag color="gold">Dreams</Tag>}
        </div>
      ),
    },
    {
      title: 'Guests / Goals',
      key: 'counts',
      render: (_, record) => (
        <span className="text-xs text-ink-secondary">
          {record.guestCount} guests · {record.giftGoalCount} goals
        </span>
      ),
    },
    {
      title: 'Status',
      key: 'status',
      render: (_, record) => (
        <div className="flex items-center gap-2">
          <StatusBadge status={record.status} />
          <Select<EventStatus>
            size="small"
            value={record.status}
            onChange={(val) => void handleStatusChange(record.id, val)}
            options={[
              { label: 'Draft', value: 'DRAFT' },
              { label: 'Published', value: 'PUBLISHED' },
              { label: 'Archived', value: 'ARCHIVED' },
              { label: 'Cancelled', value: 'CANCELLED' },
            ]}
            className="w-28"
          />
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Typography.Title level={2} className="!mb-1 !font-serif !text-3xl">
            Global Events Directory
          </Typography.Title>
          <Typography.Text className="text-ink-secondary">
            Cross-tenant oversight of all wedding events across every Wedora organisation.
          </Typography.Text>
        </div>
        <Button type="primary" icon={<Plus className="h-4 w-4" />} onClick={() => setCreateOpen(true)}>
          Create Event for Organisation
        </Button>
      </div>

      <Alert
        type="info"
        showIcon
        message="Where Guest QR Invitation Links Are Generated"
        description="Super Admin manages organisations and event status, not tenant guest QR codes. To generate or copy guest QR links, invite an Organisation Owner under Organisations, sign in to the Organisation Portal, open Wedding Events, and click QR Links / Manage QR Invitations."
      />

      <Card className="border-border-subtle bg-surface">
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <Input
            allowClear
            prefix={<Search className="h-4 w-4 text-ink-muted" />}
            placeholder="Search event title, couple, city..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="w-full sm:w-64"
          />
          <Select
            allowClear
            showSearch
            optionFilterProp="label"
            placeholder="Filter by Organisation"
            value={organisationId}
            onChange={(val) => {
              setOrganisationId(val);
              setPage(1);
            }}
            className="w-full sm:w-60"
            options={(orgsData?.items ?? []).map((o) => ({
              label: o.name,
              value: o.id,
            }))}
          />
          <Select
            allowClear
            placeholder="Filter status"
            value={statusFilter}
            onChange={(val) => {
              setStatusFilter(val);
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
            message={error instanceof ApiClientError ? error.message : 'Failed to load events'}
            onRetry={() => void refetch()}
          />
        ) : (
          <Table
            rowKey="id"
            loading={isLoading}
            columns={columns}
            dataSource={data?.items ?? []}
            scroll={{ x: 'max-content' }}
            pagination={{
              current: data?.meta.page ?? page,
              pageSize: data?.meta.limit ?? limit,
              total: data?.meta.totalItems ?? 0,
              showSizeChanger: true,
              onChange: (nextPage, nextLimit) => {
                setPage(nextPage);
                setLimit(nextLimit);
              },
            }}
          />
        )}
      </Card>

      <Modal
        open={createOpen}
        title="Create Wedding Event for Organisation"
        onCancel={() => setCreateOpen(false)}
        onOk={() => void handleSubmit(onCreateEvent)()}
        confirmLoading={createMutation.isPending}
        destroyOnClose
      >
        <Form layout="vertical" className="mt-4">
          <Form.Item
            label="Target Organisation"
            validateStatus={errors.organisationId ? 'error' : undefined}
            help={errors.organisationId?.message}
            required
          >
            <Controller
              name="organisationId"
              control={control}
              render={({ field }) => (
                <Select
                  {...field}
                  showSearch
                  optionFilterProp="label"
                  placeholder="Select organisation"
                  options={(orgsData?.items ?? []).map((o) => ({
                    label: o.name,
                    value: o.id,
                  }))}
                />
              )}
            />
          </Form.Item>
          <Form.Item
            label="Event Title"
            validateStatus={errors.title ? 'error' : undefined}
            help={errors.title?.message}
            required
          >
            <Controller
              name="title"
              control={control}
              render={({ field }) => (
                <Input {...field} placeholder="e.g. Ananya & Kabir Udaipur Palace Wedding" />
              )}
            />
          </Form.Item>
          <Form.Item
            label="Couple Names"
            validateStatus={errors.coupleNames ? 'error' : undefined}
            help={errors.coupleNames?.message}
            required
          >
            <Controller
              name="coupleNames"
              control={control}
              render={({ field }) => <Input {...field} placeholder="Ananya & Kabir" />}
            />
          </Form.Item>
          <Form.Item
            label="Wedding Date"
            validateStatus={errors.weddingDate ? 'error' : undefined}
            help={errors.weddingDate?.message}
            required
          >
            <Controller
              name="weddingDate"
              control={control}
              render={({ field }) => (
                <Input
                  type="date"
                  value={
                    field.value instanceof Date
                      ? field.value.toISOString().slice(0, 10)
                      : typeof field.value === 'string'
                        ? field.value
                        : ''
                  }
                  onChange={(e) => field.onChange(e.target.value)}
                />
              )}
            />
          </Form.Item>
          <Form.Item label="Venue City">
            <Controller
              name="venueCity"
              control={control}
              render={({ field }) => <Input {...field} value={field.value ?? ''} placeholder="Udaipur" />}
            />
          </Form.Item>
          <div className="flex items-center justify-between py-1">
            <span>Enable Wedora Connect (Matchmaking)</span>
            <Controller
              name="matchmakingEnabled"
              control={control}
              render={({ field }) => <Switch checked={field.value} onChange={field.onChange} />}
            />
          </div>
          <div className="flex items-center justify-between py-1">
            <span>Enable Wedora Dreams (Gift Goals)</span>
            <Controller
              name="giftsEnabled"
              control={control}
              render={({ field }) => <Switch checked={field.value} onChange={field.onChange} />}
            />
          </div>
        </Form>
      </Modal>
    </div>
  );
}
