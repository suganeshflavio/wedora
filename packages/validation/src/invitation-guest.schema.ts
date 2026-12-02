import { z } from 'zod';
import { paginationQuerySchema } from './common.schema';

export const rsvpStatusEnum = z.enum(['INVITED', 'JOINED', 'DECLINED']);
export const guestSideEnum = z.enum(['BRIDE', 'GROOM', 'BOTH', 'FRIENDS']);

export const invitationTokenParamSchema = z.object({
  token: z
    .string()
    .trim()
    .min(16, 'Invalid invitation token')
    .max(96, 'Invalid invitation token')
    .regex(/^[A-Za-z0-9_-]+$/, 'Invalid invitation token format'),
});

export const createEventInvitationSchema = z.object({
  label: z
    .string()
    .trim()
    .min(2, 'Invitation label must be at least 2 characters')
    .max(120),
  maxUses: z.number().int().min(1).max(50000).nullable().optional(),
  expiresAt: z.coerce.date().nullable().optional(),
});

export type CreateEventInvitationInput = z.infer<typeof createEventInvitationSchema>;

export const listEventInvitationsQuerySchema = paginationQuerySchema.extend({
  isActive: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
});

export type ListEventInvitationsQuery = z.infer<typeof listEventInvitationsQuerySchema>;

export const joinEventViaInvitationSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Enter your full name').max(120),
    rsvpStatus: z.enum(['JOINED', 'DECLINED']).default('JOINED'),
    guestSide: guestSideEnum.default('BOTH'),
    matchmakingOptIn: z.boolean().default(false),
    ageVerified18Plus: z.boolean().default(false),
    dpdpConsentAccepted: z.literal(true, {
      errorMap: () => ({ message: 'You must accept the privacy notice to register' }),
    }),
  })
  .superRefine((val, ctx) => {
    if (val.matchmakingOptIn && !val.ageVerified18Plus) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['ageVerified18Plus'],
        message: 'You must confirm you are aged 18 or above to opt into matchmaking',
      });
    }
  });

export type JoinEventViaInvitationInput = z.infer<typeof joinEventViaInvitationSchema>;

export const updateGuestEventMembershipSchema = z
  .object({
    rsvpStatus: z.enum(['JOINED', 'DECLINED']).optional(),
    guestSide: guestSideEnum.optional(),
    matchmakingOptIn: z.boolean().optional(),
    ageVerified18Plus: z.boolean().optional(),
  })
  .superRefine((val, ctx) => {
    if (val.matchmakingOptIn === true && val.ageVerified18Plus === false) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['ageVerified18Plus'],
        message: 'Matchmaking opt-in requires confirming you are 18 or older',
      });
    }
  });

export type UpdateGuestEventMembershipInput = z.infer<
  typeof updateGuestEventMembershipSchema
>;
