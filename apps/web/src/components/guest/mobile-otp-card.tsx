'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, Phone, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  otpRequestSchema,
  otpVerifySchema,
  type OtpRequestInput,
  type OtpVerifyInput,
} from '@wedora/validation';
import { WedoraButton } from '@/components/ui/wedora-button';
import { WedoraCard } from '@/components/ui/wedora-card';
import { useRequestMobileOtp, useVerifyMobileOtp } from '@/hooks/use-auth';
import { ApiClientError } from '@/services/api-client';

interface MobileOtpCardProps {
  purpose?: 'LOGIN' | 'ONBOARDING' | 'VERIFY_PHONE';
  heading?: string;
  subtitle?: string;
  onVerified?: () => void;
}

export function MobileOtpCard({
  purpose = 'LOGIN',
  heading = 'Verify Your Mobile Number',
  subtitle = 'Enter your 10-digit Indian mobile number to receive a 6-digit verification code.',
  onVerified,
}: MobileOtpCardProps) {
  const [step, setStep] = useState<'PHONE' | 'OTP'>('PHONE');
  const [maskedMobile, setMaskedMobile] = useState('');
  const [devOtp, setDevOtp] = useState<string | null>(null);
  const [verifiedMobile, setVerifiedMobile] = useState<{
    mobileCountryCode: string;
    mobileNumber: string;
  } | null>(null);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);

  const requestMutation = useRequestMobileOtp();
  const verifyMutation = useVerifyMobileOtp();

  const phoneForm = useForm<OtpRequestInput>({
    resolver: zodResolver(otpRequestSchema),
    defaultValues: {
      mobileCountryCode: '+91',
      mobileNumber: '',
      purpose,
    },
  });

  const otpForm = useForm<OtpVerifyInput>({
    resolver: zodResolver(otpVerifySchema),
    defaultValues: {
      mobileCountryCode: '+91',
      mobileNumber: '',
      otp: '',
      purpose,
    },
  });

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = window.setTimeout(() => {
      setCooldownSeconds((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [cooldownSeconds]);

  const handleRequestOtp = async (values: OtpRequestInput) => {
    const res = await requestMutation.mutateAsync(values);
    setMaskedMobile(res.maskedMobile);
    setDevOtp(res.devOtp ?? null);
    setVerifiedMobile({
      mobileCountryCode: values.mobileCountryCode,
      mobileNumber: values.mobileNumber,
    });
    otpForm.setValue('mobileCountryCode', values.mobileCountryCode);
    otpForm.setValue('mobileNumber', values.mobileNumber);
    otpForm.setValue('purpose', purpose);
    setCooldownSeconds(30);
    setStep('OTP');
  };

  const handleResend = async () => {
    if (!verifiedMobile || cooldownSeconds > 0) return;
    const res = await requestMutation.mutateAsync({
      ...verifiedMobile,
      purpose,
    });
    setDevOtp(res.devOtp ?? null);
    setCooldownSeconds(30);
  };

  const handleVerifyOtp = async (values: OtpVerifyInput) => {
    await verifyMutation.mutateAsync(values);
    onVerified?.();
  };

  return (
    <WedoraCard highlighted className="space-y-5">
      <div className="space-y-1.5">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-border-gold/40 bg-subtle px-3 py-1 text-[11px] font-medium text-gold">
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>Passwordless Mobile OTP</span>
        </div>
        <h2 className="font-serif text-2xl font-semibold text-ink">{heading}</h2>
        <p className="text-sm text-ink-secondary">{subtitle}</p>
      </div>

      {step === 'PHONE' ? (
        <motion.form
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          onSubmit={(e) => void phoneForm.handleSubmit(handleRequestOtp)(e)}
          className="space-y-4"
        >
          <div>
            <label className="mb-1.5 block text-xs font-medium text-ink-secondary">
              Mobile Number
            </label>
            <div className="flex items-center gap-2">
              <span className="inline-flex h-11 items-center rounded-xl border border-border-subtle bg-subtle px-3 text-sm font-medium text-ink">
                +91
              </span>
              <Controller
                name="mobileNumber"
                control={phoneForm.control}
                render={({ field }) => (
                  <input
                    {...field}
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    placeholder="9876543210"
                    className="h-11 w-full rounded-xl border border-border-subtle bg-surface-tinted px-3.5 text-sm text-ink outline-none focus:border-border-gold"
                  />
                )}
              />
            </div>
            {phoneForm.formState.errors.mobileNumber && (
              <p className="mt-1 text-xs text-secondary">
                {phoneForm.formState.errors.mobileNumber.message}
              </p>
            )}
          </div>

          {requestMutation.isError && (
            <p className="rounded-xl border border-secondary/30 bg-secondary/10 px-3 py-2 text-xs text-secondary">
              {requestMutation.error instanceof ApiClientError
                ? requestMutation.error.message
                : 'Unable to send OTP'}
            </p>
          )}

          <WedoraButton
            type="submit"
            variant="primary"
            className="w-full h-11"
            disabled={requestMutation.isPending}
          >
            <Phone className="h-4 w-4" />
            <span>{requestMutation.isPending ? 'Sending OTP...' : 'Send Verification Code'}</span>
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
            Code sent to <span className="font-semibold text-ink">{maskedMobile}</span>.{' '}
            <button
              type="button"
              onClick={() => setStep('PHONE')}
              className="font-medium text-primary underline cursor-pointer"
            >
              Change number
            </button>
          </div>

          {devOtp && (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-border-gold/60 bg-subtle px-3.5 py-2 text-xs">
              <span className="text-ink-secondary">
                Dev Mode OTP:{' '}
                <strong className="font-mono text-sm tracking-widest text-gold">
                  {devOtp}
                </strong>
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
            <label className="mb-1.5 block text-xs font-medium text-ink-secondary">
              6-Digit Verification Code
            </label>
            <Controller
              name="otp"
              control={otpForm.control}
              render={({ field }) => (
                <input
                  {...field}
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  placeholder="••••••"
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
              {verifyMutation.error instanceof ApiClientError
                ? verifyMutation.error.message
                : 'Verification failed'}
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
                Resend OTP
              </button>
            )}
          </div>
        </motion.form>
      )}
    </WedoraCard>
  );
}
