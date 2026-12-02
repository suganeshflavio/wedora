'use client';

import {
  App,
  Button,
  Card,
  Dropdown,
  Input,
  Modal,
  Popconfirm,
  Select,
  Space,
  Table,
  Typography,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { MoreHorizontal, Plus, Search, UserPlus } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import type { AdminOrganisationItem, OrganisationStatus } from '@wedora/shared-types';
import { OwnerInviteModal } from '@/components/super-admin/owner-invite-modal';
import { StatusBadge } from '@/components/super-admin/status-badge';
import { ErrorState } from '@/components/ui/state-feedback';
import {
  useAdminOrganisations,
  useDeleteOrganisation,
  useUpdateOrganisationStatus,
} from '@/hooks/use-super-admin';
import { formatDate } from '@/lib/format';
import { ApiClientError } from '@/services/api-client';

export default function SuperAdminOrganisationsPage() {
  const { message } = App.useApp();

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string | undefined>(undefined);

  const [inviteTarget, setInviteTarget] = useState<{ id: string; name: string } | null>(null);
  const [statusModal, setStatusModal] = useState<{
    orgId: string;
    name: string;
    nextStatus: OrganisationStatus;
  } | null>(null);
  const [statusReason, setStatusReason] = useState('');

  const { data, isLoading, isError, error, refetch } = useAdminOrganisations({
    page,
    limit,
    search: search.trim() || undefined,
    status: statusFilter,
  });

  const statusMutation = useUpdateOrganisationStatus();
  const deleteMutation = useDeleteOrganisation();

  const handleConfirmStatus = async () => {
    if (!statusModal) return;
    try {
      await statusMutation.mutateAsync({
        orgId: statusModal.orgId,
        input: {
          status: statusModal.nextStatus,
          reason: statusReason.trim() || undefined,
        },
      });
      message.success(`${statusModal.name} updated to ${statusModal.nextStatus}`);
      setStatusModal(null);
      setStatusReason('');
    } catch (err) {
      message.error(err instanceof ApiClientError ? err.message : 'Status update failed');
    }
  };

  const handleDeleteOrg = async (orgId: string, name: string) => {
    try {
      await deleteMutation.mutateAsync(orgId);
      message.success(`Organisation "${name}" archived`);
    } catch (err) {
      message.error(err instanceof ApiClientError ? err.message : 'Delete failed');
    }
  };

  const columns: ColumnsType<AdminOrganisationItem> = [
    {
      title: 'Organisation',
      key: 'name',
      render: (_, record) => (
        <div>
          <Link
            href={`/super-admin/organisations/${record.id}`}
            className="font-semibold text-primary hover:underline"
          >
            {record.name}
          </Link>
          <div className="text-xs text-ink-muted">
            /{record.slug} · {record.supportEmail ?? 'No support email'}
          </div>
        </div>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status: OrganisationStatus) => <StatusBadge status={status} />,
    },
    {
      title: 'Subscription',
      key: 'subscription',
      render: (_, record) =>
        record.currentSubscription ? (
          <div>
            <div className="text-xs font-medium text-ink">
              {record.currentSubscription.planName} ({record.currentSubscription.billingCycle})
            </div>
            <StatusBadge status={record.currentSubscription.status} />
          </div>
        ) : (
          <span className="text-xs text-ink-muted">Unassigned</span>
        ),
    },
    {
      title: 'Events / Staff',
      key: 'counts',
      render: (_, record) => (
        <span className="text-xs text-ink-secondary">
          {record.counts.events} events · {record.counts.members} staff
        </span>
      ),
    },
    {
      title: 'Created',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (val: string) => formatDate(val),
    },
    {
      title: 'Actions',
      key: 'actions',
      fixed: 'right',
      width: 220,
      render: (_, record) => (
        <Space size="small">
          <Button
            size="small"
            icon={<UserPlus className="h-3.5 w-3.5" />}
            onClick={() => setInviteTarget({ id: record.id, name: record.name })}
          >
            Invite Owner
          </Button>
          <Dropdown
            menu={{
              items: [
                {
                  key: 'view',
                  label: (
                    <Link href={`/super-admin/organisations/${record.id}`}>Manage Details</Link>
                  ),
                },
                ...(record.status !== 'ACTIVE'
                  ? [
                      {
                        key: 'activate',
                        label: 'Activate Organisation',
                        onClick: () =>
                          setStatusModal({
                            orgId: record.id,
                            name: record.name,
                            nextStatus: 'ACTIVE',
                          }),
                      },
                    ]
                  : []),
                ...(record.status !== 'SUSPENDED'
                  ? [
                      {
                        key: 'suspend',
                        label: 'Suspend Organisation',
                        danger: true,
                        onClick: () =>
                          setStatusModal({
                            orgId: record.id,
                            name: record.name,
                            nextStatus: 'SUSPENDED',
                          }),
                      },
                    ]
                  : []),
              ],
            }}
          >
            <Button size="small" icon={<MoreHorizontal className="h-4 w-4" />} />
          </Dropdown>
          <Popconfirm
            title="Soft-delete organisation?"
            description="Suspends tenant access and hides it from active rosters."
            okText="Archive"
            okButtonProps={{ danger: true }}
            onConfirm={() => void handleDeleteOrg(record.id, record.name)}
          >
            <Button size="small" danger type="text">
              Delete
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Typography.Title level={2} className="!mb-1 !font-serif !text-3xl">
            Organisations
          </Typography.Title>
          <Typography.Text className="text-ink-secondary">
            Manage wedding planner tenants, status states, subscriptions, and owner invitations.
          </Typography.Text>
        </div>
        <Link href="/super-admin/organisations/create">
          <Button type="primary" icon={<Plus className="h-4 w-4" />}>
            Create Organisation
          </Button>
        </Link>
      </div>

      <Card className="border-border-subtle bg-surface">
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <Input
            allowClear
            prefix={<Search className="h-4 w-4 text-ink-muted" />}
            placeholder="Search name, slug, or email..."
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
            onChange={(val) => {
              setStatusFilter(val);
              setPage(1);
            }}
            className="w-full sm:w-44"
            options={[
              { label: 'Active', value: 'ACTIVE' },
              { label: 'Pending', value: 'PENDING' },
              { label: 'Suspended', value: 'SUSPENDED' },
            ]}
          />
        </div>

        {isError ? (
          <ErrorState
            message={error instanceof ApiClientError ? error.message : 'Failed to load organisations'}
            onRetry={() => void refetch()}
          />
        ) : (
          <Table
            rowKey="id"
            loading={isLoading}
            columns={columns}
            dataSource={data?.items ?? []}
            scroll={{ x: 860 }}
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

      <OwnerInviteModal
        open={inviteTarget !== null}
        organisationId={inviteTarget?.id ?? null}
        organisationName={inviteTarget?.name ?? ''}
        onClose={() => setInviteTarget(null)}
      />

      <Modal
        open={statusModal !== null}
        title={`Change Status to ${statusModal?.nextStatus ?? ''} — ${statusModal?.name ?? ''}`}
        onCancel={() => {
          setStatusModal(null);
          setStatusReason('');
        }}
        onOk={() => void handleConfirmStatus()}
        okText="Confirm Status Update"
        confirmLoading={statusMutation.isPending}
      >
        <Typography.Paragraph className="text-ink-secondary">
          This change is immediately recorded in the platform audit log and governs tenant API access.
        </Typography.Paragraph>
        <Input.TextArea
          rows={3}
          placeholder="Optional audit reason (e.g. KYC verified or billing overdue)..."
          value={statusReason}
          onChange={(e) => setStatusReason(e.target.value)}
        />
      </Modal>
    </div>
  );
}
