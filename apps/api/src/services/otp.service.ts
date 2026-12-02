import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import { env } from '../config/env';

export interface OtpDispatchPayload {
  mobileE164: string;
  otp: string;
  purpose: 'LOGIN' | 'ONBOARDING' | 'VERIFY_PHONE';
  expiresInSeconds: number;
}

export type OtpSender = (payload: OtpDispatchPayload) => Promise<void>;

export function generateNumericOtp(): string {
  return String(randomInt(100_000, 1_000_000));
}

export function hashOtp(mobileE164: string, purpose: string, otp: string): string {
  return createHmac('sha256', env.OTP_HASH_SECRET)
    .update(`${mobileE164}:${purpose}:${otp}`)
    .digest('hex');
}

export function verifyOtpHash(
  mobileE164: string,
  purpose: string,
  candidateOtp: string,
  storedHash: string,
): boolean {
  const candidateHash = hashOtp(mobileE164, purpose, candidateOtp);
  const a = Buffer.from(candidateHash, 'hex');
  const b = Buffer.from(storedHash, 'hex');
  if (a.length !== b.length) {
    return false;
  }
  return timingSafeEqual(a, b);
}

export function maskMobileNumber(countryCode: string, mobileNumber: string): string {
  const tail = mobileNumber.slice(-4);
  return `${countryCode} XXXXXX${tail}`;
}

export const defaultOtpSender: OtpSender = async (payload) => {
  if (env.OTP_PROVIDER === 'MSG91' && env.MSG91_AUTH_KEY && env.MSG91_TEMPLATE_ID) {
    const response = await fetch('https://control.msg91.com/api/v5/otp', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        authkey: env.MSG91_AUTH_KEY,
      },
      body: JSON.stringify({
        template_id: env.MSG91_TEMPLATE_ID,
        mobile: payload.mobileE164.replace(/^\+/, ''),
        otp: payload.otp,
        otp_expiry: Math.ceil(payload.expiresInSeconds / 60),
      }),
    });

    if (!response.ok) {
      throw new Error(`MSG91 OTP dispatch failed with status ${response.status}`);
    }
    return;
  }

  if (env.NODE_ENV === 'development') {
    console.info(
      `[Wedora OTP Dev Dispatch] mobile=${payload.mobileE164} purpose=${payload.purpose} otp=${payload.otp}`,
    );
  }
};
