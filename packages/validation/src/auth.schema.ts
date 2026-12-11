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

export const newPasswordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password must be at most 128 characters')
  .refine((value) => /[A-Za-z]/.test(value) && /\d/.test(value), {
    message: 'Password must include at least one letter and one number',
  });

export const setPasswordFormSchema = z
  .object({
    password: newPasswordSchema,
    confirmPassword: z.string(),
  })
  .refine((value) => value.password === value.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export type SetPasswordFormInput = z.infer<typeof setPasswordFormSchema>;

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Enter a valid email address').toLowerCase(),
});

export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
