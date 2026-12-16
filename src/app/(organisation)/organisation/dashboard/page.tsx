'use client';

import { Button, Card, Col, Progress, Row, Space, Statistic, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  CalendarHeart,
  Gift,
  HeartHandshake,
  IndianRupee,
  Plus,
  UserPlus,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import type { AdminEventItem, AdminRecentTransactionItem } from '@wedora/shared-types';
import { StatusBadge } from '@/components/super-admin/status-badge';
import { ErrorState, LoadingState } from '@/components/ui/state-feedback';
import {
  useActiveOrganisationContext,
  useOrgAnalytics,
  useOrgSubscription,
} from '@/hooks/use-organisation';
import { formatDate, formatInrFromPaise } from '@/lib/format';
import { ApiClientError } from '@/services/api-client';

const EVENT_COLUMNS: ColumnsType<AdminEventItem> = [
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
    title: 'Guests',
    dataIndex: 'guestCount',
    key: 'guestCount',
  },
  {
    title: 'Status',
    dataIndex: 'status',
    key: 'status',
    render: (status: AdminEventItem['status']) => <StatusBadge status={status} />,
  },
];

const CONTRIBUTION_COLUMNS: ColumnsType<AdminRecentTransactionItem> = [
  {
    title: 'Guest',
    dataIndex: 'contributorName',
    key: 'contributorName',
    render: (name: string, r) => (
      <div>
        <div className="font-medium text-ink">{name}</div>
        <div className="text-xs text-ink-muted">
          {r.eventTitle} · {r.giftGoalTitle}
        </div>
      </div>
    ),
  },
  {
    title: 'Amount',
    dataIndex: 'grossAmountPaise',
    key: 'grossAmountPaise',
    render: (paise: number) => (
      <span className="font-semibold text-ink">{formatInrFromPaise(paise)}</span>
    ),
  },
  {
    title: 'Status',
    dataIndex: 'status',
    key: 'status',
    render: (status: AdminRecentTransactionItem['status']) => <StatusBadge status={status} />,
  },
];

export default function OrganisationDashboardPage() {
  const { current } = useActiveOrganisationContext();
  const orgId = current?.organisationId ?? null;

  const {
    data: analytics,
    isLoading,
    isError,
    error,
    refetch,
  } = useOrgAnalytics(orgId);
  const { data: subOverview } = useOrgSubscription(orgId);

  if (isLoading) {
    return <LoadingState label="Loading organisation dashboard..." />;
  }

  if (isError || !analytics) {
    return (
      <ErrorState
        message={
          error instanceof ApiClientError ? error.message : 'Failed to load organisation analytics'
        }
        onRetry={() => void refetch()}
      />
    );
  }

  const { totals } = analytics;
  const sub = subOverview?.subscription;
  const quotaPct = sub
    ? Math.min(100, Math.round((subOverview.usage.eventsThisYear / sub.maxEventsPerYear) * 100))
    : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Typography.Title level={2} className="!mb-1 !font-serif !text-3xl">
            {current?.organisationName ?? 'Organisation'} Overview
          </Typography.Title>
          <Typography.Text className="text-ink-secondary">
            Manage wedding celebrations, event managers, guest matchmaking adoption, and gift milestones.
          </Typography.Text>
        </div>
        <Space wrap>
          <Link href="/organisation/staff">
            <Button icon={<UserPlus className="h-4 w-4" />}>Invite Staff</Button>
          </Link>
          <Link href="/organisation/events/create">
            <Button type="primary" icon={<Plus className="h-4 w-4" />}>
              Create Wedding Event
            </Button>
          </Link>
        </Space>
      </div>

      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} xl={8}>
          <Card className="border-border-subtle bg-surface">
            <Statistic
              title="Wedding Events"
              value={totals.totalEvents}
              prefix={<CalendarHeart className="h-4 w-4 text-secondary mr-1" />}
              suffix={
                <span className="text-xs text-ink-muted">
                  ({totals.publishedEvents} published · {totals.draftEvents} draft)
                </span>
              }
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} xl={8}>
          <Card className="border-border-subtle bg-surface">
            <Statistic
              title="Registered Guests"
              value={totals.totalRegisteredGuests}
              prefix={<Users className="h-4 w-4 text-gold mr-1" />}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} xl={8}>
          <Card className="border-border-subtle bg-surface">
            <Statistic
              title="Matchmaking Participants"
              value={totals.activeMatchmakingGuests}
              prefix={<HeartHandshake className="h-4 w-4 text-secondary mr-1" />}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} xl={8}>
          <Card className="border-border-subtle bg-surface">
            <Statistic
              title="Gift Goals Created"
              value={totals.totalGiftGoals}
              prefix={<Gift className="h-4 w-4 text-primary mr-1" />}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} xl={8}>
          <Card className="border-border-gold/50 bg-surface shadow-[var(--shadow-gold)]">
            <Statistic
              title="Total Gift Contributions"
              value={formatInrFromPaise(totals.totalGrossContributionsPaise)}
              prefix={<IndianRupee className="h-4 w-4 text-gold mr-1" />}
              suffix={
                <span className="text-xs text-ink-muted">
                  ({totals.successfulContributionsCount} captured)
                </span>
              }
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} xl={8}>
          <Card className="border-border-subtle bg-surface">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-ink-secondary">Annual Event Quota</span>
              {sub ? <Tag color="gold">{sub.planName}</Tag> : <Tag>No Plan</Tag>}
            </div>
            {sub ? (
              <>
                <div className="text-lg font-semibold text-ink">
                  {subOverview.usage.eventsThisYear} / {sub.maxEventsPerYear} events
                </div>
                <Progress percent={quotaPct} size="small" strokeColor="var(--brand-gold)" />
              </>
            ) : (
              <div className="text-sm text-ink-muted">Contact Super Admin to assign a plan.</div>
            )}
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={13}>
          <Card
            title="Recent Wedding Events"
            extra={<Link href="/organisation/events">Manage All</Link>}
            className="border-border-subtle bg-surface"
          >
            <Table
              rowKey="id"
              columns={EVENT_COLUMNS}
              dataSource={analytics.recentEvents}
              pagination={false}
              size="small"
              scroll={{ x: 'max-content' }}
            />
          </Card>
        </Col>

        <Col xs={24} lg={11}>
          <Card title="Recent Gift Contributions" className="border-border-subtle bg-surface">
            <Table
              rowKey="id"
              columns={CONTRIBUTION_COLUMNS}
              dataSource={analytics.recentContributions}
              pagination={false}
              size="small"
              scroll={{ x: 'max-content' }}
            />
          </Card>
        </Col>
      </Row>
    </div>
  );
}
