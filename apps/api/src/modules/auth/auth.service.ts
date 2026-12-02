import bcrypt from 'bcryptjs';
import type {
  AuthenticatedPrincipal,
  AuthLoginResult,
  OtpRequestResponse,
  OtpVerifyResponse,
} from '@wedora/shared-types';
import type {
  OtpRequestInput,
  OtpVerifyInput,
  PasswordLoginInput,
} from '@wedora/validation';
import { env } from '../../config/env';
import type { AppPrismaClient } from '../../config/prisma';
import {
  defaultOtpSender,
  generateNumericOtp,
  hashOtp,
  maskMobileNumber,
  verifyOtpHash,
  type OtpSender,
} from '../../services/otp.service';
import { AppError } from '../../utils/app-error';
import { signAccessToken } from '../../utils/jwt';

const OTP_COOLDOWN_MS = 30_000;

export class AuthService {
  constructor(
    private readonly db: AppPrismaClient,
    private readonly otpSender: OtpSender = defaultOtpSender,
  ) {}

  async loginWithPassword(input: PasswordLoginInput): Promise<AuthLoginResult> {
    const user = await this.db.user.findFirst({
      where: {
        email: input.email.toLowerCase(),
        deletedAt: null,
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        passwordHash: true,
        globalRole: true,
        isActive: true,
      },
    });

    if (!user || !user.passwordHash) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
    }

    if (!user.isActive) {
      throw new AppError(403, 'ACCOUNT_DISABLED', 'Your account has been disabled');
    }

    const matches = await bcrypt.compare(input.password, user.passwordHash);
    if (!matches) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
    }

    await this.db.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const accessToken = signAccessToken({
      userId: user.id,
      globalRole: user.globalRole,
    });

    return {
      accessToken,
      user: {
        userId: user.id,
        globalRole: user.globalRole,
        fullName: user.fullName,
        email: user.email,
      },
    };
  }

  async getPrincipalProfile(userId: string): Promise<AuthenticatedPrincipal> {
    const user = await this.db.user.findFirst({
      where: {
        id: userId,
        deletedAt: null,
        isActive: true,
      },
      select: {
        id: true,
        globalRole: true,
        fullName: true,
        email: true,
        mobileCountryCode: true,
        mobileNumber: true,
        organisationMembers: {
          where: {
            status: 'ACTIVE',
            deletedAt: null,
            organisation: { deletedAt: null },
          },
          select: {
            role: true,
            organisation: {
              select: {
                id: true,
                name: true,
                slug: true,
              },
            },
          },
        },
        eventMemberships: {
          where: {
            event: { deletedAt: null },
          },
          select: {
            role: true,
            event: {
              select: {
                id: true,
                organisationId: true,
                title: true,
              },
            },
          },
        },
        eventGuestEntries: {
          where: {
            status: 'ACTIVE',
            deletedAt: null,
            event: { deletedAt: null },
          },
          select: {
            role: true,
            event: {
              select: {
                id: true,
                organisationId: true,
                title: true,
              },
            },
          },
        },
      },
    });

    if (!user) {
      throw new AppError(401, 'UNAUTHORIZED', 'User session is no longer valid');
    }

    const mobileE164 = user.mobileNumber
      ? `${user.mobileCountryCode}${user.mobileNumber}`
      : null;

    const events = [
      ...user.eventMemberships.map((em) => ({
        eventId: em.event.id,
        organisationId: em.event.organisationId,
        eventTitle: em.event.title,
        role: em.role,
      })),
      ...user.eventGuestEntries.map((eg) => ({
        eventId: eg.event.id,
        organisationId: eg.event.organisationId,
        eventTitle: eg.event.title,
        role: eg.role,
      })),
    ];

    return {
      userId: user.id,
      globalRole: user.globalRole,
      fullName: user.fullName,
      email: user.email,
      mobileE164,
      organisations: user.organisationMembers.map((member) => ({
        organisationId: member.organisation.id,
        organisationName: member.organisation.name,
        organisationSlug: member.organisation.slug,
        role: member.role,
      })),
      events,
    };
  }

  async requestMobileOtp(
    input: OtpRequestInput,
    ipAddress?: string,
  ): Promise<OtpRequestResponse> {
    const mobileE164 = `${input.mobileCountryCode}${input.mobileNumber}`;
    const cooldownCutoff = new Date(Date.now() - OTP_COOLDOWN_MS);

    const recentChallenge = await this.db.otpChallenge.findFirst({
      where: {
        mobileE164,
        purpose: input.purpose,
        verifiedAt: null,
        createdAt: { gte: cooldownCutoff },
      },
      orderBy: { createdAt: 'desc' },
      select: { id: true },
    });

    if (recentChallenge) {
      throw new AppError(
        429,
        'OTP_RATE_LIMITED',
        'Please wait 30 seconds before requesting another OTP',
      );
    }

    const otp = generateNumericOtp();
    const otpHash = hashOtp(mobileE164, input.purpose, otp);
    const expiresAt = new Date(Date.now() + env.OTP_TTL_SECONDS * 1000);

    const challenge = await this.db.otpChallenge.create({
      data: {
        mobileE164,
        purpose: input.purpose,
        otpHash,
        attempts: 0,
        maxAttempts: 5,
        ipAddress: ipAddress ?? null,
        expiresAt,
      },
      select: { id: true },
    });

    await this.otpSender({
      mobileE164,
      otp,
      purpose: input.purpose,
      expiresInSeconds: env.OTP_TTL_SECONDS,
    });

    const includeDevOtp =
      env.NODE_ENV === 'development' && env.OTP_PROVIDER === 'CONSOLE';

    return {
      challengeId: challenge.id,
      maskedMobile: maskMobileNumber(input.mobileCountryCode, input.mobileNumber),
      expiresInSeconds: env.OTP_TTL_SECONDS,
      ...(includeDevOtp ? { devOtp: otp } : {}),
    };
  }

  async verifyMobileOtp(input: OtpVerifyInput): Promise<OtpVerifyResponse> {
    const mobileE164 = `${input.mobileCountryCode}${input.mobileNumber}`;

    const challenge = await this.db.otpChallenge.findFirst({
      where: {
        mobileE164,
        purpose: input.purpose,
        verifiedAt: null,
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!challenge) {
      throw new AppError(401, 'INVALID_OTP', 'Invalid or already consumed OTP challenge');
    }

    if (challenge.expiresAt.getTime() <= Date.now()) {
      throw new AppError(401, 'OTP_EXPIRED', 'OTP has expired; request a new code');
    }

    if (challenge.attempts >= challenge.maxAttempts) {
      throw new AppError(
        429,
        'OTP_MAX_ATTEMPTS_EXCEEDED',
        'Too many invalid OTP attempts; request a new code',
      );
    }

    const isMatch = verifyOtpHash(mobileE164, input.purpose, input.otp, challenge.otpHash);
    if (!isMatch) {
      await this.db.otpChallenge.update({
        where: { id: challenge.id },
        data: { attempts: challenge.attempts + 1 },
      });
      throw new AppError(401, 'INVALID_OTP', 'Incorrect verification code');
    }

    const { user, isNewUser } = await this.db.$transaction(async (tx) => {
      await tx.otpChallenge.update({
        where: { id: challenge.id },
        data: { verifiedAt: new Date() },
      });

      const existingUser = await tx.user.findFirst({
        where: {
          mobileNumber: input.mobileNumber,
          deletedAt: null,
        },
        select: {
          id: true,
          fullName: true,
          globalRole: true,
          isActive: true,
          mobileCountryCode: true,
          mobileNumber: true,
        },
      });

      if (existingUser) {
        if (!existingUser.isActive) {
          throw new AppError(403, 'ACCOUNT_DISABLED', 'Your account has been disabled');
        }

        const updated = await tx.user.update({
          where: { id: existingUser.id },
          data: { lastLoginAt: new Date() },
          select: {
            id: true,
            fullName: true,
            globalRole: true,
            mobileCountryCode: true,
            mobileNumber: true,
          },
        });

        return { user: updated, isNewUser: false };
      }

      const created = await tx.user.create({
        data: {
          mobileCountryCode: input.mobileCountryCode,
          mobileNumber: input.mobileNumber,
          globalRole: 'USER',
          isActive: true,
          lastLoginAt: new Date(),
        },
        select: {
          id: true,
          fullName: true,
          globalRole: true,
          mobileCountryCode: true,
          mobileNumber: true,
        },
      });

      return { user: created, isNewUser: true };
    });

    const accessToken = signAccessToken({
      userId: user.id,
      globalRole: user.globalRole,
    });

    return {
      accessToken,
      isNewUser,
      user: {
        userId: user.id,
        globalRole: user.globalRole,
        fullName: user.fullName,
        mobileE164: `${user.mobileCountryCode}${user.mobileNumber ?? input.mobileNumber}`,
      },
    };
  }
}
