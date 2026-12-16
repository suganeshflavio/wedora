'use client';

import { Button, Card, Descriptions, Drawer, Input, Select, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { Eye, Search } from 'lucide-react';
import { useState } from 'react';
import type { AdminAuditLogItem } from '@wedora/shared-types';
import { ErrorState } from '@/components/ui/state-feedback';
import { useAdminAuditLogs, useAdminOrganisations } from '@/hooks/use-super-admin';
import { formatDateTime } from '@/lib/format';
import { ApiClientError } from '@/services/api-client';

export default function SuperAdminAuditLogsPage() {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(15);
  const [search, setSearch] = useState('');
  const [organisationId, setOrganisationId] = useState<string | undefined>(undefined);
  const [entityType, setEntityType] = useState<string | undefined>(undefined);
  const [selectedLog, setSelectedLog] = useState<AdminAuditLogItem | null>(null);

  const { data: orgsData } = useAdminOrganisations({ page: 1, limit: 100 });
  const { data, isLoading, isError, error, refetch } = useAdminAuditLogs({
    page,
    limit,
    search: search.trim() || undefined,
    organisationId,
    entityType,
  });

  const columns: ColumnsType<AdminAuditLogItem> = [
    {
      title: 'Timestamp',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 175,
      render: (val: string) => <span className="text-xs">{formatDateTime(val)}</span>,
    },
    {
      title: 'Action',
      dataIndex: 'action',
      key: 'action',
      render: (action: string) => <Tag color="gold">{action}</Tag>,
    },
    {
      title: 'Entity',
      key: 'entity',
      render: (_, r) => (
        <div>
          <div className="text-sm font-medium text-ink">{r.entityType}</div>
          <div className="text-xs font-mono text-ink-muted">{r.entityId ?? '—'}</div>
        </div>
      ),
    },
    {
      title: 'Organisation',
      dataIndex: 'organisationName',
      key: 'organisationName',
      render: (name: string | null) => name ?? 'Platform Global',
    },
    {
      title: 'Actor',
      key: 'actor',
      render: (_, r) => (
        <div>
          <div className="text-xs font-medium text-ink">{r.actorName ?? r.actorRole}</div>
          <div className="text-xs text-ink-muted">{r.actorEmail ?? 'System'}</div>
        </div>
      ),
    },
    {
      title: 'Inspect',
      key: 'inspect',
      width: 90,
      render: (_, record) => (
        <Button
          size="small"
          icon={<Eye className="h-3.5 w-3.5" />}
          onClick={() => setSelectedLog(record)}
        >
          View
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div>
        <Typography.Title level={2} className="!mb-1 !font-serif !text-3xl">
          Audit Logs
        </Typography.Title>
        <Typography.Text className="text-ink-secondary">
          Immutable compliance trail of all organisation, owner invitation, subscription, and event governance mutations.
        </Typography.Text>
      </div>

      <Card className="border-border-subtle bg-surface">
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <Input
            allowClear
            prefix={<Search className="h-4 w-4 text-ink-muted" />}
            placeholder="Search action, entity ID, actor email..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="w-full sm:w-72"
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
            className="w-full sm:w-56"
            options={(orgsData?.items ?? []).map((o) => ({ label: o.name, value: o.id }))}
          />
          <Select
            allowClear
            placeholder="Entity Type"
            value={entityType}
            onChange={(val) => {
              setEntityType(val);
              setPage(1);
            }}
            className="w-full sm:w-48"
            options={[
              { label: 'Organisation', value: 'Organisation' },
              { label: 'OrganisationMember', value: 'OrganisationMember' },
              { label: 'SubscriptionPlan', value: 'SubscriptionPlan' },
              { label: 'Subscription', value: 'Subscription' },
              { label: 'Event', value: 'Event' },
            ]}
          />
        </div>

        {isError ? (
          <ErrorState
            message={error instanceof ApiClientError ? error.message : 'Failed to load audit logs'}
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

      <Drawer
        open={selectedLog !== null}
        title={selectedLog ? `Audit Entry — ${selectedLog.action}` : 'Audit Entry'}
        width={520}
        onClose={() => setSelectedLog(null)}
      >
        {selectedLog && (
          <div className="space-y-4">
            <Descriptions bordered column={1} size="small">
              <Descriptions.Item label="Action">{selectedLog.action}</Descriptions.Item>
              <Descriptions.Item label="Timestamp">{formatDateTime(selectedLog.createdAt)}</Descriptions.Item>
              <Descriptions.Item label="Entity">
                {selectedLog.entityType} ({selectedLog.entityId ?? '—'})
              </Descriptions.Item>
              <Descriptions.Item label="Organisation">
                {selectedLog.organisationName ?? 'Platform Global'}
              </Descriptions.Item>
              <Descriptions.Item label="Actor">
                {selectedLog.actorName ?? '—'} ({selectedLog.actorEmail ?? '—'}) [{selectedLog.actorRole}]
              </Descriptions.Item>
              <Descriptions.Item label="IP Address">{selectedLog.ipAddress ?? '—'}</Descriptions.Item>
              <Descriptions.Item label="Request ID">{selectedLog.requestId ?? '—'}</Descriptions.Item>
            </Descriptions>

            <div>
              <Typography.Text strong className="block mb-2">
                Metadata Payload
              </Typography.Text>
              <pre className="overflow-x-auto rounded-xl border border-border-subtle bg-subtle p-4 text-xs text-ink">
                {JSON.stringify(selectedLog.metadataJson ?? {}, null, 2)}
              </pre>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
