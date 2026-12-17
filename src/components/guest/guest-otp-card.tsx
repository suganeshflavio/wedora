'use client';

import { webEnv } from '@/lib/env';
import { EmailOtpCard, type EmailOtpCardProps } from './email-otp-card';
import { MobileOtpCard } from './mobile-otp-card';

/**
 * Guest sign-in card. Email OTP for now; the SMS (mobile) OTP card is kept and comes back
 * when NEXT_PUBLIC_SMS_OTP_ENABLED=true (with SMS_OTP_ENABLED=true on the API).
 */
export function GuestOtpCard(props: EmailOtpCardProps) {
  return webEnv.smsOtpEnabled ? <MobileOtpCard {...props} /> : <EmailOtpCard {...props} />;
}
