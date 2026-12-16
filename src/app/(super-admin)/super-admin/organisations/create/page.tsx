'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  App,
  Button,
  Card,
  Col,
  Divider,
  Form,
  Input,
  Row,
  Select,
  Switch,
  Typography,
} from 'antd';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  createOrganisationSchema,
  type CreateOrganisationInput,
} from '@wedora/validation';
import { useCreateOrganisation, useSubscriptionPlans } from '@/hooks/use-super-admin';
import { formatInrFromPaise } from '@/lib/format';
import { ApiClientError } from '@/services/api-client';

export default function CreateOrganisationPage() {
  const router = useRouter();
  const { message } = App.useApp();

  const [includeOwner, setIncludeOwner] = useState(true);
  const [includePlan, setIncludePlan] = useState(false);

  const { data: plans } = useSubscriptionPlans();
  const createMutation = useCreateOrganisation();

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<CreateOrganisationInput>({
    resolver: zodResolver(createOrganisationSchema),
    defaultValues: {
      name: '',
      status: 'ACTIVE',
    },
  });

  const onSubmit = async (values: CreateOrganisationInput) => {
    const payload: CreateOrganisationInput = {
      ...values,
      slug: values.slug?.trim() || undefined,
      gstin: values.gstin?.trim() || undefined,
      supportEmail: values.supportEmail?.trim() || undefined,
      supportPhone: values.supportPhone?.trim() || undefined,
      initialOwner: includeOwner ? values.initialOwner : undefined,
      initialSubscription: includePlan ? values.initialSubscription : undefined,
    };

    try {
      const created = await createMutation.mutateAsync(payload);
      message.success(`Organisation "${created.name}" created`);
      router.push(`/super-admin/organisations/${created.id}`);
    } catch (err) {
      message.error(err instanceof ApiClientError ? err.message : 'Failed to create organisation');
    }
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <div className="flex items-center gap-3">
        <Link href="/super-admin/organisations">
          <Button icon={<ArrowLeft className="h-4 w-4" />}>Back</Button>
        </Link>
        <div>
          <Typography.Title level={2} className="!mb-0 !font-serif !text-3xl">
            Provision Organisation
          </Typography.Title>
          <Typography.Text className="text-ink-secondary">
            Onboard a new wedding planning agency with optional initial owner and plan.
          </Typography.Text>
        </div>
      </div>

      <Card className="border-border-subtle bg-surface">
        <Form layout="vertical" onFinish={() => void handleSubmit(onSubmit)()}>
          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item
                label="Organisation Name"
                validateStatus={errors.name ? 'error' : undefined}
                help={errors.name?.message}
                required
              >
                <Controller
                  name="name"
                  control={control}
                  render={({ field }) => (
                    <Input {...field} placeholder="e.g. Royal Marigold Weddings" />
                  )}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item
                label="URL Slug (auto-generated if blank)"
                validateStatus={errors.slug ? 'error' : undefined}
                help={errors.slug?.message}
              >
                <Controller
                  name="slug"
                  control={control}
                  render={({ field }) => (
                    <Input {...field} value={field.value ?? ''} placeholder="royal-marigold" />
                  )}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item label="Legal Entity Name">
                <Controller
                  name="legalName"
                  control={control}
                  render={({ field }) => (
                    <Input {...field} value={field.value ?? ''} placeholder="Royal Marigold Hospitality Pvt Ltd" />
                  )}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item
                label="GSTIN (Optional)"
                validateStatus={errors.gstin ? 'error' : undefined}
                help={errors.gstin?.message}
              >
                <Controller
                  name="gstin"
                  control={control}
                  render={({ field }) => (
                    <Input {...field} value={field.value ?? ''} placeholder="27AABCU9603R1ZM" maxLength={15} />
                  )}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={10}>
              <Form.Item
                label="Support Email"
                validateStatus={errors.supportEmail ? 'error' : undefined}
                help={errors.supportEmail?.message}
              >
                <Controller
                  name="supportEmail"
                  control={control}
                  render={({ field }) => (
                    <Input {...field} value={field.value ?? ''} placeholder="concierge@royalmarigold.in" />
                  )}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item label="Support Phone">
                <Controller
                  name="supportPhone"
                  control={control}
                  render={({ field }) => (
                    <Input {...field} value={field.value ?? ''} placeholder="+91 9820011223" />
                  )}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={6}>
              <Form.Item label="Initial Status">
                <Controller
                  name="status"
                  control={control}
                  render={({ field }) => (
                    <Select
                      {...field}
                      options={[
                        { label: 'Active', value: 'ACTIVE' },
                        { label: 'Pending', value: 'PENDING' },
                        { label: 'Suspended', value: 'SUSPENDED' },
                      ]}
                    />
                  )}
                />
              </Form.Item>
            </Col>
          </Row>

          <Divider />

          <div className="mb-4 flex items-center justify-between">
            <div>
              <Typography.Text strong>Invite Initial Organisation Owner</Typography.Text>
              <div className="text-xs text-ink-muted">
                Creates user &amp; ORG_OWNER invitation inside the same atomic transaction.
              </div>
            </div>
            <Switch checked={includeOwner} onChange={setIncludeOwner} />
          </div>

          {includeOwner && (
            <Row gutter={16}>
              <Col xs={24} md={8}>
                <Form.Item
                  label="Owner Full Name"
                  validateStatus={errors.initialOwner?.fullName ? 'error' : undefined}
                  help={errors.initialOwner?.fullName?.message}
                  required
                >
                  <Controller
                    name="initialOwner.fullName"
                    control={control}
                    render={({ field }) => (
                      <Input {...field} value={field.value ?? ''} placeholder="Meera Singhania" />
                    )}
                  />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item
                  label="Owner Email"
                  validateStatus={errors.initialOwner?.email ? 'error' : undefined}
                  help={errors.initialOwner?.email?.message}
                  required
                >
                  <Controller
                    name="initialOwner.email"
                    control={control}
                    render={({ field }) => (
                      <Input {...field} value={field.value ?? ''} placeholder="meera@royalmarigold.in" />
                    )}
                  />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item
                  label="Owner Mobile (Optional)"
                  validateStatus={errors.initialOwner?.mobileNumber ? 'error' : undefined}
                  help={errors.initialOwner?.mobileNumber?.message}
                >
                  <Controller
                    name="initialOwner.mobileNumber"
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
              </Col>
            </Row>
          )}

          <Divider />

          <div className="mb-4 flex items-center justify-between">
            <div>
              <Typography.Text strong>Assign Initial Subscription Plan</Typography.Text>
              <div className="text-xs text-ink-muted">
                Optionally attach a SaaS subscription immediately upon creation.
              </div>
            </div>
            <Switch checked={includePlan} onChange={setIncludePlan} />
          </div>

          {includePlan && (
            <Row gutter={16}>
              <Col xs={24} md={12}>
                <Form.Item
                  label="Plan"
                  validateStatus={errors.initialSubscription?.planId ? 'error' : undefined}
                  help={errors.initialSubscription?.planId?.message}
                  required
                >
                  <Controller
                    name="initialSubscription.planId"
                    control={control}
                    render={({ field }) => (
                      <Select
                        {...field}
                        placeholder="Select subscription plan"
                        options={(plans ?? [])
                          .filter((p) => p.isActive)
                          .map((p) => ({
                            label: `${p.name} (${formatInrFromPaise(p.annualPricePaise)}/yr)`,
                            value: p.id,
                          }))}
                      />
                    )}
                  />
                </Form.Item>
              </Col>
              <Col xs={24} md={6}>
                <Form.Item label="Billing Cycle">
                  <Controller
                    name="initialSubscription.billingCycle"
                    control={control}
                    defaultValue="ANNUAL"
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
              <Col xs={24} md={6}>
                <Form.Item label="Subscription Status">
                  <Controller
                    name="initialSubscription.status"
                    control={control}
                    defaultValue="ACTIVE"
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
          )}

          <div className="mt-6 flex justify-end gap-3">
            <Link href="/super-admin/organisations">
              <Button>Cancel</Button>
            </Link>
            <Button type="primary" htmlType="submit" loading={createMutation.isPending}>
              Create Organisation
            </Button>
          </div>
        </Form>
      </Card>
    </div>
  );
}
