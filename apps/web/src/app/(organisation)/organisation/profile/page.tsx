'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, App, Button, Card, Col, Descriptions, Form, Input, Row, Typography } from 'antd';
import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { updateOrgProfileSchema, type UpdateOrgProfileInput } from '@wedora/validation';
import { StatusBadge } from '@/components/super-admin/status-badge';
import { ErrorState, LoadingState } from '@/components/ui/state-feedback';
import {
  useActiveOrganisationContext,
  useOrgProfile,
  useUpdateOrgProfile,
} from '@/hooks/use-organisation';
import { webEnv } from '@/lib/env';
import { formatDate } from '@/lib/format';
import { ApiClientError } from '@/services/api-client';

export default function OrganisationProfilePage() {
  const { message } = App.useApp();
  const { current } = useActiveOrganisationContext();
  const orgId = current?.organisationId ?? '';

  const { data: profile, isLoading, isError, error, refetch } = useOrgProfile(orgId || null);
  const updateMutation = useUpdateOrgProfile(orgId);

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<UpdateOrgProfileInput>({
    resolver: zodResolver(updateOrgProfileSchema),
  });

  useEffect(() => {
    if (profile) {
      reset({
        name: profile.name,
        slug: profile.slug,
        legalName: profile.legalName,
        gstin: profile.gstin,
        supportEmail: profile.supportEmail,
        supportPhone: profile.supportPhone,
        logoUrl: profile.logoUrl,
      });
    }
  }, [profile, reset]);

  if (isLoading) {
    return <LoadingState label="Loading organisation profile..." />;
  }

  if (isError || !profile) {
    return (
      <ErrorState
        message={error instanceof ApiClientError ? error.message : 'Unable to load profile'}
        onRetry={() => void refetch()}
      />
    );
  }

  const isOwner = profile.callerRole === 'ORG_OWNER';

  const onSubmit = async (values: UpdateOrgProfileInput) => {
    const payload: UpdateOrgProfileInput = isOwner
      ? values
      : {
          name: values.name,
          supportEmail: values.supportEmail,
          supportPhone: values.supportPhone,
          logoUrl: values.logoUrl,
        };

    try {
      await updateMutation.mutateAsync(payload);
      message.success('Organisation profile updated');
    } catch (err) {
      message.error(err instanceof ApiClientError ? err.message : 'Update failed');
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <Typography.Title level={2} className="!mb-1 !font-serif !text-3xl">
          Organisation Profile
        </Typography.Title>
        <Typography.Text className="text-ink-secondary">
          Keep your agency identity, support contacts, and compliance information up to date.
        </Typography.Text>
      </div>

      {!isOwner && (
        <Alert
          type="info"
          showIcon
          message="Admin Operational Access"
          description="As an Organisation Admin, you can update your organisation name, support contacts, and logo. Only Organisation Owners can change the URL slug, legal name, or GSTIN."
        />
      )}

      <Card className="border-border-subtle bg-surface">
        <Descriptions bordered size="small" column={{ xs: 1, sm: 3 }} className="mb-6">
          <Descriptions.Item label="Status">
            <StatusBadge status={profile.status} />
          </Descriptions.Item>
          {webEnv.paymentGatewayEnabled && (
            <Descriptions.Item label="Gateway KYC">{profile.gatewayKycStatus}</Descriptions.Item>
          )}
          <Descriptions.Item label="Member Since">{formatDate(profile.createdAt)}</Descriptions.Item>
        </Descriptions>

        <Form layout="vertical" onFinish={() => void handleSubmit(onSubmit)()}>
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
                label="URL Slug (Owner Only)"
                validateStatus={errors.slug ? 'error' : undefined}
                help={errors.slug?.message}
              >
                <Controller
                  name="slug"
                  control={control}
                  render={({ field }) => <Input {...field} disabled={!isOwner} />}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item label="Legal Entity Name (Owner Only)">
                <Controller
                  name="legalName"
                  control={control}
                  render={({ field }) => (
                    <Input {...field} value={field.value ?? ''} disabled={!isOwner} />
                  )}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item
                label="GSTIN (Owner Only)"
                validateStatus={errors.gstin ? 'error' : undefined}
                help={errors.gstin?.message}
              >
                <Controller
                  name="gstin"
                  control={control}
                  render={({ field }) => (
                    <Input {...field} value={field.value ?? ''} disabled={!isOwner} maxLength={15} />
                  )}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item
                label="Support Email"
                validateStatus={errors.supportEmail ? 'error' : undefined}
                help={errors.supportEmail?.message}
              >
                <Controller
                  name="supportEmail"
                  control={control}
                  render={({ field }) => <Input {...field} value={field.value ?? ''} />}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item label="Support Phone">
                <Controller
                  name="supportPhone"
                  control={control}
                  render={({ field }) => <Input {...field} value={field.value ?? ''} />}
                />
              </Form.Item>
            </Col>
            <Col xs={24}>
              <Form.Item
                label="Brand Logo URL"
                validateStatus={errors.logoUrl ? 'error' : undefined}
                help={errors.logoUrl?.message}
              >
                <Controller
                  name="logoUrl"
                  control={control}
                  render={({ field }) => (
                    <Input {...field} value={field.value ?? ''} placeholder="https://..." />
                  )}
                />
              </Form.Item>
            </Col>
          </Row>

          <Button type="primary" htmlType="submit" loading={updateMutation.isPending}>
            Save Profile
          </Button>
        </Form>
      </Card>
    </div>
  );
}
