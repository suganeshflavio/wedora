import { z } from 'zod';
import { paginationQuerySchema, uuidSchema } from './common.schema';
import { guestSideEnum } from './invitation-guest.schema';

export const genderEnum = z.enum(['MAN', 'WOMAN', 'NON_BINARY', 'PREFER_NOT_TO_SAY']);
export const lookingForEnum = z.enum(['MEN', 'WOMEN', 'EVERYONE']);
export const swipeActionEnum = z.enum(['LIKE', 'SKIP']);
export const reportTargetTypeEnum = z.enum(['GUEST_PROFILE', 'CHAT_MESSAGE']);
export const reportReasonEnum = z.enum([
  'HARASSMENT',
  'FAKE_PROFILE',
  'UNDERAGE_SUSPECTED',
  'SPAM',
  'INAPPROPRIATE_CONTENT',
  'OTHER',
]);

export const upsertGuestProfileSchema = z
  .object({
    displayName: z
      .string()
      .trim()
      .min(2, 'Display name must be at least 2 characters')
      .max(80),
    age: z.coerce
      .number()
      .int('Age must be a whole number')
      .min(18, 'You must be at least 18 years old to participate in Wedora Connect')
      .max(99, 'Enter a valid age'),
    gender: genderEnum,
    lookingFor: lookingForEnum,
    bio: z.string().trim().max(500).nullable().optional(),
    city: z.string().trim().max(100).nullable().optional(),
    occupation: z.string().trim().max(120).nullable().optional(),
    interests: z
      .array(z.string().trim().min(1).max(40))
      .max(12, 'Select up to 12 interests')
      .default([]),
    photos: z
      .array(z.string().trim().url('Enter valid photo URLs'))
      .max(6, 'Upload up to 6 photos')
      .default([]),
    preferredMinAge: z.coerce.number().int().min(18).max(99).default(18),
    preferredMaxAge: z.coerce.number().int().min(18).max(99).default(99),
    preferredSides: z.array(guestSideEnum).max(4).default([]),
    showInDiscovery: z.boolean().default(true),
    showAge: z.boolean().default(true),
  })
  .superRefine((val, ctx) => {
    if (val.preferredMinAge > val.preferredMaxAge) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['preferredMaxAge'],
        message: 'Maximum preferred age must be greater than or equal to minimum age',
      });
    }
  });

export type UpsertGuestProfileInput = z.infer<typeof upsertGuestProfileSchema>;

export const discoverQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(30).default(12),
});

export type DiscoverQuery = z.infer<typeof discoverQuerySchema>;

export const swipeActionSchema = z.object({
  targetEventGuestId: uuidSchema,
  action: swipeActionEnum,
});

export type SwipeActionInput = z.infer<typeof swipeActionSchema>;

export const blockGuestSchema = z.object({
  targetEventGuestId: uuidSchema,
  reason: z.string().trim().max(255).optional(),
});

export type BlockGuestInput = z.infer<typeof blockGuestSchema>;

export const reportGuestSchema = z.object({
  targetType: reportTargetTypeEnum,
  targetId: uuidSchema,
  reason: reportReasonEnum,
  details: z.string().trim().max(1000).optional(),
});

export type ReportGuestInput = z.infer<typeof reportGuestSchema>;

export const listMessagesQuerySchema = paginationQuerySchema.extend({
  limit: z.coerce.number().int().min(1).max(100).default(40),
});

export type ListMessagesQuery = z.infer<typeof listMessagesQuerySchema>;

export const sendMessageSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, 'Message cannot be empty')
    .max(2000, 'Message cannot exceed 2000 characters'),
});

export type SendMessageInput = z.infer<typeof sendMessageSchema>;
