import { z } from 'zod';
import {
  countryCodeSchema,
  indianMobileSchema,
  paginationQuerySchema,
  uuidSchema,
} from './common.schema';

export const organisationStatusEnum = z.enum(['PENDING', 'ACTIVE', 'SUSPENDED']);
export const gatewayKycStatusEnum = z.enum(['NOT_STARTED', 'PENDING', 'VERIFIED', 'REJECTED']);
export const billingCycleEnum = z.enum(['MONTHLY', 'ANNUAL']);
export const subscriptionStatusEnum = z.enum([
  'TRIAL',
  'ACTIVE',
  'PAST_DUE',
  'CANCELLED',
  'EXPIRED',
]);
export const eventStatusEnum = z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED', 'CANCELLED']);

const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const gstinRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

export const inviteOrganisationOwnerSchema = z.object({
  fullName: z.string().trim().min(2, 'Owner full name must be at least 2 characters').max(120),
  email: z.string().trim().email('Enter a valid owner email address').toLowerCase(),
  mobileCountryCode: countryCodeSchema.optional(),
  mobileNumber: indianMobileSchema.optional(),
});

export type InviteOrganisationOwnerInput = z.infer<typeof inviteOrganisationOwnerSchema>;

export const createOrganisationSchema = z.object({
  name: z.string().trim().min(2, 'Organisation name must be at least 2 characters').max(150),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2)
    .max(120)
    .regex(slugRegex, 'Slug must contain lowercase letters, numbers, and hyphens only')
    .optional(),
  legalName: z.string().trim().min(2).max(200).optional(),
  gstin: z
    .string()
    .trim()
    .toUpperCase()
    .regex(gstinRegex, 'Enter a valid 15-character Indian GSTIN')
    .optional()
    .or(z.literal('').transform(() => undefined)),
  supportEmail: z.string().trim().email('Enter a valid support email').toLowerCase().optional(),
  supportPhone: z.string().trim().min(8).max(24).optional(),
  logoUrl: z.string().trim().url('Enter a valid logo URL').optional(),
  status: organisationStatusEnum.default('ACTIVE'),
  initialOwner: inviteOrganisationOwnerSchema.optional(),
  initialSubscription: z
    .object({
      planId: uuidSchema,
      billingCycle: billingCycleEnum.default('ANNUAL'),
      status: subscriptionStatusEnum.default('ACTIVE'),
    })
    .optional(),
});

export type CreateOrganisationInput = z.infer<typeof createOrganisationSchema>;

export const updateOrganisationSchema = z.object({
  name: z.string().trim().min(2).max(150).optional(),
  slug: z.string().trim().toLowerCase().min(2).max(120).regex(slugRegex).optional(),
  legalName: z.string().trim().min(2).max(200).nullable().optional(),
  gstin: z
    .string()
    .trim()
    .toUpperCase()
    .regex(gstinRegex, 'Enter a valid 15-character Indian GSTIN')
    .nullable()
    .optional(),
  supportEmail: z.string().trim().email().toLowerCase().nullable().optional(),
  supportPhone: z.string().trim().min(8).max(24).nullable().optional(),
  logoUrl: z.string().trim().url().nullable().optional(),
  gatewayKycStatus: gatewayKycStatusEnum.optional(),
});

export type UpdateOrganisationInput = z.infer<typeof updateOrganisationSchema>;

export const updateOrganisationStatusSchema = z.object({
  status: organisationStatusEnum,
  reason: z.string().trim().min(3, 'Provide a brief reason for status change').max(400).optional(),
});

export type UpdateOrganisationStatusInput = z.infer<typeof updateOrganisationStatusSchema>;

export const subscriptionPlanFeaturesSchema = z.object({
  matchmaking: z.boolean().default(true),
  giftGoals: z.boolean().default(true),
  customBranding: z.boolean().default(false),
  analyticsExport: z.boolean().default(false),
  prioritySupport: z.boolean().default(false),
});

export const createSubscriptionPlanSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .min(2)
    .max(60)
    .regex(/^[A-Z0-9_]+$/, 'Plan code must be uppercase alphanumeric with underscores'),
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(500).optional(),
  monthlyPricePaise: z.number().int().min(0).max(500_000_000),
  annualPricePaise: z.number().int().min(0).max(2_000_000_000),
  maxEventsPerYear: z.number().int().min(1).max(10000),
  maxGuestsPerEvent: z.number().int().min(10).max(100000),
  features: subscriptionPlanFeaturesSchema.default({
    matchmaking: true,
    giftGoals: true,
    customBranding: false,
    analyticsExport: false,
    prioritySupport: false,
  }),
  isActive: z.boolean().default(true),
});

export type CreateSubscriptionPlanInput = z.infer<typeof createSubscriptionPlanSchema>;

export const updateSubscriptionPlanSchema = createSubscriptionPlanSchema
  .omit({ code: true })
  .partial();

export type UpdateSubscriptionPlanInput = z.infer<typeof updateSubscriptionPlanSchema>;

export const createSubscriptionSchema = z.object({
  organisationId: uuidSchema,
  planId: uuidSchema,
  billingCycle: billingCycleEnum.default('ANNUAL'),
  status: subscriptionStatusEnum.default('ACTIVE'),
  currentPeriodStart: z.coerce.date().optional(),
  currentPeriodEnd: z.coerce.date().optional(),
  cancelAtPeriodEnd: z.boolean().default(false),
});

export type CreateSubscriptionInput = z.infer<typeof createSubscriptionSchema>;

export const updateSubscriptionSchema = z.object({
  planId: uuidSchema.optional(),
  billingCycle: billingCycleEnum.optional(),
  status: subscriptionStatusEnum.optional(),
  currentPeriodEnd: z.coerce.date().optional(),
  cancelAtPeriodEnd: z.boolean().optional(),
});

export type UpdateSubscriptionInput = z.infer<typeof updateSubscriptionSchema>;

export const adminCreateEventSchema = z.object({
  organisationId: uuidSchema,
  title: z.string().trim().min(3).max(180),
  coupleNames: z.string().trim().min(3).max(180),
  brideName: z.string().trim().max(100).optional(),
  groomName: z.string().trim().max(100).optional(),
  weddingDate: z.coerce.date(),
  venueName: z.string().trim().max(200).optional(),
  venueCity: z.string().trim().max(100).optional(),
  status: eventStatusEnum.default('DRAFT'),
  matchmakingEnabled: z.boolean().default(true),
  giftsEnabled: z.boolean().default(true),
  platformFeeBps: z.number().int().min(0).max(2000).default(200),
});

export type AdminCreateEventInput = z.infer<typeof adminCreateEventSchema>;

export const adminUpdateEventStatusSchema = z.object({
  status: eventStatusEnum,
  reason: z.string().trim().min(3).max(400).optional(),
});

export type AdminUpdateEventStatusInput = z.infer<typeof adminUpdateEventStatusSchema>;

export const adminOrganisationsQuerySchema = paginationQuerySchema.extend({
  status: organisationStatusEnum.optional(),
});

export type AdminOrganisationsQuery = z.infer<typeof adminOrganisationsQuerySchema>;

export const adminEventsQuerySchema = paginationQuerySchema.extend({
  organisationId: uuidSchema.optional(),
  status: eventStatusEnum.optional(),
  matchmakingEnabled: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
  giftsEnabled: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
});

export type AdminEventsQuery = z.infer<typeof adminEventsQuerySchema>;

export const adminSubscriptionsQuerySchema = paginationQuerySchema.extend({
  organisationId: uuidSchema.optional(),
  status: subscriptionStatusEnum.optional(),
  planId: uuidSchema.optional(),
});

export type AdminSubscriptionsQuery = z.infer<typeof adminSubscriptionsQuerySchema>;

export const adminAuditLogsQuerySchema = paginationQuerySchema.extend({
  organisationId: uuidSchema.optional(),
  eventId: uuidSchema.optional(),
  actorUserId: uuidSchema.optional(),
  action: z.string().trim().max(100).optional(),
  entityType: z.string().trim().max(80).optional(),
});

export type AdminAuditLogsQuery = z.infer<typeof adminAuditLogsQuerySchema>;

export const adminAnalyticsQuerySchema = z.object({
  days: z.coerce.number().int().min(7).max(90).default(14),
});

export type AdminAnalyticsQuery = z.infer<typeof adminAnalyticsQuerySchema>;
