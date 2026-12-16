'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import {
  CalendarHeart,
  CheckCircle2,
  Gift,
  HeartHandshake,
  MapPin,
  Sparkles,
} from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import type { GuestEventMembershipItem, GuestSide } from '@wedora/shared-types';
import {
  joinEventViaInvitationSchema,
  type JoinEventViaInvitationInput,
} from '@wedora/validation';
import { GuestShell } from '@/components/guest/guest-shell';
import { MobileOtpCard } from '@/components/guest/mobile-otp-card';
import { ErrorState, LoadingState } from '@/components/ui/state-feedback';
import { WedoraButton } from '@/components/ui/wedora-button';
import { WedoraCard } from '@/components/ui/wedora-card';
import { useCurrentPrincipal } from '@/hooks/use-auth';
import { useInvitationPreview, useJoinEventViaToken } from '@/hooks/use-invitations';
import { formatDate } from '@/lib/format';
import { ApiClientError } from '@/services/api-client';

const SIDE_OPTIONS: Array<{ value: GuestSide; label: string }> = [
  { value: 'BRIDE', label: "Bride's Side" },
  { value: 'GROOM', label: "Groom's Side" },
  { value: 'BOTH', label: 'Both Families' },
  { value: 'FRIENDS', label: 'Friends' },
];

const INVITATION_TOKEN_FORMAT_REGEX = /^[A-Za-z0-9_-]{16,96}$/;

function safeDecodeToken(raw: string): string {
  try {
    return decodeURIComponent(raw).trim();
  } catch {
    return raw.trim();
  }
}

export default function JoinWeddingInvitationPage() {
  const params = useParams<{ invitationToken: string }>();
  const token = safeDecodeToken(params.invitationToken ?? '');
  const isTokenFormatValid = INVITATION_TOKEN_FORMAT_REGEX.test(token);

  const [joinedMembership, setJoinedMembership] = useState<GuestEventMembershipItem | null>(
    null,
  );

  const {
    data: preview,
    isLoading: previewLoading,
    isError: previewError,
    error: previewErrObj,
    refetch,
  } = useInvitationPreview(token);

  const { data: principal, isLoading: authLoading } = useCurrentPrincipal();
  const joinMutation = useJoinEventViaToken(token);

  const form = useForm<JoinEventViaInvitationInput>({
    resolver: zodResolver(joinEventViaInvitationSchema),
    defaultValues: {
      fullName: '',
      rsvpStatus: 'JOINED',
      guestSide: 'BOTH',
      matchmakingOptIn: false,
      ageVerified18Plus: false,
      dpdpConsentAccepted: true,
    },
  });

  useEffect(() => {
    if (principal?.fullName && !form.getValues('fullName')) {
      form.setValue('fullName', principal.fullName);
    }
  }, [principal, form]);

  const matchmakingOptIn = form.watch('matchmakingOptIn');

  const onSubmitJoin = async (values: JoinEventViaInvitationInput) => {
    const result = await joinMutation.mutateAsync(values);
    setJoinedMembership(result);
  };

  return (
    <GuestShell>
      {!isTokenFormatValid ? (
        <ErrorState
          title="Invalid Invitation Link Format"
          message="This URL does not contain a valid Wedora QR invitation token. Ask the wedding host for a generated /join/<token> link or scan the event QR code."
        />
      ) : previewLoading ? (
        <LoadingState label="Opening your wedding invitation..." />
      ) : previewError || !preview ? (
        <ErrorState
          title="Invitation Unavailable"
          message={
            previewErrObj instanceof ApiClientError
              ? previewErrObj.message
              : 'This wedding invitation link may be expired, revoked, or invalid.'
          }
          onRetry={() => void refetch()}
        />
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-5"
        >
          {/* Luxury Wedding Invitation Card */}
          <WedoraCard highlighted className="relative overflow-hidden text-center space-y-4">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-border-gold/50 bg-subtle px-3 py-1 text-[11px] font-medium uppercase tracking-widest text-gold">
              <Sparkles className="h-3.5 w-3.5" />
              <span>{preview.invitationLabel}</span>
            </div>

            <div className="space-y-1">
              <p className="text-xs uppercase tracking-[0.2em] text-ink-muted">
                {preview.organisationName} presents
              </p>
              <h1 className="font-serif text-4xl font-semibold text-ink">
                {preview.coupleNames}
              </h1>
              <p className="text-sm font-medium text-primary">{preview.eventTitle}</p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-ink-secondary pt-1">
              <span className="inline-flex items-center gap-1.5">
                <CalendarHeart className="h-4 w-4 text-secondary" />
                {formatDate(preview.weddingDate)}
              </span>
              {(preview.venueName || preview.venueCity) && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-gold" />
                  {[preview.venueName, preview.venueCity].filter(Boolean).join(', ')}
                </span>
              )}
            </div>

            {preview.storyText && (
              <p className="border-t border-border-subtle pt-3 text-xs leading-relaxed text-ink-secondary">
                {preview.storyText}
              </p>
            )}

            <div className="flex items-center justify-center gap-2 pt-1">
              {preview.matchmakingEnabled && (
                <span className="inline-flex items-center gap-1 rounded-full bg-secondary/10 px-3 py-1 text-[11px] font-medium text-secondary">
                  <HeartHandshake className="h-3.5 w-3.5" /> Wedora Connect
                </span>
              )}
              {preview.giftsEnabled && (
                <span className="inline-flex items-center gap-1 rounded-full bg-gold/15 px-3 py-1 text-[11px] font-medium text-gold-deep dark:text-gold">
                  <Gift className="h-3.5 w-3.5" /> Wedora Dreams
                </span>
              )}
            </div>
          </WedoraCard>

          {joinedMembership ? (
            <WedoraCard highlighted className="text-center space-y-4">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-7 w-7" />
              </div>
              <div className="space-y-1">
                <h2 className="font-serif text-2xl font-semibold text-ink">
                  You&apos;re Registered for {joinedMembership.coupleNames}!
                </h2>
                <p className="text-sm text-ink-secondary">
                  Your RSVP ({joinedMembership.rsvpStatus}) and event-specific privacy preferences
                  are saved.
                </p>
              </div>
              <div className="flex flex-col gap-2.5 pt-2">
                <Link href={`/guest/events/${joinedMembership.eventId}`}>
                  <WedoraButton variant="primary" className="w-full h-11">
                    Open Wedding Hub
                  </WedoraButton>
                </Link>
                <Link href="/guest/events">
                  <WedoraButton variant="outline" className="w-full h-11">
                    View All My Weddings
                  </WedoraButton>
                </Link>
              </div>
            </WedoraCard>
          ) : authLoading ? (
            <LoadingState label="Checking your session..." />
          ) : !principal ? (
            <MobileOtpCard
              purpose="ONBOARDING"
              heading="Step 1: Verify Mobile Number"
              subtitle="Verify your phone via OTP to unlock your private wedding guest pass."
            />
          ) : (
            <WedoraCard className="space-y-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-widest text-gold">
                  Step 2: Event Registration &amp; Consent
                </p>
                <h2 className="font-serif text-2xl font-semibold text-ink">
                  Complete Your Guest Pass
                </h2>
                <p className="text-xs text-ink-secondary">
                  Signed in as {principal.mobileE164 ?? principal.email}. Preferences below apply
                  only to {preview.coupleNames}&apos;s wedding.
                </p>
              </div>

              <form
                onSubmit={(e) => void form.handleSubmit(onSubmitJoin)(e)}
                className="space-y-4"
              >
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-ink-secondary">
                    Your Full Name
                  </label>
                  <Controller
                    name="fullName"
                    control={form.control}
                    render={({ field }) => (
                      <input
                        {...field}
                        placeholder="e.g. Riya Sharma"
                        className="h-11 w-full rounded-xl border border-border-subtle bg-surface-tinted px-3.5 text-sm text-ink outline-none focus:border-border-gold"
                      />
                    )}
                  />
                  {form.formState.errors.fullName && (
                    <p className="mt-1 text-xs text-secondary">
                      {form.formState.errors.fullName.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-ink-secondary">
                    Which Side Are You Celebrating With?
                  </label>
                  <Controller
                    name="guestSide"
                    control={form.control}
                    render={({ field }) => (
                      <div className="grid grid-cols-2 gap-2">
                        {SIDE_OPTIONS.map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => field.onChange(opt.value)}
                            className={`rounded-xl border px-3 py-2.5 text-xs font-medium transition-all cursor-pointer ${
                              field.value === opt.value
                                ? 'border-border-gold bg-subtle text-ink shadow-sm'
                                : 'border-border-subtle bg-surface-tinted text-ink-secondary'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    )}
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-ink-secondary">
                    RSVP Status
                  </label>
                  <Controller
                    name="rsvpStatus"
                    control={form.control}
                    render={({ field }) => (
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => field.onChange('JOINED')}
                          className={`rounded-xl border px-3 py-2.5 text-xs font-medium cursor-pointer ${
                            field.value === 'JOINED'
                              ? 'border-border-gold bg-primary text-white'
                              : 'border-border-subtle bg-surface-tinted text-ink-secondary'
                          }`}
                        >
                          Attending Wedding
                        </button>
                        <button
                          type="button"
                          onClick={() => field.onChange('DECLINED')}
                          className={`rounded-xl border px-3 py-2.5 text-xs font-medium cursor-pointer ${
                            field.value === 'DECLINED'
                              ? 'border-border-gold bg-secondary text-white'
                              : 'border-border-subtle bg-surface-tinted text-ink-secondary'
                          }`}
                        >
                          Sending Wishes Only
                        </button>
                      </div>
                    )}
                  />
                </div>

                {preview.matchmakingEnabled && (
                  <div className="rounded-2xl border border-border-gold/50 bg-subtle p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-ink">
                          Opt into Wedora Connect (18+)
                        </p>
                        <p className="text-xs text-ink-secondary">
                          Voluntarily meet other single adult guests attending this wedding only.
                        </p>
                      </div>
                      <Controller
                        name="matchmakingOptIn"
                        control={form.control}
                        render={({ field }) => (
                          <input
                            type="checkbox"
                            checked={field.value}
                            onChange={(e) => field.onChange(e.target.checked)}
                            className="mt-1 h-5 w-5 accent-[var(--brand-primary)] cursor-pointer"
                          />
                        )}
                      />
                    </div>

                    {matchmakingOptIn && (
                      <label className="flex items-start gap-2.5 border-t border-border-subtle pt-3 text-xs text-ink cursor-pointer">
                        <Controller
                          name="ageVerified18Plus"
                          control={form.control}
                          render={({ field }) => (
                            <input
                              type="checkbox"
                              checked={field.value}
                              onChange={(e) => field.onChange(e.target.checked)}
                              className="mt-0.5 h-4 w-4 accent-[var(--brand-primary)]"
                            />
                          )}
                        />
                        <span>
                          I confirm I am aged 18 or above and consent to participate in matchmaking
                          solely for this event.
                        </span>
                      </label>
                    )}

                    {form.formState.errors.ageVerified18Plus && (
                      <p className="text-xs text-secondary">
                        {form.formState.errors.ageVerified18Plus.message}
                      </p>
                    )}
                  </div>
                )}

                <label className="flex items-start gap-2.5 text-xs text-ink-secondary cursor-pointer">
                  <Controller
                    name="dpdpConsentAccepted"
                    control={form.control}
                    render={({ field }) => (
                      <input
                        type="checkbox"
                        checked={field.value}
                        onChange={(e) => field.onChange(e.target.checked)}
                        className="mt-0.5 h-4 w-4 accent-[var(--brand-primary)]"
                      />
                    )}
                  />
                  <span>
                    I consent to Wedora processing my wedding registration data per Indian DPDP Act
                    privacy controls. My phone number remains private.
                  </span>
                </label>

                {joinMutation.isError && (
                  <p className="rounded-xl border border-secondary/30 bg-secondary/10 px-3 py-2 text-xs text-secondary">
                    {joinMutation.error instanceof ApiClientError
                      ? joinMutation.error.message
                      : 'Unable to complete registration'}
                  </p>
                )}

                <WedoraButton
                  type="submit"
                  variant="primary"
                  className="w-full h-11"
                  disabled={joinMutation.isPending}
                >
                  {joinMutation.isPending ? 'Registering Guest Pass...' : 'Complete Registration'}
                </WedoraButton>
              </form>
            </WedoraCard>
          )}
        </motion.div>
      )}
    </GuestShell>
  );
}
