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
  Popconfirm,
  Result,
  Row,
  Space,
  Tag,
  Typography,
} from 'antd';
import {
  ArrowLeft,
  Copy,
  Download,
  Plus,
  QrCode,
  ShieldOff,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  createEventInvitationSchema,
  type CreateEventInvitationInput,
} from '@wedora/validation';
import { BrandLogo } from '@/components/brand/brand-logo';
import { JoinedGuestsCard } from '@/components/events/joined-guests-card';
import { ThemeToggle } from '@/components/brand/theme-toggle';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/state-feedback';
import { useCurrentPrincipal } from '@/hooks/use-auth';
import {
  useCreateEventInvitation,
  useEventInvitations,
  useRevokeEventInvitation,
} from '@/hooks/use-invitations';
import { formatDateTime } from '@/lib/format';
import { ApiClientError } from '@/services/api-client';
import { buildInvitationQrPngDownloadUrl } from '@/services/invitations.service';

export default function EventQrInvitationsPage() {
  const params = useParams<{ eventId: string }>();
  const eventId = params.eventId;
  const { message } = App.useApp();

  const [createOpen, setCreateOpen] = useState(false);

  const { data: principal, isLoading: authLoading } = useCurrentPrincipal();
  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
  } = useEventInvitations(eventId, { page: 1, limit: 24 });

  const createMutation = useCreateEventInvitation(eventId);
  const revokeMutation = useRevokeEventInvitation(eventId);

  const form = useForm<CreateEventInvitationInput>({
    resolver: zodResolver(createEventInvitationSchema),
    defaultValues: {
      label: '',
      maxUses: null,
      expiresAt: null,
    },
  });

  const onCreateSubmit = async (values: CreateEventInvitationInput) => {
    try {
      await createMutation.mutateAsync(values);
      message.success('Cryptographic QR invitation generated');
      setCreateOpen(false);
      form.reset();
    } catch (err) {
      message.error(err instanceof ApiClientError ? err.message : 'Failed to create QR link');
    }
  };

  const handleCopyLink = async (url: string) => {
    await navigator.clipboard.writeText(url);
    message.success('Invitation link copied');
  };

  const handleRevoke = async (invId: string) => {
    try {
      await revokeMutation.mutateAsync(invId);
      message.success('Invitation revoked immediately');
    } catch (err) {
      message.error(err instanceof ApiClientError ? err.message : 'Revoke failed');
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-canvas p-8">
        <LoadingState label="Verifying event permissions..." />
      </div>
    );
  }

  if (!principal) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center p-6">
        <Result
          status="403"
          title="Staff Sign-In Required"
          subTitle="Sign in as Organisation Owner, Admin, or assigned Event Manager to generate event QR codes."
          extra={
            <Link href={`/login?next=${encodeURIComponent(`/events/${eventId}/qr-code`)}`}>
              <Button type="primary">Sign In</Button>
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <header className="sticky top-0 z-20 border-b border-border-subtle bg-surface px-4 py-3.5 sm:px-6">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <BrandLogo size="sm" showWordmark href="/organisation/events" />
            <Link href={`/organisation/events/${eventId}`}>
              <Button size="small" icon={<ArrowLeft className="h-3.5 w-3.5" />}>
                Back to Event
              </Button>
            </Link>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6 lg:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Typography.Title level={2} className="!mb-1 !font-serif !text-3xl">
              Wedding QR Invitations
            </Typography.Title>
            <Typography.Text className="text-ink-secondary">
              Generate high-entropy QR invitations with optional usage caps, expiration dates, and instant revocation.
            </Typography.Text>
          </div>
          <Button
            type="primary"
            icon={<Plus className="h-4 w-4" />}
            onClick={() => setCreateOpen(true)}
          >
            Generate QR Invitation
          </Button>
        </div>

        {isLoading ? (
          <LoadingState label="Loading event QR invitations..." />
        ) : isError ? (
          <ErrorState
            message={
              error instanceof ApiClientError
                ? error.message
                : 'Unable to load invitations for this event'
            }
            onRetry={() => void refetch()}
          />
        ) : !data || data.items.length === 0 ? (
          <EmptyState
            title="No QR Invitations Yet"
            description="Generate your first secure wedding QR code for reception standees, digital WhatsApp invites, or VIP family cards."
            action={
              <Button
                type="primary"
                icon={<QrCode className="h-4 w-4" />}
                onClick={() => setCreateOpen(true)}
              >
                Create First QR Invitation
              </Button>
            }
          />
        ) : (
          <Row gutter={[16, 16]}>
            {data.items.map((item) => {
              const isExpired =
                item.expiresAt !== null && new Date(item.expiresAt).getTime() <= Date.now();
              const isExhausted = item.maxUses !== null && item.usesCount >= item.maxUses;

              return (
                <Col key={item.id} xs={24} md={12} lg={8}>
                  <Card
                    className="border-border-subtle bg-surface shadow-[var(--shadow-soft)] h-full"
                    title={
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate font-serif text-lg">{item.label}</span>
                        {!item.isActive ? (
                          <Tag color="error">Revoked</Tag>
                        ) : isExpired ? (
                          <Tag color="warning">Expired</Tag>
                        ) : isExhausted ? (
                          <Tag color="warning">Limit Reached</Tag>
                        ) : (
                          <Tag color="success">Active</Tag>
                        )}
                      </div>
                    }
                  >
                    <div className="flex flex-col items-center space-y-4">
                      <div className="rounded-2xl border border-border-gold/50 bg-[#FAF7F2] p-3">
                        <Image
                          src={`data:image/svg+xml;utf8,${encodeURIComponent(item.qrSvg)}`}
                          alt={`QR code for ${item.label}`}
                          width={176}
                          height={176}
                          unoptimized
                          className="h-44 w-44"
                        />
                      </div>

                      <div className="w-full space-y-1 text-xs text-ink-secondary">
                        <div className="flex justify-between">
                          <span>Registrations</span>
                          <span className="font-semibold text-ink">
                            {item.usesCount}
                            {item.maxUses !== null ? ` / ${item.maxUses}` : ' (Unlimited)'}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>Expires</span>
                          <span>{item.expiresAt ? formatDateTime(item.expiresAt) : 'Never'}</span>
                        </div>
                        <div className="truncate rounded-lg bg-subtle px-2.5 py-1.5 font-mono text-[11px] text-ink-muted">
                          {item.joinUrl}
                        </div>
                      </div>

                      <Space wrap className="w-full justify-center">
                        <Button
                          size="small"
                          icon={<Copy className="h-3.5 w-3.5" />}
                          onClick={() => void handleCopyLink(item.joinUrl)}
                        >
                          Copy Link
                        </Button>
                        <a
                          href={buildInvitationQrPngDownloadUrl(eventId, item.id)}
                          target="_blank"
                          rel="noreferrer"
                        >
                          <Button size="small" icon={<Download className="h-3.5 w-3.5" />}>
                            PNG
                          </Button>
                        </a>
                        {item.isActive && (
                          <Popconfirm
                            title="Revoke this QR invitation?"
                            description="Guests scanning this QR code will immediately be blocked."
                            okText="Revoke"
                            okButtonProps={{ danger: true }}
                            onConfirm={() => void handleRevoke(item.id)}
                          >
                            <Button
                              size="small"
                              danger
                              icon={<ShieldOff className="h-3.5 w-3.5" />}
                            >
                              Revoke
                            </Button>
                          </Popconfirm>
                        )}
                      </Space>
                    </div>
                  </Card>
                </Col>
              );
            })}
          </Row>
        )}

        <div className="mt-8">
          <JoinedGuestsCard eventId={eventId} />
        </div>
      </main>

      <Modal
        open={createOpen}
        title="Generate Secure QR Invitation"
        onCancel={() => {
          setCreateOpen(false);
          form.reset();
        }}
        onOk={() => void form.handleSubmit(onCreateSubmit)()}
        okText="Generate QR"
        confirmLoading={createMutation.isPending}
        destroyOnClose
      >
        <Form layout="vertical" className="mt-4">
          <Form.Item
            label="Invitation Label"
            validateStatus={form.formState.errors.label ? 'error' : undefined}
            help={form.formState.errors.label?.message}
            required
          >
            <Controller
              name="label"
              control={form.control}
              render={({ field }) => (
                <Input {...field} placeholder="e.g. Reception Entrance Standee" />
              )}
            />
          </Form.Item>
          <Form.Item label="Max Registrations (Leave blank for unlimited)">
            <Controller
              name="maxUses"
              control={form.control}
              render={({ field }) => (
                <InputNumber
                  className="w-full"
                  min={1}
                  max={50000}
                  value={field.value ?? undefined}
                  onChange={(val) => field.onChange(val ?? null)}
                  placeholder="Unlimited"
                />
              )}
            />
          </Form.Item>
          <Form.Item label="Expiry Date & Time (Optional)">
            <Controller
              name="expiresAt"
              control={form.control}
              render={({ field }) => (
                <Input
                  type="datetime-local"
                  value={
                    field.value instanceof Date
                      ? field.value.toISOString().slice(0, 16)
                      : String(field.value ?? '')
                  }
                  onChange={(e) => field.onChange(e.target.value || null)}
                />
              )}
            />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
