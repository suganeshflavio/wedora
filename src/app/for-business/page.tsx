'use client';

import { App, Form, Input, Select } from 'antd';
import {
  BadgeCheck,
  CalendarHeart,
  Camera,
  CheckCircle2,
  ClipboardList,
  Flower2,
  Gift,
  HeartHandshake,
  Inbox,
  Landmark,
  MapPin,
  Music2,
  QrCode,
  Sparkles,
  UtensilsCrossed,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { useState } from 'react';
import { Mandala, OrnamentDivider } from '@/components/brand/ornaments';
import { PublicFooter, PublicHeader } from '@/components/brand/public-chrome';
import { WedoraButton } from '@/components/ui/wedora-button';
import { useCreateBusinessLead } from '@/hooks/use-business';
import { ApiClientError } from '@/services/api-client';
import { BUSINESS_TYPE_LABELS, type BusinessLeadInput, type BusinessType } from '@/services/business.service';

const WHO: { icon: LucideIcon; title: string; accent: string }[] = [
  { icon: ClipboardList, title: 'Wedding planners', accent: '#C8102E' },
  { icon: Landmark, title: 'Marriage halls', accent: '#B45309' },
  { icon: Camera, title: 'Photographers', accent: '#7F1D1D' },
  { icon: Sparkles, title: 'Makeup artists', accent: '#C2185B' },
  { icon: UtensilsCrossed, title: 'Caterers', accent: '#2F8F46' },
  { icon: Music2, title: 'DJs & musicians', accent: '#6D28D9' },
  { icon: Flower2, title: 'Decor & flowers', accent: '#D97706' },
];

const PLANNER_POINTS: { icon: LucideIcon; text: string }[] = [
  { icon: CalendarHeart, text: 'Run every wedding from one console, with your staff and roles' },
  { icon: QrCode, text: 'QR invitations, guest lists and RSVPs for each function' },
  { icon: HeartHandshake, text: 'Wedora Connect: private guest matchmaking couples love' },
  { icon: Gift, text: 'Gift goals with UPI contributions for the couple' },
  { icon: ClipboardList, text: 'Checklist, budget, vendors and a shareable run sheet' },
];

const VENDOR_POINTS: { icon: LucideIcon; text: string }[] = [
  { icon: MapPin, text: 'Be found by couples searching in your city' },
  { icon: Camera, text: 'Show photos, packages, prices and open dates' },
  { icon: Inbox, text: 'Receive wedding enquiries with dates, guests and budget' },
  { icon: BadgeCheck, text: 'Get a verified badge once our team checks your details' },
];

const STEPS = [
  { title: 'Tell us about your business', text: 'Fill the short form below. It takes a minute.' },
  { title: 'We get in touch', text: 'Our team calls or emails you to understand your work and set things up.' },
  { title: 'Go live on Wedora', text: 'Your listing or planner console goes live and couples can reach you.' },
];

export default function ForBusinessPage() {
  const { message } = App.useApp();
  const [form] = Form.useForm<BusinessLeadInput>();
  const create = useCreateBusinessLead();
  const [done, setDone] = useState(false);

  const submit = (values: BusinessLeadInput) => {
    create.mutate(
      { ...values, website: values.website?.trim() || null, message: values.message?.trim() || null },
      {
        onSuccess: () => {
          setDone(true);
          form.resetFields();
        },
        onError: (e) => void message.error(e instanceof ApiClientError ? e.message : 'Could not send. Please try again.'),
      },
    );
  };

  return (
    <div className="min-h-screen bg-canvas">
      <PublicHeader />
      <main className="relative overflow-hidden">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <Mandala className="wedora-spin-slow absolute -right-40 -top-24 h-[28rem] w-[28rem] opacity-[0.06]" />
          <Mandala className="wedora-spin-slow absolute -left-40 top-[40rem] h-[26rem] w-[26rem] opacity-[0.05]" />
        </div>

        <section className="relative mx-auto max-w-6xl px-4 pb-10 pt-16 text-center sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold-deep dark:text-gold">For wedding businesses</p>
          <h1 className="mx-auto mt-3 max-w-3xl font-serif text-4xl font-semibold text-ink sm:text-5xl">Grow your wedding business with Wedora</h1>
          <p className="mx-auto mt-4 max-w-2xl text-ink-secondary">
            Planners run their weddings on Wedora. Halls and vendors get found by couples planning their big day. Tell us about your business and our team will
            help you get started.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <a href="#join">
              <WedoraButton className="h-12 px-8 text-base">List your business</WedoraButton>
            </a>
          </div>
          <OrnamentDivider className="mx-auto mt-8 h-5 w-56 opacity-80" />
          <ul className="mx-auto mt-6 flex max-w-4xl flex-wrap justify-center gap-2">
            {WHO.map(({ icon: Icon, title, accent }) => (
              <li key={title} className="inline-flex items-center gap-2 rounded-full border border-border-gold/50 bg-surface px-3.5 py-1.5 text-sm text-ink">
                <Icon className="h-4 w-4" style={{ color: accent }} />
                {title}
              </li>
            ))}
          </ul>
        </section>

        <section className="relative mx-auto grid max-w-6xl gap-4 px-4 pb-12 sm:px-6 md:grid-cols-2">
          {[
            { title: 'For planners & event companies', icon: Users, points: PLANNER_POINTS },
            { title: 'For halls & vendors', icon: Landmark, points: VENDOR_POINTS },
          ].map(({ title, icon: Icon, points }) => (
            <div key={title} className="rounded-3xl border border-border-gold/50 bg-surface p-6 shadow-[var(--shadow-gold)]">
              <div className="mb-4 flex items-center gap-3">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[image:var(--brand-gradient)] text-white">
                  <Icon className="h-5 w-5" />
                </span>
                <h2 className="font-serif text-2xl font-semibold text-ink">{title}</h2>
              </div>
              <ul className="space-y-3">
                {points.map(({ icon: PIcon, text }) => (
                  <li key={text} className="flex items-start gap-3 text-sm text-ink-secondary">
                    <PIcon className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    {text}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>

        <section className="relative mx-auto max-w-6xl px-4 pb-12 sm:px-6">
          <h2 className="text-center font-serif text-3xl font-semibold text-ink">How it works</h2>
          <ol className="mt-6 grid gap-4 md:grid-cols-3">
            {STEPS.map((step, i) => (
              <li key={step.title} className="rounded-2xl border border-border-subtle bg-surface-tinted p-5">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-gold/15 font-serif text-lg font-semibold text-gold-deep dark:text-gold">
                  {i + 1}
                </span>
                <h3 className="mt-3 font-semibold text-ink">{step.title}</h3>
                <p className="mt-1 text-sm text-ink-secondary">{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="join" className="relative mx-auto max-w-3xl scroll-mt-24 px-4 pb-20 sm:px-6">
          <div className="relative overflow-hidden rounded-3xl border border-border-gold/60 bg-surface p-6 shadow-[var(--shadow-gold)] before:absolute before:inset-x-0 before:top-0 before:h-1 before:bg-[image:var(--gold-sheen)] before:content-[''] sm:p-8">
            {done ? (
              <div className="py-8 text-center">
                <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500" />
                <h2 className="mt-3 font-serif text-3xl font-semibold text-ink">Thank you!</h2>
                <p className="mx-auto mt-2 max-w-md text-ink-secondary">We have your details. Our team will get in touch with you soon to set things up.</p>
                <button type="button" onClick={() => setDone(false)} className="mt-5 text-sm font-medium text-primary hover:underline">
                  Send another request
                </button>
              </div>
            ) : (
              <>
                <h2 className="font-serif text-3xl font-semibold text-ink">List your business</h2>
                <p className="mt-1 text-sm text-ink-secondary">Tell us a little about you. We only use these details to contact you about Wedora.</p>
                <Form<BusinessLeadInput> form={form} layout="vertical" requiredMark={false} onFinish={submit} className="mt-5" disabled={create.isPending}>
                  <div className="grid gap-x-4 sm:grid-cols-2">
                    <Form.Item name="businessType" label="Type of business" rules={[{ required: true, message: 'Choose your type of business' }]}>
                      <Select
                        placeholder="Choose one"
                        options={(Object.keys(BUSINESS_TYPE_LABELS) as BusinessType[]).map((value) => ({ value, label: BUSINESS_TYPE_LABELS[value] }))}
                      />
                    </Form.Item>
                    <Form.Item name="businessName" label="Business name" rules={[{ required: true, whitespace: true, message: 'Enter your business name' }, { max: 160 }]}>
                      <Input placeholder="e.g. Annapoorna Feasts" />
                    </Form.Item>
                    <Form.Item name="contactName" label="Your name" rules={[{ required: true, whitespace: true, message: 'Enter your name' }, { max: 120 }]}>
                      <Input autoComplete="name" />
                    </Form.Item>
                    <Form.Item name="city" label="City" rules={[{ required: true, whitespace: true, message: 'Enter your city' }, { max: 100 }]}>
                      <Input placeholder="e.g. Chennai" autoComplete="address-level2" />
                    </Form.Item>
                    <Form.Item
                      name="phone"
                      label="Mobile number"
                      rules={[{ required: true, message: 'Enter your mobile number' }, { pattern: /^\+?[0-9 ]{8,16}$/, message: 'Enter a valid mobile number' }]}
                    >
                      <Input inputMode="tel" autoComplete="tel" placeholder="e.g. 98765 43210" />
                    </Form.Item>
                    <Form.Item name="email" label="Email" rules={[{ required: true, message: 'Enter your email' }, { type: 'email', message: 'Enter a valid email' }]}>
                      <Input inputMode="email" autoComplete="email" />
                    </Form.Item>
                  </div>
                  <Form.Item name="website" label="Website or Instagram (optional)" rules={[{ max: 255 }]}>
                    <Input placeholder="e.g. instagram.com/yourbusiness" />
                  </Form.Item>
                  <Form.Item name="message" label="Anything else? (optional)" rules={[{ max: 2000 }]}>
                    <Input.TextArea rows={3} placeholder="Weddings you do in a year, areas you cover, what you'd like from Wedora…" />
                  </Form.Item>
                  {/* Honeypot for bots: hidden from people and screen readers. */}
                  <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
                    <Form.Item name="companyUrl">
                      <Input tabIndex={-1} autoComplete="off" />
                    </Form.Item>
                  </div>
                  <WedoraButton type="submit" className="h-12 w-full text-base" disabled={create.isPending}>
                    {create.isPending ? 'Sending…' : 'Send request'}
                  </WedoraButton>
                </Form>
              </>
            )}
          </div>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
