import { z } from 'zod';
import {
  countryCodeSchema,
  indianMobileSchema,
  paginationQuerySchema,
  uuidSchema,
} from './common.schema';

export const giftGoalVisibilityEnum = z.enum(['PUBLIC', 'PRIVATE', 'ARCHIVED']);

const optionalUrlSchema = z
  .string()
  .trim()
  .url('Enter a valid cover image URL')
  .max(1000)
  .nullable()
  .optional()
  .or(z.literal('').transform(() => null));

export const UPI_ID_REGEX = /^[a-z0-9][a-z0-9._-]{0,255}@[a-z][a-z0-9.-]{1,63}$/;
export const MAX_UPI_ACCOUNTS_PER_GOAL = 5;

export const upiAccountSchema = z.object({
  upiId: z
    .string()
    .trim()
    .toLowerCase()
    .max(100)
    .regex(UPI_ID_REGEX, 'Enter a valid UPI ID, like name@oksbi, 9876543210@ybl or name@paytm'),
  payeeName: z
    .string()
    .trim()
    .min(2, 'Payee name must be at least 2 characters')
    .max(60)
    .nullable()
    .optional()
    .or(z.literal('').transform(() => null)),
});

export type UpiAccountInput = z.infer<typeof upiAccountSchema>;

export const upiAccountsSchema = z
  .array(upiAccountSchema)
  .max(MAX_UPI_ACCOUNTS_PER_GOAL, `Add at most ${MAX_UPI_ACCOUNTS_PER_GOAL} UPI IDs per gift goal`)
  .refine((list) => new Set(list.map((a) => a.upiId)).size === list.length, {
    message: 'Each UPI ID can only be added once',
  });

export const createGiftGoalSchema = z.object({
  title: z.string().trim().min(3, 'Goal title must be at least 3 characters').max(160),
  description: z
    .string()
    .trim()
    .max(2000)
    .nullable()
    .optional()
    .or(z.literal('').transform(() => null)),
  category: z
    .string()
    .trim()
    .max(80)
    .nullable()
    .optional()
    .or(z.literal('').transform(() => null)),
  coverImageUrl: optionalUrlSchema,
  targetAmountPaise: z
    .number()
    .int('Target amount must be stored in integer paise')
    .min(10_000, 'Minimum goal target is ₹100 (10,000 paise)')
    .max(500_000_000, 'Maximum goal target is ₹50,00,000'),
  visibility: giftGoalVisibilityEnum.default('PUBLIC'),
  isPublished: z.boolean().default(false),
  sortOrder: z.number().int().min(0).max(9999).default(0),
  upiAccounts: upiAccountsSchema.default([]),
});

export type CreateGiftGoalInput = z.infer<typeof createGiftGoalSchema>;

export const updateGiftGoalSchema = z
  .object({
    title: z.string().trim().min(3).max(160).optional(),
    description: z
      .string()
      .trim()
      .max(2000)
      .nullable()
      .optional()
      .or(z.literal('').transform(() => null)),
    category: z
      .string()
      .trim()
      .max(80)
      .nullable()
      .optional()
      .or(z.literal('').transform(() => null)),
    coverImageUrl: optionalUrlSchema,
    targetAmountPaise: z
      .number()
      .int('Target amount must be in integer paise')
      .min(10_000)
      .max(500_000_000)
      .optional(),
    visibility: giftGoalVisibilityEnum.optional(),
    isPublished: z.boolean().optional(),
    sortOrder: z.number().int().min(0).max(9999).optional(),
    upiAccounts: upiAccountsSchema.optional(),
  })
  .refine((val) => Object.keys(val).length > 0, {
    message: 'Provide at least one field to update',
  });

export type UpdateGiftGoalInput = z.infer<typeof updateGiftGoalSchema>;

export const publishGiftGoalSchema = z.object({
  isPublished: z.boolean(),
  visibility: z.enum(['PUBLIC', 'PRIVATE']).optional(),
});

export type PublishGiftGoalInput = z.infer<typeof publishGiftGoalSchema>;

export const updateBeneficiarySettingsSchema = z
  .object({
    coupleBeneficiaryAccountId: z
      .string()
      .trim()
      .min(4, 'Linked beneficiary account ID must be at least 4 characters')
      .max(120)
      .nullable()
      .optional(),
    giftsEnabled: z.boolean().optional(),
  })
  .refine(
    (val) =>
      val.coupleBeneficiaryAccountId !== undefined || val.giftsEnabled !== undefined,
    { message: 'Provide beneficiary account ID or gifts toggle to update' },
  );

export type UpdateBeneficiarySettingsInput = z.infer<
  typeof updateBeneficiarySettingsSchema
>;

export const assignCoupleMemberSchema = z
  .object({
    fullName: z.string().trim().min(2).max(120),
    email: z.string().trim().email('Enter a valid email').toLowerCase().optional(),
    mobileCountryCode: countryCodeSchema.optional(),
    mobileNumber: indianMobileSchema.optional(),
  })
  .refine((val) => Boolean(val.email || val.mobileNumber), {
    message: 'Provide an email address or Indian mobile number to assign couple access',
  });

export type AssignCoupleMemberInput = z.infer<typeof assignCoupleMemberSchema>;

export const initiateContributionSchema = z.object({
  giftGoalId: uuidSchema,
  amountPaise: z
    .number()
    .int('Contribution amount must be integer paise')
    .min(100, 'Minimum gift contribution is ₹1 (100 paise)')
    .max(100_000_000, 'Maximum single contribution is ₹10,00,000'),
  contributorName: z.string().trim().min(2).max(120).optional(),
  contributorEmail: z.string().trim().email().toLowerCase().optional(),
  message: z
    .string()
    .trim()
    .max(500)
    .optional()
    .or(z.literal('').transform(() => undefined)),
  isMessagePublic: z.boolean().default(true),
  isAnonymous: z.boolean().default(false),
  idempotencyKey: z.string().trim().min(8).max(128).optional(),
});

export type InitiateContributionInput = z.infer<typeof initiateContributionSchema>;

export const verifyPaymentSchema = z.object({
  contributionId: uuidSchema,
  gatewayOrderId: z.string().trim().min(4).max(128),
  gatewayPaymentId: z.string().trim().min(4).max(128),
  gatewaySignature: z.string().trim().min(16).max(256),
});

export type VerifyPaymentInput = z.infer<typeof verifyPaymentSchema>;

export const refundContributionSchema = z.object({
  amountPaise: z
    .number()
    .int('Refund amount must be integer paise')
    .min(100, 'Minimum refund is 100 paise (₹1)')
    .max(100_000_000)
    .optional(),
  reason: z.string().trim().min(3, 'Provide a refund reason').max(255),
});

export type RefundContributionInput = z.infer<typeof refundContributionSchema>;

export const listContributionsQuerySchema = paginationQuerySchema.extend({
  giftGoalId: uuidSchema.optional(),
  status: z
    .enum(['PENDING', 'AUTHORIZED', 'CAPTURED', 'FAILED', 'REFUNDED', 'PARTIALLY_REFUNDED'])
    .optional(),
});

export type ListContributionsQuery = z.infer<typeof listContributionsQuerySchema>;

export const sandboxDispatchWebhookSchema = z.object({
  eventType: z.enum(['payment.captured', 'payment.failed', 'refund.processed']),
  gatewayOrderId: z.string().trim().min(4).max(128),
  gatewayPaymentId: z.string().trim().min(4).max(128).optional(),
  gatewayRefundId: z.string().trim().min(4).max(128).optional(),
  amountPaise: z.number().int().min(100).optional(),
  gatewayFeePaise: z.number().int().min(0).optional(),
  gatewayEventId: z.string().trim().min(4).max(160).optional(),
  failureReason: z.string().trim().max(255).optional(),
});

export type SandboxDispatchWebhookInput = z.infer<typeof sandboxDispatchWebhookSchema>;
