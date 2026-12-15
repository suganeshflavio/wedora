'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  App,
  Button,
  Card,
  Col,
  Form,
  Input,
  Modal,
  Popconfirm,
  Row,
  Select,
  Space,
  Table,
  Typography,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { ArrowLeft, UserPlus } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import type {
  AdminEventItem,
  AdminOwnerInvitationItem,
  AdminSubscriptionItem,
  OrganisationStatus,
} from '@wedora/shared-types';
import {
  updateOrganisationSchema,
  type UpdateOrganisationInput,
} from '@wedora/validation';
import { OwnerInviteModal } from '@/components/super-admin/owner-invite-modal';
import { StatusBadge } from '@/components/super-admin/status-badge';
import { ErrorState, LoadingState } from '@/components/ui/state-feedback';
import {
  useAdminOrganisationDetail,
  useCreateSubscription,
  useRevokeOwnerInvitation,
  useSubscriptionPlans,
  useUpdateOrganisation,
  useUpdateOrganisationStatus,
} from '@/hooks/use-super-admin';
import { webEnv } from '@/lib/env';
import { formatDate } from '@/lib/format';
import { ApiClientError } from '@/services/api-client';

export default function OrganisationDetailPage() {
  const params = useParams<{ orgId: string }>();
  const orgId = params.orgId;
  const { message } = App.useApp();

  const [inviteOpen, setInviteOpen] = useState(false);
  const [subModalOpen, setSubModalOpen] = useState(false);
  const [subPlanId, setSubPlanId] = useState<string | undefined>(undefined);
  const [subCycle, setSubCycle] = useState<'MONTHLY' | 'ANNUAL'>('ANNUAL');
  const [subStatus, setSubStatus] = useState<'ACTIVE' | 'TRIAL'>('ACTIVE');

  const { data: org, isLoading, isError, error, refetch } = useAdminOrganisationDetail(orgId);
  const { data: plans } = useSubscriptionPlans();

  const updateMutation = useUpdateOrganisation(orgId);
  const statusMutation = useUpdateOrganisationStatus();
  const revokeInviteMutation = useRevokeOwnerInvitation(orgId);
  const createSubMutation = useCreateSubscription();

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<UpdateOrganisationInput>({
    resolver: zodResolver(updateOrganisationSchema),
  });

  useEffect(() => {
    if (org) {
      reset({
        name: org.name,
        slug: org.slug,
        legalName: org.legalName,
        gstin: org.gstin,
        supportEmail: org.supportEmail,
        supportPhone: org.supportPhone,
        gatewayKycStatus: org.gatewayKycStatus,
      });
    }
  }, [org, reset]);

  if (isLoading) {
    return <LoadingState label="Loading organisation details..." />;
  }

  if (isError || !org) {
    return (
      <ErrorState
        message={error instanceof ApiClientError ? error.message : 'Organisation not found'}
        onRetry={() => void refetch()}
      />
    );
  }

  const onSaveDetails = async (values: UpdateOrganisationInput) => {
    try {
      await updateMutation.mutateAsync(values);
      message.success('Organisation profile updated');
    } catch (err) {
      message.error(err instanceof ApiClientError ? err.message : 'Update failed');
    }
  };

  const handleStatusChange = async (nextStatus: OrganisationStatus) => {
    try {
      await statusMutation.mutateAsync({
        orgId,
        input: { status: nextStatus },
      });
      message.success(`Organisation marked ${nextStatus}`);
    } catch (err) {
      message.error(err instanceof ApiClientError ? err.message : 'Status update failed');
    }
  };

  const handleAssignSubscription = async () => {
    if (!subPlanId) {
      message.warning('Select a subscription plan first');
      return;
    }
    try {
      await createSubMutation.mutateAsync({
        organisationId: orgId,
        planId: subPlanId,
        billingCycle: subCycle,
        status: subStatus,
        cancelAtPeriodEnd: false,
      });
      message.success('Subscription assigned');
      setSubModalOpen(false);
    } catch (err) {
      message.error(err instanceof ApiClientError ? err.message : 'Assignment failed');
    }
  };

  const ownerColumns: ColumnsType<AdminOwnerInvitationItem> = [
    {
      title: 'Owner',
      key: 'user',
      render: (_, r) => (
        <div>
          <div className="font-medium text-ink">{r.fullName ?? 'Pending Onboarding'}</div>
          <div className="text-xs text-ink-muted">{r.email ?? r.mobileE164}</div>
        </div>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status: AdminOwnerInvitationItem['status']) => <StatusBadge status={status} />,
    },
    {
      title: 'Invited By',
      dataIndex: 'invitedByName',
      key: 'invitedByName',
      render: (v: string | null) => v ?? '—',
    },
    {
      title: 'Action',
      key: 'action',
      render: (_, record) =>
        record.status === 'INVITED' ? (
          <Popconfirm
            title="Revoke pending owner invitation?"
            onConfirm={async () => {
              await revokeInviteMutation.mutateAsync(record.memberId);
              message.success('Invitation revoked');
            }}
          >
            <Button size="small" danger type="link">
              Revoke
            </Button>
          </Popconfirm>
        ) : (
          <span className="text-xs text-ink-muted">Active Member</span>
        ),
    },
  ];

  const subColumns: ColumnsType<AdminSubscriptionItem> = [
    { title: 'Plan', dataIndex: 'planName', key: 'planName' },
    { title: 'Cycle', dataIndex: 'billingCycle', key: 'billingCycle' },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status: AdminSubscriptionItem['status']) => <StatusBadge status={status} />,
    },
    {
      title: 'Period End',
      dataIndex: 'currentPeriodEnd',
      key: 'currentPeriodEnd',
      render: (d: string) => formatDate(d),
    },
  ];

  const eventColumns: ColumnsType<AdminEventItem> = [
    { title: 'Event', dataIndex: 'title', key: 'title' },
    { title: 'Couple', dataIndex: 'coupleNames', key: 'coupleNames' },
    {
      title: 'Wedding Date',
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link href="/super-admin/organisations">
            <Button icon={<ArrowLeft className="h-4 w-4" />}>Back</Button>
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <Typography.Title level={2} className="!mb-0 !font-serif !text-3xl">
                {org.name}
              </Typography.Title>
              <StatusBadge status={org.status} />
            </div>
            <Typography.Text className="text-ink-muted">
              /{org.slug} · {org.counts.events} events · {org.counts.members} members
            </Typography.Text>
          </div>
        </div>

        <Space wrap>
          <Select<OrganisationStatus>
            value={org.status}
            onChange={(val) => void handleStatusChange(val)}
            loading={statusMutation.isPending}
            options={[
              { label: 'Active', value: 'ACTIVE' },
              { label: 'Pending', value: 'PENDING' },
              { label: 'Suspended', value: 'SUSPENDED' },
            ]}
            className="w-36"
          />
          <Button icon={<UserPlus className="h-4 w-4" />} onClick={() => setInviteOpen(true)}>
            Invite Owner
          </Button>
          <Button type="primary" onClick={() => setSubModalOpen(true)}>
            Assign Plan
          </Button>
        </Space>
      </div>

      <Card title="Organisation Profile" className="border-border-subtle bg-surface">
        <Form layout="vertical" onFinish={() => void handleSubmit(onSaveDetails)()}>
          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item
                label="Organisation Name"
                validateStatus={errors.name ? 'error' : undefined}
                help={errors.name?.message}
              >
                <Controller name="name" control={control} render={({ field }) => <Input {...field} />} />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item
                label="Slug"
                validateStatus={errors.slug ? 'error' : undefined}
                help={errors.slug?.message}
              >
                <Controller name="slug" control={control} render={({ field }) => <Input {...field} />} />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item label="Legal Name">
                <Controller
                  name="legalName"
                  control={control}
                  render={({ field }) => <Input {...field} value={field.value ?? ''} />}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item label="Support Email">
                <Controller
                  name="supportEmail"
                  control={control}
                  render={({ field }) => <Input {...field} value={field.value ?? ''} />}
                />
              </Form.Item>
            </Col>
            {webEnv.paymentGatewayEnabled && (
            <Col xs={24} md={8}>
              <Form.Item label="Gateway KYC Status">
                <Controller
                  name="gatewayKycStatus"
                  control={control}
                  render={({ field }) => (
                    <Select
                      {...field}
                      options={[
                        { label: 'Not Started', value: 'NOT_STARTED' },
                        { label: 'Pending', value: 'PENDING' },
                        { label: 'Verified', value: 'VERIFIED' },
                        { label: 'Rejected', value: 'REJECTED' },
                      ]}
                    />
                  )}
                />
              </Form.Item>
            </Col>
            )}
          </Row>
          <Button type="primary" htmlType="submit" loading={updateMutation.isPending}>
            Save Profile Changes
          </Button>
        </Form>
      </Card>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card
            title="Organisation Owners & Invitations"
            extra={
              <Button size="small" onClick={() => setInviteOpen(true)}>
                + Invite
              </Button>
            }
            className="border-border-subtle bg-surface"
          >
            <Table
              scroll={{ x: 'max-content' }}
              rowKey="memberId"
              columns={ownerColumns}
              dataSource={org.owners}
              pagination={false}
              size="small"
            />
          </Card>
        </Col>

        <Col xs={24} lg={12}>
          <Card title="Subscription History" className="border-border-subtle bg-surface">
            <Table
              scroll={{ x: 'max-content' }}
              rowKey="id"
              columns={subColumns}
              dataSource={org.subscriptions}
              pagination={false}
              size="small"
            />
          </Card>
        </Col>
      </Row>

      <Card title="Organisation Wedding Events" className="border-border-subtle bg-surface">
        <Table
          scroll={{ x: 'max-content' }}
          rowKey="id"
          columns={eventColumns}
          dataSource={org.recentEvents}
          pagination={false}
          size="small"
        />
      </Card>

      <OwnerInviteModal
        open={inviteOpen}
        organisationId={org.id}
        organisationName={org.name}
        onClose={() => setInviteOpen(false)}
      />

      <Modal
        open={subModalOpen}
        title={`Assign Subscription Plan — ${org.name}`}
        onCancel={() => setSubModalOpen(false)}
        onOk={() => void handleAssignSubscription()}
        confirmLoading={createSubMutation.isPending}
      >
        <div className="space-y-4 mt-4">
          <Select
            className="w-full"
            placeholder="Select plan"
            value={subPlanId}
            onChange={setSubPlanId}
            options={(plans ?? [])
              .filter((p) => p.isActive)
              .map((p) => ({ label: p.name, value: p.id }))}
          />
          <Select
            className="w-full"
            value={subCycle}
            onChange={setSubCycle}
            options={[
              { label: 'Annual', value: 'ANNUAL' },
              { label: 'Monthly', value: 'MONTHLY' },
            ]}
          />
          <Select
            className="w-full"
            value={subStatus}
            onChange={setSubStatus}
            options={[
              { label: 'Active', value: 'ACTIVE' },
              { label: 'Trial', value: 'TRIAL' },
            ]}
          />
        </div>
      </Modal>
    </div>
  );
}
