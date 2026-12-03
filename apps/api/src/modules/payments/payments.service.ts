import { randomBytes, randomUUID } from 'node:crypto';
import type { Prisma } from '@prisma/client';
import type {
  ContributionPaymentSummary,
  PaymentGateway,
  VerifyPaymentResult,
} from '@wedora/shared-types';
import type {
  SandboxDispatchWebhookInput,
  VerifyPaymentInput,
} from '@wedora/validation';
import { env } from '../../config/env';
import type { AppPrismaClient } from '../../config/prisma';
import {
  ConfigurablePaymentGatewayAdapter,
  type PaymentGatewayAdapter,
} from '../../services/payment-gateway.service';
import { AppError } from '../../utils/app-error';
import type { AuditActorContext } from '../admin/admin.mapper';
import {
  buildReceiptUrl,
  contributionWithRelationsInclude,
  generateReceiptNumber,
  mapContributionPaymentSummary,
  recordDreamsAuditLog,
  resolveEventParticipantAccess,
  type ContributionWithRelationsRow,
} from '../gift-goals/dreams.mapper';

export class PaymentsService {
  private readonly gatewayAdapter: PaymentGatewayAdapter;

  constructor(
    private readonly db: AppPrismaClient,
    gatewayAdapter?: PaymentGatewayAdapter,
  ) {
    this.gatewayAdapter = gatewayAdapter ?? new ConfigurablePaymentGatewayAdapter();
  }

  /**
   * Verifies frontend checkout HMAC-SHA256 signature.
   * SECURITY INVARIANT: Never transitions Contribution/Payment to CAPTURED or increments GiftGoal
   * from frontend checkout responses alone; waits for signed authoritative webhook settlement.
   */
  async verifyCheckoutResponse(
    userId: string,
    input: VerifyPaymentInput,
    actor: AuditActorContext,
  ): Promise<VerifyPaymentResult> {
    const existing = (await this.db.contribution.findFirst({
      where: { id: input.contributionId },
      include: contributionWithRelationsInclude,
    })) as (ContributionWithRelationsRow & {
      organisationId: string;
      contributorUserId: string | null;
    }) | null;

    if (!existing) {
      throw new AppError(404, 'CONTRIBUTION_NOT_FOUND', 'Contribution not found');
    }

    if (existing.contributorUserId !== userId) {
      throw new AppError(
        403,
        'PAYMENT_ACCESS_DENIED',
        'You can only verify your own contribution checkout',
      );
    }

    const payment = existing.payments[0];
    if (!payment || payment.gatewayOrderId !== input.gatewayOrderId) {
      throw new AppError(
        400,
        'ORDER_MISMATCH',
        'Gateway order ID does not match this contribution',
      );
    }

    const signatureValid = this.gatewayAdapter.verifyCheckoutSignature({
      gateway: payment.gateway,
      gatewayOrderId: input.gatewayOrderId,
      gatewayPaymentId: input.gatewayPaymentId,
      gatewaySignature: input.gatewaySignature,
    });

    if (!signatureValid) {
      await recordDreamsAuditLog(this.db, {
        actor,
        organisationId: existing.organisationId,
        eventId: existing.eventId,
        action: 'PAYMENT_CHECKOUT_SIGNATURE_INVALID',
        entityType: 'Payment',
        entityId: payment.id,
        metadata: {
          gatewayOrderId: input.gatewayOrderId,
          gatewayPaymentId: input.gatewayPaymentId,
        },
      });
      throw new AppError(
        400,
        'INVALID_PAYMENT_SIGNATURE',
        'Payment signature verification failed; contribution was not confirmed',
      );
    }

    // If authoritative webhook already settled the payment, return authoritative DB state
    if (
      existing.status === 'CAPTURED' ||
      existing.status === 'PARTIALLY_REFUNDED' ||
      existing.status === 'REFUNDED'
    ) {
      return {
        signatureVerified: true,
        awaitingWebhookSettlement: false,
        contribution: mapContributionPaymentSummary(existing, this.gatewayAdapter),
      };
    }

    // Frontend verification ONLY authorizes pending settlement; webhook is required to capture
    const updated = (await this.db.$transaction(async (tx) => {
      await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: 'ATTEMPTED',
          gatewayPaymentId: input.gatewayPaymentId,
          gatewaySignature: input.gatewaySignature,
          verifiedAt: new Date(),
        },
      });

      await tx.contribution.update({
        where: { id: existing.id },
        data: {
          status: 'AUTHORIZED',
        },
      });

      await recordDreamsAuditLog(tx, {
        actor,
        organisationId: existing.organisationId,
        eventId: existing.eventId,
        action: 'PAYMENT_CHECKOUT_SIGNATURE_VERIFIED_AWAITING_WEBHOOK',
        entityType: 'Payment',
        entityId: payment.id,
        metadata: {
          gatewayOrderId: input.gatewayOrderId,
          gatewayPaymentId: input.gatewayPaymentId,
        },
      });

      return tx.contribution.findFirst({
        where: { id: existing.id },
        include: contributionWithRelationsInclude,
      });
    })) as unknown as ContributionWithRelationsRow;

    return {
      signatureVerified: true,
      awaitingWebhookSettlement: true,
      contribution: mapContributionPaymentSummary(updated, this.gatewayAdapter),
    };
  }

  async getContributionStatus(
    contributionId: string,
    userId: string,
    globalRole: string,
  ): Promise<ContributionPaymentSummary> {
    const existing = (await this.db.contribution.findFirst({
      where: { id: contributionId },
      include: contributionWithRelationsInclude,
    })) as (ContributionWithRelationsRow & {
      contributorUserId: string | null;
    }) | null;

    if (!existing) {
      throw new AppError(404, 'CONTRIBUTION_NOT_FOUND', 'Contribution not found');
    }

    let authorized =
      globalRole === 'SUPER_ADMIN' || existing.contributorUserId === userId;

    if (!authorized) {
      try {
        const access = await resolveEventParticipantAccess(
          this.db,
          existing.eventId,
          userId,
        );
        authorized = access.canManageGoals;
      } catch {
        authorized = false;
      }
    }

    if (!authorized) {
      throw new AppError(
        403,
        'PAYMENT_ACCESS_DENIED',
        'You do not have permission to view this payment status',
      );
    }

    return mapContributionPaymentSummary(existing, this.gatewayAdapter);
  }

  async handleSignedWebhook(params: {
    gateway: PaymentGateway;
    rawBody: Buffer;
    signatureHeader: string | undefined;
    timestampHeader?: string | undefined;
    payload: Record<string, unknown>;
  }): Promise<{
    received: true;
    duplicate: boolean;
    eventType: string;
    gatewayEventId: string;
  }> {
    const signatureValid = this.gatewayAdapter.verifyWebhookSignature({
      gateway: params.gateway,
      rawBody: params.rawBody,
      signatureHeader: params.signatureHeader,
      timestampHeader: params.timestampHeader,
    });

    if (!signatureValid) {
      await this.db.paymentWebhookEvent.create({
        data: {
          gateway: params.gateway,
          gatewayEventId: `invalid:${randomUUID()}`,
          eventType: String(params.payload.event ?? params.payload.type ?? 'unknown'),
          signatureValid: false,
          payload: params.payload as Prisma.InputJsonValue,
          processingError: 'INVALID_WEBHOOK_SIGNATURE',
        },
      });
      throw new AppError(
        401,
        'INVALID_WEBHOOK_SIGNATURE',
        'Payment gateway webhook HMAC signature verification failed',
      );
    }

    const parsed = this.gatewayAdapter.parseWebhookPayload(
      params.gateway,
      params.payload,
    );

    return this.db.$transaction(async (tx) => {
      const existingEvent = await tx.paymentWebhookEvent.findUnique({
        where: { gatewayEventId: parsed.gatewayEventId },
      });

      if (existingEvent) {
        return {
          received: true,
          duplicate: true,
          eventType: parsed.eventType,
          gatewayEventId: parsed.gatewayEventId,
        };
      }

      const webhookRow = await tx.paymentWebhookEvent.create({
        data: {
          gateway: params.gateway,
          gatewayEventId: parsed.gatewayEventId,
          eventType: parsed.eventType,
          signatureValid: true,
          payload: parsed.rawPayload as Prisma.InputJsonValue,
        },
      });

      const payment = await tx.payment.findFirst({
        where: parsed.gatewayOrderId
          ? { gatewayOrderId: parsed.gatewayOrderId }
          : parsed.gatewayRefundId
            ? { gatewayRefundId: parsed.gatewayRefundId }
            : parsed.gatewayPaymentId
              ? { gatewayPaymentId: parsed.gatewayPaymentId }
              : { gatewayOrderId: '__none__' },
      });

      if (!payment) {
        await tx.paymentWebhookEvent.update({
          where: { id: webhookRow.id },
          data: {
            processedAt: new Date(),
            processingError: 'PAYMENT_RECORD_NOT_FOUND',
          },
        });
        return {
          received: true,
          duplicate: false,
          eventType: parsed.eventType,
          gatewayEventId: parsed.gatewayEventId,
        };
      }

      const contribution = await tx.contribution.findFirst({
        where: { id: payment.contributionId },
      });

      if (!contribution) {
        await tx.paymentWebhookEvent.update({
          where: { id: webhookRow.id },
          data: {
            processedAt: new Date(),
            processingError: 'CONTRIBUTION_NOT_FOUND',
          },
        });
        return {
          received: true,
          duplicate: false,
          eventType: parsed.eventType,
          gatewayEventId: parsed.gatewayEventId,
        };
      }

      if (parsed.eventType === 'payment.captured') {
        if (parsed.amountPaise !== null && parsed.amountPaise !== payment.amountPaise) {
          await tx.paymentWebhookEvent.update({
            where: { id: webhookRow.id },
            data: {
              processedAt: new Date(),
              processingError: `AMOUNT_MISMATCH: expected ${payment.amountPaise}, received ${parsed.amountPaise}`,
            },
          });
          return {
            received: true,
            duplicate: false,
            eventType: parsed.eventType,
            gatewayEventId: parsed.gatewayEventId,
          };
        }

        if (payment.status !== 'CAPTURED' && payment.status !== 'REFUNDED') {
          const receiptNumber =
            contribution.receiptNumber ?? generateReceiptNumber(contribution.id);
          const receiptUrl =
            contribution.receiptUrl ??
            buildReceiptUrl(contribution.eventId, contribution.id);
          const transferId =
            parsed.gatewayTransferId ??
            payment.gatewayTransferId ??
            `trf_${payment.gatewayOrderId}`;

          await tx.payment.update({
            where: { id: payment.id },
            data: {
              status: 'CAPTURED',
              gatewayPaymentId:
                parsed.gatewayPaymentId ?? payment.gatewayPaymentId ?? undefined,
              gatewayTransferId: transferId,
              verifiedAt: payment.verifiedAt ?? new Date(),
              feeBreakupJson: {
                grossAmountPaise: contribution.grossAmountPaise,
                platformFeePaise: contribution.platformFeePaise,
                gatewayFeePaise: parsed.gatewayFeePaise,
                netBeneficiaryPaise: contribution.netBeneficiaryPaise,
              } as Prisma.InputJsonValue,
            },
          });

          await tx.contribution.update({
            where: { id: contribution.id },
            data: {
              status: 'CAPTURED',
              gatewayFeePaise: parsed.gatewayFeePaise,
              receiptNumber,
              receiptUrl,
            },
          });

          const goal = await tx.giftGoal.findFirst({
            where: { id: contribution.giftGoalId, deletedAt: null },
          });

          if (goal) {
            const nextCollected =
              goal.collectedAmountPaise + contribution.grossAmountPaise;
            await tx.giftGoal.update({
              where: { id: goal.id },
              data: {
                collectedAmountPaise: nextCollected,
                isCompleted: nextCollected >= goal.targetAmountPaise,
              },
            });
          }

          await tx.paymentLedgerEntry.create({
            data: {
              organisationId: contribution.organisationId,
              eventId: contribution.eventId,
              paymentId: payment.id,
              contributionId: contribution.id,
              entryType: 'GROSS_CAPTURE',
              direction: 'CREDIT',
              amountPaise: contribution.grossAmountPaise,
              accountBucket: 'GATEWAY_ESCROW',
              gatewayReferenceId:
                parsed.gatewayPaymentId ?? payment.gatewayPaymentId ?? payment.gatewayOrderId,
              description: `Captured contribution ${receiptNumber} from guest checkout`,
            },
          });

          if (parsed.gatewayFeePaise > 0) {
            await tx.paymentLedgerEntry.create({
              data: {
                organisationId: contribution.organisationId,
                eventId: contribution.eventId,
                paymentId: payment.id,
                contributionId: contribution.id,
                entryType: 'GATEWAY_FEE',
                direction: 'DEBIT',
                amountPaise: parsed.gatewayFeePaise,
                accountBucket: 'GATEWAY_COST',
                gatewayReferenceId:
                  parsed.gatewayPaymentId ?? payment.gatewayPaymentId ?? payment.gatewayOrderId,
                description: `Gateway acquiring fee for ${receiptNumber}`,
              },
            });
          }

          await tx.paymentLedgerEntry.create({
            data: {
              organisationId: contribution.organisationId,
              eventId: contribution.eventId,
              paymentId: payment.id,
              contributionId: contribution.id,
              entryType: 'PLATFORM_FEE',
              direction: 'DEBIT',
              amountPaise: contribution.platformFeePaise,
              accountBucket: 'PLATFORM_REVENUE',
              gatewayReferenceId: payment.gatewayOrderId,
              description: `Wedora platform SaaS fee for ${receiptNumber}`,
            },
          });

          await tx.paymentLedgerEntry.create({
            data: {
              organisationId: contribution.organisationId,
              eventId: contribution.eventId,
              paymentId: payment.id,
              contributionId: contribution.id,
              entryType: 'BENEFICIARY_SETTLEMENT',
              direction: 'DEBIT',
              amountPaise: contribution.netBeneficiaryPaise,
              accountBucket: 'COUPLE_BENEFICIARY',
              gatewayReferenceId: transferId,
              description: `Direct gateway split transfer to couple beneficiary for ${receiptNumber}`,
            },
          });

          if (contribution.contributorUserId) {
            await tx.notification.create({
              data: {
                organisationId: contribution.organisationId,
                eventId: contribution.eventId,
                recipientUserId: contribution.contributorUserId,
                type: 'PAYMENT_RECEIPT',
                channel: 'IN_APP',
                title: `Digital receipt ${receiptNumber} ready`,
                body: `Your Wedora Dreams gift contribution (${receiptNumber}) has been confirmed.`,
                dataJson: {
                  contributionId: contribution.id,
                  receiptNumber,
                },
              },
            });
          }

          const eventRecipients = await tx.eventMember.findMany({
            where: {
              eventId: contribution.eventId,
              organisationId: contribution.organisationId,
              role: { in: ['COUPLE', 'EVENT_MANAGER'] },
            },
            select: { userId: true, role: true },
          });

          for (const recipient of eventRecipients) {
            await tx.notification.create({
              data: {
                organisationId: contribution.organisationId,
                eventId: contribution.eventId,
                recipientUserId: recipient.userId,
                type: 'GIFT_CONTRIBUTION',
                channel: 'IN_APP',
                title: 'New Wedora Dreams Gift Received',
                body: `${contribution.isAnonymous ? 'An anonymous guest' : contribution.contributorName} contributed toward your wedding gift goal.`,
                dataJson: {
                  contributionId: contribution.id,
                  giftGoalId: contribution.giftGoalId,
                  grossAmountPaise: contribution.grossAmountPaise,
                },
              },
            });
          }

          // Email copies (delivered asynchronously by the email notification worker via Brevo).
          // Only users with an email on file get one; phone-only guests keep the in-app receipt.
          const coupleUserIds = eventRecipients
            .filter((recipient) => recipient.role === 'COUPLE')
            .map((recipient) => recipient.userId);
          const emailCandidateIds = [
            ...(contribution.contributorUserId ? [contribution.contributorUserId] : []),
            ...coupleUserIds,
          ];
          const usersWithEmail = emailCandidateIds.length
            ? await tx.user.findMany({
                where: { id: { in: emailCandidateIds }, deletedAt: null },
                select: { id: true, email: true },
              })
            : [];
          const hasEmail = new Set(
            usersWithEmail.filter((user) => Boolean(user.email)).map((user) => user.id),
          );
          const amountLabel = formatInrFromPaise(contribution.grossAmountPaise);
          const goalLabel = goal?.title ?? 'the wedding gift goal';

          if (contribution.contributorUserId && hasEmail.has(contribution.contributorUserId)) {
            await tx.notification.create({
              data: {
                organisationId: contribution.organisationId,
                eventId: contribution.eventId,
                recipientUserId: contribution.contributorUserId,
                type: 'PAYMENT_RECEIPT',
                channel: 'EMAIL',
                title: `Your Wedora Dreams receipt ${receiptNumber}`,
                body: [
                  `Thank you! Your gift contribution of ${amountLabel} towards "${goalLabel}" has been confirmed.`,
                  `Receipt number: ${receiptNumber}`,
                ].join('\n'),
                dataJson: {
                  contributionId: contribution.id,
                  receiptNumber,
                  actionPath: receiptUrl,
                  actionLabel: 'View receipt',
                },
              },
            });
          }

          for (const coupleUserId of new Set(coupleUserIds)) {
            if (!hasEmail.has(coupleUserId)) continue;
            await tx.notification.create({
              data: {
                organisationId: contribution.organisationId,
                eventId: contribution.eventId,
                recipientUserId: coupleUserId,
                type: 'GIFT_CONTRIBUTION',
                channel: 'EMAIL',
                title: 'New Wedora Dreams gift received',
                body: `${contribution.isAnonymous ? 'An anonymous guest' : contribution.contributorName} contributed ${amountLabel} towards "${goalLabel}".`,
                dataJson: {
                  contributionId: contribution.id,
                  giftGoalId: contribution.giftGoalId,
                  actionPath: `/couple/events/${contribution.eventId}`,
                  actionLabel: 'View your event',
                },
              },
            });
          }
        }
      } else if (parsed.eventType === 'payment.failed') {
        if (payment.status === 'CREATED' || payment.status === 'ATTEMPTED') {
          await tx.payment.update({
            where: { id: payment.id },
            data: {
              status: 'FAILED',
              failureCode: parsed.failureCode ?? 'PAYMENT_FAILED',
              failureReason:
                parsed.failureReason ?? 'Gateway reported payment failure',
            },
          });
          await tx.contribution.update({
            where: { id: contribution.id },
            data: { status: 'FAILED' },
          });
        }
      } else if (parsed.eventType === 'refund.processed') {
        const remainingRefundable =
          payment.amountPaise - payment.refundedAmountPaise;
        const requestedRefund =
          parsed.refundAmountPaise ?? remainingRefundable;
        const appliedRefund = Math.min(remainingRefundable, Math.max(0, requestedRefund));

        if (appliedRefund > 0) {
          const nextPaymentRefunded = payment.refundedAmountPaise + appliedRefund;
          const nextContributionRefunded =
            contribution.refundedAmountPaise + appliedRefund;
          const isFullRefund =
            nextContributionRefunded >= contribution.grossAmountPaise;

          await tx.payment.update({
            where: { id: payment.id },
            data: {
              refundedAmountPaise: nextPaymentRefunded,
              gatewayRefundId:
                parsed.gatewayRefundId ?? payment.gatewayRefundId ?? undefined,
              status: isFullRefund ? 'REFUNDED' : 'CAPTURED',
              refundedAt: new Date(),
            },
          });

          await tx.contribution.update({
            where: { id: contribution.id },
            data: {
              refundedAmountPaise: nextContributionRefunded,
              status: isFullRefund ? 'REFUNDED' : 'PARTIALLY_REFUNDED',
            },
          });

          const goal = await tx.giftGoal.findFirst({
            where: { id: contribution.giftGoalId, deletedAt: null },
          });

          if (goal) {
            const nextCollected = Math.max(
              0,
              goal.collectedAmountPaise - appliedRefund,
            );
            await tx.giftGoal.update({
              where: { id: goal.id },
              data: {
                collectedAmountPaise: nextCollected,
                isCompleted: nextCollected >= goal.targetAmountPaise,
              },
            });
          }

          await tx.paymentLedgerEntry.create({
            data: {
              organisationId: contribution.organisationId,
              eventId: contribution.eventId,
              paymentId: payment.id,
              contributionId: contribution.id,
              entryType: 'REFUND_DEBIT',
              direction: 'DEBIT',
              amountPaise: appliedRefund,
              accountBucket: 'COUPLE_BENEFICIARY',
              gatewayReferenceId:
                parsed.gatewayRefundId ?? payment.gatewayRefundId ?? payment.gatewayOrderId,
              description: `Refund reversal processed (${appliedRefund} paise)`,
            },
          });
        }
      } else if (parsed.eventType === 'refund.failed') {
        if (payment.status === 'REFUND_PENDING') {
          await tx.payment.update({
            where: { id: payment.id },
            data: {
              status: 'CAPTURED',
              failureCode: parsed.failureCode ?? 'REFUND_FAILED',
              failureReason:
                parsed.failureReason ?? 'Gateway reported refund failure',
            },
          });
        }
      }

      await tx.paymentWebhookEvent.update({
        where: { id: webhookRow.id },
        data: { processedAt: new Date() },
      });

      return {
        received: true,
        duplicate: false,
        eventType: parsed.eventType,
        gatewayEventId: parsed.gatewayEventId,
      };
    });
  }

  private assertSandboxEnabled(): void {
    if (env.NODE_ENV === 'production' || this.gatewayAdapter.mode !== 'SANDBOX') {
      throw new AppError(
        403,
        'SANDBOX_DISABLED',
        'Sandbox payment simulation endpoints are disabled outside sandbox mode',
      );
    }
  }

  async sandboxCompleteCheckout(
    userId: string,
    input: { contributionId: string; gatewayOrderId: string },
  ): Promise<{
    gatewayOrderId: string;
    gatewayPaymentId: string;
    gatewaySignature: string;
  }> {
    this.assertSandboxEnabled();

    const contribution = await this.db.contribution.findFirst({
      where: { id: input.contributionId },
      include: { payments: { take: 1, orderBy: { createdAt: 'desc' } } },
    });

    if (!contribution || contribution.contributorUserId !== userId) {
      throw new AppError(
        403,
        'PAYMENT_ACCESS_DENIED',
        'Only the initiating guest can complete this sandbox checkout step',
      );
    }

    const payment = contribution.payments[0];
    if (!payment || payment.gatewayOrderId !== input.gatewayOrderId) {
      throw new AppError(404, 'PAYMENT_NOT_FOUND', 'Order not found for contribution');
    }

    const gatewayPaymentId = `pay_sbx_${randomBytes(8).toString('hex')}`;
    const gatewaySignature = this.gatewayAdapter.signSandboxCheckout({
      gateway: payment.gateway,
      gatewayOrderId: payment.gatewayOrderId,
      gatewayPaymentId,
    });

    return {
      gatewayOrderId: payment.gatewayOrderId,
      gatewayPaymentId,
      gatewaySignature,
    };
  }

  async sandboxDispatchWebhook(
    userId: string,
    input: SandboxDispatchWebhookInput,
  ) {
    this.assertSandboxEnabled();

    const payment = await this.db.payment.findFirst({
      where: { gatewayOrderId: input.gatewayOrderId },
      include: { contribution: true },
    });

    if (!payment || !payment.contribution) {
      throw new AppError(404, 'PAYMENT_NOT_FOUND', 'Payment order not found');
    }

    if (input.eventType === 'refund.processed') {
      const access = await resolveEventParticipantAccess(
        this.db,
        payment.eventId,
        userId,
      );
      if (!access.canManageGoals) {
        throw new AppError(
          403,
          'EVENT_ACCESS_DENIED',
          'Only couple or event team can dispatch sandbox refund webhooks',
        );
      }
    } else if (payment.contribution.contributorUserId !== userId) {
      throw new AppError(
        403,
        'PAYMENT_ACCESS_DENIED',
        'Only the contributing user may simulate payment webhook completion in sandbox',
      );
    }

    const gatewayEventId =
      input.gatewayEventId ?? `evt_sbx_${randomBytes(8).toString('hex')}`;
    const paymentId =
      input.gatewayPaymentId ??
      payment.gatewayPaymentId ??
      `pay_sbx_${randomBytes(7).toString('hex')}`;
    const refundId =
      input.gatewayRefundId ??
      payment.gatewayRefundId ??
      `rfnd_sbx_${randomBytes(7).toString('hex')}`;
    const amountPaise = input.amountPaise ?? payment.amountPaise;
    const gatewayFeePaise =
      input.gatewayFeePaise ?? Math.round((amountPaise * 200) / 10_000);

    const payload: Record<string, unknown> =
      input.eventType === 'refund.processed'
        ? {
            id: gatewayEventId,
            event: 'refund.processed',
            payload: {
              refund: {
                entity: {
                  id: refundId,
                  payment_id: paymentId,
                  order_id: payment.gatewayOrderId,
                  amount: amountPaise,
                },
              },
            },
          }
        : input.eventType === 'payment.failed'
          ? {
              id: gatewayEventId,
              event: 'payment.failed',
              payload: {
                payment: {
                  entity: {
                    id: paymentId,
                    order_id: payment.gatewayOrderId,
                    amount: amountPaise,
                    error_code: 'BAD_REQUEST_DECLINED',
                    error_description:
                      input.failureReason ?? 'Simulated sandbox payment decline',
                  },
                },
              },
            }
          : {
              id: gatewayEventId,
              event: 'payment.captured',
              payload: {
                payment: {
                  entity: {
                    id: paymentId,
                    order_id: payment.gatewayOrderId,
                    amount: amountPaise,
                    fee: gatewayFeePaise,
                    transfer_id:
                      payment.gatewayTransferId ??
                      `trf_sbx_${randomBytes(6).toString('hex')}`,
                  },
                },
              },
            };

    const rawBody = Buffer.from(JSON.stringify(payload), 'utf8');
    const signatureHeader = this.gatewayAdapter.signSandboxWebhook({
      gateway: payment.gateway,
      rawBody,
      timestamp: String(Math.floor(Date.now() / 1000)),
    });

    return this.handleSignedWebhook({
      gateway: payment.gateway,
      rawBody,
      signatureHeader,
      timestampHeader: String(Math.floor(Date.now() / 1000)),
      payload,
    });
  }
}

function formatInrFromPaise(paise: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(paise / 100);
}
