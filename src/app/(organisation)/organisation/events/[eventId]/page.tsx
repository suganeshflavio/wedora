'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  App,
  Button,
  Card,
  Col,
  Form,
  Input,
  Popconfirm,
  Row,
  Select,
  Space,
  Switch,
  Table,
  Tag,
  Typography,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  Archive,
  ArrowLeft,
  CheckCircle2,
  Gift,
  ListChecks,
  QrCode,
  UserPlus,
} from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import type { CoupleMemberItem, EventManagerAssignmentItem } from '@wedora/shared-types';
import { updateOrgEventSchema, type UpdateOrgEventInput } from '@wedora/validation';
import { JoinedGuestsCard } from '@/components/events/joined-guests-card';
import { StatusBadge } from '@/components/super-admin/status-badge';
import { ErrorState, LoadingState } from '@/components/ui/state-feedback';
import {
  useAssignCoupleMember,
  useCoupleMembers,
  useRemoveCoupleMember,
} from '@/hooks/use-dreams';
import {
  useActiveOrganisationContext,
  useArchiveOrgEvent,
  useAssignEventManager,
  useOrgEventDetail,
  useOrgStaff,
  usePublishOrgEvent,
  useRemoveEventManager,
  useUpdateOrgEvent,
} from '@/hooks/use-organisation';
import { formatDate } from '@/lib/format';
import { ApiClientError } from '@/services/api-client';
import { useFeatures } from '@/hooks/use-features';

export default function OrganisationEventDetailPage() {
  const params = useParams<{ eventId: string }>();
  const eventId = params.eventId;
  const { message } = App.useApp();
  const { isEnabled } = useFeatures();

  const { current } = useActiveOrganisationContext();
  const orgId = current?.organisationId ?? '';
  const canManage = current?.role === 'ORG_OWNER' || current?.role === 'ORG_ADMIN';

  const [selectedManagerUserId, setSelectedManagerUserId] = useState<string | undefined>(undefined);
  const [coupleName, setCoupleName] = useState('');
  const [coupleEmail, setCoupleEmail] = useState('');
  const [coupleMobile, setCoupleMobile] = useState('');

  const { data: coupleMembers } = useCoupleMembers(eventId, Boolean(orgId));
  const assignCoupleMutation = useAssignCoupleMember(eventId);
  const removeCoupleMutation = useRemoveCoupleMember(eventId);

  const {
    data: event,
    isLoading,
    isError,
    error,
    refetch,
  } = useOrgEventDetail(orgId || null, eventId);

  const { data: staffData } = useOrgStaff(canManage && orgId ? orgId : null, {
    page: 1,
    limit: 100,
    status: 'ACTIVE',
  });

  const updateMutation = useUpdateOrgEvent(orgId, eventId);
  const publishMutation = usePublishOrgEvent(orgId);
  const archiveMutation = useArchiveOrgEvent(orgId);
  const assignManagerMutation = useAssignEventManager(orgId, eventId);
  const removeManagerMutation = useRemoveEventManager(orgId, eventId);

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<UpdateOrgEventInput>({
    resolver: zodResolver(updateOrgEventSchema),
  });

  useEffect(() => {
    if (event) {
      reset({
        title: event.title,
        coupleNames: event.coupleNames,
        brideName: event.brideName,
        groomName: event.groomName,
        weddingDate: new Date(event.weddingDate),
        venueName: event.venueName,
        venueCity: event.venueCity,
        coverImageUrl: event.coverImageUrl,
        storyText: event.storyText,
        matchmakingEnabled: event.matchmakingEnabled,
        giftsEnabled: event.giftsEnabled,
      });
    }
  }, [event, reset]);

  if (isLoading) {
    return <LoadingState label="Loading wedding event details..." />;
  }

  if (isError || !event) {
    return (
      <ErrorState
        message={error instanceof ApiClientError ? error.message : 'Wedding event not found'}
        onRetry={() => void refetch()}
      />
    );
  }

  const onSaveEvent = async (values: UpdateOrgEventInput) => {
    try {
      await updateMutation.mutateAsync(values);
      message.success('Wedding event updated');
    } catch (err) {
      message.error(err instanceof ApiClientError ? err.message : 'Update failed');
    }
  };

  const handlePublish = async () => {
    try {
      await publishMutation.mutateAsync(eventId);
      message.success('Event published');
    } catch (err) {
      message.error(err instanceof ApiClientError ? err.message : 'Publish failed');
    }
  };

  const handleArchive = async () => {
    try {
      await archiveMutation.mutateAsync(eventId);
      message.success('Event archived');
    } catch (err) {
      message.error(err instanceof ApiClientError ? err.message : 'Archive failed');
    }
  };

  const handleAssignManager = async () => {
    if (!selectedManagerUserId) {
      message.warning('Select an active staff member to assign');
      return;
    }
    try {
      await assignManagerMutation.mutateAsync({ userId: selectedManagerUserId });
      message.success('Event manager assigned');
      setSelectedManagerUserId(undefined);
    } catch (err) {
      message.error(err instanceof ApiClientError ? err.message : 'Failed to assign manager');
    }
  };

  const handleRemoveManager = async (userId: string) => {
    try {
      await removeManagerMutation.mutateAsync(userId);
      message.success('Event manager removed');
    } catch (err) {
      message.error(err instanceof ApiClientError ? err.message : 'Failed to remove manager');
    }
  };

  const handleAssignCouple = async () => {
    if (!coupleName.trim() || (!coupleEmail.trim() && !coupleMobile.trim())) {
      message.warning('Enter couple name and either email or 10-digit mobile number');
      return;
    }
    try {
      await assignCoupleMutation.mutateAsync({
        fullName: coupleName.trim(),
        ...(coupleEmail.trim() ? { email: coupleEmail.trim() } : {}),
        ...(coupleMobile.trim() ? { mobileCountryCode: '+91', mobileNumber: coupleMobile.trim() } : {}),
      });
      message.success('Couple portal access assigned');
      setCoupleName('');
      setCoupleEmail('');
      setCoupleMobile('');
    } catch (err) {
      message.error(err instanceof ApiClientError ? err.message : 'Failed to assign couple access');
    }
  };

  const handleRemoveCouple = async (userId: string) => {
    try {
      await removeCoupleMutation.mutateAsync(userId);
      message.success('Couple access removed');
    } catch (err) {
      message.error(err instanceof ApiClientError ? err.message : 'Failed to remove couple member');
    }
  };

  const assignedUserIds = new Set(event.managers.map((m) => m.userId));
  const assignableStaff = (staffData?.items ?? []).filter((s) => !assignedUserIds.has(s.userId));

  const managerColumns: ColumnsType<EventManagerAssignmentItem> = [
    {
      title: 'Staff Member',
      key: 'staff',
      render: (_, r) => (
        <div>
          <div className="font-medium text-ink">{r.fullName ?? 'Staff Member'}</div>
          <div className="text-xs text-ink-muted">{r.email ?? r.mobileE164}</div>
        </div>
      ),
    },
    {
      title: 'Org Role',
      dataIndex: 'orgRole',
      key: 'orgRole',
      render: (role: EventManagerAssignmentItem['orgRole']) =>
        role ? <Tag color="gold">{role}</Tag> : '—',
    },
    {
      title: 'Assigned',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (d: string) => formatDate(d),
    },
    ...(canManage
      ? [
          {
            title: 'Action',
            key: 'action',
            render: (_: unknown, r: EventManagerAssignmentItem) => (
              <Popconfirm
                title="Unassign this Event Manager?"
                onConfirm={() => void handleRemoveManager(r.userId)}
              >
                <Button size="small" danger type="link">
                  Remove
                </Button>
              </Popconfirm>
            ),
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link href="/organisation/events">
            <Button icon={<ArrowLeft className="h-4 w-4" />}>Back</Button>
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <Typography.Title level={2} className="!mb-0 !font-serif !text-3xl">
                {event.title}
              </Typography.Title>
              <StatusBadge status={event.status} />
            </div>
            <Typography.Text className="text-ink-muted">
              {event.coupleNames} · {formatDate(event.weddingDate)} · {event.guestCount} guests ·{' '}
              {event.giftGoalCount} gift goals
            </Typography.Text>
          </div>
        </div>

        <Space wrap>
          {isEnabled('GIFTS') ? (
            <Link href={`/events/${eventId}/gifts`}>
              <Button icon={<Gift className="h-4 w-4" />}>Manage Gift Goals</Button>
            </Link>
          ) : null}
          {isEnabled('PLANNER') ? (
            <Link href={`/events/${eventId}/planner`}>
              <Button icon={<ListChecks className="h-4 w-4" />}>Wedding Planner</Button>
            </Link>
          ) : null}
          <Link href={`/couple/events/${eventId}`}>
            <Button>Couple Studio</Button>
          </Link>
          <Link href={`/events/${eventId}/qr-code`}>
            <Button icon={<QrCode className="h-4 w-4" />}>Manage QR Invitations</Button>
          </Link>
          {canManage && (
            <>
              {event.status !== 'PUBLISHED' && event.status !== 'CANCELLED' && (
                <Button
                  type="primary"
                  icon={<CheckCircle2 className="h-4 w-4" />}
                  loading={publishMutation.isPending}
                  onClick={() => void handlePublish()}
                >
                  Publish Event
                </Button>
              )}
              {event.status !== 'ARCHIVED' && (
                <Popconfirm title="Archive this wedding event?" onConfirm={() => void handleArchive()}>
                  <Button icon={<Archive className="h-4 w-4" />} loading={archiveMutation.isPending}>
                    Archive Event
                  </Button>
                </Popconfirm>
              )}
            </>
          )}
        </Space>
      </div>

      <Card title="Event Details & Modules" className="border-border-subtle bg-surface">
        <Form layout="vertical" onFinish={() => void handleSubmit(onSaveEvent)()}>
          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item
                label="Event Title"
                validateStatus={errors.title ? 'error' : undefined}
                help={errors.title?.message}
              >
                <Controller
                  name="title"
                  control={control}
                  render={({ field }) => <Input {...field} disabled={!canManage} />}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item
                label="Couple Names"
                validateStatus={errors.coupleNames ? 'error' : undefined}
                help={errors.coupleNames?.message}
              >
                <Controller
                  name="coupleNames"
                  control={control}
                  render={({ field }) => <Input {...field} disabled={!canManage} />}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item label="Wedding Date">
                <Controller
                  name="weddingDate"
                  control={control}
                  render={({ field }) => (
                    <Input
                      type="date"
                      disabled={!canManage}
                      value={
                        field.value instanceof Date
                          ? field.value.toISOString().slice(0, 10)
                          : String(field.value ?? '').slice(0, 10)
                      }
                      onChange={(e) => field.onChange(e.target.value)}
                    />
                  )}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item label="Venue Name">
                <Controller
                  name="venueName"
                  control={control}
                  render={({ field }) => (
                    <Input {...field} value={field.value ?? ''} disabled={!canManage} />
                  )}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item label="Venue City">
                <Controller
                  name="venueCity"
                  control={control}
                  render={({ field }) => (
                    <Input {...field} value={field.value ?? ''} disabled={!canManage} />
                  )}
                />
              </Form.Item>
            </Col>
            <Col xs={24}>
              <Form.Item label="Story / Welcome Message">
                <Controller
                  name="storyText"
                  control={control}
                  render={({ field }) => (
                    <Input.TextArea
                      {...field}
                      value={field.value ?? ''}
                      rows={3}
                      disabled={!canManage}
                    />
                  )}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <div className="flex items-center justify-between rounded-xl border border-border-subtle p-3">
                <span>Wedora Connect (Matchmaking)</span>
                <Controller
                  name="matchmakingEnabled"
                  control={control}
                  render={({ field }) => (
                    <Switch checked={field.value} onChange={field.onChange} disabled={!canManage} />
                  )}
                />
              </div>
            </Col>
            <Col xs={24} sm={12}>
              <div className="flex items-center justify-between rounded-xl border border-border-subtle p-3">
                <span>Wedora Dreams (Gift Goals)</span>
                <Controller
                  name="giftsEnabled"
                  control={control}
                  render={({ field }) => (
                    <Switch checked={field.value} onChange={field.onChange} disabled={!canManage} />
                  )}
                />
              </div>
            </Col>
          </Row>

          {canManage && (
            <Button
              type="primary"
              htmlType="submit"
              loading={updateMutation.isPending}
              className="mt-4"
            >
              Save Event Changes
            </Button>
          )}
        </Form>
      </Card>

      <Card title="Assigned Event Managers" className="border-border-subtle bg-surface">
        {canManage && (
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <Select
              showSearch
              optionFilterProp="label"
              placeholder="Select active staff member to assign..."
              value={selectedManagerUserId}
              onChange={setSelectedManagerUserId}
              className="w-full sm:w-80"
              options={assignableStaff.map((s) => ({
                label: `${s.fullName ?? s.email} (${s.role})`,
                value: s.userId,
              }))}
            />
            <Button
              type="primary"
              icon={<UserPlus className="h-4 w-4" />}
              loading={assignManagerMutation.isPending}
              onClick={() => void handleAssignManager()}
            >
              Assign Manager
            </Button>
          </div>
        )}

        <Table
          scroll={{ x: 'max-content' }}
          rowKey="assignmentId"
          columns={managerColumns}
          dataSource={event.managers}
          pagination={false}
          size="small"
        />
      </Card>

      <Card
        title="Couple Dreams Studio Access"
        extra={
          <Link href={`/couple/events/${eventId}`}>
            <Button size="small">Open Couple Studio</Button>
          </Link>
        }
        className="border-border-subtle bg-surface"
      >
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <Input
            placeholder="Couple member full name"
            value={coupleName}
            onChange={(e) => setCoupleName(e.target.value)}
            className="w-full sm:w-52"
          />
          <Input
            placeholder="Email (optional if mobile)"
            value={coupleEmail}
            onChange={(e) => setCoupleEmail(e.target.value)}
            className="w-full sm:w-56"
          />
          <Input
            placeholder="10-digit India mobile (optional)"
            value={coupleMobile}
            onChange={(e) => setCoupleMobile(e.target.value)}
            className="w-full sm:w-48"
          />
          <Button
            type="primary"
            icon={<UserPlus className="h-4 w-4" />}
            loading={assignCoupleMutation.isPending}
            onClick={() => void handleAssignCouple()}
          >
            Grant Couple Access
          </Button>
        </div>

        <Table<CoupleMemberItem>
          scroll={{ x: 'max-content' }}
          rowKey="eventMemberId"
          pagination={false}
          size="small"
          dataSource={coupleMembers ?? []}
          columns={[
            {
              title: 'Couple Member',
              key: 'fullName',
              render: (_v, r) => (
                <div>
                  <div className="font-medium text-ink">{r.fullName ?? 'Couple'}</div>
                  <div className="text-xs text-ink-muted">{r.email ?? r.mobileE164}</div>
                </div>
              ),
            },
            {
              title: 'Assigned',
              dataIndex: 'createdAt',
              key: 'createdAt',
              render: (d: string) => formatDate(d),
            },
            {
              title: 'Action',
              key: 'action',
              render: (_v, r) => (
                <Popconfirm
                  title="Remove couple portal access?"
                  onConfirm={() => void handleRemoveCouple(r.userId)}
                >
                  <Button size="small" danger type="link">
                    Remove
                  </Button>
                </Popconfirm>
              ),
            },
          ]}
        />
      </Card>

      <JoinedGuestsCard eventId={eventId} />
    </div>
  );
}
