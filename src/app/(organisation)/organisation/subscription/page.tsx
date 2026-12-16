'use client';

import { Card, Descriptions, Progress, Tag, Typography } from 'antd';
import { StatusBadge } from '@/components/super-admin/status-badge';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/state-feedback';
import { useActiveOrganisationContext, useOrgSubscription } from '@/hooks/use-organisation';
import { formatDate, formatInrFromPaise } from '@/lib/format';
import { ApiClientError } from '@/services/api-client';

export default function OrganisationSubscriptionPage() {
  const { current } = useActiveOrganisationContext();
  const { data, isLoading, isError, error, refetch } = useOrgSubscription(
    current?.organisationId ?? null,
  );

  if (isLoading) return <LoadingState label="Loading subscription details..." />;
  if (isError || !data) {
    return (
      <ErrorState
        message={error instanceof ApiClientError ? error.message : 'Unable to load subscription'}
        onRetry={() => void refetch()}
      />
    );
  }

  const sub = data.subscription;

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <Typography.Title level={2} className="!mb-1 !font-serif !text-3xl">
          Subscription &amp; Quotas
        </Typography.Title>
        <Typography.Text className="text-ink-secondary">
          Review your Wedora SaaS plan allowances and billing period.
        </Typography.Text>
      </div>

      {!sub ? (
        <EmptyState
          title="No Active Subscription Plan"
          description="Ask the Wedora Platform Super Admin to assign an Atelier Starter, Royal Heritage, or Imperial Bespoke plan to your organisation."
        />
      ) : (
        <Card className="border-border-gold/50 bg-surface shadow-[var(--shadow-gold)]">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div>
              <div className="flex items-center gap-2">
                <Typography.Title level={3} className="!mb-0 !font-serif">
                  {sub.planName}
                </Typography.Title>
                <StatusBadge status={sub.status} />
                <Tag color="gold">{sub.billingCycle}</Tag>
              </div>
              <Typography.Text className="text-ink-secondary">
                {sub.description ?? 'Wedora Enterprise Wedding Suite'}
              </Typography.Text>
            </div>
            <div className="text-right">
              <div className="text-xl font-semibold text-gold">
                {formatInrFromPaise(
                  sub.billingCycle === 'ANNUAL' ? sub.annualPricePaise : sub.monthlyPricePaise,
                )}
              </div>
              <div className="text-xs text-ink-muted">
                per {sub.billingCycle === 'ANNUAL' ? 'year' : 'month'}
              </div>
            </div>
          </div>

          <div className="mb-6 rounded-xl border border-border-subtle bg-surface-tinted p-4">
            <div className="flex justify-between text-sm mb-2">
              <span className="font-medium text-ink">Annual Wedding Event Quota</span>
              <span className="text-ink-secondary">
                {data.usage.eventsThisYear} / {sub.maxEventsPerYear} used this year
              </span>
            </div>
            <Progress
              percent={Math.min(
                100,
                Math.round((data.usage.eventsThisYear / sub.maxEventsPerYear) * 100),
              )}
              strokeColor="var(--brand-gold)"
            />
          </div>

          <Descriptions bordered size="small" column={{ xs: 1, sm: 2 }}>
            <Descriptions.Item label="Plan Code">{sub.planCode}</Descriptions.Item>
            <Descriptions.Item label="Max Guests / Event">{sub.maxGuestsPerEvent}</Descriptions.Item>
            <Descriptions.Item label="Current Period Start">
              {formatDate(sub.currentPeriodStart)}
            </Descriptions.Item>
            <Descriptions.Item label="Current Period End">
              {formatDate(sub.currentPeriodEnd)}
            </Descriptions.Item>
            <Descriptions.Item label="Active Staff Members">
              {data.usage.activeStaffCount}
            </Descriptions.Item>
            <Descriptions.Item label="Enabled Features">
              <div className="flex flex-wrap gap-1">
                {sub.features.matchmaking && <Tag color="magenta">Matchmaking</Tag>}
                {sub.features.giftGoals && <Tag color="gold">Gift Goals</Tag>}
                {sub.features.customBranding && <Tag color="blue">Custom Branding</Tag>}
                {sub.features.analyticsExport && <Tag color="green">Analytics Export</Tag>}
              </div>
            </Descriptions.Item>
          </Descriptions>
        </Card>
      )}
    </div>
  );
}
