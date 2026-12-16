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
import { Controller, useForm } from 'react-hook-form';
import { createOrgEventSchema, type CreateOrgEventInput } from '@wedora/validation';
import { useActiveOrganisationContext, useCreateOrgEvent } from '@/hooks/use-organisation';
import { ApiClientError } from '@/services/api-client';

export default function CreateOrganisationEventPage() {
  const router = useRouter();
  const { message } = App.useApp();
  const { current } = useActiveOrganisationContext();
  const orgId = current?.organisationId ?? '';

  const createMutation = useCreateOrgEvent(orgId);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<CreateOrgEventInput>({
    resolver: zodResolver(createOrgEventSchema),
    defaultValues: {
      title: '',
      coupleNames: '',
      status: 'DRAFT',
      matchmakingEnabled: true,
      giftsEnabled: true,
    },
  });

  const onSubmit = async (values: CreateOrgEventInput) => {
    try {
      const created = await createMutation.mutateAsync(values);
      message.success(`Wedding event "${created.title}" created`);
      router.push(`/organisation/events/${created.id}`);
    } catch (err) {
      message.error(err instanceof ApiClientError ? err.message : 'Failed to create event');
    }
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <div className="flex items-center gap-3">
        <Link href="/organisation/events">
          <Button icon={<ArrowLeft className="h-4 w-4" />}>Back</Button>
        </Link>
        <div>
          <Typography.Title level={2} className="!mb-0 !font-serif !text-3xl">
            Create Wedding Event
          </Typography.Title>
          <Typography.Text className="text-ink-secondary">
            Configure couple details, venue, and Wedora Connect / Wedora Dreams modules.
          </Typography.Text>
        </div>
      </div>

      <Card className="border-border-subtle bg-surface">
        <Form layout="vertical" onFinish={() => void handleSubmit(onSubmit)()}>
          <Row gutter={16}>
            <Col xs={24} md={14}>
              <Form.Item
                label="Event Title"
                validateStatus={errors.title ? 'error' : undefined}
                help={errors.title?.message}
                required
              >
                <Controller
                  name="title"
                  control={control}
                  render={({ field }) => (
                    <Input {...field} placeholder="e.g. Aarav & Diya Royal Udaipur Celebration" />
                  )}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={10}>
              <Form.Item
                label="Couple Display Names"
                validateStatus={errors.coupleNames ? 'error' : undefined}
                help={errors.coupleNames?.message}
                required
              >
                <Controller
                  name="coupleNames"
                  control={control}
                  render={({ field }) => <Input {...field} placeholder="Aarav & Diya" />}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item label="Bride Name">
                <Controller
                  name="brideName"
                  control={control}
                  render={({ field }) => (
                    <Input {...field} value={field.value ?? ''} placeholder="Diya Kapoor" />
                  )}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item label="Groom Name">
                <Controller
                  name="groomName"
                  control={control}
                  render={({ field }) => (
                    <Input {...field} value={field.value ?? ''} placeholder="Aarav Mehta" />
                  )}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item
                label="Wedding Date"
                validateStatus={errors.weddingDate ? 'error' : undefined}
                help={errors.weddingDate?.message}
                required
              >
                <Controller
                  name="weddingDate"
                  control={control}
                  render={({ field }) => (
                    <Input
                      type="date"
                      value={
                        field.value instanceof Date
                          ? field.value.toISOString().slice(0, 10)
                          : typeof field.value === 'string'
                            ? field.value
                            : ''
                      }
                      onChange={(e) => field.onChange(e.target.value)}
                    />
                  )}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item label="Venue Name">
                <Controller
                  name="venueName"
                  control={control}
                  render={({ field }) => (
                    <Input {...field} value={field.value ?? ''} placeholder="Taj Lake Palace" />
                  )}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item label="Venue City">
                <Controller
                  name="venueCity"
                  control={control}
                  render={({ field }) => (
                    <Input {...field} value={field.value ?? ''} placeholder="Udaipur, Rajasthan" />
                  )}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={16}>
              <Form.Item
                label="Cover Image URL (Optional)"
                validateStatus={errors.coverImageUrl ? 'error' : undefined}
                help={errors.coverImageUrl?.message}
              >
                <Controller
                  name="coverImageUrl"
                  control={control}
                  render={({ field }) => (
                    <Input {...field} value={field.value ?? ''} placeholder="https://..." />
                  )}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item label="Initial Status">
                <Controller
                  name="status"
                  control={control}
                  render={({ field }) => (
                    <Select
                      {...field}
                      options={[
                        { label: 'Save as Draft', value: 'DRAFT' },
                        { label: 'Publish Immediately', value: 'PUBLISHED' },
                      ]}
                    />
                  )}
                />
              </Form.Item>
            </Col>
            <Col xs={24}>
              <Form.Item label="Couple Story / Welcome Note">
                <Controller
                  name="storyText"
                  control={control}
                  render={({ field }) => (
                    <Input.TextArea
                      {...field}
                      value={field.value ?? ''}
                      rows={3}
                      placeholder="Welcome friends and family to celebrate with us..."
                    />
                  )}
                />
              </Form.Item>
            </Col>
          </Row>

          <Divider />

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <Typography.Text strong>Enable Wedora Connect (18+ Matchmaking)</Typography.Text>
                <div className="text-xs text-ink-muted">
                  Allows invited guests to opt in to private event matchmaking.
                </div>
              </div>
              <Controller
                name="matchmakingEnabled"
                control={control}
                render={({ field }) => <Switch checked={field.value} onChange={field.onChange} />}
              />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <Typography.Text strong>Enable Wedora Dreams (Gift Goals)</Typography.Text>
                <div className="text-xs text-ink-muted">
                  Allows the couple to showcase gift goals and receive contributions.
                </div>
              </div>
              <Controller
                name="giftsEnabled"
                control={control}
                render={({ field }) => <Switch checked={field.value} onChange={field.onChange} />}
              />
            </div>
          </div>

          <div className="mt-6 flex justify-end gap-3">
            <Link href="/organisation/events">
              <Button>Cancel</Button>
            </Link>
            <Button type="primary" htmlType="submit" loading={createMutation.isPending}>
              Create Event
            </Button>
          </div>
        </Form>
      </Card>
    </div>
  );
}
