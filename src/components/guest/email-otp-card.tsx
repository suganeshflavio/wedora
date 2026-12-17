'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, Mail, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  emailOtpRequestSchema,
  emailOtpVerifySchema,
  type EmailOtpRequestInput,
  type EmailOtpVerifyInput,
} from '@wedora/validation';
import { GoogleSignInButton, SignInDivider } from '@/components/auth/google-sign-in-button';
import { WedoraButton } from '@/components/ui/wedora-button';
import { WedoraCard } from '@/components/ui/wedora-card';
import { useRequestEmailOtp, useVerifyEmailOtp } from '@/hooks/use-auth';
import { ApiClientError } from '@/services/api-client';

export interface EmailOtpCardProps {
  purpose?: 'LOGIN' | 'ONBOARDING' | 'VERIFY_PHONE';
  heading?: string;
  subtitle?: string;
  onVerified?: () => void;
}

export function EmailOtpCard({
  purpose = 'LOGIN',
  heading = 'Sign In with Email',
  subtitle = 'Enter your email address and we will send you a 6-digit verification code.',
  onVerified,
}: EmailOtpCardProps) {
  const [step, setStep] = useState<'EMAIL' | 'OTP'>('EMAIL');
  const [maskedEmail, setMaskedEmail] = useState('');
  const [devOtp, setDevOtp] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);

  const requestMutation = useRequestEmailOtp();
  const verifyMutation = useVerifyEmailOtp();

  const emailForm = useForm<EmailOtpRequestInput>({
    resolver: zodResolver(emailOtpRequestSchema),
    mode: 'onTouched',
    defaultValues: { email: '', purpose },
  });

  const otpForm = useForm<EmailOtpVerifyInput>({
    resolver: zodResolver(emailOtpVerifySchema),
    defaultValues: { email: '', otp: '', purpose },
  });

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = window.setTimeout(() => {
      setCooldownSeconds((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [cooldownSeconds]);

  const handleRequestOtp = async (values: EmailOtpRequestInput) => {
    const res = await requestMutation.mutateAsync(values);
    setMaskedEmail(res.maskedEmail);
    setDevOtp(res.devOtp ?? null);
    setSentTo(values.email);
    otpForm.reset({ email: values.email, otp: '', purpose });
    setCooldownSeconds(30);
    setStep('OTP');
  };

  const handleResend = async () => {
    if (!sentTo || cooldownSeconds > 0) return;
    const res = await requestMutation.mutateAsync({ email: sentTo, purpose });
    setDevOtp(res.devOtp ?? null);
    setCooldownSeconds(30);
  };

  const handleVerifyOtp = async (values: EmailOtpVerifyInput) => {
    await verifyMutation.mutateAsync(values);
    onVerified?.();
  };

  const errorText = (error: unknown, fallback: string) =>
    error instanceof ApiClientError ? error.message : fallback;

  return (
    <WedoraCard highlighted className="space-y-5">
      <div className="space-y-1.5">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-border-gold/40 bg-subtle px-3 py-1 text-[11px] font-medium text-gold">
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>Passwordless Email OTP</span>
        </div>
        <h2 className="font-serif text-2xl font-semibold text-ink">{heading}</h2>
        <p className="text-sm text-ink-secondary">{subtitle}</p>
      </div>

      {step === 'EMAIL' ? (
        <motion.form
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          onSubmit={(e) => void emailForm.handleSubmit(handleRequestOtp)(e)}
          className="space-y-4"
          noValidate
        >
          <GoogleSignInButton />
          <SignInDivider />

          <div>
            <label htmlFor="otp-email" className="mb-1.5 block text-xs font-medium text-ink-secondary">
              Email Address
            </label>
            <Controller
              name="email"
              control={emailForm.control}
              render={({ field }) => (
                <input
                  {...field}
                  id="otp-email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  maxLength={254}
                  placeholder="name@gmail.com"
                  aria-invalid={Boolean(emailForm.formState.errors.email)}
                  className="h-11 w-full rounded-xl border border-border-subtle bg-surface-tinted px-3.5 text-sm text-ink outline-none focus:border-border-gold aria-[invalid=true]:border-secondary"
                />
              )}
            />
            {emailForm.formState.errors.email && (
              <p className="mt-1 text-xs text-secondary">{emailForm.formState.errors.email.message}</p>
            )}
          </div>

          {requestMutation.isError && (
            <p className="rounded-xl border border-secondary/30 bg-secondary/10 px-3 py-2 text-xs text-secondary">
              {errorText(requestMutation.error, 'Unable to send the code')}
            </p>
          )}

          <WedoraButton
            type="submit"
            variant="primary"
            className="w-full h-11"
            disabled={requestMutation.isPending}
          >
            <Mail className="h-4 w-4" />
            <span>{requestMutation.isPending ? 'Sending code...' : 'Send Verification Code'}</span>
          </WedoraButton>
        </motion.form>
      ) : (
        <motion.form
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          onSubmit={(e) => void otpForm.handleSubmit(handleVerifyOtp)(e)}
          className="space-y-4"
        >
          <div className="rounded-xl border border-border-subtle bg-subtle px-3.5 py-2.5 text-xs text-ink-secondary">
            Code sent to <span className="font-semibold text-ink">{maskedEmail}</span>. Check your
            inbox (and spam folder).{' '}
            <button
              type="button"
              onClick={() => {
                verifyMutation.reset();
                setStep('EMAIL');
              }}
              className="font-medium text-primary underline cursor-pointer"
            >
              Change email
            </button>
          </div>

          {devOtp && (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-border-gold/60 bg-subtle px-3.5 py-2 text-xs">
              <span className="text-ink-secondary">
                Dev Mode OTP:{' '}
                <strong className="font-mono text-sm tracking-widest text-gold">{devOtp}</strong>
              </span>
              <button
                type="button"
                onClick={() => otpForm.setValue('otp', devOtp, { shouldValidate: true })}
                className="rounded-lg border border-border-gold px-2.5 py-1 text-[11px] font-semibold text-ink hover:bg-surface cursor-pointer"
              >
                Auto-fill
              </button>
            </div>
          )}

          <div>
            <label htmlFor="otp-code" className="mb-1.5 block text-xs font-medium text-ink-secondary">
              6-Digit Verification Code
            </label>
            <Controller
              name="otp"
              control={otpForm.control}
              render={({ field }) => (
                <input
                  {...field}
                  id="otp-code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  placeholder="••••••"
                  onChange={(e) => field.onChange(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className="h-12 w-full rounded-xl border border-border-subtle bg-surface-tinted px-4 text-center font-mono text-xl tracking-[0.45em] text-ink outline-none focus:border-border-gold"
                />
              )}
            />
            {otpForm.formState.errors.otp && (
              <p className="mt-1 text-xs text-secondary">{otpForm.formState.errors.otp.message}</p>
            )}
          </div>

          {verifyMutation.isError && (
            <p className="rounded-xl border border-secondary/30 bg-secondary/10 px-3 py-2 text-xs text-secondary">
              {errorText(verifyMutation.error, 'Verification failed')}
            </p>
          )}

          <WedoraButton
            type="submit"
            variant="gold"
            className="w-full h-11"
            disabled={verifyMutation.isPending}
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>{verifyMutation.isPending ? 'Verifying...' : 'Verify & Continue'}</span>
            <ArrowRight className="h-4 w-4" />
          </WedoraButton>

          <div className="text-center text-xs text-ink-muted">
            {cooldownSeconds > 0 ? (
              <span>Resend available in {cooldownSeconds}s</span>
            ) : (
              <button
                type="button"
                onClick={() => void handleResend()}
                disabled={requestMutation.isPending}
                className="font-medium text-primary hover:underline cursor-pointer"
              >
                Resend code
              </button>
            )}
          </div>
        </motion.form>
      )}
    </WedoraCard>
  );
}
