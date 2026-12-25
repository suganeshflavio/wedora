'use client';

import { App, Checkbox, DatePicker, Form, Image, Input, InputNumber } from 'antd';
import type { Dayjs } from 'dayjs';
import {
  ArrowLeft,
  BadgeCheck,
  Building2,
  CalendarX,
  Car,
  Check,
  Globe,
  Heart,
  Mail,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  Send,
  Users,
  UtensilsCrossed,
} from 'lucide-react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { VenueDetail } from '@wedora/shared-types';
import { ErrorState, LoadingState } from '@/components/ui/state-feedback';
import { WedoraButton } from '@/components/ui/wedora-button';
import { useCurrentPrincipal } from '@/hooks/use-auth';
import { useHasSession, useSendEnquiry, useShortlist, useToggleShortlist, useVenue } from '@/hooks/use-venues';
import { formatDate } from '@/lib/format';
import {
  AMENITY_LABELS,
  FOOD_TYPE_LABELS,
  directionsUrl,
  formatRupees,
  telHref,
  venueCapacity,
  venuePhotoSrc,
  whatsappHref,
} from '@/lib/venues';
import { ApiClientError } from '@/services/api-client';
import { StarRating, VenueReviews } from '@/components/venues/venue-reviews';

const VenueMap = dynamic(() => import('@/components/venues/venue-map').then((m) => m.VenueMap), {
  ssr: false,
  loading: () => <div className="h-64 animate-pulse rounded-2xl bg-subtle" />,
});

export default function VenueDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { data: venue, isLoading, isError, error, refetch } = useVenue(slug);

  if (isLoading) return <LoadingState label="Loading venue…" />;
  if (isError || !venue) {
    const notFound = error instanceof ApiClientError && error.statusCode === 404;
    return (
      <ErrorState
        title={notFound ? 'Venue not found' : 'Something went wrong'}
        message={notFound ? 'This venue is no longer listed on Wedora.' : 'Could not load this venue.'}
        onRetry={notFound ? undefined : () => void refetch()}
      />
    );
  }
  return <VenueView venue={venue} />;
}

function VenueView({ venue }: { venue: VenueDetail }) {
  const { message } = App.useApp();
  const router = useRouter();
  const signedIn = useHasSession();
  const { data: shortlist } = useShortlist(signedIn);
  const toggle = useToggleShortlist();
  const isShortlisted = (shortlist ?? []).some((v) => v.id === venue.id);
  const photos = venue.photos.map((p) => venuePhotoSrc(p.url) as string);
  const [active, setActive] = useState(0);

  const toggleShortlist = () => {
    if (!signedIn) {
      router.push(`/signin?next=${encodeURIComponent(`/venues/${venue.slug}`)}`);
      return;
    }
    toggle.mutate(
      { venue, shortlisted: !isShortlisted },
      { onSuccess: () => void message.success(isShortlisted ? 'Removed from your shortlist' : 'Added to your shortlist') },
    );
  };

  const hasLocation = venue.latitude !== null && venue.longitude !== null;
  const contactText = `Hi, I found ${venue.name} on Wedora and would like to know more about availability.`;

  return (
    <div className="space-y-6">
      <Link href="/venues" className="inline-flex items-center gap-1 text-sm text-ink-secondary hover:text-primary">
        <ArrowLeft className="h-4 w-4" /> All venues
      </Link>

      {/* Gallery */}
      <section className="overflow-hidden rounded-2xl border border-border-subtle bg-surface">
        {photos.length ? (
          <Image.PreviewGroup items={photos}>
            <div className="relative aspect-[16/7] w-full bg-subtle">
              <Image
                src={photos[active]}
                alt={venue.name}
                rootClassName="!block h-full w-full"
                className="!h-full !w-full object-cover"
                preview={{ mask: 'View photos' }}
              />
            </div>
          </Image.PreviewGroup>
        ) : (
          <div className="flex aspect-[16/6] items-center justify-center bg-surface-tinted">
            <Building2 className="h-16 w-16 text-gold/50" />
          </div>
        )}
        {photos.length > 1 ? (
          <div className="flex gap-2 overflow-x-auto p-3">
            {photos.map((src, i) => (
              <button
                key={src}
                type="button"
                onClick={() => setActive(i)}
                className={`h-16 w-24 shrink-0 cursor-pointer overflow-hidden rounded-lg border-2 ${i === active ? 'border-primary' : 'border-transparent opacity-80'}`}
                aria-label={`Photo ${i + 1}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt="" className="h-full w-full object-cover" loading="lazy" />
              </button>
            ))}
          </div>
        ) : null}
      </section>

      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          {/* Heading */}
          <section className="space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold">{venue.venueTypeLabel}</p>
                <h1 className="mt-1 flex items-center gap-2 font-serif text-3xl font-semibold text-ink">
                  {venue.name}
                  {venue.isVerified ? <BadgeCheck className="h-6 w-6 text-gold" aria-label="Verified by Wedora" /> : null}
                </h1>
                <p className="mt-1 flex items-start gap-1 text-sm text-ink-secondary">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  {[venue.addressLine, venue.area, venue.city, venue.state, venue.pincode].filter(Boolean).join(', ')}
                </p>
                {venue.reviewCount ? (
                  <a href="#reviews" className="mt-1 inline-block">
                    <StarRating value={venue.ratingAvg} count={venue.reviewCount} size="md" />
                  </a>
                ) : null}
              </div>
              <button
                type="button"
                onClick={toggleShortlist}
                aria-pressed={isShortlisted}
                className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-border-gold px-3 py-2 text-sm font-medium text-ink hover:bg-surface-tinted"
              >
                <Heart className={`h-4 w-4 ${isShortlisted ? 'fill-[var(--brand-primary)] text-primary' : ''}`} />
                {isShortlisted ? 'Shortlisted' : 'Shortlist'}
              </button>
            </div>
            {venue.isVerified ? (
              <p className="inline-flex items-center gap-1.5 rounded-full bg-surface-tinted px-3 py-1 text-xs font-medium text-ink-secondary">
                <BadgeCheck className="h-3.5 w-3.5 text-gold" /> Details checked by the Wedora team
              </p>
            ) : null}
          </section>

          {/* Key facts */}
          <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Fact icon={<Users className="h-4 w-4" />} label="Capacity" value={venueCapacity(venue)} />
            <Fact icon={<Building2 className="h-4 w-4" />} label="Hall rent" value={venue.rentalPriceRupees !== null ? formatRupees(venue.rentalPriceRupees) : 'On request'} />
            <Fact
              icon={<UtensilsCrossed className="h-4 w-4" />}
              label="Per plate"
              value={
                venue.vegPlateRupees || venue.nonvegPlateRupees
                  ? [venue.vegPlateRupees ? `Veg ${formatRupees(venue.vegPlateRupees)}` : null, venue.nonvegPlateRupees ? `Non-veg ${formatRupees(venue.nonvegPlateRupees)}` : null]
                      .filter(Boolean)
                      .join(' · ')
                  : FOOD_TYPE_LABELS[venue.foodType]
              }
            />
            <Fact
              icon={<Car className="h-4 w-4" />}
              label="Rooms / parking"
              value={[venue.guestRooms ? `${venue.guestRooms} rooms` : null, venue.parkingCapacity ? `${venue.parkingCapacity} cars` : null].filter(Boolean).join(' · ') || '—'}
            />
          </section>

          {venue.description ? (
            <Section title="About this venue">
              <p className="whitespace-pre-line text-sm leading-relaxed text-ink-secondary">{venue.description}</p>
            </Section>
          ) : null}

          {venue.halls.length ? (
            <Section title="Halls">
              <div className="overflow-hidden rounded-xl border border-border-subtle">
                <table className="w-full text-sm">
                  <thead className="bg-subtle text-left text-xs uppercase tracking-wide text-ink-muted">
                    <tr>
                      <th className="px-3 py-2">Hall</th>
                      <th className="px-3 py-2">Seated</th>
                      <th className="px-3 py-2">Floating</th>
                    </tr>
                  </thead>
                  <tbody>
                    {venue.halls.map((h) => (
                      <tr key={h.name} className="border-t border-border-subtle">
                        <td className="px-3 py-2 font-medium text-ink">{h.name}</td>
                        <td className="px-3 py-2 text-ink-secondary">{h.seating?.toLocaleString('en-IN') ?? '—'}</td>
                        <td className="px-3 py-2 text-ink-secondary">{h.floating?.toLocaleString('en-IN') ?? '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Section>
          ) : null}

          <Section title="Food & amenities">
            <p className="mb-3 text-sm text-ink-secondary">
              <span className="font-medium text-ink">Food:</span> {FOOD_TYPE_LABELS[venue.foodType]}
            </p>
            {venue.amenities.length ? (
              <ul className="grid gap-2 sm:grid-cols-2">
                {venue.amenities.map((a) => (
                  <li key={a} className="flex items-center gap-2 text-sm text-ink-secondary">
                    <Check className="h-4 w-4 text-gold" /> {AMENITY_LABELS[a] ?? a}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-ink-muted">Ask the venue for the full list of facilities.</p>
            )}
          </Section>

          {venue.rules ? (
            <Section title="Venue rules">
              <p className="whitespace-pre-line text-sm leading-relaxed text-ink-secondary">{venue.rules}</p>
            </Section>
          ) : null}

          <Section title="Already booked">
            {venue.bookedDates.length ? (
              <div className="flex flex-wrap gap-2">
                {venue.bookedDates.slice(0, 40).map((d) => (
                  <span key={d} className="inline-flex items-center gap-1 rounded-full border border-border-subtle bg-subtle px-2.5 py-1 text-xs text-ink-secondary">
                    <CalendarX className="h-3.5 w-3.5 text-secondary" />
                    {formatDate(d)}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-sm text-ink-muted">No booked dates listed. Send an enquiry to confirm your date.</p>
            )}
          </Section>

          <Section title="Location">
            {hasLocation ? (
              <VenueMap
                points={[{ id: venue.id, latitude: venue.latitude as number, longitude: venue.longitude as number, label: venue.name }]}
                activeId={venue.id}
                className="h-72"
                zoom={15}
              />
            ) : null}
            <a href={directionsUrl(venue)} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block">
              <WedoraButton variant="outline">
                <Navigation className="h-4 w-4" /> Get directions
              </WedoraButton>
            </a>
          </Section>
          <div id="reviews" className="scroll-mt-24">
            <VenueReviews venue={venue} signedIn={signedIn} />
          </div>
        </div>

        {/* Sidebar */}
        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="space-y-2 rounded-2xl border border-border-subtle bg-surface p-4 shadow-[var(--shadow-soft)]">
            <p className="font-serif text-lg font-semibold text-ink">Contact the venue</p>
            <div className="flex flex-wrap gap-2">
              {venue.phone ? (
                <a href={telHref(venue.phone)}>
                  <WedoraButton variant="outline" className="h-9 px-3 text-xs">
                    <Phone className="h-4 w-4" /> Call
                  </WedoraButton>
                </a>
              ) : null}
              {venue.whatsapp ? (
                <a href={whatsappHref(venue.whatsapp, contactText)} target="_blank" rel="noopener noreferrer">
                  <WedoraButton variant="outline" className="h-9 px-3 text-xs">
                    <MessageCircle className="h-4 w-4" /> WhatsApp
                  </WedoraButton>
                </a>
              ) : null}
              {venue.email ? (
                <a href={`mailto:${venue.email}`}>
                  <WedoraButton variant="outline" className="h-9 px-3 text-xs">
                    <Mail className="h-4 w-4" /> Email
                  </WedoraButton>
                </a>
              ) : null}
              {venue.website ? (
                <a href={venue.website.startsWith('http') ? venue.website : `https://${venue.website}`} target="_blank" rel="noopener noreferrer">
                  <WedoraButton variant="outline" className="h-9 px-3 text-xs">
                    <Globe className="h-4 w-4" /> Website
                  </WedoraButton>
                </a>
              ) : null}
            </div>
          </div>
          <EnquiryCard venue={venue} signedIn={signedIn} />
        </aside>
      </div>
    </div>
  );
}

interface EnquiryForm {
  contactName: string;
  contactPhone: string;
  contactEmail?: string;
  eventDate?: Dayjs | null;
  guestCount?: number | null;
  budgetRupees?: number | null;
  wantsSiteVisit: boolean;
  preferredVisitDate?: Dayjs | null;
  message?: string;
}

function EnquiryCard({ venue, signedIn }: { venue: VenueDetail; signedIn: boolean }) {
  const { message } = App.useApp();
  const [form] = Form.useForm<EnquiryForm>();
  const { data: principal } = useCurrentPrincipal(signedIn);
  const send = useSendEnquiry(venue.id);
  const [sent, setSent] = useState(false);
  const wantsVisit = Form.useWatch('wantsSiteVisit', form);
  const booked = new Set(venue.bookedDates);

  // The profile usually arrives after the form mounts: fill in whatever the user hasn't typed yet.
  useEffect(() => {
    if (!principal || sent) return;
    const current = form.getFieldsValue(['contactName', 'contactEmail', 'contactPhone']);
    form.setFieldsValue({
      contactName: current.contactName || principal.fullName || '',
      contactEmail: current.contactEmail || principal.email || '',
      contactPhone: current.contactPhone || principal.mobileE164?.replace(/^\+91/, '') || '',
    });
  }, [principal, form, sent]);

  if (!signedIn) {
    return (
      <div className="space-y-3 rounded-2xl border border-border-gold/60 bg-surface-tinted p-4 text-center">
        <p className="font-serif text-lg font-semibold text-ink">Check availability</p>
        <p className="text-sm text-ink-secondary">Sign in to send an enquiry or book a site visit. We share it with the venue.</p>
        <Link href={`/signin?next=${encodeURIComponent(`/venues/${venue.slug}`)}`}>
          <WedoraButton className="w-full">Sign in to enquire</WedoraButton>
        </Link>
      </div>
    );
  }

  if (sent) {
    return (
      <div className="space-y-3 rounded-2xl border border-border-gold/60 bg-surface-tinted p-5 text-center">
        <Check className="mx-auto h-10 w-10 rounded-full bg-[image:var(--brand-gradient)] p-2 text-white" />
        <p className="font-serif text-lg font-semibold text-ink">Enquiry sent</p>
        <p className="text-sm text-ink-secondary">The venue and the Wedora team will get back to you. You can track it in My enquiries.</p>
        <div className="flex justify-center gap-2">
          <Link href="/venues/enquiries">
            <WedoraButton variant="outline" className="h-9 text-xs">My enquiries</WedoraButton>
          </Link>
          <WedoraButton variant="ghost" className="h-9 text-xs" onClick={() => setSent(false)}>
            Send another
          </WedoraButton>
        </div>
      </div>
    );
  }

  const onFinish = (values: EnquiryForm) => {
    send.mutate(
      {
        contactName: values.contactName.trim(),
        contactPhone: values.contactPhone.trim(),
        contactEmail: values.contactEmail?.trim() || null,
        eventDate: values.eventDate ? values.eventDate.format('YYYY-MM-DD') : null,
        guestCount: values.guestCount ?? null,
        budgetRupees: values.budgetRupees ?? null,
        wantsSiteVisit: Boolean(values.wantsSiteVisit),
        preferredVisitDate: values.wantsSiteVisit && values.preferredVisitDate ? values.preferredVisitDate.format('YYYY-MM-DD') : null,
        message: values.message?.trim() || null,
      },
      {
        onSuccess: () => {
          setSent(true);
          form.resetFields();
        },
        onError: (e) => void message.error(e instanceof Error ? e.message : 'Could not send the enquiry'),
      },
    );
  };

  return (
    <div className="rounded-2xl border border-border-gold/60 bg-surface p-4 shadow-[var(--shadow-gold)]">
      <p className="font-serif text-lg font-semibold text-ink">Check availability</p>
      <p className="mb-3 text-xs text-ink-secondary">Free. No booking or payment, just an enquiry.</p>
      <Form
        form={form}
        layout="vertical"
        requiredMark={false}
        onFinish={onFinish}
        initialValues={{ wantsSiteVisit: false }}
      >
        <Form.Item name="contactName" label="Your name" rules={[{ required: true, whitespace: true, message: 'Enter your name' }]}>
          <Input maxLength={120} />
        </Form.Item>
        <Form.Item
          name="contactPhone"
          label="Mobile number"
          rules={[
            { required: true, message: 'Enter your mobile number' },
            { pattern: /^\+?[0-9 ]{8,16}$/, message: 'Enter a valid phone number' },
          ]}
        >
          <Input inputMode="tel" maxLength={16} />
        </Form.Item>
        <Form.Item name="contactEmail" label="Email" rules={[{ type: 'email', message: 'Enter a valid email' }]}>
          <Input maxLength={255} />
        </Form.Item>
        <div className="grid grid-cols-2 gap-x-3">
          <Form.Item name="eventDate" label="Wedding date">
            <DatePicker
              format="DD MMM YYYY"
              className="w-full"
              disabledDate={(d) => d.isBefore(new Date(), 'day')}
              cellRender={(current, info) => {
                if (info.type !== 'date' || typeof current === 'number' || typeof current === 'string') return info.originNode;
                const taken = booked.has(current.format('YYYY-MM-DD'));
                return taken ? (
                  <div className="ant-picker-cell-inner" style={{ textDecoration: 'line-through', opacity: 0.45 }} title="Already booked">
                    {current.date()}
                  </div>
                ) : (
                  info.originNode
                );
              }}
            />
          </Form.Item>
          <Form.Item name="guestCount" label="Guests">
            <InputNumber min={1} max={100000} className="w-full" />
          </Form.Item>
        </div>
        <Form.Item name="budgetRupees" label="Budget for the venue (₹)">
          <InputNumber<number> min={0} step={10000} className="w-full" formatter={(v) => (v ? Number(v).toLocaleString('en-IN') : '')} parser={(v) => Number((v ?? '').replace(/[^\d]/g, ''))} />
        </Form.Item>
        <Form.Item name="wantsSiteVisit" valuePropName="checked" className="!mb-2">
          <Checkbox>I&apos;d like a site visit</Checkbox>
        </Form.Item>
        {wantsVisit ? (
          <Form.Item name="preferredVisitDate" label="Preferred visit date">
            <DatePicker format="DD MMM YYYY" className="w-full" disabledDate={(d) => d.isBefore(new Date(), 'day')} />
          </Form.Item>
        ) : null}
        <Form.Item name="message" label="Message">
          <Input.TextArea rows={3} maxLength={2000} placeholder="Muhurtham time, food preferences, questions…" />
        </Form.Item>
        <WedoraButton type="submit" className="w-full" disabled={send.isPending}>
          <Send className="h-4 w-4" /> {send.isPending ? 'Sending…' : 'Send enquiry'}
        </WedoraButton>
      </Form>
    </div>
  );
}

function Fact({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border-subtle bg-surface p-3">
      <p className="flex items-center gap-1.5 text-xs text-ink-muted">
        <span className="text-primary">{icon}</span>
        {label}
      </p>
      <p className="mt-1 text-sm font-semibold text-ink">{value}</p>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-border-subtle bg-surface p-5">
      <h2 className="mb-3 font-serif text-xl font-semibold text-ink">{title}</h2>
      {children}
    </section>
  );
}
