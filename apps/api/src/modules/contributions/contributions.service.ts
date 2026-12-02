import { randomUUID } from 'node:crypto';
import type { Prisma } from '@prisma/client';
import type {
  ContributionPaymentSummary,
  DigitalReceiptPayload,
  InitiateContributionResult,
  PaginationMeta,
  PaymentLedgerEntryItem,
  PublicContributionBlessing,
} from '@wedora/shared-types';
import type {
  InitiateContributionInput,
  ListContributionsQuery,
  RefundContributionInput,
} from '@wedora/validation';
import { env } from '../../config/env';
import type { AppPrismaClient } from '../../config/prisma';
import {
  ConfigurablePaymentGatewayAdapter,
  type PaymentGatewayAdapter,
} from '../../services/payment-gateway.service';
import { AppError } from '../../utils/app-error';
import { buildPaginationMeta } from '../../utils/pagination';
import type { AuditActorContext } from '../admin/admin.mapper';
import {
  calculateContributionSplitPaise,
  contributionWithRelationsInclude,
  mapContributionPaymentSummary,
  mapDigitalReceiptPayload,
  mapLedgerEntry,
  mapPublicContributionBlessing,
  recordDreamsAuditLog,
  resolveEventParticipantAccess,
  type ContributionWithRelationsRow,
} from '../gift-goals/dreams.mapper';

export class ContributionsService {
  private readonly gatewayAdapter: PaymentGatewayAdapter;

  constructor(
    private readonly db: AppPrismaClient,
    gatewayAdapter?: PaymentGatewayAdapter,
  ) {
    this.gatewayAdapter = gatewayAdapter ?? new ConfigurablePaymentGatewayAdapter();
  }

  async listPublicBlessings(
    eventId: string,
    userId: string,
  ): Promise<PublicContributionBlessing[]> {
    const access = await resolveEventParticipantAccess(this.db, eventId, userId);

    if (!access.canManageGoals) {
      if (access.event.status !== 'PUBLISHED' || !access.event.giftsEnabled) {
        return [];
      }
    }

    const rows = await this.db.contribution.findMany({
      where: {
        eventId,
        organisationId: access.event.organisationId,
        status: 'CAPTURED',
        isMessagePublic: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 40,
      include: {
        giftGoal: { select: { title: true } },
      },
    });

    return rows.map(mapPublicContributionBlessing);
  }

  async listMyContributions(
    eventId: string,
    userId: string,
  ): Promise<ContributionPaymentSummary[]> {
    const access = await resolveEventParticipantAccess(this.db, eventId, userId);

    const rows = (await this.db.contribution.findMany({
      where: {
        eventId,
        organisationId: access.event.organisationId,
        contributorUserId: userId,
      },
      orderBy: { createdAt: 'desc' },
      include: contributionWithRelationsInclude,
    })) as unknown as ContributionWithRelationsRow[];

    return rows.map((row) => mapContributionPaymentSummary(row, this.gatewayAdapter));
  }

  async listEventContributionsForCouple(
    eventId: string,
    organisationId: string,
    query: ListContributionsQuery,
  ): Promise<{
    items: ContributionPaymentSummary[];
    meta: PaginationMeta;
    ledgerEntries: PaymentLedgerEntryItem[];
  }> {
    const page = Math.max(1, query.page ?? 1);
    const limit = Math.max(1, Math.min(100, query.limit ?? 20));
    const skip = (page - 1) * limit;

    const where: Prisma.ContributionWhereInput = {
      eventId,
      organisationId,
      ...(query.giftGoalId ? { giftGoalId: query.giftGoalId } : {}),
      ...(query.status ? { status: query.status } : {}),
    };

    const [total, rows, ledgerRows] = await Promise.all([
      this.db.contribution.count({ where }),
      this.db.contribution.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: contributionWithRelationsInclude,
      }),
      this.db.paymentLedgerEntry.findMany({
        where: { eventId, organisationId },
        orderBy: { createdAt: 'desc' },
        take: 40,
      }),
    ]);

    return {
      items: (rows as unknown as ContributionWithRelationsRow[]).map((row) =>
        mapContributionPaymentSummary(row, this.gatewayAdapter),
      ),
      meta: buildPaginationMeta(page, limit, total),
      ledgerEntries: ledgerRows.map(mapLedgerEntry),
    };
  }

  async initiateContribution(
    eventId: string,
    userId: string,
    input: InitiateContributionInput,
    idempotencyKey: string,
    actor: AuditActorContext,
  ): Promise<InitiateContributionResult> {
    if (!Number.isInteger(input.amountPaise) || input.amountPaise < 100) {
      throw new AppError(
        400,
        'INVALID_AMOUNT_PAISE',
        'Contribution amount must be stored in integer paise (>= 100)',
      );
    }

    const access = await resolveEventParticipantAccess(this.db, eventId, userId);
    if (access.event.status !== 'PUBLISHED') {
      throw new AppError(
        403,
        'EVENT_NOT_PUBLISHED',
        'Contributions are allowed only when the wedding event is published',
      );
    }
    if (!access.event.giftsEnabled) {
      throw new AppError(
        403,
        'GIFTS_DISABLED',
        'Wedora Dreams gift contributions are disabled for this wedding event',
      );
    }

    const beneficiaryAccountId =
      access.event.coupleBeneficiaryAccountId ?? access.event.organisation.gatewayAccountId;

    if (!beneficiaryAccountId && (env.NODE_ENV === 'production' || this.gatewayAdapter.mode === 'LIVE_API')) {
      throw new AppError(
        422,
        'BENEFICIARY_NOT_CONFIGURED',
        'Couple linked beneficiary account is required before accepting contributions; Wedora does not hold pooled funds.',
      );
    }

    const effectiveBeneficiaryAccountId =
      beneficiaryAccountId ?? `acc_sbx_${eventId.replace(/-/g, '').slice(0, 12)}`;

    const goal = await this.db.giftGoal.findFirst({
      where: {
        id: input.giftGoalId,
        eventId,
        organisationId: access.event.organisationId,
        deletedAt: null,
        isPublished: true,
        visibility: 'PUBLIC',
      },
      select: {
        id: true,
        title: true,
      },
    });

    if (!goal) {
      throw new AppError(
        404,
        'GIFT_GOAL_NOT_AVAILABLE',
        'Gift goal is not published or does not belong to this wedding event',
      );
    }

    // Strict idempotency check
    const existingByKey = (await this.db.contribution.findUnique({
      where: { idempotencyKey },
      include: {
        ...contributionWithRelationsInclude,
      },
    })) as (ContributionWithRelationsRow & { contributorUserId: string | null }) | null;

    if (existingByKey) {
      if (
        existingByKey.contributorUserId !== userId ||
        existingByKey.eventId !== eventId ||
        existingByKey.giftGoalId !== input.giftGoalId ||
        existingByKey.grossAmountPaise !== input.amountPaise
      ) {
        throw new AppError(
          409,
          'IDEMPOTENCY_KEY_CONFLICT',
          'Idempotency-Key was already used for a different contribution request',
        );
      }

      const summary = mapContributionPaymentSummary(existingByKey, this.gatewayAdapter);
      return {
        reusedFromIdempotency: true,
        checkout: {
          gateway: summary.gateway,
          gatewayMode: summary.gatewayMode,
          keyId: summary.gatewayKeyId,
          orderId: summary.gatewayOrderId,
          amountPaise: summary.grossAmountPaise,
          currency: 'INR',
          name: `Wedora Dreams • ${access.event.coupleNames}`,
          description: `Gift toward ${goal.title}`,
          beneficiaryAccountId: effectiveBeneficiaryAccountId,
          transferNote: 'Direct gateway split to verified couple beneficiary',
        },
        contribution: summary,
      };
    }

    const caller = await this.db.user.findFirst({
      where: { id: userId, deletedAt: null },
      select: {
        fullName: true,
        email: true,
        mobileCountryCode: true,
        mobileNumber: true,
      },
    });

    const contributorName =
      input.contributorName?.trim() || caller?.fullName?.trim() || 'Wedding Guest';
    const contributorEmail = input.contributorEmail ?? caller?.email ?? null;
    const contributorMobile = caller?.mobileNumber
      ? `${caller.mobileCountryCode}${caller.mobileNumber}`
      : null;

    const { platformFeePaise, netBeneficiaryPaise } = calculateContributionSplitPaise(
      input.amountPaise,
      access.event.platformFeeBps,
    );

    const contributionId = randomUUID();
    const receiptReference = `wedora_${contributionId.replace(/-/g, '').slice(0, 12)}`;

    const gatewayOrder = await this.gatewayAdapter.createOrder({
      amountPaise: input.amountPaise,
      currency: 'INR',
      receiptReference,
      contributionId,
      eventId,
      organisationId: access.event.organisationId,
      giftGoalId: goal.id,
      beneficiaryAccountId: effectiveBeneficiaryAccountId,
      netBeneficiaryPaise,
      platformFeePaise,
    });

    const created = (await this.db.$transaction(async (tx) => {
      const createdContribution = await tx.contribution.create({
        data: {
          id: contributionId,
          organisationId: access.event.organisationId,
          eventId,
          giftGoalId: goal.id,
          contributorUserId: userId,
          contributorEventGuestId: access.eventGuestId,
          contributorName,
          contributorEmail,
          contributorMobile,
          message: input.message ?? null,
          isMessagePublic: input.isMessagePublic,
          isAnonymous: input.isAnonymous,
          grossAmountPaise: input.amountPaise,
          platformFeePaise,
          gatewayFeePaise: 0,
          netBeneficiaryPaise,
          refundedAmountPaise: 0,
          currency: 'INR',
          status: 'PENDING',
          idempotencyKey,
        },
      });

      await tx.payment.create({
        data: {
          organisationId: access.event.organisationId,
          eventId,
          contributionId: createdContribution.id,
          gateway: gatewayOrder.gateway,
          gatewayOrderId: gatewayOrder.gatewayOrderId,
          gatewayTransferId: gatewayOrder.gatewayTransferId,
          amountPaise: input.amountPaise,
          refundedAmountPaise: 0,
          currency: 'INR',
          status: 'CREATED',
          rawOrderPayload: gatewayOrder.rawOrderPayload as Prisma.InputJsonValue,
        },
      });

      await recordDreamsAuditLog(tx, {
        actor,
        organisationId: access.event.organisationId,
        eventId,
        action: 'CONTRIBUTION_ORDER_CREATED',
        entityType: 'Contribution',
        entityId: createdContribution.id,
        metadata: {
          giftGoalId: goal.id,
          grossAmountPaise: input.amountPaise,
          platformFeePaise,
          netBeneficiaryPaise,
          gateway: gatewayOrder.gateway,
          gatewayOrderId: gatewayOrder.gatewayOrderId,
          beneficiaryAccountId: effectiveBeneficiaryAccountId,
        },
      });

      return tx.contribution.findFirst({
        where: { id: createdContribution.id },
        include: contributionWithRelationsInclude,
      });
    })) as unknown as ContributionWithRelationsRow;

    const summary = mapContributionPaymentSummary(created, this.gatewayAdapter);

    return {
      reusedFromIdempotency: false,
      checkout: {
        gateway: gatewayOrder.gateway,
        gatewayMode: gatewayOrder.gatewayMode,
        keyId: gatewayOrder.keyId,
        orderId: gatewayOrder.gatewayOrderId,
        amountPaise: input.amountPaise,
        currency: 'INR',
        name: `Wedora Dreams • ${access.event.coupleNames}`,
        description: `Gift toward ${goal.title}`,
        beneficiaryAccountId: effectiveBeneficiaryAccountId,
        transferNote: 'Direct gateway split to verified couple beneficiary',
      },
      contribution: summary,
    };
  }

  async getDigitalReceipt(
    contributionId: string,
    userId: string,
    globalRole: string,
  ): Promise<DigitalReceiptPayload> {
    const row = (await this.db.contribution.findFirst({
      where: { id: contributionId },
      include: {
        ...contributionWithRelationsInclude,
      },
    })) as (ContributionWithRelationsRow & { contributorUserId: string | null }) | null;

    if (!row) {
      throw new AppError(404, 'CONTRIBUTION_NOT_FOUND', 'Contribution not found');
    }

    let authorized =
      globalRole === 'SUPER_ADMIN' || row.contributorUserId === userId;

    if (!authorized) {
      try {
        const access = await resolveEventParticipantAccess(this.db, row.eventId, userId);
        authorized = access.canManageGoals;
      } catch {
        authorized = false;
      }
    }

    if (!authorized) {
      throw new AppError(
        403,
        'RECEIPT_ACCESS_DENIED',
        'You do not have permission to view this contribution receipt',
      );
    }

    if (
      !row.receiptNumber ||
      (row.status !== 'CAPTURED' &&
        row.status !== 'PARTIALLY_REFUNDED' &&
        row.status !== 'REFUNDED')
    ) {
      throw new AppError(
        409,
        'RECEIPT_NOT_AVAILABLE',
        'Digital receipt is only issued after payment capture is confirmed by the payment gateway',
      );
    }

    return mapDigitalReceiptPayload(row);
  }

  async initiateRefund(
    eventId: string,
    organisationId: string,
    contributionId: string,
    input: RefundContributionInput,
    actor: AuditActorContext,
  ): Promise<ContributionPaymentSummary> {
    const existing = (await this.db.contribution.findFirst({
      where: {
        id: contributionId,
        eventId,
        organisationId,
      },
      include: contributionWithRelationsInclude,
    })) as ContributionWithRelationsRow | null;

    if (!existing) {
      throw new AppError(
        404,
        'CONTRIBUTION_NOT_FOUND',
        'Contribution not found in this wedding event',
      );
    }

    const payment = existing.payments[0];
    if (!payment || !payment.gatewayPaymentId) {
      throw new AppError(
        409,
        'PAYMENT_NOT_REFUNDABLE',
        'Only captured gateway payments can be refunded',
      );
    }

    if (
      existing.status !== 'CAPTURED' &&
      existing.status !== 'PARTIALLY_REFUNDED'
    ) {
      throw new AppError(
        409,
        'PAYMENT_NOT_REFUNDABLE',
        `Contribution in status ${existing.status} cannot be refunded`,
      );
    }

    if (payment.status === 'REFUND_PENDING') {
      throw new AppError(
        409,
        'REFUND_ALREADY_PENDING',
        'A refund request is already awaiting gateway settlement confirmation',
      );
    }

    const remainingRefundablePaise =
      existing.grossAmountPaise - existing.refundedAmountPaise;
    if (remainingRefundablePaise <= 0) {
      throw new AppError(
        409,
        'ALREADY_FULLY_REFUNDED',
        'This contribution has already been fully refunded',
      );
    }

    const refundAmountPaise = input.amountPaise ?? remainingRefundablePaise;
    if (refundAmountPaise > remainingRefundablePaise) {
      throw new AppError(
        400,
        'EXCEEDS_REFUNDABLE_AMOUNT',
        `Refund amount (${refundAmountPaise} paise) exceeds remaining refundable balance (${remainingRefundablePaise} paise)`,
      );
    }

    const gatewayRefund = await this.gatewayAdapter.createRefund({
      gateway: payment.gateway,
      gatewayPaymentId: payment.gatewayPaymentId,
      amountPaise: refundAmountPaise,
      reason: input.reason,
      contributionId: existing.id,
    });

    const updated = (await this.db.$transaction(async (tx) => {
      await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: 'REFUND_PENDING',
          gatewayRefundId: gatewayRefund.gatewayRefundId,
          refundReason: input.reason,
        },
      });

      await recordDreamsAuditLog(tx, {
        actor,
        organisationId,
        eventId,
        action: 'CONTRIBUTION_REFUND_INITIATED',
        entityType: 'Contribution',
        entityId: existing.id,
        metadata: {
          refundAmountPaise,
          gatewayRefundId: gatewayRefund.gatewayRefundId,
          reason: input.reason,
        },
      });

      return tx.contribution.findFirst({
        where: { id: existing.id },
        include: contributionWithRelationsInclude,
      });
    })) as unknown as ContributionWithRelationsRow;

    return mapContributionPaymentSummary(updated, this.gatewayAdapter);
  }
}
