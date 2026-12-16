'use client';

import { Card, Col, Row, Statistic, Table, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import type { AdminEventItem } from '@wedora/shared-types';
import { StatusBadge } from '@/components/super-admin/status-badge';
import { ErrorState, LoadingState } from '@/components/ui/state-feedback';
import { useActiveOrganisationContext, useOrgAnalytics } from '@/hooks/use-organisation';
import { formatDate, formatInrFromPaise } from '@/lib/format';
import { ApiClientError } from '@/services/api-client';

const COLUMNS: ColumnsType<AdminEventItem> = [
  { title: 'Event', dataIndex: 'title', key: 'title' },
  { title: 'Couple', dataIndex: 'coupleNames', key: 'coupleNames' },
  {
    title: 'Date',
    dataIndex: 'weddingDate',
    key: 'weddingDate',
    render: (d: string) => formatDate(d),
  },
  { title: 'Guests', dataIndex: 'guestCount', key: 'guestCount' },
  { title: 'Gift Goals', dataIndex: 'giftGoalCount', key: 'giftGoalCount' },
  {
    title: 'Status',
    dataIndex: 'status',
    key: 'status',
    render: (status: AdminEventItem['status']) => <StatusBadge status={status} />,
  },
];

export default function OrganisationAnalyticsPage() {
  const { current } = useActiveOrganisationContext();
  const { data, isLoading, isError, error, refetch } = useOrgAnalytics(
    current?.organisationId ?? null,
  );

  if (isLoading) return <LoadingState label="Loading organisation analytics..." />;
  if (isError || !data) {
    return (
      <ErrorState
        message={error instanceof ApiClientError ? error.message : 'Failed to load analytics'}
        onRetry={() => void refetch()}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <Typography.Title level={2} className="!mb-1 !font-serif !text-3xl">
          Organisation Analytics
        </Typography.Title>
        <Typography.Text className="text-ink-secondary">
          Tenant-isolated metrics across all weddings hosted by {current?.organisationName}.
        </Typography.Text>
      </div>

      <Row gutter={[16, 16]}>
        <Col xs={24} sm={8}>
          <Card className="border-border-subtle bg-surface">
            <Statistic title="Published Events" value={data.totals.publishedEvents} />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card className="border-border-subtle bg-surface">
            <Statistic
              title="Matchmaking Opt-In Rate"
              value={
                data.totals.totalRegisteredGuests > 0
                  ? Math.round(
                      (data.totals.activeMatchmakingGuests / data.totals.totalRegisteredGuests) *
                        100,
                    )
                  : 0
              }
              suffix="%"
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card className="border-border-subtle bg-surface">
            <Statistic
              title="Couple Net Settlements"
              value={formatInrFromPaise(data.totals.totalNetCouplePaise)}
            />
          </Card>
        </Col>
      </Row>

      <Card title="Recent Event Breakdown" className="border-border-subtle bg-surface">
        <Table
          rowKey="id"
          columns={COLUMNS}
          dataSource={data.recentEvents}
          pagination={false}
          scroll={{ x: 'max-content' }}
        />
      </Card>
    </div>
  );
}
