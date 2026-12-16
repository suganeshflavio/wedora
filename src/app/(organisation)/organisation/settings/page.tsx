'use client';

import { Button, Card, Space, Typography } from 'antd';
import Link from 'next/link';
import { useActiveOrganisationContext } from '@/hooks/use-organisation';

export default function OrganisationSettingsPage() {
  const { current } = useActiveOrganisationContext();

  return (
    <div className="space-y-5 max-w-3xl">
      <div>
        <Typography.Title level={2} className="!mb-1 !font-serif !text-3xl">
          Organisation Settings
        </Typography.Title>
        <Typography.Text className="text-ink-secondary">
          Configure workspace governance, staff permissions, and billing preferences for{' '}
          {current?.organisationName}.
        </Typography.Text>
      </div>

      <Card className="border-border-subtle bg-surface">
        <Space direction="vertical" size="middle" className="w-full">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <Typography.Text strong>Agency Identity &amp; Support Contacts</Typography.Text>
              <div className="text-xs text-ink-muted">
                Update display name, legal name, GSTIN, logo URL, and support email/phone.
              </div>
            </div>
            <Link href="/organisation/profile">
              <Button>Open Profile Settings</Button>
            </Link>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-border-subtle">
            <div>
              <Typography.Text strong>Team Access &amp; Roles</Typography.Text>
              <div className="text-xs text-ink-muted">
                Invite Organisation Admins and Event Managers with scoped event access.
              </div>
            </div>
            <Link href="/organisation/staff">
              <Button>Manage Staff</Button>
            </Link>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-border-subtle">
            <div>
              <Typography.Text strong>Subscription &amp; Quotas</Typography.Text>
              <div className="text-xs text-ink-muted">
                Review plan limits and active wedding allowances.
              </div>
            </div>
            <Link href="/organisation/subscription">
              <Button>View Subscription</Button>
            </Link>
          </div>
        </Space>
      </Card>
    </div>
  );
}
