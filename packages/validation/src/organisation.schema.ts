import { z } from 'zod';
import {
  countryCodeSchema,
  indianMobileSchema,
  paginationQuerySchema,
  uuidSchema,
} from './common.schema';
import { eventStatusEnum } from './super-admin.schema';

const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const gstinRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

export const orgStaffRoleEnum = z.enum(['ORG_OWNER', 'ORG_ADMIN', 'EVENT_MANAGER']);
export const orgInviteRoleEnum = z.enum(['ORG_ADMIN', 'EVENT_MANAGER']);
export const orgMemberStatusEnum = z.enum(['INVITED', 'ACTIVE', 'SUSPENDED']);

export const updateOrgProfileSchema = z.object({
  name: z.string().trim().min(2, 'Organisation name must be at least 2 characters').max(150).optional(),
  slug: z.string().trim().toLowerCase().min(2).max(120).regex(slugRegex).optional(),
  legalName: z.string().trim().min(2).max(200).nullable().optional(),
  gstin: z
    .string()
    .trim()
    .toUpperCase()
    .regex(gstinRegex, 'Enter a valid 15-character Indian GSTIN')
    .nullable()
    .optional()
    .or(z.literal('').transform(() => null)),
  supportEmail: z.string().trim().email('Enter a valid support email').toLowerCase().nullable().optional(),
  supportPhone: z.string().trim().min(8).max(24).nullable().optional(),
  logoUrl: z.string().trim().url('Enter a valid logo URL').nullable().optional(),
});

export type UpdateOrgProfileInput = z.infer<typeof updateOrgProfileSchema>;

export const inviteOrgStaffSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(120),
  email: z.string().trim().email('Enter a valid email address').toLowerCase(),
  role: orgInviteRoleEnum.default('EVENT_MANAGER'),
  mobileCountryCode: countryCodeSchema.optional(),
  mobileNumber: indianMobileSchema.optional(),
});

export type InviteOrgStaffInput = z.infer<typeof inviteOrgStaffSchema>;

export const updateOrgStaffSchema = z
  .object({
    role: orgStaffRoleEnum.optional(),
    status: orgMemberStatusEnum.optional(),
  })
  .refine((val) => val.role !== undefined || val.status !== undefined, {
    message: 'Provide at least role or status to update',
  });

export type UpdateOrgStaffInput = z.infer<typeof updateOrgStaffSchema>;

export const orgStaffQuerySchema = paginationQuerySchema.extend({
  role: orgStaffRoleEnum.optional(),
  status: orgMemberStatusEnum.optional(),
});

export type OrgStaffQuery = z.infer<typeof orgStaffQuerySchema>;

export const createOrgEventSchema = z.object({
  title: z.string().trim().min(3, 'Event title must be at least 3 characters').max(180),
  coupleNames: z.string().trim().min(3, 'Couple names must be at least 3 characters').max(180),
  brideName: z.string().trim().max(100).optional(),
  groomName: z.string().trim().max(100).optional(),
  weddingDate: z.coerce.date(),
  venueName: z.string().trim().max(200).optional(),
  venueCity: z.string().trim().max(100).optional(),
  coverImageUrl: z.string().trim().url('Enter a valid image URL').optional().or(z.literal('').transform(() => undefined)),
  storyText: z.string().trim().max(4000).optional(),
  status: z.enum(['DRAFT', 'PUBLISHED']).default('DRAFT'),
  matchmakingEnabled: z.boolean().default(true),
  giftsEnabled: z.boolean().default(true),
});

export type CreateOrgEventInput = z.infer<typeof createOrgEventSchema>;

export const updateOrgEventSchema = z.object({
  title: z.string().trim().min(3).max(180).optional(),
  coupleNames: z.string().trim().min(3).max(180).optional(),
  brideName: z.string().trim().max(100).nullable().optional(),
  groomName: z.string().trim().max(100).nullable().optional(),
  weddingDate: z.coerce.date().optional(),
  venueName: z.string().trim().max(200).nullable().optional(),
  venueCity: z.string().trim().max(100).nullable().optional(),
  coverImageUrl: z.string().trim().url().nullable().optional(),
  storyText: z.string().trim().max(4000).nullable().optional(),
  matchmakingEnabled: z.boolean().optional(),
  giftsEnabled: z.boolean().optional(),
});

export type UpdateOrgEventInput = z.infer<typeof updateOrgEventSchema>;

export const orgEventsQuerySchema = paginationQuerySchema.extend({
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

export type OrgEventsQuery = z.infer<typeof orgEventsQuerySchema>;

export const assignEventManagerSchema = z.object({
  userId: uuidSchema,
});

export type AssignEventManagerInput = z.infer<typeof assignEventManagerSchema>;
