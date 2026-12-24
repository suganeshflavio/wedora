'use client';

import { App, Checkbox, DatePicker, Form, Image, Input, InputNumber, Select } from 'antd';
import type { Dayjs } from 'dayjs';
import {
  ArrowLeft,
  AtSign,
  BadgeCheck,
  CalendarX,
  Camera,
  Check,
  Clapperboard,
  Globe,
  Heart,
  Languages,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Plane,
  Send,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { ProCategory, ProDetail, ProService } from '@wedora/shared-types';
import { CelebrationBurst } from '@/components/brand/worlds';
import { ProReviews } from '@/components/pros/pro-reviews';
import { ErrorState, LoadingState } from '@/components/ui/state-feedback';
import { WedoraButton } from '@/components/ui/wedora-button';
import { StarRating } from '@/components/venues/venue-reviews';
import { useCurrentPrincipal } from '@/hooks/use-auth';
import { usePro, useProShortlist, useSendProEnquiry, useToggleProShortlist } from '@/hooks/use-pros';
import { useHasSession } from '@/hooks/use-venues';
import { formatDate } from '@/lib/format';
import { PRO_CATEGORIES, SERVICE_LABELS, filmEmbedUrl, proPhotoSrc } from '@/lib/pros';
import { formatRupees, telHref, whatsappHref } from '@/lib/venues';
import { ApiClientError } from '@/services/api-client';

export function ProDetailPage({ category, slug }: { category: ProCategory; slug: string }) {
  const { data: pro, isLoading, isError, error, refetch } = usePro(slug);
  const config = PRO_CATEGORIES[category];

  if (isLoading) return <LoadingState label="Loading…" />;
  if (isError || !pro || pro.category !== category) {
    const notFound = !pro || (error instanceof ApiClientError && error.statusCode === 404) || pro.category !== category;
    return (
      <ErrorState
        title={notFound ? 'Not found' : 'Something went wrong'}
        message={notFound ? `This ${config.singular} is no longer listed on Wedora.` : 'Could not load this listing.'}
        onRetry={notFound ? undefined : () => void refetch()}
      />
    );
  }
  return <ProView pro={pro} />;
}

function ProView({ pro }: { pro: ProDetail }) {
  const config = PRO_CATEGORIES[pro.category];
  const { message } = App.useApp();
  const router = useRouter();
  const signedIn = useHasSession();
  const { data: shortlist } = useProShortlist(signedIn);
  const toggle = useToggleProShortlist();
  const isShortlisted = (shortlist ?? []).some((p) => p.id === pro.id);
  const photos = pro.photos.map((p) => ({ ...p, src: proPhotoSrc(p.url) as string }));
  const [active, setActive] = useState(0);
  const [burst, setBurst] = useState(0);
  const films = pro.filmLinks.map((l) => ({ link: l, embed: filmEmbedUrl(l) })).filter((f) => f.embed);
  const Placeholder = pro.category === 'MAKEUP' ? Sparkles : Camera;
  const here = `${config.path}/${pro.slug}`;

  const toggleShortlist = () => {
    if (!signedIn) {
      router.push(`/login?next=${encodeURIComponent(here)}`);
      return;
    }
    const next = !isShortlisted;
    if (next) setBurst((b) => b + 1);
    toggle.mutate(
      { pro, shortlisted: next },
      { onSuccess: () => void message.success(next ? 'Added to your shortlist' : 'Removed from your shortlist') },
    );
  };

  const contactText = `Hi, I found ${pro.name} on Wedora and would like to know if you are free for my wedding.`;

  return (
    <div className="space-y-6">
      <Link href={config.path} className="inline-flex items-center gap-1 text-sm text-ink-secondary hover:text-primary">
        <ArrowLeft className="h-4 w-4" /> All {config.shortTitle.toLowerCase() === 'makeup' ? 'makeup artists' : config.shortTitle.toLowerCase()}
      </Link>

      {/* Portfolio */}
      <section className="overflow-hidden rounded-2xl border border-border-subtle bg-surface">
        {photos.length ? (
          <Image.PreviewGroup items={photos.map((p) => p.src)}>
            <div className="relative aspect-[16/8] w-full bg-subtle">
              <Image
                src={photos[active].src}
                alt={photos[active].caption ?? pro.name}
                rootClassName="!block h-full w-full"
                className="!h-full !w-full object-cover"
                preview={{ mask: 'View portfolio' }}
              />
              {photos[active].caption ? (
                <span className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-black/55 px-3 py-1 text-xs text-white backdrop-blur">
                  {photos[active].caption}
                </span>
              ) : null}
            </div>
          </Image.PreviewGroup>
        ) : (
          <div className="flex aspect-[16/6] items-center justify-center bg-surface-tinted">
            <Placeholder className="h-16 w-16 text-gold/50" />
          </div>
        )}
        {photos.length > 1 ? (
          <div className="flex gap-2 overflow-x-auto p-3">
            {photos.map((p, i) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setActive(i)}
                className={`h-16 w-24 shrink-0 cursor-pointer overflow-hidden rounded-lg border-2 ${i === active ? 'border-primary' : 'border-transparent opacity-80'}`}
                aria-label={p.caption ?? `Photo ${i + 1}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.src} alt="" className="h-full w-full object-cover" loading="lazy" />
              </button>
            ))}
          </div>
        ) : null}
      </section>

      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <section className="space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold">{pro.categoryLabel}</p>
                <h1 className="mt-1 flex items-center gap-2 font-serif text-3xl font-semibold text-ink">
                  {pro.name}
                  {pro.isVerified ? <BadgeCheck className="h-6 w-6 text-gold" aria-label="Verified by Wedora" /> : null}
                </h1>
                {pro.tagline ? <p className="mt-1 text-sm italic text-ink-secondary">{pro.tagline}</p> : null}
                <p className="mt-1 flex items-start gap-1 text-sm text-ink-secondary">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  {[pro.studioAddress, pro.area, pro.city, pro.state].filter(Boolean).join(', ')}
                </p>
                {pro.reviewCount ? (
                  <a href="#reviews" className="mt-1 inline-block">
                    <StarRating value={pro.ratingAvg} count={pro.reviewCount} size="md" />
                  </a>
                ) : null}
              </div>
              <button
                type="button"
                onClick={toggleShortlist}
                aria-pressed={isShortlisted}
                className="relative flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-border-gold px-3 py-2 text-sm font-medium text-ink hover:bg-surface-tinted"
              >
                {burst ? (
                  <span key={burst} className="pointer-events-none absolute inset-0">
                    <CelebrationBurst kind="hearts" count={12} />
                  </span>
                ) : null}
                <Heart className={`h-4 w-4 ${isShortlisted ? 'fill-[var(--brand-primary)] text-primary' : ''}`} />
                {isShortlisted ? 'Shortlisted' : 'Shortlist'}
              </button>
            </div>
          </section>

          <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Fact
              icon={<Wallet className="h-4 w-4" />}
              label="Starting at"
              value={pro.startingPriceRupees !== null ? `${formatRupees(pro.startingPriceRupees)} ${pro.priceUnitLabel}` : 'On request'}
            />
            <Fact icon={<BadgeCheck className="h-4 w-4" />} label="Experience" value={pro.yearsExperience ? `${pro.yearsExperience} years` : '—'} />
            <Fact icon={<Users className="h-4 w-4" />} label="Team" value={pro.teamSize ? `${pro.teamSize} people` : '—'} />
            <Fact icon={<Plane className="h-4 w-4" />} label="Travel" value={pro.travelsOutstation ? 'Travels outstation' : `${pro.city} only`} />
          </section>

          {pro.description ? (
            <Section title="About">
              <p className="whitespace-pre-line text-sm leading-relaxed text-ink-secondary">{pro.description}</p>
              {pro.languages.length ? (
                <p className="mt-3 flex items-center gap-1.5 text-xs text-ink-muted">
                  <Languages className="h-3.5 w-3.5" /> Speaks {pro.languages.join(', ')}
                </p>
              ) : null}
            </Section>
          ) : null}

          {films.length ? (
            <Section title="Wedding films" icon={<Clapperboard className="h-5 w-5 text-primary" />}>
              <div className="grid gap-3 sm:grid-cols-2">
                {films.map((f) => (
                  <div key={f.link} className="aspect-video overflow-hidden rounded-xl bg-black">
                    <iframe
                      src={f.embed as string}
                      title={`${pro.name} film`}
                      loading="lazy"
                      allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                      referrerPolicy="strict-origin-when-cross-origin"
                      sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"
                      className="h-full w-full"
                    />
                  </div>
                ))}
              </div>
            </Section>
          ) : null}

          {pro.services.length ? (
            <Section title="Services">
              <ul className="grid gap-2 sm:grid-cols-2">
                {pro.services.map((s) => (
                  <li key={s} className="flex items-center gap-2 text-sm text-ink-secondary">
                    <Check className="h-4 w-4 text-gold" /> {SERVICE_LABELS[s] ?? s}
                  </li>
                ))}
              </ul>
            </Section>
          ) : null}

          {pro.packages.length ? (
            <Section title="Packages">
              <div className="grid gap-3 sm:grid-cols-2">
                {pro.packages.map((p, i) => (
                  <div
                    key={p.name}
                    className={`flex flex-col rounded-xl border p-4 ${i === 1 ? 'border-border-gold bg-surface-tinted shadow-[var(--shadow-gold)]' : 'border-border-subtle'}`}
                  >
                    <p className="font-serif text-lg font-semibold text-ink">{p.name}</p>
                    <p className="text-lg font-semibold text-primary">{p.priceRupees !== null ? formatRupees(p.priceRupees) : 'Price on request'}</p>
                    {p.description ? <p className="mt-1 text-xs text-ink-secondary">{p.description}</p> : null}
                    {p.inclusions.length ? (
                      <ul className="mt-2 space-y-1">
                        {p.inclusions.map((inc) => (
                          <li key={inc} className="flex items-start gap-1.5 text-xs text-ink-secondary">
                            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" /> {inc}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                ))}
              </div>
              <p className="mt-3 text-xs text-ink-muted">Prices are indicative. Confirm the final quote with the {config.singular}.</p>
            </Section>
          ) : null}

          <Section title="Already booked">
            {pro.bookedDates.length ? (
              <div className="flex flex-wrap gap-2">
                {pro.bookedDates.slice(0, 40).map((d) => (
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

          <div id="reviews" className="scroll-mt-24">
            <ProReviews pro={pro} signedIn={signedIn} />
          </div>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          {pro.phone || pro.whatsapp || pro.email || pro.website || pro.instagram ? (
            <div className="space-y-2 rounded-2xl border border-border-subtle bg-surface p-4 shadow-[var(--shadow-soft)]">
              <p className="font-serif text-lg font-semibold text-ink">Contact</p>
              <div className="flex flex-wrap gap-2">
                {pro.phone ? (
                  <a href={telHref(pro.phone)}>
                    <WedoraButton variant="outline" className="h-9 px-3 text-xs"><Phone className="h-4 w-4" /> Call</WedoraButton>
                  </a>
                ) : null}
                {pro.whatsapp ? (
                  <a href={whatsappHref(pro.whatsapp, contactText)} target="_blank" rel="noopener noreferrer">
                    <WedoraButton variant="outline" className="h-9 px-3 text-xs"><MessageCircle className="h-4 w-4" /> WhatsApp</WedoraButton>
                  </a>
                ) : null}
                {pro.email ? (
                  <a href={`mailto:${pro.email}`}>
                    <WedoraButton variant="outline" className="h-9 px-3 text-xs"><Mail className="h-4 w-4" /> Email</WedoraButton>
                  </a>
                ) : null}
                {pro.instagram ? (
                  <a href={`https://instagram.com/${pro.instagram}`} target="_blank" rel="noopener noreferrer">
                    <WedoraButton variant="outline" className="h-9 px-3 text-xs"><AtSign className="h-4 w-4" /> Instagram</WedoraButton>
                  </a>
                ) : null}
                {pro.website ? (
                  <a href={pro.website.startsWith('http') ? pro.website : `https://${pro.website}`} target="_blank" rel="noopener noreferrer">
                    <WedoraButton variant="outline" className="h-9 px-3 text-xs"><Globe className="h-4 w-4" /> Website</WedoraButton>
                  </a>
                ) : null}
              </div>
            </div>
          ) : null}
          <EnquiryCard pro={pro} signedIn={signedIn} here={here} />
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
  eventCity?: string;
  services: ProService[];
  packageName?: string;
  peopleCount?: number | null;
  budgetRupees?: number | null;
  message?: string;
}

function EnquiryCard({ pro, signedIn, here }: { pro: ProDetail; signedIn: boolean; here: string }) {
  const config = PRO_CATEGORIES[pro.category];
  const { message } = App.useApp();
  const [form] = Form.useForm<EnquiryForm>();
  const { data: principal } = useCurrentPrincipal(signedIn);
  const send = useSendProEnquiry(pro.id);
  const [sent, setSent] = useState(0);
  const booked = new Set(pro.bookedDates);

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
        <p className="font-serif text-lg font-semibold text-ink">Check your date</p>
        <p className="text-sm text-ink-secondary">Sign in to send an enquiry. We share it with the {config.singular}.</p>
        <Link href={`/login?next=${encodeURIComponent(here)}`}>
          <WedoraButton className="w-full">Sign in to enquire</WedoraButton>
        </Link>
      </div>
    );
  }

  if (sent) {
    return (
      <div className="relative space-y-3 overflow-hidden rounded-2xl border border-border-gold/60 bg-surface-tinted p-5 text-center">
        <span key={sent} className="pointer-events-none absolute inset-0">
          <CelebrationBurst kind="confetti" count={16} />
        </span>
        <Check className="mx-auto h-10 w-10 rounded-full bg-[image:var(--brand-gradient)] p-2 text-white" />
        <p className="font-serif text-lg font-semibold text-ink">Enquiry sent</p>
        <p className="text-sm text-ink-secondary">{pro.name} and the Wedora team will get back to you. Track it in My enquiries.</p>
        <div className="flex justify-center gap-2">
          <Link href={`${config.path}/enquiries`}>
            <WedoraButton variant="outline" className="h-9 text-xs">My enquiries</WedoraButton>
          </Link>
          <WedoraButton variant="ghost" className="h-9 text-xs" onClick={() => setSent(0)}>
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
        eventCity: values.eventCity?.trim() || null,
        services: values.services ?? [],
        packageName: values.packageName || null,
        peopleCount: values.peopleCount ?? null,
        budgetRupees: values.budgetRupees ?? null,
        message: values.message?.trim() || null,
      },
      {
        onSuccess: () => {
          setSent((n) => n + 1);
          form.resetFields();
        },
        onError: (e) => void message.error(e instanceof Error ? e.message : 'Could not send the enquiry'),
      },
    );
  };

  return (
    <div className="rounded-2xl border border-border-gold/60 bg-surface p-4 shadow-[var(--shadow-gold)]">
      <p className="font-serif text-lg font-semibold text-ink">Check your date</p>
      <p className="mb-3 text-xs text-ink-secondary">Free. No booking or payment, just an enquiry.</p>
      <Form form={form} layout="vertical" requiredMark={false} onFinish={onFinish} initialValues={{ services: [] }}>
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
                return booked.has(current.format('YYYY-MM-DD')) ? (
                  <div className="ant-picker-cell-inner" style={{ textDecoration: 'line-through', opacity: 0.45 }} title="Already booked">
                    {current.date()}
                  </div>
                ) : (
                  info.originNode
                );
              }}
            />
          </Form.Item>
          <Form.Item name="eventCity" label="Wedding city">
            <Input maxLength={100} placeholder={pro.city} />
          </Form.Item>
        </div>
        {pro.services.length ? (
          <Form.Item name="services" label="What do you need?">
            <Checkbox.Group className="grid grid-cols-1 gap-1 sm:grid-cols-2">
              {pro.services.map((s) => (
                <Checkbox key={s} value={s} className="text-xs">
                  {SERVICE_LABELS[s] ?? s}
                </Checkbox>
              ))}
            </Checkbox.Group>
          </Form.Item>
        ) : null}
        {pro.packages.length ? (
          <Form.Item name="packageName" label="Package">
            <Select allowClear placeholder="Not sure yet" options={pro.packages.map((p) => ({ value: p.name, label: p.priceRupees !== null ? `${p.name} · ${formatRupees(p.priceRupees)}` : p.name }))} />
          </Form.Item>
        ) : null}
        <div className="grid grid-cols-2 gap-x-3">
          {config.peopleLabel ? (
            <Form.Item name="peopleCount" label="People">
              <InputNumber min={1} max={500} className="w-full" placeholder="e.g. 4" />
            </Form.Item>
          ) : null}
          <Form.Item name="budgetRupees" label="Budget (₹)" className={config.peopleLabel ? '' : 'col-span-2'}>
            <InputNumber<number> min={0} step={5000} className="w-full" formatter={(v) => (v ? Number(v).toLocaleString('en-IN') : '')} parser={(v) => Number((v ?? '').replace(/[^\d]/g, ''))} />
          </Form.Item>
        </div>
        <Form.Item name="message" label="Message">
          <Input.TextArea
            rows={3}
            maxLength={2000}
            placeholder={pro.category === 'MAKEUP' ? 'Look you want, functions, trial date, venue…' : 'Functions, number of days, style you love…'}
          />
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

function Section({ title, icon, children }: { title: string; icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-border-subtle bg-surface p-5">
      <h2 className="mb-3 flex items-center gap-2 font-serif text-xl font-semibold text-ink">
        {icon}
        {title}
      </h2>
      {children}
    </section>
  );
}
