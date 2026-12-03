import { randomBytes } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import { z } from 'zod';

const candidateEnvPaths = [
  path.resolve(process.cwd(), '../../.env'),
  path.resolve(process.cwd(), '.env'),
];

for (const candidatePath of candidateEnvPaths) {
  if (fs.existsSync(candidatePath)) {
    dotenv.config({ path: candidatePath, override: false });
  }
}

const isProduction = process.env.NODE_ENV === 'production';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  CORS_ORIGIN: z.string().default('http://localhost:3000'),
  WEB_BASE_URL: z.string().url().default('http://localhost:3000'),
  DATABASE_URL: z.string().min(1).optional(),
  REDIS_URL: z.string().min(1).optional(),
  JWT_ACCESS_SECRET: isProduction
    ? z.string().min(32, 'JWT_ACCESS_SECRET must be at least 32 characters in production')
    : z.string().min(16).optional(),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_SECRET: isProduction
    ? z.string().min(32, 'JWT_REFRESH_SECRET must be at least 32 characters in production')
    : z.string().min(16).optional(),
  JWT_REFRESH_EXPIRES_DAYS: z.coerce.number().int().min(1).max(90).default(30),
  OTP_PROVIDER: z.enum(['CONSOLE', 'MSG91']).default('CONSOLE'),
  OTP_TTL_SECONDS: z.coerce.number().int().min(60).max(900).default(300),
  OTP_HASH_SECRET: isProduction
    ? z.string().min(32, 'OTP_HASH_SECRET must be at least 32 characters in production')
    : z.string().min(16).optional(),
  MSG91_AUTH_KEY: z.string().optional(),
  MSG91_TEMPLATE_ID: z.string().optional(),
  BREVO_API_KEY: z.string().optional(),
  BREVO_SENDER_EMAIL: z.string().email().optional(),
  BREVO_SENDER_NAME: z.string().default('Wedora'),
  EMAIL_NOTIFICATIONS_ENABLED: z
    .enum(['true', 'false'])
    .default('true')
    .transform((value) => value === 'true'),
  PAYMENT_GATEWAY_PROVIDER: z.enum(['RAZORPAY', 'CASHFREE']).default('RAZORPAY'),
  PAYMENT_GATEWAY_MODE: z.enum(['SANDBOX', 'LIVE_API']).default('SANDBOX'),
  RAZORPAY_KEY_ID: z.string().optional(),
  RAZORPAY_KEY_SECRET: z.string().optional(),
  RAZORPAY_WEBHOOK_SECRET: z.string().optional(),
  CASHFREE_APP_ID: z.string().optional(),
  CASHFREE_SECRET_KEY: z.string().optional(),
  CASHFREE_WEBHOOK_SECRET: z.string().optional(),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const runtimeJwtAccessSecret =
  parsed.data.JWT_ACCESS_SECRET ?? randomBytes(32).toString('hex');
const runtimeJwtRefreshSecret =
  parsed.data.JWT_REFRESH_SECRET ?? randomBytes(32).toString('hex');
const runtimeOtpHashSecret =
  parsed.data.OTP_HASH_SECRET ?? randomBytes(32).toString('hex');

const nonEmptyOr = (value: string | undefined, fallback: string): string => {
  const trimmed = value?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : fallback;
};

const razorpayKeyId = nonEmptyOr(
  parsed.data.RAZORPAY_KEY_ID,
  isProduction ? '' : 'rzp_test_wedora_sandbox',
);
const razorpayKeySecret = nonEmptyOr(
  parsed.data.RAZORPAY_KEY_SECRET,
  isProduction ? '' : 'rzp_test_secret_wedora_sandbox_key',
);
const razorpayWebhookSecret = nonEmptyOr(
  parsed.data.RAZORPAY_WEBHOOK_SECRET,
  isProduction ? '' : 'whsec_wedora_sandbox_razorpay',
);
const cashfreeAppId = nonEmptyOr(
  parsed.data.CASHFREE_APP_ID,
  isProduction ? '' : 'cf_test_wedora_sandbox',
);
const cashfreeSecretKey = nonEmptyOr(
  parsed.data.CASHFREE_SECRET_KEY,
  isProduction ? '' : 'cf_test_secret_wedora_sandbox_key',
);
const cashfreeWebhookSecret = nonEmptyOr(
  parsed.data.CASHFREE_WEBHOOK_SECRET,
  isProduction ? '' : 'whsec_wedora_sandbox_cashfree',
);

export const env = {
  ...parsed.data,
  JWT_ACCESS_SECRET: runtimeJwtAccessSecret,
  JWT_REFRESH_SECRET: runtimeJwtRefreshSecret,
  OTP_HASH_SECRET: runtimeOtpHashSecret,
  RAZORPAY_KEY_ID: razorpayKeyId,
  RAZORPAY_KEY_SECRET: razorpayKeySecret,
  RAZORPAY_WEBHOOK_SECRET: razorpayWebhookSecret,
  CASHFREE_APP_ID: cashfreeAppId,
  CASHFREE_SECRET_KEY: cashfreeSecretKey,
  CASHFREE_WEBHOOK_SECRET: cashfreeWebhookSecret,
  corsOrigins: parsed.data.CORS_ORIGIN.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
};
