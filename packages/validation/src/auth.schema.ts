import { z } from 'zod';
import { countryCodeSchema, indianMobileSchema } from './common.schema';

export const otpRequestSchema = z.object({
  mobileCountryCode: countryCodeSchema,
  mobileNumber: indianMobileSchema,
  purpose: z.enum(['LOGIN', 'ONBOARDING', 'VERIFY_PHONE']).default('LOGIN'),
});

export type OtpRequestInput = z.infer<typeof otpRequestSchema>;

export const otpVerifySchema = z.object({
  mobileCountryCode: countryCodeSchema,
  mobileNumber: indianMobileSchema,
  otp: z.string().trim().regex(/^\d{6}$/, 'OTP must be a 6-digit code'),
  purpose: z.enum(['LOGIN', 'ONBOARDING', 'VERIFY_PHONE']).default('LOGIN'),
});

export type OtpVerifyInput = z.infer<typeof otpVerifySchema>;

export const passwordLoginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address').toLowerCase(),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
});

export type PasswordLoginInput = z.infer<typeof passwordLoginSchema>;
