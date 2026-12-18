'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { App } from 'antd';
import { ArrowLeft, Camera, HeartHandshake, Lock, ShieldCheck, X } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import type { GuestSide } from '@wedora/shared-types';
import {
  ageFromDateOfBirth,
  upsertGuestProfileSchema,
  type UpsertGuestProfileInput,
} from '@wedora/validation';
import { GuestShell } from '@/components/guest/guest-shell';
import { GuestOtpCard } from '@/components/guest/guest-otp-card';
import { ErrorState, LoadingState } from '@/components/ui/state-feedback';
import { WedoraButton } from '@/components/ui/wedora-button';
import { WedoraCard } from '@/components/ui/wedora-card';
import { useCurrentPrincipal } from '@/hooks/use-auth';
import { useMyEventProfile, useSaveEventProfile, useUploadConnectPhoto } from '@/hooks/use-connect';
import { prepareProfilePhoto } from '@/lib/photo-upload';
import { ProtectedPhoto } from '@/components/connect/protected-photo';
import { ApiClientError } from '@/services/api-client';

const INTEREST_SUGGESTIONS = [
  'Travel',
  'Sangeet Dance',
  'Coffee',
  'Fine Dining',
  'Photography',
  'Cricket',
  'Live Music',
  'Fitness',
  'Books',
  'Cinema',
];

const SIDE_CHOICES: Array<{ value: GuestSide; label: string }> = [
  { value: 'BRIDE', label: "Bride's Side" },
  { value: 'GROOM', label: "Groom's Side" },
  { value: 'BOTH', label: 'Both Families' },
  { value: 'FRIENDS', label: 'Friends' },
];

/** Latest date of birth allowed: exactly 18 years ago today (YYYY-MM-DD, local time). */
function eighteenYearsAgo(): string {
  const d = new Date();
  d.setFullYear(d.getFullYear() - 18);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export default function GuestEventMatchProfilePage() {
  const latestAllowedDob = eighteenYearsAgo();
  const params = useParams<{ eventId: string }>();
  const eventId = params.eventId;
  const { message } = App.useApp();

  const { data: principal, isLoading: authLoading } = useCurrentPrincipal();
  const {
    data: profileState,
    isLoading,
    isError,
    error,
    refetch,
  } = useMyEventProfile(eventId, Boolean(principal));

  const saveMutation = useSaveEventProfile(eventId);

  const form = useForm<UpsertGuestProfileInput>({
    resolver: zodResolver(upsertGuestProfileSchema),
    defaultValues: {
      displayName: '',
      dateOfBirth: '',
      gender: 'PREFER_NOT_TO_SAY',
      lookingFor: 'EVERYONE',
      bio: '',
      city: '',
      occupation: '',
      interests: [],
      photos: [],
      preferredMinAge: 21,
      preferredMaxAge: 40,
      preferredSides: [],
      showInDiscovery: true,
      showAge: true,
    },
  });

  useEffect(() => {
    if (profileState?.profile) {
      const p = profileState.profile;
      form.reset({
        displayName: p.displayName,
        dateOfBirth: p.dateOfBirth ?? '',
        gender: p.gender,
        lookingFor: p.lookingFor,
        bio: p.bio ?? '',
        city: p.city ?? '',
        occupation: p.occupation ?? '',
        interests: p.interests,
        photos: p.photos,
        preferredMinAge: p.preferredMinAge,
        preferredMaxAge: p.preferredMaxAge,
        preferredSides: p.preferredSides,
        showInDiscovery: p.showInDiscovery,
        showAge: p.showAge,
      });
    } else if (principal?.fullName && !form.getValues('displayName')) {
      form.setValue('displayName', principal.fullName);
    }
  }, [profileState, principal, form]);

  const interests = form.watch('interests');
  const photos = form.watch('photos');
  const dateOfBirth = form.watch('dateOfBirth');
  const dobAge = dateOfBirth ? ageFromDateOfBirth(dateOfBirth) : null;
  const uploadMutation = useUploadConnectPhoto(eventId);
  const preferredSides = form.watch('preferredSides');

  const toggleInterest = (tag: string) => {
    const exists = interests.includes(tag);
    if (exists) {
      form.setValue(
        'interests',
        interests.filter((i) => i !== tag),
      );
    } else if (interests.length < 12) {
      form.setValue('interests', [...interests, tag]);
    }
  };

  const toggleSide = (side: GuestSide) => {
    if (preferredSides.includes(side)) {
      form.setValue(
        'preferredSides',
        preferredSides.filter((s) => s !== side),
      );
    } else {
      form.setValue('preferredSides', [...preferredSides, side]);
    }
  };

  const handleAddPhoto = async (file: File) => {
    if (photos.length >= 6) {
      message.warning('You can add up to 6 photos');
      return;
    }
    try {
      const prepared = await prepareProfilePhoto(file);
      const result = await uploadMutation.mutateAsync({ ...prepared, makePrimary: false });
      form.setValue('photos', [...form.getValues('photos'), result.ref], { shouldDirty: true });
    } catch (err) {
      message.error(
        err instanceof ApiClientError || err instanceof Error ? err.message : 'Unable to upload photo',
      );
    }
  };

  const onSubmit = async (values: UpsertGuestProfileInput) => {
    try {
      await saveMutation.mutateAsync({
        ...values,
        bio: values.bio?.trim() || null,
        city: values.city?.trim() || null,
        occupation: values.occupation?.trim() || null,
      });
      message.success('Wedora Connect profile saved for this wedding');
    } catch (err) {
      message.error(err instanceof ApiClientError ? err.message : 'Unable to save profile');
    }
  };

  const eligible =
    profileState?.matchmakingEnabled &&
    profileState.matchmakingOptIn &&
    profileState.ageVerified18Plus;

  return (
    <GuestShell>
      <div className="space-y-5">
        <Link
          href={`/guest/events/${eventId}`}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Home</span>
        </Link>

        {authLoading ? (
          <LoadingState label="Checking your session..." />
        ) : !principal ? (
          <GuestOtpCard purpose="LOGIN" />
        ) : isLoading ? (
          <LoadingState label="Loading your profile..." />
        ) : isError || !profileState ? (
          <ErrorState
            message={
              error instanceof ApiClientError ? error.message : 'Unable to load event profile'
            }
            onRetry={() => void refetch()}
          />
        ) : !eligible ? (
          <WedoraCard highlighted className="text-center space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-secondary/15 text-secondary">
              <Lock className="h-6 w-6" />
            </div>
            <h1 className="font-serif text-2xl font-semibold text-ink">
              Turn On Wedora Connect First
            </h1>
            <p className="text-sm text-ink-secondary">
              {!profileState.matchmakingEnabled
                ? 'Meeting other guests is turned off for this wedding.'
                : 'Your profile is for meeting other guests (18+). Turn on Wedora Connect on the wedding Home screen to set it up.'}
            </p>
            <Link href={`/guest/events/${eventId}#connect-settings`}>
              <WedoraButton variant="primary">Turn On Wedora Connect</WedoraButton>
            </Link>
          </WedoraCard>
        ) : (
          <WedoraCard className="space-y-5">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-secondary/10 px-3 py-1 text-[11px] font-medium text-secondary">
                <HeartHandshake className="h-3.5 w-3.5" />
                <span>Wedora Connect · 18+ Verified</span>
              </div>
              <h1 className="font-serif text-3xl font-semibold text-ink">
                My Profile
              </h1>
              <p className="text-xs text-ink-secondary flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-gold" />
                <span>Your phone number and email are never shared with other guests.</span>
              </p>
            </div>

            <form noValidate onSubmit={(e) => void form.handleSubmit(onSubmit)(e)} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-ink-secondary">
                    Display Name
                  </label>
                  <Controller
                    name="displayName"
                    control={form.control}
                    render={({ field }) => (
                      <input
                        {...field}
                        className="h-10 w-full rounded-xl border border-border-subtle bg-surface-tinted px-3 text-sm text-ink outline-none focus:border-border-gold"
                      />
                    )}
                  />
                  {form.formState.errors.displayName && (
                    <p className="mt-1 text-xs text-secondary">
                      {form.formState.errors.displayName.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-ink-secondary">
                    Date of Birth
                  </label>
                  <Controller
                    name="dateOfBirth"
                    control={form.control}
                    render={({ field }) => (
                      <input
                        type="date"
                        max={latestAllowedDob}
                        min="1925-01-01"
                        value={field.value ?? ''}
                        onChange={(e) => field.onChange(e.target.value)}
                        onBlur={field.onBlur}
                        className="h-10 w-full rounded-xl border border-border-subtle bg-surface-tinted px-2 text-sm text-ink outline-none focus:border-border-gold"
                      />
                    )}
                  />
                  {form.formState.errors.dateOfBirth ? (
                    <p className="mt-1 text-xs text-secondary">
                      {form.formState.errors.dateOfBirth.message}
                    </p>
                  ) : (
                    dobAge !== null &&
                    dobAge >= 18 && <p className="mt-1 text-xs text-ink-muted">Age {dobAge}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-ink-secondary">
                    I Identify As
                  </label>
                  <Controller
                    name="gender"
                    control={form.control}
                    render={({ field }) => (
                      <select
                        {...field}
                        className="h-10 w-full rounded-xl border border-border-subtle bg-surface-tinted px-3 text-xs text-ink outline-none focus:border-border-gold"
                      >
                        <option value="MAN">Man</option>
                        <option value="WOMAN">Woman</option>
                        <option value="NON_BINARY">Non-Binary</option>
                        <option value="PREFER_NOT_TO_SAY">Prefer Not to Say</option>
                      </select>
                    )}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-ink-secondary">
                    Looking To Meet
                  </label>
                  <Controller
                    name="lookingFor"
                    control={form.control}
                    render={({ field }) => (
                      <select
                        {...field}
                        className="h-10 w-full rounded-xl border border-border-subtle bg-surface-tinted px-3 text-xs text-ink outline-none focus:border-border-gold"
                      >
                        <option value="WOMEN">Women</option>
                        <option value="MEN">Men</option>
                        <option value="EVERYONE">Everyone</option>
                      </select>
                    )}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-ink-secondary">City</label>
                  <Controller
                    name="city"
                    control={form.control}
                    render={({ field }) => (
                      <input
                        {...field}
                        value={field.value ?? ''}
                        placeholder="Mumbai"
                        className="h-10 w-full rounded-xl border border-border-subtle bg-surface-tinted px-3 text-sm text-ink outline-none focus:border-border-gold"
                      />
                    )}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-ink-secondary">
                    Profession
                  </label>
                  <Controller
                    name="occupation"
                    control={form.control}
                    render={({ field }) => (
                      <input
                        {...field}
                        value={field.value ?? ''}
                        placeholder="Architect"
                        className="h-10 w-full rounded-xl border border-border-subtle bg-surface-tinted px-3 text-sm text-ink outline-none focus:border-border-gold"
                      />
                    )}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-ink-secondary">
                  Short Bio
                </label>
                <Controller
                  name="bio"
                  control={form.control}
                  render={({ field }) => (
                    <textarea
                      {...field}
                      value={field.value ?? ''}
                      rows={3}
                      maxLength={500}
                      placeholder="Here for the sangeet, good chai, and dancing till midnight..."
                      className="w-full rounded-xl border border-border-subtle bg-surface-tinted p-3 text-sm text-ink outline-none focus:border-border-gold"
                    />
                  )}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-ink-secondary">
                  Interests ({interests.length}/12)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {INTEREST_SUGGESTIONS.map((tag) => {
                    const active = interests.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleInterest(tag)}
                        className={`rounded-full border px-3 py-1 text-xs font-medium cursor-pointer ${
                          active
                            ? 'border-border-gold bg-primary text-white'
                            : 'border-border-subtle bg-subtle text-ink-secondary'
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-2xl border border-border-subtle bg-subtle p-3.5 space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-gold">
                  Discovery Preferences
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-[11px] text-ink-secondary">
                      Min Age (18+)
                    </label>
                    <Controller
                      name="preferredMinAge"
                      control={form.control}
                      render={({ field }) => (
                        <input
                          type="number"
                          min={18}
                          max={99}
                          value={field.value}
                          onChange={(e) => field.onChange(Number(e.target.value))}
                          className="h-9 w-full rounded-lg border border-border-subtle bg-surface px-3 text-xs text-ink"
                        />
                      )}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-ink-secondary">Max Age</label>
                    <Controller
                      name="preferredMaxAge"
                      control={form.control}
                      render={({ field }) => (
                        <input
                          type="number"
                          min={18}
                          max={99}
                          value={field.value}
                          onChange={(e) => field.onChange(Number(e.target.value))}
                          className="h-9 w-full rounded-lg border border-border-subtle bg-surface px-3 text-xs text-ink"
                        />
                      )}
                    />
                  </div>
                </div>
                {form.formState.errors.preferredMaxAge && (
                  <p className="text-xs text-secondary">
                    {form.formState.errors.preferredMaxAge.message}
                  </p>
                )}

                <div>
                  <p className="mb-1.5 text-[11px] text-ink-secondary">
                    Preferred Wedding Sides (leave unselected or pick Both Families to see everyone)
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {SIDE_CHOICES.map((s) => (
                      <button
                        key={s.value}
                        type="button"
                        onClick={() => toggleSide(s.value)}
                        className={`rounded-lg border px-2.5 py-1.5 text-xs cursor-pointer ${
                          preferredSides.includes(s.value)
                            ? 'border-border-gold bg-surface text-ink font-semibold'
                            : 'border-border-subtle bg-surface-tinted text-ink-secondary'
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-medium text-ink-secondary">
                  Photos ({photos.length}/6) · the first one is your main photo
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {photos.map((photo, idx) => (
                    <div key={`${photo}-${idx}`} className="relative aspect-square">
                      <ProtectedPhoto
                        eventId={eventId}
                        photo={photo}
                        className="h-full w-full border border-border-subtle"
                        rounded="rounded-xl"
                      />
                      {idx === 0 && (
                        <span className="absolute bottom-1 left-1 rounded-full bg-black/55 px-2 py-0.5 text-[10px] font-medium text-white">
                          Main
                        </span>
                      )}
                      <button
                        type="button"
                        aria-label="Remove photo"
                        onClick={() => form.setValue('photos', photos.filter((_, i) => i !== idx))}
                        className="absolute right-1 top-1 inline-flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-white cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                  {photos.length < 6 && (
                    <label
                      className={`flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-border-gold bg-surface-tinted text-xs font-medium text-ink-secondary ${
                        uploadMutation.isPending ? 'opacity-60' : 'cursor-pointer hover:bg-subtle'
                      }`}
                    >
                      <Camera className="h-6 w-6 text-gold" />
                      <span>{uploadMutation.isPending ? 'Uploading...' : 'Add Photo'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        disabled={uploadMutation.isPending}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          if (file) void handleAddPhoto(file);
                        }}
                      />
                    </label>
                  )}
                </div>
                <p className="text-[11px] text-ink-muted">Remember to tap Save after changing photos.</p>
              </div>

              <div className="space-y-2 border-t border-border-subtle pt-3 text-xs">
                <label className="flex items-center justify-between cursor-pointer">
                  <span>Show my profile in discovery for this event</span>
                  <Controller
                    name="showInDiscovery"
                    control={form.control}
                    render={({ field }) => (
                      <input
                        type="checkbox"
                        checked={field.value}
                        onChange={(e) => field.onChange(e.target.checked)}
                        className="h-4 w-4 accent-[var(--brand-primary)]"
                      />
                    )}
                  />
                </label>
                <label className="flex items-center justify-between cursor-pointer">
                  <span>Display my age on discovery cards</span>
                  <Controller
                    name="showAge"
                    control={form.control}
                    render={({ field }) => (
                      <input
                        type="checkbox"
                        checked={field.value}
                        onChange={(e) => field.onChange(e.target.checked)}
                        className="h-4 w-4 accent-[var(--brand-primary)]"
                      />
                    )}
                  />
                </label>
              </div>

              <WedoraButton
                type="submit"
                variant="primary"
                className="w-full h-11"
                disabled={saveMutation.isPending}
              >
                {saveMutation.isPending ? 'Saving Profile...' : 'Save Connect Profile'}
              </WedoraButton>
            </form>
          </WedoraCard>
        )}
      </div>
    </GuestShell>
  );
}
