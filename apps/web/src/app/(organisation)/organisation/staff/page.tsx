'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  App,
  Button,
  Card,
  Form,
  Input,
  Modal,
  Popconfirm,
  Select,
  Space,
  Table,
  Tag,
  Typography,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { Search, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import type { MemberStatus, OrgMemberRole, OrgStaffMemberItem } from '@wedora/shared-types';
import { inviteOrgStaffSchema, type InviteOrgStaffInput } from '@wedora/validation';
import { StatusBadge } from '@/components/super-admin/status-badge';
import { ErrorState } from '@/components/ui/state-feedback';
import {
  useActiveOrganisationContext,
  useInviteOrgStaff,
  useOrgStaff,
  useRemoveOrgStaff,
  useUpdateOrgStaff,
} from '@/hooks/use-organisation';
import { formatDate } from '@/lib/format';
import { ApiClientError } from '@/services/api-client';

export default function OrganisationStaffPage() {
  const { message } = App.useApp();
  const { current } = useActiveOrganisationContext();
  const orgId = current?.organisationId ?? '';
  const isOwner = current?.role === 'ORG_OWNER';

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<string | undefined>(undefined);
  const [statusFilter, setStatusFilter] = useState<string | undefined>(undefined);
  const [inviteOpen, setInviteOpen] = useState(false);

  const { data, isLoading, isError, error, refetch } = useOrgStaff(orgId || null, {
    page,
    limit,
    search: search.trim() || undefined,
    role: roleFilter,
    status: statusFilter,
  });

  const inviteMutation = useInviteOrgStaff(orgId);
  const updateMutation = useUpdateOrgStaff(orgId);
  const removeMutation = useRemoveOrgStaff(orgId);

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<InviteOrgStaffInput>({
    resolver: zodResolver(inviteOrgStaffSchema),
    defaultValues: {
      fullName: '',
      email: '',
      role: 'EVENT_MANAGER',
      mobileCountryCode: '+91',
    },
  });

  const onInviteSubmit = async (values: InviteOrgStaffInput) => {
    try {
      await inviteMutation.mutateAsync({
        ...values,
        mobileNumber: values.mobileNumber?.trim() ? values.mobileNumber.trim() : undefined,
      });
      message.success(`Staff invitation sent to ${values.email}`);
      setInviteOpen(false);
      reset();
    } catch (err) {
      message.error(err instanceof ApiClientError ? err.message : 'Failed to invite staff');
    }
  };

  const handleUpdateStaff = async (
    memberId: string,
    payload: { role?: OrgMemberRole; status?: MemberStatus },
  ) => {
    try {
      await updateMutation.mutateAsync({ memberId, input: payload });
      message.success('Staff member updated');
    } catch (err) {
      message.error(err instanceof ApiClientError ? err.message : 'Failed to update staff');
    }
  };

  const handleRemoveStaff = async (memberId: string) => {
    try {
      await removeMutation.mutateAsync(memberId);
      message.success('Staff member removed from organisation');
    } catch (err) {
      message.error(err instanceof ApiClientError ? err.message : 'Failed to remove staff');
    }
  };

  const columns: ColumnsType<OrgStaffMemberItem> = [
    {
      title: 'Team Member',
      key: 'member',
      render: (_, r) => (
        <div>
          <div className="font-semibold text-ink">{r.fullName ?? 'Pending Onboarding'}</div>
          <div className="text-xs text-ink-muted">{r.email ?? r.mobileE164}</div>
        </div>
      ),
    },
    {
      title: 'Role',
      key: 'role',
      render: (_, r) => {
        const canEditRole = isOwner || (current?.role === 'ORG_ADMIN' && r.role === 'EVENT_MANAGER');
        return canEditRole && isOwner ? (
          <Select<OrgMemberRole>
            size="small"
            value={r.role}
            onChange={(nextRole) => void handleUpdateStaff(r.memberId, { role: nextRole })}
            options={[
              { label: 'ORG_OWNER', value: 'ORG_OWNER' },
              { label: 'ORG_ADMIN', value: 'ORG_ADMIN' },
              { label: 'EVENT_MANAGER', value: 'EVENT_MANAGER' },
            ]}
            className="w-40"
          />
        ) : (
          <Tag color="gold">{r.role}</Tag>
        );
      },
    },
    {
      title: 'Status',
      key: 'status',
      render: (_, r) => {
        const canEditStatus = isOwner || r.role === 'EVENT_MANAGER';
        return (
          <Space size="small">
            <StatusBadge status={r.status} />
            {canEditStatus && r.status !== 'INVITED' && (
              <Select<MemberStatus>
                size="small"
                value={r.status}
                onChange={(nextStatus) =>
                  void handleUpdateStaff(r.memberId, { status: nextStatus })
                }
                options={[
                  { label: 'Active', value: 'ACTIVE' },
                  { label: 'Suspended', value: 'SUSPENDED' },
                ]}
                className="w-28"
              />
            )}
          </Space>
        );
      },
    },
    {
      title: 'Assigned Events',
      dataIndex: 'assignedEventCount',
      key: 'assignedEventCount',
    },
    {
      title: 'Added',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (d: string) => formatDate(d),
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_, r) => {
        const canRemove = isOwner || r.role === 'EVENT_MANAGER';
        return canRemove ? (
          <Popconfirm
            title="Remove staff member?"
            description="Revokes organisation and event manager access immediately."
            okText="Remove"
            okButtonProps={{ danger: true }}
            onConfirm={() => void handleRemoveStaff(r.memberId)}
          >
            <Button size="small" danger type="link">
              Remove
            </Button>
          </Popconfirm>
        ) : (
          <span className="text-xs text-ink-muted">Owner Managed</span>
        );
      },
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Typography.Title level={2} className="!mb-1 !font-serif !text-3xl">
            Staff &amp; Role Management
          </Typography.Title>
          <Typography.Text className="text-ink-secondary">
            Invite team members and manage access across Organisation Admins and Event Managers.
          </Typography.Text>
        </div>
        <Button
          type="primary"
          icon={<UserPlus className="h-4 w-4" />}
          onClick={() => setInviteOpen(true)}
        >
          Invite Staff Member
        </Button>
      </div>

      <Card className="border-border-subtle bg-surface">
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <Input
            allowClear
            prefix={<Search className="h-4 w-4 text-ink-muted" />}
            placeholder="Search name or email..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="w-full sm:w-64"
          />
          <Select
            allowClear
            placeholder="Filter role"
            value={roleFilter}
            onChange={(v) => {
              setRoleFilter(v);
              setPage(1);
            }}
            className="w-full sm:w-44"
            options={[
              { label: 'ORG_OWNER', value: 'ORG_OWNER' },
              { label: 'ORG_ADMIN', value: 'ORG_ADMIN' },
              { label: 'EVENT_MANAGER', value: 'EVENT_MANAGER' },
            ]}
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
              { label: 'Active', value: 'ACTIVE' },
              { label: 'Invited', value: 'INVITED' },
              { label: 'Suspended', value: 'SUSPENDED' },
            ]}
          />
        </div>

        {isError ? (
          <ErrorState
            message={error instanceof ApiClientError ? error.message : 'Unable to load staff roster'}
            onRetry={() => void refetch()}
          />
        ) : (
          <Table
            rowKey="memberId"
            loading={isLoading}
            columns={columns}
            dataSource={data?.items ?? []}
            scroll={{ x: 'max-content' }}
            pagination={{
              current: data?.meta.page ?? page,
              pageSize: data?.meta.limit ?? limit,
              total: data?.meta.totalItems ?? 0,
              onChange: (p, l) => {
                setPage(p);
                setLimit(l);
              },
            }}
          />
        )}
      </Card>

      <Modal
        open={inviteOpen}
        title="Invite Staff Member"
        onCancel={() => {
          setInviteOpen(false);
          reset();
        }}
        onOk={() => void handleSubmit(onInviteSubmit)()}
        okText="Send Invitation"
        confirmLoading={inviteMutation.isPending}
        destroyOnClose
      >
        <Form layout="vertical" className="mt-4">
          <Form.Item
            label="Full Name"
            validateStatus={errors.fullName ? 'error' : undefined}
            help={errors.fullName?.message}
            required
          >
            <Controller
              name="fullName"
              control={control}
              render={({ field }) => <Input {...field} placeholder="e.g. Rohan Deshmukh" />}
            />
          </Form.Item>
          <Form.Item
            label="Work Email"
            validateStatus={errors.email ? 'error' : undefined}
            help={errors.email?.message}
            required
          >
            <Controller
              name="email"
              control={control}
              render={({ field }) => <Input {...field} placeholder="rohan@agency.in" />}
            />
          </Form.Item>
          <Form.Item
            label="Role"
            validateStatus={errors.role ? 'error' : undefined}
            help={errors.role?.message}
            required
          >
            <Controller
              name="role"
              control={control}
              render={({ field }) => (
                <Select
                  {...field}
                  options={[
                    { label: 'Event Manager (Assigned Weddings)', value: 'EVENT_MANAGER' },
                    ...(isOwner
                      ? [{ label: 'Organisation Admin (All Events & Managers)', value: 'ORG_ADMIN' }]
                      : []),
                  ]}
                />
              )}
            />
          </Form.Item>
          <Form.Item
            label="Indian Mobile Number (Optional)"
            validateStatus={errors.mobileNumber ? 'error' : undefined}
            help={errors.mobileNumber?.message}
          >
            <Controller
              name="mobileNumber"
              control={control}
              render={({ field }) => (
                <Input
                  {...field}
                  value={field.value ?? ''}
                  addonBefore="+91"
                  placeholder="9876543210"
                  maxLength={10}
                />
              )}
            />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
