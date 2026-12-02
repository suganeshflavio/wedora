import type {
  CoupleBeneficiaryConfig,
  CoupleMemberItem,
  EventDreamsOverview,
  GiftGoalItem,
} from '@wedora/shared-types';
import type {
  AssignCoupleMemberInput,
  CreateGiftGoalInput,
  PublishGiftGoalInput,
  UpdateBeneficiarySettingsInput,
  UpdateGiftGoalInput,
} from '@wedora/validation';
import type { AppPrismaClient } from '../../config/prisma';
import { AppError } from '../../utils/app-error';
import type { AuditActorContext } from '../admin/admin.mapper';
import {
  mapCoupleBeneficiaryConfig,
  mapGiftGoalItem,
  recordDreamsAuditLog,
  resolveEventParticipantAccess,
} from './dreams.mapper';

export class GiftGoalsService {
  constructor(private readonly db: AppPrismaClient) {}

  async getEventDreamsOverview(
    eventId: string,
    userId: string,
  ): Promise<EventDreamsOverview> {
    const access = await resolveEventParticipantAccess(this.db, eventId, userId);

    if (!access.canManageGoals) {
      if (access.event.status !== 'PUBLISHED') {
        throw new AppError(
          403,
          'EVENT_NOT_PUBLISHED',
          'This wedding gift registry is not open yet',
        );
      }
      if (!access.event.giftsEnabled) {
        throw new AppError(
          403,
          'GIFTS_DISABLED',
          'Wedora Dreams gift goals are disabled for this wedding event',
        );
      }
    }

    const goals = await this.db.giftGoal.findMany({
      where: {
        eventId,
        organisationId: access.event.organisationId,
        deletedAt: null,
        ...(!access.canManageGoals
          ? { isPublished: true, visibility: 'PUBLIC' }
          : {}),
      },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });

    const capturedContributions = await this.db.contribution.findMany({
      where: {
        eventId,
        organisationId: access.event.organisationId,
        status: { in: ['CAPTURED', 'PARTIALLY_REFUNDED', 'REFUNDED'] },
      },
      select: {
        giftGoalId: true,
        grossAmountPaise: true,
        platformFeePaise: true,
        netBeneficiaryPaise: true,
        refundedAmountPaise: true,
        status: true,
      },
    });

    const countByGoal = new Map<string, number>();
    let totalCollectedPaise = 0;
    let totalRefundedPaise = 0;
    let totalPlatformFeePaise = 0;
    let totalNetBeneficiaryPaise = 0;
    let capturedCount = 0;

    for (const c of capturedContributions) {
      if (c.status === 'CAPTURED' || c.status === 'PARTIALLY_REFUNDED') {
        countByGoal.set(c.giftGoalId, (countByGoal.get(c.giftGoalId) ?? 0) + 1);
        capturedCount += 1;
      }
      const netCapturedGross = Math.max(0, c.grossAmountPaise - c.refundedAmountPaise);
      totalCollectedPaise += netCapturedGross;
      totalRefundedPaise += c.refundedAmountPaise;
      if (access.canManageGoals && netCapturedGross > 0) {
        totalPlatformFeePaise += Math.min(c.platformFeePaise, netCapturedGross);
        totalNetBeneficiaryPaise += Math.max(0, netCapturedGross - c.platformFeePaise);
      }
    }

    const mappedGoals = goals.map((g) =>
      mapGiftGoalItem(g, countByGoal.get(g.id) ?? 0),
    );

    return {
      event: mapCoupleBeneficiaryConfig(access.event),
      goals: mappedGoals,
      totals: {
        publishedGoalsCount: mappedGoals.filter(
          (g) => g.isPublished && g.visibility === 'PUBLIC',
        ).length,
        draftGoalsCount: access.canManageGoals
          ? mappedGoals.filter((g) => !g.isPublished || g.visibility !== 'PUBLIC').length
          : 0,
        totalTargetPaise: mappedGoals
          .filter((g) => g.visibility !== 'ARCHIVED')
          .reduce((acc, g) => acc + g.targetAmountPaise, 0),
        totalCollectedPaise,
        totalRefundedPaise: access.canManageGoals ? totalRefundedPaise : 0,
        totalPlatformFeePaise: access.canManageGoals ? totalPlatformFeePaise : 0,
        totalNetBeneficiaryPaise: access.canManageGoals ? totalNetBeneficiaryPaise : 0,
        capturedCount,
      },
    };
  }

  private async assertGiftGoalsFeatureEnabled(organisationId: string): Promise<void> {
    const subscription = await this.db.subscription.findFirst({
      where: {
        organisationId,
        status: { in: ['ACTIVE', 'TRIAL'] },
      },
      orderBy: { createdAt: 'desc' },
      include: { plan: { select: { featuresJson: true, name: true } } },
    });

    const features = (subscription?.plan?.featuresJson ?? {}) as Record<string, unknown>;
    if (features.giftGoals === false) {
      throw new AppError(
        403,
        'FEATURE_DISABLED_ON_PLAN',
        `Gift goals are disabled on the ${subscription?.plan.name ?? 'current'} subscription plan`,
      );
    }
  }

  async createGiftGoal(
    eventId: string,
    organisationId: string,
    input: CreateGiftGoalInput,
    actor: AuditActorContext,
  ): Promise<GiftGoalItem> {
    await this.assertGiftGoalsFeatureEnabled(organisationId);

    if (input.visibility === 'ARCHIVED' && input.isPublished) {
      throw new AppError(
        400,
        'INVALID_GOAL_STATE',
        'Archived gift goals cannot be published to guests',
      );
    }

    return this.db.$transaction(async (tx) => {
      const created = await tx.giftGoal.create({
        data: {
          organisationId,
          eventId,
          createdByUserId: actor.userId,
          title: input.title,
          description: input.description ?? null,
          category: input.category ?? null,
          coverImageUrl: input.coverImageUrl ?? null,
          targetAmountPaise: input.targetAmountPaise,
          collectedAmountPaise: 0,
          currency: 'INR',
          visibility: input.visibility,
          isPublished: input.isPublished,
          publishedAt: input.isPublished ? new Date() : null,
          sortOrder: input.sortOrder,
          isCompleted: false,
        },
      });

      await recordDreamsAuditLog(tx, {
        actor,
        organisationId,
        eventId,
        action: 'GIFT_GOAL_CREATED',
        entityType: 'GiftGoal',
        entityId: created.id,
        metadata: {
          title: created.title,
          targetAmountPaise: created.targetAmountPaise,
          visibility: created.visibility,
          isPublished: created.isPublished,
        },
      });

      return mapGiftGoalItem(created, 0);
    });
  }

  async updateGiftGoal(
    eventId: string,
    organisationId: string,
    goalId: string,
    input: UpdateGiftGoalInput,
    actor: AuditActorContext,
  ): Promise<GiftGoalItem> {
    return this.db.$transaction(async (tx) => {
      const existing = await tx.giftGoal.findFirst({
        where: {
          id: goalId,
          eventId,
          organisationId,
          deletedAt: null,
        },
      });

      if (!existing) {
        throw new AppError(404, 'GIFT_GOAL_NOT_FOUND', 'Gift goal not found in this event');
      }

      const nextTarget = input.targetAmountPaise ?? existing.targetAmountPaise;
      const nextVisibility = input.visibility ?? existing.visibility;
      const nextIsPublished =
        nextVisibility === 'ARCHIVED'
          ? false
          : (input.isPublished ?? existing.isPublished);

      const updated = await tx.giftGoal.update({
        where: { id: existing.id },
        data: {
          ...(input.title !== undefined ? { title: input.title } : {}),
          ...(input.description !== undefined ? { description: input.description } : {}),
          ...(input.category !== undefined ? { category: input.category } : {}),
          ...(input.coverImageUrl !== undefined
            ? { coverImageUrl: input.coverImageUrl }
            : {}),
          ...(input.targetAmountPaise !== undefined
            ? { targetAmountPaise: input.targetAmountPaise }
            : {}),
          ...(input.visibility !== undefined ? { visibility: nextVisibility } : {}),
          isPublished: nextIsPublished,
          publishedAt:
            nextIsPublished && !existing.publishedAt
              ? new Date()
              : !nextIsPublished
                ? null
                : existing.publishedAt,
          ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
          isCompleted: existing.collectedAmountPaise >= nextTarget,
        },
      });

      await recordDreamsAuditLog(tx, {
        actor,
        organisationId,
        eventId,
        action: 'GIFT_GOAL_UPDATED',
        entityType: 'GiftGoal',
        entityId: updated.id,
        metadata: {
          updatedFields: Object.keys(input),
          targetAmountPaise: updated.targetAmountPaise,
          visibility: updated.visibility,
          isPublished: updated.isPublished,
        },
      });

      return mapGiftGoalItem(updated, 0);
    });
  }

  async publishGiftGoal(
    eventId: string,
    organisationId: string,
    goalId: string,
    input: PublishGiftGoalInput,
    actor: AuditActorContext,
  ): Promise<GiftGoalItem> {
    return this.db.$transaction(async (tx) => {
      const existing = await tx.giftGoal.findFirst({
        where: {
          id: goalId,
          eventId,
          organisationId,
          deletedAt: null,
        },
      });

      if (!existing) {
        throw new AppError(404, 'GIFT_GOAL_NOT_FOUND', 'Gift goal not found in this event');
      }

      if (existing.visibility === 'ARCHIVED' && input.isPublished && !input.visibility) {
        throw new AppError(
          400,
          'ARCHIVED_GOAL',
          'Set visibility to PUBLIC before publishing an archived gift goal',
        );
      }

      const nextVisibility =
        input.visibility ?? (input.isPublished ? 'PUBLIC' : existing.visibility);

      const updated = await tx.giftGoal.update({
        where: { id: existing.id },
        data: {
          isPublished: input.isPublished,
          visibility: nextVisibility,
          publishedAt: input.isPublished ? existing.publishedAt ?? new Date() : null,
        },
      });

      await recordDreamsAuditLog(tx, {
        actor,
        organisationId,
        eventId,
        action: input.isPublished ? 'GIFT_GOAL_PUBLISHED' : 'GIFT_GOAL_UNPUBLISHED',
        entityType: 'GiftGoal',
        entityId: updated.id,
        metadata: {
          visibility: updated.visibility,
          isPublished: updated.isPublished,
        },
      });

      return mapGiftGoalItem(updated, 0);
    });
  }

  async deleteGiftGoal(
    eventId: string,
    organisationId: string,
    goalId: string,
    actor: AuditActorContext,
  ): Promise<{ deleted: true; goalId: string }> {
    await this.db.$transaction(async (tx) => {
      const existing = await tx.giftGoal.findFirst({
        where: {
          id: goalId,
          eventId,
          organisationId,
          deletedAt: null,
        },
      });

      if (!existing) {
        throw new AppError(404, 'GIFT_GOAL_NOT_FOUND', 'Gift goal not found in this event');
      }

      const settledCount = await tx.contribution.count({
        where: {
          giftGoalId: existing.id,
          eventId,
          status: {
            in: ['AUTHORIZED', 'CAPTURED', 'PARTIALLY_REFUNDED', 'REFUNDED'],
          },
        },
      });

      if (settledCount > 0) {
        throw new AppError(
          409,
          'GOAL_HAS_CONTRIBUTIONS',
          'Cannot delete a gift goal with guest contributions. Set visibility to ARCHIVED instead.',
        );
      }

      await tx.giftGoal.update({
        where: { id: existing.id },
        data: {
          deletedAt: new Date(),
          isPublished: false,
          visibility: 'ARCHIVED',
        },
      });

      await recordDreamsAuditLog(tx, {
        actor,
        organisationId,
        eventId,
        action: 'GIFT_GOAL_DELETED',
        entityType: 'GiftGoal',
        entityId: existing.id,
      });
    });

    return { deleted: true, goalId };
  }

  async updateBeneficiarySettings(
    eventId: string,
    organisationId: string,
    input: UpdateBeneficiarySettingsInput,
    actor: AuditActorContext,
  ): Promise<CoupleBeneficiaryConfig> {
    const updatedEvent = await this.db.$transaction(async (tx) => {
      const updated = await tx.event.update({
        where: { id: eventId },
        data: {
          ...(input.coupleBeneficiaryAccountId !== undefined
            ? { coupleBeneficiaryAccountId: input.coupleBeneficiaryAccountId }
            : {}),
          ...(input.giftsEnabled !== undefined
            ? { giftsEnabled: input.giftsEnabled }
            : {}),
        },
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
      });

      await recordDreamsAuditLog(tx, {
        actor,
        organisationId,
        eventId,
        action: 'EVENT_BENEFICIARY_SETTINGS_UPDATED',
        entityType: 'Event',
        entityId: eventId,
        metadata: {
          coupleBeneficiaryAccountId: updated.coupleBeneficiaryAccountId,
          giftsEnabled: updated.giftsEnabled,
        },
      });

      return updated;
    });

    return mapCoupleBeneficiaryConfig(updatedEvent);
  }

  async listCoupleMembers(
    eventId: string,
    organisationId: string,
  ): Promise<CoupleMemberItem[]> {
    const rows = await this.db.eventMember.findMany({
      where: {
        eventId,
        organisationId,
        role: 'COUPLE',
      },
      include: {
        user: {
          select: {
            fullName: true,
            email: true,
            mobileCountryCode: true,
            mobileNumber: true,
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    return rows.map((row) => ({
      eventMemberId: row.id,
      userId: row.userId,
      fullName: row.user.fullName,
      email: row.user.email,
      mobileE164: row.user.mobileNumber
        ? `${row.user.mobileCountryCode}${row.user.mobileNumber}`
        : null,
      role: 'COUPLE',
      createdAt: row.createdAt.toISOString(),
    }));
  }

  async assignCoupleMember(
    eventId: string,
    organisationId: string,
    input: AssignCoupleMemberInput,
    actor: AuditActorContext,
  ): Promise<CoupleMemberItem> {
    return this.db.$transaction(async (tx) => {
      const event = await tx.event.findFirst({
        where: { id: eventId, organisationId, deletedAt: null },
        select: { id: true, title: true },
      });
      if (!event) {
        throw new AppError(404, 'EVENT_NOT_FOUND', 'Wedding event not found');
      }

      const normalizedEmail = input.email?.toLowerCase();
      let targetUser = await tx.user.findFirst({
        where: {
          deletedAt: null,
          OR: [
            ...(normalizedEmail ? [{ email: normalizedEmail }] : []),
            ...(input.mobileNumber ? [{ mobileNumber: input.mobileNumber }] : []),
          ],
        },
      });

      if (!targetUser) {
        targetUser = await tx.user.create({
          data: {
            fullName: input.fullName,
            email: normalizedEmail ?? null,
            mobileCountryCode: input.mobileCountryCode ?? '+91',
            mobileNumber: input.mobileNumber ?? null,
            globalRole: 'USER',
            isActive: true,
          },
        });
      }

      const existing = await tx.eventMember.findFirst({
        where: {
          eventId,
          organisationId,
          userId: targetUser.id,
          role: 'COUPLE',
        },
      });
      if (existing) {
        throw new AppError(
          409,
          'COUPLE_ALREADY_ASSIGNED',
          'This user already has Couple management access to this wedding',
        );
      }

      const created = await tx.eventMember.create({
        data: {
          organisationId,
          eventId,
          userId: targetUser.id,
          role: 'COUPLE',
          assignedByUserId: actor.userId,
        },
        include: {
          user: {
            select: {
              fullName: true,
              email: true,
              mobileCountryCode: true,
              mobileNumber: true,
            },
          },
        },
      });

      await tx.notification.create({
        data: {
          organisationId,
          eventId,
          recipientUserId: targetUser.id,
          type: 'SYSTEM',
          channel: 'IN_APP',
          title: `Wedora Dreams Couple Studio ready for ${event.title}`,
          body: 'You can now curate gift goals, control visibility, and view gift receipts.',
          dataJson: { eventId, role: 'COUPLE' },
        },
      });

      await recordDreamsAuditLog(tx, {
        actor,
        organisationId,
        eventId,
        action: 'COUPLE_MEMBER_ASSIGNED',
        entityType: 'EventMember',
        entityId: created.id,
        metadata: { userId: targetUser.id },
      });

      return {
        eventMemberId: created.id,
        userId: created.userId,
        fullName: created.user.fullName,
        email: created.user.email,
        mobileE164: created.user.mobileNumber
          ? `${created.user.mobileCountryCode}${created.user.mobileNumber}`
          : null,
        role: 'COUPLE',
        createdAt: created.createdAt.toISOString(),
      };
    });
  }

  async removeCoupleMember(
    eventId: string,
    organisationId: string,
    userId: string,
    actor: AuditActorContext,
  ): Promise<{ removed: true }> {
    await this.db.$transaction(async (tx) => {
      const assignment = await tx.eventMember.findFirst({
        where: { eventId, organisationId, userId, role: 'COUPLE' },
        select: { id: true },
      });
      if (!assignment) {
        throw new AppError(404, 'COUPLE_ASSIGNMENT_NOT_FOUND', 'Couple member assignment not found');
      }

      await tx.eventMember.delete({ where: { id: assignment.id } });

      await recordDreamsAuditLog(tx, {
        actor,
        organisationId,
        eventId,
        action: 'COUPLE_MEMBER_REMOVED',
        entityType: 'EventMember',
        entityId: assignment.id,
        metadata: { userId },
      });
    });

    return { removed: true };
  }
}
