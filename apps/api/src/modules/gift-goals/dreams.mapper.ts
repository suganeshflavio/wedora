import type { Prisma } from '@prisma/client';
import type {
  ContributionPaymentSummary,
  ContributionStatus,
  CoupleBeneficiaryConfig,
  DigitalReceiptPayload,
  GatewayKycStatus,
  GiftGoalItem,
  GiftGoalVisibility,
  OrgMemberRole,
  PaymentGateway,
  PaymentLedgerEntryItem,
  PaymentStatus,
  PublicContributionBlessing,
} from '@wedora/shared-types';
import type { AppPrismaClient } from '../../config/prisma';
import { env } from '../../config/env';
import type { PaymentGatewayAdapter } from '../../services/payment-gateway.service';
import { AppError } from '../../utils/app-error';
import type { AuditActorContext } from '../admin/admin.mapper';

type DbExecutor = Omit<AppPrismaClient, '$transaction'>;

export interface EventDreamsRecord {
  id: string;
  organisationId: string;
  title: string;
  coupleNames: string;
  weddingDate: Date;
  venueName: string | null;
  venueCity: string | null;
  status: string;
  giftsEnabled: boolean;
  coupleBeneficiaryAccountId: string | null;
  platformFeeBps: number;
  organisation: {
    name: string;
    status: string;
    deletedAt: Date | null;
    gatewayAccountId: string | null;
    gatewayKycStatus: GatewayKycStatus;
  };
}

export interface EventParticipantResolution {
  event: EventDreamsRecord;
  canManageGoals: boolean;
  isGuest: boolean;
  eventGuestId: string | null;
  effectiveRole: 'COUPLE' | OrgMemberRole | 'GUEST';
}

export function calculateProgressPercent(
  collectedAmountPaise: number,
  targetAmountPaise: number,
): number {
  if (targetAmountPaise <= 0) return 0;
  return Math.min(100, Math.round((collectedAmountPaise * 100) / targetAmountPaise));
}

/**
 * Computes integer paise split strictly with zero floating-point persistence.
 */
export function calculateContributionSplitPaise(
  grossAmountPaise: number,
  platformFeeBps: number,
): { platformFeePaise: number; netBeneficiaryPaise: number } {
  const safeBps = Math.max(0, Math.min(2500, Math.trunc(platformFeeBps)));
  const platformFeePaise = Math.round((grossAmountPaise * safeBps) / 10_000);
  const netBeneficiaryPaise = grossAmountPaise - platformFeePaise;
  return { platformFeePaise, netBeneficiaryPaise };
}

export function generateReceiptNumber(contributionId: string, issuedAt = new Date()): string {
  const year = issuedAt.getUTCFullYear();
  const suffix = contributionId.replace(/-/g, '').slice(0, 6).toUpperCase();
  return `WDR-${year}-${suffix}`;
}

export function buildReceiptUrl(eventId: string, contributionId: string): string {
  return `/guest/events/${eventId}/gifts/receipts/${contributionId}`;
}

export async function recordDreamsAuditLog(
  executor: DbExecutor,
  params: {
    actor: AuditActorContext;
    organisationId: string;
    eventId: string;
    action: string;
    entityType: string;
    entityId: string;
    metadata?: Record<string, unknown>;
  },
): Promise<void> {
  await executor.auditLog.create({
    data: {
      actorUserId: params.actor.userId,
      actorRole: params.actor.role,
      organisationId: params.organisationId,
      eventId: params.eventId,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId,
      metadataJson: (params.metadata ?? {}) as Prisma.InputJsonValue,
      ipAddress: params.actor.ipAddress ?? null,
      userAgent: params.actor.userAgent ?? null,
      requestId: params.actor.requestId ?? null,
    },
  });
}

/**
 * Resolves strict tenant & event access for Wedora Dreams:
 * - Grants management privileges to Event COUPLE or authorized Org Ops staff
 * - Grants guest access strictly to ACTIVE EventGuest of the same wedding
 */
export async function resolveEventParticipantAccess(
  db: AppPrismaClient,
  eventId: string,
  userId: string,
): Promise<EventParticipantResolution> {
  const event = (await db.event.findFirst({
    where: { id: eventId, deletedAt: null },
    select: {
      id: true,
      organisationId: true,
      title: true,
      coupleNames: true,
      weddingDate: true,
      venueName: true,
      venueCity: true,
      status: true,
      giftsEnabled: true,
      coupleBeneficiaryAccountId: true,
      platformFeeBps: true,
      organisation: {
        select: {
          name: true,
          status: true,
          deletedAt: true,
          gatewayAccountId: true,
          gatewayKycStatus: true,
        },
      },
    },
  })) as EventDreamsRecord | null;

  if (!event || event.organisation.deletedAt !== null) {
    throw new AppError(404, 'EVENT_NOT_FOUND', 'Wedding event not found');
  }

  if (event.organisation.status !== 'ACTIVE') {
    throw new AppError(
      403,
      'ORGANISATION_INACTIVE',
      'This wedding organisation is temporarily unavailable',
    );
  }

  const [coupleMember, orgMember, eventGuest] = await Promise.all([
    db.eventMember.findFirst({
      where: {
        eventId,
        organisationId: event.organisationId,
        userId,
        role: 'COUPLE',
      },
      select: { id: true },
    }),
    db.organisationMember.findFirst({
      where: {
        organisationId: event.organisationId,
        userId,
        status: 'ACTIVE',
        deletedAt: null,
      },
      select: { role: true },
    }),
    db.eventGuest.findFirst({
      where: {
        eventId,
        organisationId: event.organisationId,
        userId,
        status: 'ACTIVE',
        deletedAt: null,
      },
      select: { id: true, role: true },
    }),
  ]);

  if (coupleMember || eventGuest?.role === 'COUPLE') {
    return {
      event,
      canManageGoals: true,
      isGuest: Boolean(eventGuest),
      eventGuestId: eventGuest?.id ?? null,
      effectiveRole: 'COUPLE',
    };
  }

  if (orgMember) {
    if (orgMember.role === 'ORG_OWNER' || orgMember.role === 'ORG_ADMIN') {
      return {
        event,
        canManageGoals: true,
        isGuest: Boolean(eventGuest),
        eventGuestId: eventGuest?.id ?? null,
        effectiveRole: orgMember.role,
      };
    }

    if (orgMember.role === 'EVENT_MANAGER') {
      const assignedManager = await db.eventMember.findFirst({
        where: {
          eventId,
          organisationId: event.organisationId,
          userId,
          role: 'EVENT_MANAGER',
        },
        select: { id: true },
      });
      if (assignedManager) {
        return {
          event,
          canManageGoals: true,
          isGuest: Boolean(eventGuest),
          eventGuestId: eventGuest?.id ?? null,
          effectiveRole: 'EVENT_MANAGER',
        };
      }
    }
  }

  if (eventGuest) {
    return {
      event,
      canManageGoals: false,
      isGuest: true,
      eventGuestId: eventGuest.id,
      effectiveRole: 'GUEST',
    };
  }

  throw new AppError(
    403,
    'EVENT_ACCESS_DENIED',
    'You must be invited to this wedding event to access its gift registry',
  );
}

export function mapCoupleBeneficiaryConfig(
  event: EventDreamsRecord,
): CoupleBeneficiaryConfig {
  return {
    eventId: event.id,
    eventTitle: event.title,
    coupleNames: event.coupleNames,
    weddingDate: event.weddingDate.toISOString(),
    venueName: event.venueName,
    venueCity: event.venueCity,
    organisationName: event.organisation.name,
    giftsEnabled: event.giftsEnabled,
    coupleBeneficiaryAccountId:
      event.coupleBeneficiaryAccountId ?? event.organisation.gatewayAccountId,
    platformFeeBps: event.platformFeeBps,
    gatewayKycStatus: event.organisation.gatewayKycStatus,
    settlementModel: 'DIRECT_BENEFICIARY_SPLIT',
    walletHeldByWedora: false,
  };
}

export function mapGiftGoalItem(
  row: {
    id: string;
    organisationId: string;
    eventId: string;
    title: string;
    description: string | null;
    category: string | null;
    coverImageUrl: string | null;
    targetAmountPaise: number;
    collectedAmountPaise: number;
    currency: string;
    visibility: GiftGoalVisibility;
    isPublished: boolean;
    publishedAt: Date | null;
    sortOrder: number;
    isCompleted: boolean;
    createdAt: Date;
    updatedAt: Date;
  },
  contributionsCount = 0,
): GiftGoalItem {
  return {
    id: row.id,
    organisationId: row.organisationId,
    eventId: row.eventId,
    title: row.title,
    description: row.description,
    category: row.category,
    coverImageUrl: row.coverImageUrl,
    targetAmountPaise: row.targetAmountPaise,
    collectedAmountPaise: row.collectedAmountPaise,
    progressPercent: calculateProgressPercent(
      row.collectedAmountPaise,
      row.targetAmountPaise,
    ),
    currency: row.currency,
    visibility: row.visibility,
    isPublished: row.isPublished,
    publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
    sortOrder: row.sortOrder,
    isCompleted: row.isCompleted,
    contributionsCount,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export const contributionWithRelationsInclude = {
  giftGoal: {
    select: {
      title: true,
    },
  },
  event: {
    select: {
      title: true,
      coupleNames: true,
      weddingDate: true,
      coupleBeneficiaryAccountId: true,
      organisation: {
        select: {
          name: true,
          gatewayAccountId: true,
        },
      },
    },
  },
  payments: {
    orderBy: { createdAt: 'desc' as const },
    take: 1,
  },
} as const;

export interface ContributionWithRelationsRow {
  id: string;
  eventId: string;
  giftGoalId: string;
  contributorName: string;
  contributorEmail: string | null;
  message: string | null;
  isMessagePublic: boolean;
  isAnonymous: boolean;
  grossAmountPaise: number;
  platformFeePaise: number;
  gatewayFeePaise: number;
  netBeneficiaryPaise: number;
  refundedAmountPaise: number;
  currency: string;
  status: ContributionStatus;
  receiptNumber: string | null;
  receiptUrl: string | null;
  idempotencyKey: string;
  createdAt: Date;
  updatedAt: Date;
  giftGoal: { title: string };
  event: {
    title: string;
    coupleNames: string;
    weddingDate: Date;
    coupleBeneficiaryAccountId: string | null;
    organisation: {
      name: string;
      gatewayAccountId: string | null;
    };
  };
  payments: Array<{
    id: string;
    gateway: PaymentGateway;
    gatewayOrderId: string;
    gatewayPaymentId: string | null;
    gatewayTransferId: string | null;
    gatewayRefundId: string | null;
    status: PaymentStatus;
    refundReason: string | null;
    refundedAt: Date | null;
    createdAt: Date;
  }>;
}

export function mapContributionPaymentSummary(
  row: ContributionWithRelationsRow,
  gatewayAdapter: PaymentGatewayAdapter,
): ContributionPaymentSummary {
  const payment = row.payments[0];
  const gateway: PaymentGateway = payment?.gateway ?? env.PAYMENT_GATEWAY_PROVIDER;
  const paymentStatus: PaymentStatus = payment?.status ?? 'CREATED';

  return {
    contributionId: row.id,
    paymentId: payment?.id ?? row.id,
    eventId: row.eventId,
    giftGoalId: row.giftGoalId,
    giftGoalTitle: row.giftGoal.title,
    contributorName: row.contributorName,
    isAnonymous: row.isAnonymous,
    isMessagePublic: row.isMessagePublic,
    message: row.message,
    grossAmountPaise: row.grossAmountPaise,
    platformFeePaise: row.platformFeePaise,
    gatewayFeePaise: row.gatewayFeePaise,
    netBeneficiaryPaise: row.netBeneficiaryPaise,
    refundedAmountPaise: row.refundedAmountPaise,
    currency: row.currency,
    status: row.status,
    paymentStatus,
    gateway,
    gatewayMode: gatewayAdapter.mode,
    gatewayKeyId: gatewayAdapter.getClientKeyId(gateway),
    gatewayOrderId: payment?.gatewayOrderId ?? '',
    gatewayPaymentId: payment?.gatewayPaymentId ?? null,
    gatewayTransferId: payment?.gatewayTransferId ?? null,
    gatewayRefundId: payment?.gatewayRefundId ?? null,
    beneficiaryAccountId:
      row.event.coupleBeneficiaryAccountId ?? row.event.organisation.gatewayAccountId,
    receiptNumber: row.receiptNumber,
    receiptUrl: row.receiptUrl,
    idempotencyKey: row.idempotencyKey,
    awaitingWebhookSettlement:
      row.status === 'PENDING' || row.status === 'AUTHORIZED',
    refundReason: payment?.refundReason ?? null,
    refundedAt: payment?.refundedAt ? payment.refundedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function mapPublicContributionBlessing(row: {
  id: string;
  giftGoalId: string;
  contributorName: string;
  message: string | null;
  isAnonymous: boolean;
  grossAmountPaise: number;
  createdAt: Date;
  giftGoal: { title: string };
}): PublicContributionBlessing {
  return {
    id: row.id,
    giftGoalId: row.giftGoalId,
    giftGoalTitle: row.giftGoal.title,
    contributorDisplayName: row.isAnonymous
      ? 'Anonymous Well-Wisher'
      : row.contributorName,
    message: row.message,
    grossAmountPaise: row.grossAmountPaise,
    createdAt: row.createdAt.toISOString(),
  };
}

export function mapDigitalReceiptPayload(
  row: ContributionWithRelationsRow,
): DigitalReceiptPayload {
  const payment = row.payments[0];
  return {
    receiptNumber: row.receiptNumber ?? generateReceiptNumber(row.id, row.updatedAt),
    contributionId: row.id,
    issuedAt: row.updatedAt.toISOString(),
    status: row.status,
    currency: row.currency,
    grossAmountPaise: row.grossAmountPaise,
    platformFeePaise: row.platformFeePaise,
    gatewayFeePaise: row.gatewayFeePaise,
    netBeneficiaryPaise: row.netBeneficiaryPaise,
    refundedAmountPaise: row.refundedAmountPaise,
    eventId: row.eventId,
    eventTitle: row.event.title,
    coupleNames: row.event.coupleNames,
    weddingDate: row.event.weddingDate.toISOString(),
    organisationName: row.event.organisation.name,
    giftGoalId: row.giftGoalId,
    giftGoalTitle: row.giftGoal.title,
    contributorName: row.contributorName,
    contributorEmail: row.contributorEmail,
    message: row.message,
    gateway: payment?.gateway ?? 'RAZORPAY',
    gatewayOrderId: payment?.gatewayOrderId ?? '',
    gatewayPaymentId: payment?.gatewayPaymentId ?? null,
    gatewayTransferId: payment?.gatewayTransferId ?? null,
    gatewayRefundId: payment?.gatewayRefundId ?? null,
    beneficiaryAccountId:
      row.event.coupleBeneficiaryAccountId ?? row.event.organisation.gatewayAccountId,
    settlementModel: 'DIRECT_BENEFICIARY_SPLIT',
    receiptUrl: row.receiptUrl ?? buildReceiptUrl(row.eventId, row.id),
  };
}

export function mapLedgerEntry(row: {
  id: string;
  paymentId: string;
  contributionId: string;
  entryType: PaymentLedgerEntryItem['entryType'];
  direction: PaymentLedgerEntryItem['direction'];
  amountPaise: number;
  accountBucket: PaymentLedgerEntryItem['accountBucket'];
  gatewayReferenceId: string | null;
  description: string;
  createdAt: Date;
}): PaymentLedgerEntryItem {
  return {
    id: row.id,
    paymentId: row.paymentId,
    contributionId: row.contributionId,
    entryType: row.entryType,
    direction: row.direction,
    amountPaise: row.amountPaise,
    accountBucket: row.accountBucket,
    gatewayReferenceId: row.gatewayReferenceId,
    description: row.description,
    createdAt: row.createdAt.toISOString(),
  };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatInrPaise(paise: number): string {
  const rupees = paise / 100;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: rupees % 1 === 0 ? 0 : 2,
  }).format(rupees);
}

export function renderDigitalReceiptHtml(receipt: DigitalReceiptPayload): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Wedora Digital Gift Receipt — ${escapeHtml(receipt.receiptNumber)}</title>
  <style>
    body { font-family: Georgia, 'Times New Roman', serif; background: #FAF7F2; color: #28231F; margin: 0; padding: 32px 16px; }
    .card { max-width: 680px; margin: 0 auto; background: #FFFFFF; border: 1px solid #D9B77E; border-radius: 16px; padding: 32px; box-shadow: 0 12px 30px rgba(40,35,31,0.08); }
    .eyebrow { color: #AA8B48; font-family: sans-serif; font-size: 11px; letter-spacing: 0.16em; text-transform: uppercase; font-weight: 700; }
    h1 { margin: 8px 0 4px; font-size: 28px; color: #28231F; }
    .subtitle { color: #5F554C; font-family: sans-serif; font-size: 14px; margin-bottom: 24px; }
    .amount-box { background: #F4F0E5; border: 1px solid #E8DFCF; border-radius: 12px; padding: 18px 20px; margin: 20px 0; display: flex; justify-content: space-between; align-items: center; }
    .amount-value { font-size: 28px; font-weight: 700; color: #7D263D; }
    .badge { display: inline-block; font-family: sans-serif; font-size: 11px; font-weight: 700; padding: 4px 10px; border-radius: 999px; background: #7D263D; color: #FFFFFF; }
    table { width: 100%; border-collapse: collapse; font-family: sans-serif; font-size: 13px; margin-top: 16px; }
    td { padding: 10px 4px; border-bottom: 1px solid #E8DFCF; }
    td.label { color: #5F554C; width: 42%; }
    td.val { color: #28231F; font-weight: 600; text-align: right; word-break: break-all; }
    .footer { margin-top: 24px; font-family: sans-serif; font-size: 11px; color: #5F554C; line-height: 1.5; }
  </style>
</head>
<body>
  <div class="card">
    <div class="eyebrow">Wedora Dreams &bull; Verified Contribution Receipt</div>
    <h1>${escapeHtml(receipt.coupleNames)}</h1>
    <div class="subtitle">${escapeHtml(receipt.eventTitle)} &bull; Hosted by ${escapeHtml(receipt.organisationName)}</div>

    <div class="amount-box">
      <div>
        <div class="eyebrow">Gift Goal: ${escapeHtml(receipt.giftGoalTitle)}</div>
        <div class="amount-value">${escapeHtml(formatInrPaise(receipt.grossAmountPaise))}</div>
      </div>
      <span class="badge">${escapeHtml(receipt.status)}</span>
    </div>

    <table>
      <tr><td class="label">Receipt Number</td><td class="val">${escapeHtml(receipt.receiptNumber)}</td></tr>
      <tr><td class="label">Contributor</td><td class="val">${escapeHtml(receipt.contributorName)}</td></tr>
      <tr><td class="label">Gross Gift Amount</td><td class="val">${escapeHtml(formatInrPaise(receipt.grossAmountPaise))} (${receipt.grossAmountPaise} paise)</td></tr>
      <tr><td class="label">Platform Fee</td><td class="val">${escapeHtml(formatInrPaise(receipt.platformFeePaise))} (${receipt.platformFeePaise} paise)</td></tr>
      <tr><td class="label">Couple Direct Settlement</td><td class="val">${escapeHtml(formatInrPaise(receipt.netBeneficiaryPaise))} (${receipt.netBeneficiaryPaise} paise)</td></tr>
      ${receipt.refundedAmountPaise > 0 ? `<tr><td class="label">Refunded Amount</td><td class="val">${escapeHtml(formatInrPaise(receipt.refundedAmountPaise))}</td></tr>` : ''}
      <tr><td class="label">Payment Gateway</td><td class="val">${escapeHtml(receipt.gateway)} (${escapeHtml(receipt.settlementModel)})</td></tr>
      <tr><td class="label">Gateway Order ID</td><td class="val">${escapeHtml(receipt.gatewayOrderId)}</td></tr>
      ${receipt.gatewayPaymentId ? `<tr><td class="label">Gateway Payment ID</td><td class="val">${escapeHtml(receipt.gatewayPaymentId)}</td></tr>` : ''}
      ${receipt.gatewayTransferId ? `<tr><td class="label">Beneficiary Transfer ID</td><td class="val">${escapeHtml(receipt.gatewayTransferId)}</td></tr>` : ''}
      <tr><td class="label">Issued At (UTC)</td><td class="val">${escapeHtml(receipt.issuedAt)}</td></tr>
    </table>

    <div class="footer">
      Settled via direct compliant payment gateway split routing (${escapeHtml(receipt.beneficiaryAccountId ?? 'linked beneficiary')}). Wedora does not operate a digital wallet or pool customer funds.
    </div>
  </div>
</body>
</html>`;
}
