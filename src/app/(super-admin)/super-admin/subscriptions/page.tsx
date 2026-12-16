'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  App,
  Button,
  Card,
  Col,
  Form,
  Input,
  InputNumber,
  Modal,
  Row,
  Select,
  Switch,
  Table,
  Tabs,
  Tag,
  Typography,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import type {
  AdminSubscriptionItem,
  AdminSubscriptionPlanItem,
  SubscriptionStatus,
} from '@wedora/shared-types';
import {
  createSubscriptionPlanSchema,
  createSubscriptionSchema,
  type CreateSubscriptionInput,
  type CreateSubscriptionPlanInput,
} from '@wedora/validation';
import { StatusBadge } from '@/components/super-admin/status-badge';
import {
  useAdminOrganisations,
  useAdminSubscriptions,
  useCreateSubscription,
  useCreateSubscriptionPlan,
  useSubscriptionPlans,
  useUpdateSubscription,
} from '@/hooks/use-super-admin';
import { formatDate, formatInrFromPaise } from '@/lib/format';
import { ApiClientError } from '@/services/api-client';

export default function SuperAdminSubscriptionsPage() {
  const { message } = App.useApp();

  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<string | undefined>(undefined);
  const [assignOpen, setAssignOpen] = useState(false);
  const [planOpen, setPlanOpen] = useState(false);

  const { data: plans, isLoading: plansLoading } = useSubscriptionPlans();
  const { data: orgsData } = useAdminOrganisations({ page: 1, limit: 100 });
  const { data: subsData, isLoading: subsLoading } = useAdminSubscriptions({
    page,
    limit: 10,
    status: statusFilter,
  });

  const createPlanMutation = useCreateSubscriptionPlan();
  const assignSubMutation = useCreateSubscription();
  const updateSubMutation = useUpdateSubscription();

  const planForm = useForm<CreateSubscriptionPlanInput>({
    resolver: zodResolver(createSubscriptionPlanSchema),
    defaultValues: {
      code: '',
      name: '',
      description: '',
      monthlyPricePaise: 999900,
      annualPricePaise: 9999000,
      maxEventsPerYear: 12,
      maxGuestsPerEvent: 500,
      features: {
        matchmaking: true,
        giftGoals: true,
        customBranding: false,
        analyticsExport: false,
        prioritySupport: false,
      },
      isActive: true,
    },
  });

  const subForm = useForm<CreateSubscriptionInput>({
    resolver: zodResolver(createSubscriptionSchema),
    defaultValues: {
      billingCycle: 'ANNUAL',
      status: 'ACTIVE',
      cancelAtPeriodEnd: false,
    },
  });

  const onCreatePlan = async (values: CreateSubscriptionPlanInput) => {
    try {
      await createPlanMutation.mutateAsync(values);
      message.success('Subscription plan created');
      setPlanOpen(false);
      planForm.reset();
    } catch (err) {
      message.error(err instanceof ApiClientError ? err.message : 'Failed to create plan');
    }
  };

  const onAssignSubscription = async (values: CreateSubscriptionInput) => {
    try {
      await assignSubMutation.mutateAsync(values);
      message.success('Organisation subscription assigned');
      setAssignOpen(false);
      subForm.reset();
    } catch (err) {
      message.error(err instanceof ApiClientError ? err.message : 'Failed to assign subscription');
    }
  };

  const handleSubStatusChange = async (subId: string, nextStatus: SubscriptionStatus) => {
    try {
      await updateSubMutation.mutateAsync({
        subscriptionId: subId,
        input: { status: nextStatus },
      });
      message.success(`Subscription updated to ${nextStatus}`);
    } catch (err) {
      message.error(err instanceof ApiClientError ? err.message : 'Failed to update subscription');
    }
  };

  const subscriptionColumns: ColumnsType<AdminSubscriptionItem> = [
    {
      title: 'Organisation',
      key: 'org',
      render: (_, r) => (
        <div>
          <div className="font-semibold text-ink">{r.organisationName}</div>
          <div className="text-xs text-ink-muted">/{r.organisationSlug}</div>
        </div>
      ),
    },
    {
      title: 'Plan',
      key: 'plan',
      render: (_, r) => (
        <div>
          <div className="font-medium text-ink">{r.planName}</div>
          <Tag>{r.planCode}</Tag>
        </div>
      ),
    },
    { title: 'Cycle', dataIndex: 'billingCycle', key: 'billingCycle' },
    {
      title: 'Period End',
      dataIndex: 'currentPeriodEnd',
      key: 'currentPeriodEnd',
      render: (d: string) => formatDate(d),
    },
    {
      title: 'Status',
      key: 'status',
      render: (_, r) => (
        <div className="flex items-center gap-2">
          <StatusBadge status={r.status} />
          <Select<SubscriptionStatus>
            size="small"
            value={r.status}
            onChange={(val) => void handleSubStatusChange(r.id, val)}
            options={[
              { label: 'Trial', value: 'TRIAL' },
              { label: 'Active', value: 'ACTIVE' },
              { label: 'Past Due', value: 'PAST_DUE' },
              { label: 'Cancelled', value: 'CANCELLED' },
              { label: 'Expired', value: 'EXPIRED' },
            ]}
            className="w-28"
          />
        </div>
      ),
    },
  ];

  const planColumns: ColumnsType<AdminSubscriptionPlanItem> = [
    {
      title: 'Plan',
      key: 'name',
      render: (_, p) => (
        <div>
          <div className="font-semibold text-ink">{p.name}</div>
          <Tag color="gold">{p.code}</Tag>
        </div>
      ),
    },
    {
      title: 'Monthly / Annual',
      key: 'price',
      render: (_, p) => (
        <span className="text-sm text-ink">
          {formatInrFromPaise(p.monthlyPricePaise)} / {formatInrFromPaise(p.annualPricePaise)}
        </span>
      ),
    },
    {
      title: 'Quotas',
      key: 'quotas',
      render: (_, p) => (
        <span className="text-xs text-ink-secondary">
          {p.maxEventsPerYear} events/yr · {p.maxGuestsPerEvent} guests/event
        </span>
      ),
    },
    {
      title: 'Active Tenants',
      dataIndex: 'activeSubscriptionsCount',
      key: 'activeSubscriptionsCount',
    },
    {
      title: 'State',
      dataIndex: 'isActive',
      key: 'isActive',
      render: (active: boolean) => (
        <Tag color={active ? 'success' : 'default'}>{active ? 'Active' : 'Archived'}</Tag>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Typography.Title level={2} className="!mb-1 !font-serif !text-3xl">
            Subscriptions &amp; Plans
          </Typography.Title>
          <Typography.Text className="text-ink-secondary">
            Configure Wedora SaaS pricing tiers (in INR paise) and manage tenant subscriptions.
          </Typography.Text>
        </div>
        <div className="flex gap-2">
          <Button icon={<Plus className="h-4 w-4" />} onClick={() => setPlanOpen(true)}>
            New Plan
          </Button>
          <Button type="primary" icon={<Plus className="h-4 w-4" />} onClick={() => setAssignOpen(true)}>
            Assign Subscription
          </Button>
        </div>
      </div>

      <Card className="border-border-subtle bg-surface">
        <Tabs
          items={[
            {
              key: 'subscriptions',
              label: 'Organisation Subscriptions',
              children: (
                <div className="space-y-4">
                  <Select
                    allowClear
                    placeholder="Filter by status"
                    value={statusFilter}
                    onChange={(v) => {
                      setStatusFilter(v);
                      setPage(1);
                    }}
                    className="w-48"
                    options={[
                      { label: 'Active', value: 'ACTIVE' },
                      { label: 'Trial', value: 'TRIAL' },
                      { label: 'Past Due', value: 'PAST_DUE' },
                      { label: 'Cancelled', value: 'CANCELLED' },
                      { label: 'Expired', value: 'EXPIRED' },
                    ]}
                  />
                  <Table
                    rowKey="id"
                    loading={subsLoading}
                    columns={subscriptionColumns}
                    dataSource={subsData?.items ?? []}
                    scroll={{ x: 'max-content' }}
                    pagination={{
                      current: subsData?.meta.page ?? page,
                      pageSize: subsData?.meta.limit ?? 10,
                      total: subsData?.meta.totalItems ?? 0,
                      onChange: (p) => setPage(p),
                    }}
                  />
                </div>
              ),
            },
            {
              key: 'plans',
              label: 'SaaS Plans Catalog',
              children: (
                <Table
                  rowKey="id"
                  loading={plansLoading}
                  columns={planColumns}
                  dataSource={plans ?? []}
                  pagination={false}
                  scroll={{ x: 'max-content' }}
                />
              ),
            },
          ]}
        />
      </Card>

      <Modal
        open={assignOpen}
        title="Assign Organisation Subscription"
        onCancel={() => setAssignOpen(false)}
        onOk={() => void subForm.handleSubmit(onAssignSubscription)()}
        confirmLoading={assignSubMutation.isPending}
        destroyOnClose
      >
        <Form layout="vertical" className="mt-4">
          <Form.Item label="Organisation" required>
            <Controller
              name="organisationId"
              control={subForm.control}
              render={({ field }) => (
                <Select
                  {...field}
                  showSearch
                  optionFilterProp="label"
                  placeholder="Select organisation"
                  options={(orgsData?.items ?? []).map((o) => ({ label: o.name, value: o.id }))}
                />
              )}
            />
          </Form.Item>
          <Form.Item label="Plan" required>
            <Controller
              name="planId"
              control={subForm.control}
              render={({ field }) => (
                <Select
                  {...field}
                  placeholder="Select plan"
                  options={(plans ?? [])
                    .filter((p) => p.isActive)
                    .map((p) => ({ label: p.name, value: p.id }))}
                />
              )}
            />
          </Form.Item>
          <Row gutter={12}>
            <Col xs={24} sm={12}>
              <Form.Item label="Billing Cycle">
                <Controller
                  name="billingCycle"
                  control={subForm.control}
                  render={({ field }) => (
                    <Select
                      {...field}
                      options={[
                        { label: 'Annual', value: 'ANNUAL' },
                        { label: 'Monthly', value: 'MONTHLY' },
                      ]}
                    />
                  )}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item label="Status">
                <Controller
                  name="status"
                  control={subForm.control}
                  render={({ field }) => (
                    <Select
                      {...field}
                      options={[
                        { label: 'Active', value: 'ACTIVE' },
                        { label: 'Trial', value: 'TRIAL' },
                      ]}
                    />
                  )}
                />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>

      <Modal
        open={planOpen}
        title="Create Subscription Plan"
        onCancel={() => setPlanOpen(false)}
        onOk={() => void planForm.handleSubmit(onCreatePlan)()}
        confirmLoading={createPlanMutation.isPending}
        destroyOnClose
      >
        <Form layout="vertical" className="mt-4">
          <Row gutter={12}>
            <Col xs={24} sm={10}>
              <Form.Item label="Code" required>
                <Controller
                  name="code"
                  control={planForm.control}
                  render={({ field }) => <Input {...field} placeholder="ROYAL_PLUS" />}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={14}>
              <Form.Item label="Plan Name" required>
                <Controller
                  name="name"
                  control={planForm.control}
                  render={({ field }) => <Input {...field} placeholder="Royal Plus" />}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item label="Monthly Price (Paise)" required>
                <Controller
                  name="monthlyPricePaise"
                  control={planForm.control}
                  render={({ field }) => (
                    <InputNumber {...field} className="w-full" min={0} step={10000} />
                  )}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item label="Annual Price (Paise)" required>
                <Controller
                  name="annualPricePaise"
                  control={planForm.control}
                  render={({ field }) => (
                    <InputNumber {...field} className="w-full" min={0} step={100000} />
                  )}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item label="Max Events / Yr">
                <Controller
                  name="maxEventsPerYear"
                  control={planForm.control}
                  render={({ field }) => <InputNumber {...field} className="w-full" min={1} />}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item label="Max Guests / Event">
                <Controller
                  name="maxGuestsPerEvent"
                  control={planForm.control}
                  render={({ field }) => <InputNumber {...field} className="w-full" min={10} />}
                />
              </Form.Item>
            </Col>
          </Row>
          <div className="flex items-center justify-between">
            <span>Plan Active</span>
            <Controller
              name="isActive"
              control={planForm.control}
              render={({ field }) => <Switch checked={field.value} onChange={field.onChange} />}
            />
          </div>
        </Form>
      </Modal>
    </div>
  );
}
