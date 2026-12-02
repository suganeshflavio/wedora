import { PrismaClient } from '@prisma/client';
import { env } from './env';

const globalForPrisma = globalThis as unknown as {
  wedoraPrisma?: PrismaClient;
};

export const prisma =
  globalForPrisma.wedoraPrisma ??
  new PrismaClient({
    log: env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });

if (env.NODE_ENV !== 'production') {
  globalForPrisma.wedoraPrisma = prisma;
}

export type AppPrismaClient = Pick<
  PrismaClient,
  | 'user'
  | 'otpChallenge'
  | 'organisation'
  | 'organisationMember'
  | 'subscriptionPlan'
  | 'subscription'
  | 'event'
  | 'eventMember'
  | 'eventInvitation'
  | 'eventGuest'
  | 'guestProfile'
  | 'guestBlock'
  | 'like'
  | 'match'
  | 'conversation'
  | 'message'
  | 'giftGoal'
  | 'contribution'
  | 'payment'
  | 'paymentWebhookEvent'
  | 'paymentLedgerEntry'
  | 'notification'
  | 'userReport'
  | 'auditLog'
  | '$transaction'
>;
