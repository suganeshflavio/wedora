'use client';

import { Button, Card, Col, Row, Statistic, Table, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  Building2,
  CalendarHeart,
  HeartHandshake,
  IndianRupee,
  Sparkles,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import type {
  AdminEventItem,
  AdminOrganisationItem,
  AdminRecentTransactionItem,
} from '@wedora/shared-types';
import { PlatformActivityChart } from '@/components/super-admin/platform-activity-chart';
import { StatusBadge } from '@/components/super-admin/status-badge';
import { ErrorState, LoadingState } from '@/components/ui/state-feedback';
import { usePlatformAnalytics } from '@/hooks/use-super-admin';
import { formatDate, formatInrFromPaise } from '@/lib/format';
import { ApiClientError } from '@/services/api-client';

const RECENT_ORG_COLUMNS: ColumnsType<AdminOrganisationItem> = [
  {
    title: 'Organisation',
    dataIndex: 'name',
    key: 'name',
    render: (name: string, record) => (
      <Link href={`/super-admin/organisations/${record.id}`} className="font-medium text-primary hover:underline">
        {name}
      </Link>
    ),
  },
  {
    title: 'Status',
    dataIndex: 'status',
    key: 'status',
    render: (status: AdminOrganisationItem['status']) => <StatusBadge status={status} />,
  },
  {
    title: 'Events',
    key: 'events',
    render: (_, record) => record.counts.events,
  },
];

const RECENT_EVENT_COLUMNS: ColumnsType<AdminEventItem> = [
  {
    title: 'Wedding Event',
    dataIndex: 'title',
    key: 'title',
    render: (title: string, record) => (
      <div>
        <div className="font-medium text-ink">{title}</div>
        <div className="text-xs text-ink-muted">{record.organisationName}</div>
      </div>
    ),
  },
  {
    title: 'Date',
    dataIndex: 'weddingDate',
    key: 'weddingDate',
    render: (d: string) => formatDate(d),
  },
  {
    title: 'Status',
    dataIndex: 'status',
    key: 'status',
    render: (status: AdminEventItem['status']) => <StatusBadge status={status} />,
  },
];

const RECENT_TX_COLUMNS: ColumnsType<AdminRecentTransactionItem> = [
  {
    title: 'Contributor',
    dataIndex: 'contributorName',
    key: 'contributorName',
    render: (name: string, record) => (
      <div>
        <div className="font-medium text-ink">{name}</div>
        <div className="text-xs text-ink-muted">
          {record.eventTitle} · {record.giftGoalTitle}
        </div>
      </div>
    ),
  },
  {
    title: 'Organisation',
    dataIndex: 'organisationName',
    key: 'organisationName',
  },
  {
    title: 'Gross Amount',
    dataIndex: 'grossAmountPaise',
    key: 'grossAmountPaise',
    render: (paise: number) => (
      <span className="font-medium text-ink">{formatInrFromPaise(paise)}</span>
    ),
  },
  {
    title: 'Platform Fee',
    dataIndex: 'platformFeePaise',
    key: 'platformFeePaise',
    render: (paise: number) => formatInrFromPaise(paise),
  },
  {
    title: 'Status',
    dataIndex: 'status',
    key: 'status',
    render: (status: AdminRecentTransactionItem['status']) => <StatusBadge status={status} />,
  },
];

export default function SuperAdminDashboardPage() {
  const [days, setDays] = useState(14);
  const { data, isLoading, isError, error, refetch } = usePlatformAnalytics(days);

  if (isLoading) {
    return <LoadingState label="Loading platform-wide analytics..." />;
  }

  if (isError || !data) {
    return (
      <ErrorState
        title="Unable to load platform analytics"
        message={error instanceof ApiClientError ? error.message : 'Unexpected server error'}
        onRetry={() => void refetch()}
      />
    );
  }

  const { totals } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Typography.Title level={2} className="!mb-1 !font-serif !text-3xl">
            Platform Overview
          </Typography.Title>
          <Typography.Text className="text-ink-secondary">
            Real-time health across all Wedora tenant organisations, weddings, matchmaking, and gift settlements.
          </Typography.Text>
        </div>
        <Link href="/super-admin/organisations/create">
          <Button type="primary">+ Provision Organisation</Button>
        </Link>
      </div>

      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} xl={8}>
          <Card className="border-border-subtle bg-surface shadow-[var(--shadow-soft)]">
            <Statistic
              title="Total Organisations"
              value={totals.totalOrganisations}
              prefix={<Building2 className="h-4 w-4 text-primary mr-1" />}
              suffix={
                <span className="text-xs text-ink-muted">
                  ({totals.activeOrganisations} active · {totals.suspendedOrganisations} suspended)
                </span>
              }
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} xl={8}>
          <Card className="border-border-subtle bg-surface shadow-[var(--shadow-soft)]">
            <Statistic
              title="Total Wedding Events"
              value={totals.totalEvents}
              prefix={<CalendarHeart className="h-4 w-4 text-secondary mr-1" />}
              suffix={
                <span className="text-xs text-ink-muted">
                  ({totals.publishedEvents} published)
                </span>
              }
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} xl={8}>
          <Card className="border-border-subtle bg-surface shadow-[var(--shadow-soft)]">
            <Statistic
              title="Registered Guests"
              value={totals.totalGuests}
              prefix={<Users className="h-4 w-4 text-gold mr-1" />}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} xl={8}>
          <Card className="border-border-subtle bg-surface shadow-[var(--shadow-soft)]">
            <Statistic
              title="Active Matchmaking Participants"
              value={totals.activeMatchmakingGuests}
              prefix={<HeartHandshake className="h-4 w-4 text-secondary mr-1" />}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} xl={8}>
          <Card className="border-border-subtle bg-surface shadow-[var(--shadow-soft)]">
            <Statistic
              title="Successful Contributions"
              value={totals.totalSuccessfulContributions}
              prefix={<Sparkles className="h-4 w-4 text-gold mr-1" />}
              suffix={
                <span className="text-xs text-ink-muted">
                  ({formatInrFromPaise(totals.totalContributionVolumePaise)})
                </span>
              }
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} xl={8}>
          <Card className="border-border-gold/50 bg-surface shadow-[var(--shadow-gold)]">
            <Statistic
              title="Platform Fee Revenue"
              value={formatInrFromPaise(totals.platformRevenuePaise)}
              prefix={<IndianRupee className="h-4 w-4 text-gold mr-1" />}
              suffix={
                <span className="text-xs text-ink-muted">
                  · {totals.activeSubscriptions} active subs
                </span>
              }
            />
          </Card>
        </Col>
      </Row>

      <PlatformActivityChart
        series={data.activitySeries}
        days={days}
        onDaysChange={setDays}
      />

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card
            title="Recent Organisations"
            extra={<Link href="/super-admin/organisations">View All</Link>}
            className="border-border-subtle bg-surface"
          >
            <Table
              rowKey="id"
              columns={RECENT_ORG_COLUMNS}
              dataSource={data.recentOrganisations}
              pagination={false}
              size="small"
              scroll={{ x: 'max-content' }}
            />
          </Card>
        </Col>

        <Col xs={24} lg={12}>
          <Card
            title="Recent Wedding Events"
            extra={<Link href="/super-admin/events">View All</Link>}
            className="border-border-subtle bg-surface"
          >
            <Table
              rowKey="id"
              columns={RECENT_EVENT_COLUMNS}
              dataSource={data.recentEvents}
              pagination={false}
              size="small"
              scroll={{ x: 'max-content' }}
            />
          </Card>
        </Col>
      </Row>

      <Card title="Recent Gift Transactions" className="border-border-subtle bg-surface">
        <Table
          rowKey="id"
          columns={RECENT_TX_COLUMNS}
          dataSource={data.recentTransactions}
          pagination={false}
          size="small"
          scroll={{ x: 'max-content' }}
        />
      </Card>
    </div>
  );
}
