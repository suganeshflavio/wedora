'use client';

import {
  Alert,
  App,
  Button,
  Card,
  Col,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Progress,
  Result,
  Row,
  Select,
  Space,
  Statistic,
  Switch,
  Table,
  Tabs,
  Tag,
  Typography,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  ArrowLeft,
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  FileText,
  Gift,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import type {
  ContributionPaymentSummary,
  GiftGoalItem,
  GiftGoalVisibility,
  PaymentLedgerEntryItem,
} from '@wedora/shared-types';
import { MAX_UPI_ACCOUNTS_PER_GOAL, upiAccountsSchema } from '@wedora/validation';
import { BrandLogo } from '@/components/brand/brand-logo';
import { ThemeToggle } from '@/components/brand/theme-toggle';
import { StatusBadge } from '@/components/super-admin/status-badge';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/state-feedback';
import { useCurrentPrincipal } from '@/hooks/use-auth';
import {
  useCoupleContributions,
  useCreateGiftGoal,
  useDeleteGiftGoal,
  useEventDreamsOverview,
  usePublishGiftGoal,
  useRefundContribution,
  useSandboxDispatchWebhook,
  useUpdateBeneficiarySettings,
  useUpdateGiftGoal,
} from '@/hooks/use-dreams';
import { webEnv } from '@/lib/env';
import { formatDate, formatDateTime, formatInrFromPaise } from '@/lib/format';
import { ApiClientError } from '@/services/api-client';
import { useFeatures } from '@/hooks/use-features';

interface GoalFormState {
  title: string;
  description: string;
  category: string;
  coverImageUrl: string;
  targetAmountRupees: number;
  visibility: GiftGoalVisibility;
  isPublished: boolean;
  sortOrder: number;
  upiAccounts: { upiId: string; payeeName: string }[];
}

const DEFAULT_GOAL_FORM: GoalFormState = {
  title: '',
  description: '',
  category: 'Honeymoon',
  coverImageUrl: '',
  targetAmountRupees: 100000,
  visibility: 'PUBLIC',
  isPublished: false,
  sortOrder: 0,
  upiAccounts: [{ upiId: '', payeeName: '' }],
};

const GATEWAY_ENABLED = webEnv.paymentGatewayEnabled;

export function CoupleGiftStudio({
  eventId,
  surface,
}: {
  eventId: string;
  surface: 'COUPLE' | 'EVENT_OPS';
}) {
  const { showHref } = useFeatures();
  const { message } = App.useApp();
  const { data: principal, isLoading: authLoading } = useCurrentPrincipal();

  const {
    data: overview,
    isLoading,
    isError,
    error,
    refetch,
  } = useEventDreamsOverview(eventId, Boolean(principal));

  const {
    data: contributionsData,
    isLoading: contributionsLoading,
    refetch: refetchContributions,
  } = useCoupleContributions(eventId, { page: 1, limit: 50 }, Boolean(principal));

  const createGoalMutation = useCreateGiftGoal(eventId);
  const updateGoalMutation = useUpdateGiftGoal(eventId);
  const publishGoalMutation = usePublishGiftGoal(eventId);
  const deleteGoalMutation = useDeleteGiftGoal(eventId);
  const beneficiaryMutation = useUpdateBeneficiarySettings(eventId);
  const refundMutation = useRefundContribution(eventId);
  const dispatchWebhookMutation = useSandboxDispatchWebhook(eventId);

  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<GiftGoalItem | null>(null);
  const [goalForm, setGoalForm] = useState<GoalFormState>(DEFAULT_GOAL_FORM);

  const [beneficiaryModalOpen, setBeneficiaryModalOpen] = useState(false);
  const [beneficiaryAccountInput, setBeneficiaryAccountInput] = useState('');
  const [giftsEnabledInput, setGiftsEnabledInput] = useState(true);

  const [refundTarget, setRefundTarget] = useState<ContributionPaymentSummary | null>(
    null,
  );
  const [refundRupees, setRefundRupees] = useState<number>(0);
  const [refundReason, setRefundReason] = useState('');

  const openCreateModal = () => {
    setEditingGoal(null);
    setGoalForm({
      ...DEFAULT_GOAL_FORM,
      sortOrder: overview?.goals.length ?? 0,
    });
    setGoalModalOpen(true);
  };

  const openEditModal = (goal: GiftGoalItem) => {
    setEditingGoal(goal);
    setGoalForm({
      title: goal.title,
      description: goal.description ?? '',
      category: goal.category ?? 'Honeymoon',
      coverImageUrl: goal.coverImageUrl ?? '',
      targetAmountRupees: Math.round(goal.targetAmountPaise / 100),
      visibility: goal.visibility,
      isPublished: goal.isPublished,
      sortOrder: goal.sortOrder,
      upiAccounts: goal.upiAccounts.length
        ? goal.upiAccounts.map((a) => ({ upiId: a.upiId, payeeName: a.payeeName ?? '' }))
        : [{ upiId: '', payeeName: '' }],
    });
    setGoalModalOpen(true);
  };

  const openBeneficiaryModal = () => {
    if (!overview) return;
    setBeneficiaryAccountInput(overview.event.coupleBeneficiaryAccountId ?? '');
    setGiftsEnabledInput(overview.event.giftsEnabled);
    setBeneficiaryModalOpen(true);
  };

  const openRefundModal = (item: ContributionPaymentSummary) => {
    const remainingPaise = item.grossAmountPaise - item.refundedAmountPaise;
    setRefundTarget(item);
    setRefundRupees(Math.round(remainingPaise / 100));
    setRefundReason('');
  };

  const handleSaveGoal = async () => {
    const targetAmountPaise = Math.round((goalForm.targetAmountRupees || 0) * 100);
    if (!goalForm.title.trim() || targetAmountPaise < 10_000) {
      message.warning('Enter a goal title and target amount of at least ₹100');
      return;
    }
    // Blank rows are ignored; everything else must be a valid, unique UPI ID.
    const upiParse = upiAccountsSchema.safeParse(
      goalForm.upiAccounts
        .filter((a) => a.upiId.trim() || a.payeeName.trim())
        .map((a) => ({ upiId: a.upiId, payeeName: a.payeeName })),
    );
    if (!upiParse.success) {
      message.warning(upiParse.error.issues[0]?.message ?? 'Check the UPI IDs');
      return;
    }
    const upiAccounts = upiParse.data;
    if (upiAccounts.length === 0 && goalForm.isPublished && goalForm.visibility !== 'ARCHIVED') {
      message.warning('Add at least one UPI ID so guests can pay this goal');
      return;
    }

    try {
      if (editingGoal) {
        await updateGoalMutation.mutateAsync({
          goalId: editingGoal.id,
          input: {
            title: goalForm.title.trim(),
            description: goalForm.description.trim() || null,
            category: goalForm.category.trim() || null,
            coverImageUrl: goalForm.coverImageUrl.trim() || null,
            targetAmountPaise,
            visibility: goalForm.visibility,
            isPublished: goalForm.visibility === 'ARCHIVED' ? false : goalForm.isPublished,
            sortOrder: goalForm.sortOrder,
            upiAccounts,
          },
        });
        message.success('Gift goal updated');
      } else {
        await createGoalMutation.mutateAsync({
          title: goalForm.title.trim(),
          description: goalForm.description.trim() || null,
          category: goalForm.category.trim() || null,
          coverImageUrl: goalForm.coverImageUrl.trim() || null,
          targetAmountPaise,
          visibility: goalForm.visibility,
          isPublished: goalForm.visibility === 'ARCHIVED' ? false : goalForm.isPublished,
          sortOrder: goalForm.sortOrder,
          upiAccounts,
        });
        message.success('Gift goal created');
      }
      setGoalModalOpen(false);
    } catch (err) {
      message.error(err instanceof ApiClientError ? err.message : 'Unable to save gift goal');
    }
  };

  const handleTogglePublish = async (goal: GiftGoalItem) => {
    try {
      const nextPublish = !goal.isPublished;
      await publishGoalMutation.mutateAsync({
        goalId: goal.id,
        input: {
          isPublished: nextPublish,
          visibility: nextPublish ? 'PUBLIC' : goal.visibility === 'ARCHIVED' ? 'PRIVATE' : goal.visibility,
        },
      });
      message.success(
        nextPublish
          ? `"${goal.title}" published to wedding guests`
          : `"${goal.title}" moved back to draft`,
      );
    } catch (err) {
      message.error(err instanceof ApiClientError ? err.message : 'Unable to update status');
    }
  };

  const handleDeleteGoal = async (goal: GiftGoalItem) => {
    try {
      await deleteGoalMutation.mutateAsync(goal.id);
      message.success('Gift goal removed');
    } catch (err) {
      message.error(
        err instanceof ApiClientError ? err.message : 'Unable to remove gift goal',
      );
    }
  };

  const handleSaveBeneficiary = async () => {
    try {
      await beneficiaryMutation.mutateAsync({
        coupleBeneficiaryAccountId: beneficiaryAccountInput.trim() || null,
        giftsEnabled: giftsEnabledInput,
      });
      message.success('Beneficiary settlement settings updated');
      setBeneficiaryModalOpen(false);
    } catch (err) {
      message.error(
        err instanceof ApiClientError ? err.message : 'Unable to update beneficiary config',
      );
    }
  };

  const handleConfirmRefund = async () => {
    if (!refundTarget) return;
    const amountPaise = Math.round((refundRupees || 0) * 100);
    if (amountPaise < 100 || refundReason.trim().length < 3) {
      message.warning('Enter a valid refund amount (>= ₹1) and reason');
      return;
    }

    try {
      const result = await refundMutation.mutateAsync({
        contributionId: refundTarget.contributionId,
        input: {
          amountPaise,
          reason: refundReason.trim(),
        },
      });
      if (result.gatewayMode === 'SANDBOX' && result.gatewayRefundId) {
        await dispatchWebhookMutation.mutateAsync({
          eventType: 'refund.processed',
          gatewayOrderId: result.gatewayOrderId,
          gatewayPaymentId: result.gatewayPaymentId ?? undefined,
          gatewayRefundId: result.gatewayRefundId,
          amountPaise,
        });
        message.success('Refund initiated and settled via signed sandbox webhook');
      } else {
        message.success('Refund initiated with payment gateway (awaiting webhook confirmation)');
      }
      setRefundTarget(null);
      await refetchContributions();
    } catch (err) {
      message.error(err instanceof ApiClientError ? err.message : 'Refund failed');
    }
  };

  const handleSimulateWebhookSettle = async (
    item: ContributionPaymentSummary,
    eventType: 'payment.captured' | 'refund.processed',
  ) => {
    try {
      await dispatchWebhookMutation.mutateAsync({
        eventType,
        gatewayOrderId: item.gatewayOrderId,
        gatewayPaymentId: item.gatewayPaymentId ?? undefined,
        gatewayRefundId: item.gatewayRefundId ?? undefined,
        amountPaise: item.grossAmountPaise,
      });
      message.success(
        GATEWAY_ENABLED ? `Signed ${eventType} webhook settled cleanly` : "Gift marked as received",
      );
      await refetchContributions();
    } catch (err) {
      message.error(err instanceof ApiClientError ? err.message : 'Webhook simulation failed');
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-canvas p-8">
        <LoadingState label="Verifying Wedora Dreams studio permissions..." />
      </div>
    );
  }

  if (!principal) {
    const returnUrl =
      surface === 'COUPLE' ? `/couple/events/${eventId}` : `/events/${eventId}/gifts`;
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center p-6">
        <Result
          status="403"
          title="Sign In to Manage Wedora Dreams"
          subTitle="Couples and authorized wedding team members can manage gift goals, visibility, and beneficiary settlements."
          extra={
            <Link href={`/login?next=${encodeURIComponent(returnUrl)}`}>
              <Button type="primary">Sign In</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const goalColumns: ColumnsType<GiftGoalItem> = [
    {
      title: 'Dream Goal',
      key: 'title',
      render: (_v, g) => (
        <div className="flex items-center gap-3">
          {g.coverImageUrl ? (
            <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-lg border border-border-subtle">
              <Image
                src={g.coverImageUrl}
                alt={g.title}
                fill
                unoptimized
                className="object-cover"
              />
            </div>
          ) : (
            <div className="flex h-12 w-16 shrink-0 items-center justify-center rounded-lg border border-border-gold/40 bg-subtle text-gold">
              <Gift className="h-5 w-5" />
            </div>
          )}
          <div>
            <div className="font-semibold text-ink">{g.title}</div>
            <div className="text-xs text-ink-muted">
              {g.category || 'Custom Dream'} &bull; {g.contributionsCount} gifts
            </div>
          </div>
        </div>
      ),
    },
    {
      title: 'Progress (INR)',
      key: 'progress',
      width: 240,
      render: (_v, g) => (
        <div className="space-y-1">
          <div className="flex justify-between text-xs">
            <span className="font-semibold text-ink">
              {formatInrFromPaise(g.collectedAmountPaise)}
            </span>
            <span className="text-ink-muted">
              of {formatInrFromPaise(g.targetAmountPaise)}
            </span>
          </div>
          <Progress
            percent={g.progressPercent}
            size="small"
            strokeColor={g.isCompleted ? 'var(--brand-gold)' : 'var(--brand-primary)'}
            showInfo={false}
          />
        </div>
      ),
    },
    {
      title: 'Visibility & Publish',
      key: 'visibility',
      render: (_v, g) => (
        <Space size={4} wrap>
          <Tag color={g.isPublished ? 'success' : 'default'}>
            {g.isPublished ? 'Published' : 'Draft'}
          </Tag>
          {g.upiAccounts.length > 0 ? (
            <Tag color="green">
              {g.upiAccounts.length} UPI ID{g.upiAccounts.length > 1 ? 's' : ''}
            </Tag>
          ) : (
            <Tag color="error">No UPI ID</Tag>
          )}
          <Tag
            color={
              g.visibility === 'PUBLIC'
                ? 'gold'
                : g.visibility === 'PRIVATE'
                  ? 'blue'
                  : 'default'
            }
          >
            {g.visibility}
          </Tag>
        </Space>
      ),
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_v, g) => (
        <Space size="small" wrap>
          <Button
            size="small"
            icon={g.isPublished ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            onClick={() => void handleTogglePublish(g)}
            loading={publishGoalMutation.isPending}
          >
            {g.isPublished ? 'Unpublish' : 'Publish'}
          </Button>
          <Button
            size="small"
            icon={<Edit3 className="h-3.5 w-3.5" />}
            onClick={() => openEditModal(g)}
          >
            Edit
          </Button>
          <Popconfirm
            title="Delete gift goal?"
            description="Goals with contributions must be archived instead."
            onConfirm={() => void handleDeleteGoal(g)}
          >
            <Button size="small" danger icon={<Trash2 className="h-3.5 w-3.5" />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const contributionColumns: ColumnsType<ContributionPaymentSummary> = [
    {
      title: 'Contributor',
      key: 'contributor',
      render: (_v, item) => (
        <div>
          <div className="font-medium text-ink">
            {item.contributorName}
            {item.isAnonymous && (
              <Tag className="ml-2" color="default">
                Publicly Anonymous
              </Tag>
            )}
          </div>
          <div className="text-xs text-ink-muted">{item.giftGoalTitle}</div>
        </div>
      ),
    },
    {
      title: 'Amounts (INR / Paise)',
      key: 'amounts',
      render: (_v, item) => (
        <div className="text-xs space-y-0.5">
          <div className="font-semibold text-ink">
            Gross: {formatInrFromPaise(item.grossAmountPaise)}
          </div>
          <div className="text-ink-muted">
            Net Beneficiary: {formatInrFromPaise(item.netBeneficiaryPaise)} &bull; Fee:{' '}
            {formatInrFromPaise(item.platformFeePaise)}
          </div>
          {item.refundedAmountPaise > 0 && (
            <div className="text-secondary">
              Refunded: {formatInrFromPaise(item.refundedAmountPaise)}
            </div>
          )}
        </div>
      ),
    },
    {
      title: 'Status & Gateway',
      key: 'status',
      render: (_v, item) => (
        <div className="space-y-1">
          <StatusBadge status={item.status} />
          {GATEWAY_ENABLED && (
            <div className="text-[11px] font-mono text-ink-muted">
              {item.gateway} &bull; {item.gatewayOrderId}
            </div>
          )}
        </div>
      ),
    },
    {
      title: 'Receipt & Actions',
      key: 'actions',
      render: (_v, item) => (
        <Space size="small" wrap>
          {item.receiptNumber && (
            <Link href={`/guest/events/${eventId}/gifts/receipts/${item.contributionId}`}>
              <Button size="small" icon={<FileText className="h-3.5 w-3.5" />}>
                {item.receiptNumber}
              </Button>
            </Link>
          )}
          {item.gatewayMode === 'SANDBOX' &&
            (item.status === 'PENDING' || item.status === 'AUTHORIZED') && (
              <Button
                size="small"
                type="dashed"
                onClick={() => void handleSimulateWebhookSettle(item, 'payment.captured')}
                loading={dispatchWebhookMutation.isPending}
              >
                {GATEWAY_ENABLED ? 'Settle Webhook' : 'Mark Received'}
              </Button>
            )}
          {GATEWAY_ENABLED &&
            (item.status === 'CAPTURED' || item.status === 'PARTIALLY_REFUNDED') &&
            item.paymentStatus !== 'REFUND_PENDING' && (
              <Button
                size="small"
                danger
                icon={<RotateCcw className="h-3.5 w-3.5" />}
                onClick={() => openRefundModal(item)}
              >
                Refund
              </Button>
            )}
          {GATEWAY_ENABLED && item.gatewayMode === 'SANDBOX' && item.paymentStatus === 'REFUND_PENDING' && (
            <Button
              size="small"
              onClick={() => void handleSimulateWebhookSettle(item, 'refund.processed')}
              loading={dispatchWebhookMutation.isPending}
            >
              Complete Refund Webhook
            </Button>
          )}
        </Space>
      ),
    },
  ];

  const ledgerColumns: ColumnsType<PaymentLedgerEntryItem> = [
    {
      title: 'Entry',
      key: 'entryType',
      render: (_v, row) => (
        <Space>
          <Tag color={row.direction === 'CREDIT' ? 'green' : 'gold'}>
            {row.direction}
          </Tag>
          <span className="font-mono text-xs font-semibold">{row.entryType}</span>
        </Space>
      ),
    },
    {
      title: 'Account Bucket',
      dataIndex: 'accountBucket',
      key: 'accountBucket',
      render: (val: string) => <Tag>{val}</Tag>,
    },
    {
      title: 'Amount',
      dataIndex: 'amountPaise',
      key: 'amountPaise',
      render: (paise: number) => (
        <span className="font-semibold">
          {formatInrFromPaise(paise)} ({paise} paise)
        </span>
      ),
    },
    {
      title: 'Description',
      dataIndex: 'description',
      key: 'description',
    },
    {
      title: 'Timestamp',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (iso: string) => formatDateTime(iso),
    },
  ];

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <header className="sticky top-0 z-20 border-b border-border-subtle bg-surface px-4 py-3.5 sm:px-6">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <BrandLogo size="sm" showWordmark href="/" />
            <Link
              href={
                surface === 'COUPLE'
                  ? `/guest/events/${eventId}/gifts`
                  : `/organisation/events/${eventId}`
              }
            >
              <Button size="small" icon={<ArrowLeft className="h-3.5 w-3.5" />}>
                {surface === 'COUPLE' ? 'Preview Guest View' : 'Back to Event'}
              </Button>
            </Link>
          </div>
          <div className="flex items-center gap-2">
            {showHref('/planner') ? (
              <Link href={`/events/${eventId}/planner`}>
                <Button size="small" type="primary">
                  Wedding Planner
                </Button>
              </Link>
            ) : null}
            <Link href={`/guest/events/${eventId}/gifts`}>
              <Button size="small">Guest Registry View</Button>
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6 lg:p-8">
        {isLoading ? (
          <LoadingState label="Loading Wedora Dreams studio..." />
        ) : isError || !overview ? (
          <ErrorState
            message={
              error instanceof ApiClientError
                ? error.message
                : 'Unable to access Wedora Dreams studio for this wedding'
            }
            onRetry={() => void refetch()}
          />
        ) : (
          <>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-gold">
                  Wedora Dreams &bull; {overview.event.organisationName}
                </p>
                <Typography.Title level={2} className="!mb-1 !font-serif !text-3xl">
                  {overview.event.coupleNames} — Gift Registry Studio
                </Typography.Title>
                <Typography.Text className="text-ink-secondary">
                  {overview.event.eventTitle} &bull; {formatDate(overview.event.weddingDate)}
                </Typography.Text>
              </div>
              <Space wrap>
                <Button onClick={openBeneficiaryModal}>
                  {GATEWAY_ENABLED ? 'Beneficiary Routing' : 'Gift Settings'}
                </Button>
                <Button
                  type="primary"
                  icon={<Plus className="h-4 w-4" />}
                  onClick={openCreateModal}
                >
                  Create Dream Goal
                </Button>
              </Space>
            </div>

            {GATEWAY_ENABLED ? (
            <Alert
              type="info"
              showIcon
              icon={<ShieldCheck className="h-4 w-4" />}
              message="Direct Payment Gateway Beneficiary Split (No Internal Wallet)"
              description={
                <span>
                  Wedora never holds customer funds in an internal wallet or pooled account. Contributions split automatically to linked beneficiary{' '}
                  <code className="font-mono font-semibold">
                    {overview.event.coupleBeneficiaryAccountId ?? 'Sandbox Linked Beneficiary'}
                  </code>{' '}
                  (Platform SaaS Fee: {(overview.event.platformFeeBps / 100).toFixed(2)}% &bull; Registry:{' '}
                  <strong>{overview.event.giftsEnabled ? 'Enabled' : 'Disabled'}</strong>).
                </span>
              }
            />
            ) : (
              <Alert
                type="info"
                showIcon
                icon={<ShieldCheck className="h-4 w-4" />}
                message="Guests pay with UPI QR, straight to your UPI IDs"
                description={
                  <span>
                    Each dream goal lists the UPI IDs guests can pay into; Wedora never holds the money.
                    Check your UPI app, then use <strong>Mark Received</strong> on the gift to confirm it
                    (Registry: <strong>{overview.event.giftsEnabled ? 'Enabled' : 'Disabled'}</strong>).
                  </span>
                }
              />
            )}

            <Row gutter={[16, 16]}>
              <Col xs={12} md={6}>
                <Card className="border-border-subtle bg-surface">
                  <Statistic
                    title="Total Raised (Net of Refunds)"
                    value={formatInrFromPaise(overview.totals.totalCollectedPaise)}
                  />
                </Card>
              </Col>
              <Col xs={12} md={6}>
                <Card className="border-border-subtle bg-surface">
                  <Statistic
                    title="Direct Beneficiary Settlement"
                    value={formatInrFromPaise(overview.totals.totalNetBeneficiaryPaise)}
                  />
                </Card>
              </Col>
              <Col xs={12} md={6}>
                <Card className="border-border-subtle bg-surface">
                  <Statistic
                    title="Published / Draft Goals"
                    value={`${overview.totals.publishedGoalsCount} / ${overview.totals.draftGoalsCount}`}
                  />
                </Card>
              </Col>
              <Col xs={12} md={6}>
                <Card className="border-border-subtle bg-surface">
                  <Statistic
                    title="Settled Gifts / Refunds"
                    value={`${overview.totals.capturedCount} (${formatInrFromPaise(overview.totals.totalRefundedPaise)})`}
                  />
                </Card>
              </Col>
            </Row>

            <Tabs
              defaultActiveKey="goals"
              items={[
                {
                  key: 'goals',
                  label: `Gift Goals (${overview.goals.length})`,
                  children:
                    overview.goals.length === 0 ? (
                      <Card className="border-border-subtle bg-surface">
                        <EmptyState
                          title="Create Your First Dream Gift Goal"
                          description="Add curated experiences like your Switzerland honeymoon, first home savings, or a custom dream."
                          action={
                            <Button
                              type="primary"
                              icon={<Plus className="h-4 w-4" />}
                              onClick={openCreateModal}
                            >
                              Add Gift Goal
                            </Button>
                          }
                        />
                      </Card>
                    ) : (
                      <Card className="border-border-subtle bg-surface">
                        <Table
                          rowKey="id"
                          columns={goalColumns}
                          dataSource={overview.goals}
                          pagination={false}
                          scroll={{ x: 'max-content' }}
                        />
                      </Card>
                    ),
                },
                {
                  key: 'contributions',
                  label: `Contributions & Refunds (${contributionsData?.items.length ?? 0})`,
                  children: (
                    <Card className="border-border-subtle bg-surface">
                      <Table
                        rowKey="contributionId"
                        loading={contributionsLoading}
                        columns={contributionColumns}
                        dataSource={contributionsData?.items ?? []}
                        pagination={false}
                        scroll={{ x: 'max-content' }}
                      />
                    </Card>
                  ),
                },
                {
                  key: 'ledger',
                  label: `Audit Ledger (${contributionsData?.ledgerEntries.length ?? 0})`,
                  children: (
                    <Card className="border-border-subtle bg-surface">
                      <Table
                        rowKey="id"
                        loading={contributionsLoading}
                        columns={ledgerColumns}
                        dataSource={contributionsData?.ledgerEntries ?? []}
                        pagination={false}
                        scroll={{ x: 'max-content' }}
                      />
                    </Card>
                  ),
                },
              ]}
            />
          </>
        )}
      </main>

      <Modal
        open={goalModalOpen}
        title={editingGoal ? 'Edit Dream Gift Goal' : 'Create Dream Gift Goal'}
        onCancel={() => setGoalModalOpen(false)}
        onOk={() => void handleSaveGoal()}
        confirmLoading={createGoalMutation.isPending || updateGoalMutation.isPending}
        okText={editingGoal ? 'Save Changes' : 'Create Goal'}
      >
        <Form layout="vertical" className="mt-3">
          <Form.Item label="Goal Title" required>
            <Input
              value={goalForm.title}
              onChange={(e) => setGoalForm({ ...goalForm, title: e.target.value })}
              placeholder="e.g., Switzerland Alpine Honeymoon"
            />
          </Form.Item>
          <Row gutter={12}>
            <Col xs={24} sm={12}>
              <Form.Item label="Target Amount (INR ₹)" required>
                <InputNumber
                  min={100}
                  max={5000000}
                  step={500}
                  value={goalForm.targetAmountRupees}
                  onChange={(val) =>
                    setGoalForm({ ...goalForm, targetAmountRupees: Number(val ?? 100) })
                  }
                  className="w-full"
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item label="Category">
                <Input
                  value={goalForm.category}
                  onChange={(e) => setGoalForm({ ...goalForm, category: e.target.value })}
                  placeholder="Honeymoon, Home, Travel..."
                />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item label="Description">
            <Input.TextArea
              rows={3}
              value={goalForm.description}
              onChange={(e) => setGoalForm({ ...goalForm, description: e.target.value })}
              placeholder="Share the story behind this dream gift..."
            />
          </Form.Item>
          <Form.Item label="Cover Image URL">
            <Input
              value={goalForm.coverImageUrl}
              onChange={(e) => setGoalForm({ ...goalForm, coverImageUrl: e.target.value })}
              placeholder="https://images.unsplash.com/..."
            />
          </Form.Item>
          <Form.Item
            label={`UPI IDs for this goal (up to ${MAX_UPI_ACCOUNTS_PER_GOAL})`}
            extra="Guests see only these UPI IDs at checkout and pay by scanning the UPI QR. Double-check them: money sent to a wrong UPI ID can't be reversed."
            required
          >
            <div className="space-y-2">
              {goalForm.upiAccounts.map((account, index) => (
                <div key={index} className="flex flex-col gap-2 sm:flex-row">
                  <Input
                    value={account.upiId}
                    placeholder="e.g. name@oksbi or 98xxxxxx10@ybl"
                    autoCapitalize="none"
                    onChange={(e) => {
                      const next = [...goalForm.upiAccounts];
                      next[index] = { ...account, upiId: e.target.value };
                      setGoalForm({ ...goalForm, upiAccounts: next });
                    }}
                  />
                  <Input
                    value={account.payeeName}
                    placeholder="Payee name (optional)"
                    onChange={(e) => {
                      const next = [...goalForm.upiAccounts];
                      next[index] = { ...account, payeeName: e.target.value };
                      setGoalForm({ ...goalForm, upiAccounts: next });
                    }}
                  />
                  <Button
                    danger
                    type="text"
                    icon={<Trash2 className="h-4 w-4" />}
                    aria-label="Remove UPI ID"
                    disabled={goalForm.upiAccounts.length === 1}
                    onClick={() =>
                      setGoalForm({
                        ...goalForm,
                        upiAccounts: goalForm.upiAccounts.filter((_, i) => i !== index),
                      })
                    }
                  />
                </div>
              ))}
              <Button
                type="dashed"
                icon={<Plus className="h-4 w-4" />}
                disabled={goalForm.upiAccounts.length >= MAX_UPI_ACCOUNTS_PER_GOAL}
                onClick={() =>
                  setGoalForm({
                    ...goalForm,
                    upiAccounts: [...goalForm.upiAccounts, { upiId: '', payeeName: '' }],
                  })
                }
              >
                Add another UPI ID
              </Button>
            </div>
          </Form.Item>
          <Row gutter={12}>
            <Col xs={24} sm={12}>
              <Form.Item label="Visibility">
                <Select
                  value={goalForm.visibility}
                  onChange={(val) =>
                    setGoalForm({
                      ...goalForm,
                      visibility: val,
                      isPublished: val === 'ARCHIVED' ? false : goalForm.isPublished,
                    })
                  }
                  options={[
                    { label: 'Public (Visible when published)', value: 'PUBLIC' },
                    { label: 'Private (Hidden from guests)', value: 'PRIVATE' },
                    { label: 'Archived', value: 'ARCHIVED' },
                  ]}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item label="Publish Immediately">
                <div className="flex items-center justify-between rounded-lg border border-border-subtle px-3 py-1.5">
                  <span className="text-xs">Visible on registry</span>
                  <Switch
                    checked={goalForm.isPublished}
                    disabled={goalForm.visibility === 'ARCHIVED'}
                    onChange={(checked) =>
                      setGoalForm({ ...goalForm, isPublished: checked })
                    }
                  />
                </div>
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>

      <Modal
        open={beneficiaryModalOpen}
        title={GATEWAY_ENABLED ? 'Beneficiary Settlement Routing' : 'Gift Settings'}
        onCancel={() => setBeneficiaryModalOpen(false)}
        onOk={() => void handleSaveBeneficiary()}
        confirmLoading={beneficiaryMutation.isPending}
      >
        <Form layout="vertical" className="mt-3">
          {GATEWAY_ENABLED && (
          <Form.Item
            label="Gateway Linked Beneficiary Account ID (Razorpay Route / Cashfree Vendor)"
            extra="Guest contributions settle directly to this linked bank beneficiary through the gateway."
          >
            <Input
              value={beneficiaryAccountInput}
              onChange={(e) => setBeneficiaryAccountInput(e.target.value)}
              placeholder="acc_..."
            />
          </Form.Item>
          )}
          <Form.Item label="Enable Wedora Dreams Gift Registry">
            <div className="flex items-center justify-between rounded-lg border border-border-subtle px-3 py-2">
              <span className="text-sm">Accept guest gift contributions</span>
              <Switch checked={giftsEnabledInput} onChange={setGiftsEnabledInput} />
            </div>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        open={Boolean(refundTarget)}
        title="Refund Contribution"
        onCancel={() => setRefundTarget(null)}
        onOk={() => void handleConfirmRefund()}
        confirmLoading={refundMutation.isPending || dispatchWebhookMutation.isPending}
        okButtonProps={{ danger: true }}
        okText="Initiate Gateway Refund"
      >
        {refundTarget && (
          <Form layout="vertical" className="mt-3 space-y-3">
            <Alert
              type="warning"
              showIcon
              message={`Max refundable: ${formatInrFromPaise(
                refundTarget.grossAmountPaise - refundTarget.refundedAmountPaise,
              )}`}
            />
            <Form.Item label="Refund Amount (INR ₹)" required>
              <InputNumber
                min={1}
                max={Math.round(
                  (refundTarget.grossAmountPaise - refundTarget.refundedAmountPaise) / 100,
                )}
                value={refundRupees}
                onChange={(val) => setRefundRupees(Number(val ?? 1))}
                className="w-full"
              />
            </Form.Item>
            <Form.Item label="Refund Reason" required>
              <Input.TextArea
                rows={2}
                value={refundReason}
                onChange={(e) => setRefundReason(e.target.value)}
                placeholder="Duplicate gift payment / requested by guest..."
              />
            </Form.Item>
            <div className="flex items-center gap-1.5 text-xs text-ink-muted">
              <CheckCircle2 className="h-3.5 w-3.5 text-gold" />
              <span>
                Goal progress decrements only after the signed refund webhook confirms reversal.
              </span>
            </div>
          </Form>
        )}
      </Modal>
    </div>
  );
}
