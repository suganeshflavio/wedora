'use client';

import { App, Button, Checkbox, DatePicker, Form, Input, InputNumber, Modal, Popconfirm, Select, Switch, Tag } from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import { BellRing, Camera, Copy, ExternalLink, Link2, Link2Off, Mail, MessageCircle, Pencil, Phone, Music2, Plus, Sparkles, Trash2, Users, UtensilsCrossed } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import type { CeremonyItem, PlannerOverview, RunSheetEntry, VendorItem, VendorPaymentItem } from '@wedora/shared-types';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/state-feedback';
import { WedoraButton } from '@/components/ui/wedora-button';
import { useHeadcount, usePlannerMutation } from '@/hooks/use-venues';
import { formatDate } from '@/lib/format';
import { VENDOR_CATEGORY_LABELS, VENDOR_STATUS_LABELS, formatRupees, options, telHref, whatsappHref } from '@/lib/venues';
import { plannerApi, type RunSheetInput, type VendorInput, type VendorPaymentInput } from '@/services/venues.service';
import { useFeatures } from '@/hooks/use-features';

const errorText = (e: unknown, fallback: string) => (e instanceof Error ? e.message : fallback);

const rupeeInput = {
  min: 0,
  step: 1000,
  className: '!w-full',
  formatter: (v?: number | string) => (v || v === 0 ? Number(v).toLocaleString('en-IN') : ''),
  parser: (v?: string) => Number((v ?? '').replace(/[^\d]/g, '')),
};

const STATUS_COLOR = { ENQUIRED: 'gold', BOOKED: 'green', CANCELLED: 'default' } as const;
const trimOrNull = (v?: string | null) => v?.trim() || null;

// ---- Reminders switch ---------------------------------------------------------------------------

export function RemindersSwitch({ eventId, enabled }: { eventId: string; enabled: boolean }) {
  const { message } = App.useApp();
  const save = usePlannerMutation(eventId, (on: boolean) => plannerApi.setSettings(eventId, on));
  return (
    <label className="flex items-center gap-3 rounded-2xl border border-border-subtle bg-surface px-4 py-3 text-sm">
      <BellRing className="h-4 w-4 shrink-0 text-gold" />
      <span className="flex-1">
        <span className="font-medium text-ink">Daily email reminders</span>
        <span className="block text-xs text-ink-muted">
          9 am: tasks due in the next 3 days and vendor payments due this week, to the couple and event managers.
        </span>
      </span>
      <Switch
        checked={enabled}
        loading={save.isPending}
        onChange={(on) =>
          save.mutate(on, {
            onSuccess: () => void message.success(on ? 'Reminders on' : 'Reminders off'),
            onError: (e) => void message.error(errorText(e, 'Could not save')),
          })
        }
      />
    </label>
  );
}

// ---- Vendors --------------------------------------------------------------------------------------

interface VendorForm {
  category: VendorInput['category'];
  name: string;
  status: VendorInput['status'];
  quoteRupees: number | null;
  contactName?: string;
  phone?: string;
  whatsapp?: string;
  email?: string;
  notes?: string;
}

interface PaymentForm {
  label: string;
  amountRupees: number | null;
  dueDate: Dayjs | null;
  paid: boolean;
  paidOn: Dayjs | null;
}

export function Vendors({ eventId, vendors }: { eventId: string; vendors: VendorItem[] }) {
  const { isEnabled } = useFeatures();
  const { message } = App.useApp();
  const [editing, setEditing] = useState<VendorItem | 'new' | null>(null);
  const [initial, setInitial] = useState<Partial<VendorForm>>({});
  const [form] = Form.useForm<VendorForm>();
  const [payFor, setPayFor] = useState<{ vendor: VendorItem; payment: VendorPaymentItem | null } | null>(null);
  const [payInitial, setPayInitial] = useState<Partial<PaymentForm>>({});
  const [payForm] = Form.useForm<PaymentForm>();
  const [filter, setFilter] = useState<'ALL' | VendorInput['status']>('ALL');

  const save = usePlannerMutation(eventId, ({ id, input }: { id?: string; input: VendorInput }) =>
    id ? plannerApi.updateVendor(eventId, id, input) : plannerApi.createVendor(eventId, input),
  );
  const remove = usePlannerMutation(eventId, (id: string) => plannerApi.deleteVendor(eventId, id));
  const savePayment = usePlannerMutation(
    eventId,
    ({ vendorId, paymentId, input }: { vendorId: string; paymentId?: string; input: VendorPaymentInput }) =>
      paymentId ? plannerApi.updatePayment(eventId, vendorId, paymentId, input) : plannerApi.addPayment(eventId, vendorId, input),
  );
  const removePayment = usePlannerMutation(eventId, ({ vendorId, paymentId }: { vendorId: string; paymentId: string }) =>
    plannerApi.deletePayment(eventId, vendorId, paymentId),
  );
  const onError = (e: unknown) => void message.error(errorText(e, 'Could not save'));

  const openForm = (v: VendorItem | 'new') => {
    setEditing(v);
    setInitial(
      v === 'new'
        ? { category: 'CATERER', status: 'ENQUIRED', quoteRupees: null }
        : {
            category: v.category,
            name: v.name,
            status: v.status,
            quoteRupees: v.quoteRupees,
            contactName: v.contactName ?? undefined,
            phone: v.phone ?? undefined,
            whatsapp: v.whatsapp ?? undefined,
            email: v.email ?? undefined,
            notes: v.notes ?? undefined,
          },
    );
  };

  const openPayment = (vendor: VendorItem, payment: VendorPaymentItem | null) => {
    setPayFor({ vendor, payment });
    setPayInitial(
      payment
        ? {
            label: payment.label,
            amountRupees: payment.amountRupees,
            dueDate: payment.dueDate ? dayjs(payment.dueDate) : null,
            paid: Boolean(payment.paidOn),
            paidOn: payment.paidOn ? dayjs(payment.paidOn) : null,
          }
        : { label: vendor.payments.length ? 'Instalment' : 'Advance', amountRupees: null, dueDate: null, paid: false, paidOn: null },
    );
  };

  const submit = (v: VendorForm) =>
    save.mutate(
      {
        id: editing && editing !== 'new' ? editing.id : undefined,
        input: {
          category: v.category,
          name: v.name.trim(),
          status: v.status,
          quoteRupees: v.quoteRupees ?? 0,
          contactName: trimOrNull(v.contactName),
          phone: trimOrNull(v.phone),
          whatsapp: trimOrNull(v.whatsapp),
          email: trimOrNull(v.email),
          notes: trimOrNull(v.notes),
        },
      },
      { onSuccess: () => setEditing(null), onError },
    );

  const submitPayment = (v: PaymentForm) => {
    if (!payFor) return;
    savePayment.mutate(
      {
        vendorId: payFor.vendor.id,
        paymentId: payFor.payment?.id,
        input: {
          label: v.label.trim(),
          amountRupees: v.amountRupees ?? 0,
          dueDate: v.dueDate ? v.dueDate.format('YYYY-MM-DD') : null,
          paidOn: v.paid ? (v.paidOn ?? dayjs()).format('YYYY-MM-DD') : null,
        },
      },
      { onSuccess: () => setPayFor(null), onError },
    );
  };

  const booked = vendors.filter((v) => v.status === 'BOOKED');
  const totals = {
    booked: booked.reduce((s, v) => s + v.quoteRupees, 0),
    paid: booked.reduce((s, v) => s + v.paidRupees, 0),
  };
  const shown = filter === 'ALL' ? vendors : vendors.filter((v) => v.status === filter);
  const today = dayjs().startOf('day');

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3">
        <MiniStat label="Booked vendors" value={`${booked.length}`} />
        <MiniStat label="Booked value" value={formatRupees(totals.booked)} />
        <MiniStat label="Balance to pay" value={formatRupees(Math.max(totals.booked - totals.paid, 0))} />
      </div>
      <p className="text-xs text-ink-muted">Booked vendors are added to your budget automatically, with the payments you mark as paid.</p>
      <div className="flex flex-wrap gap-2 text-xs">
        <span className="self-center text-ink-muted">Still looking?</span>
        {isEnabled('PHOTOGRAPHY') ? (
        <Link href="/photographers" target="_blank" className="inline-flex items-center gap-1 rounded-full border border-border-gold/60 px-3 py-1 font-medium text-ink hover:bg-surface-tinted">
          <Camera className="h-3.5 w-3.5 text-primary" /> Find photographers
        </Link>
        ) : null}
        {isEnabled('MAKEUP') ? (
        <Link href="/makeup-artists" target="_blank" className="inline-flex items-center gap-1 rounded-full border border-border-gold/60 px-3 py-1 font-medium text-ink hover:bg-surface-tinted">
          <Sparkles className="h-3.5 w-3.5 text-primary" /> Find makeup artists
        </Link>
        ) : null}
        {isEnabled('CATERING') ? (
        <Link href="/caterers" target="_blank" className="inline-flex items-center gap-1 rounded-full border border-border-gold/60 px-3 py-1 font-medium text-ink hover:bg-surface-tinted">
          <UtensilsCrossed className="h-3.5 w-3.5 text-primary" /> Find caterers
        </Link>
        ) : null}
        {isEnabled('MUSIC') ? (
        <Link href="/dj-music" target="_blank" className="inline-flex items-center gap-1 rounded-full border border-border-gold/60 px-3 py-1 font-medium text-ink hover:bg-surface-tinted">
          <Music2 className="h-3.5 w-3.5 text-primary" /> Find DJs &amp; bands
        </Link>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Select
          value={filter}
          onChange={setFilter}
          className="w-40"
          options={[{ value: 'ALL', label: 'All vendors' }, ...options(VENDOR_STATUS_LABELS)]}
        />
        <WedoraButton onClick={() => openForm('new')}>
          <Plus className="h-4 w-4" /> Add vendor
        </WedoraButton>
      </div>

      {shown.length === 0 ? (
        <EmptyState
          title={vendors.length ? 'No vendors with this status' : 'No vendors yet'}
          description="Keep every caterer, decorator and photographer you are talking to in one place, with quotes and the payment schedule."
        />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {shown.map((v) => {
            const overdue = v.nextDue?.dueDate ? dayjs(v.nextDue.dueDate).isBefore(today) : false;
            return (
              <div key={v.id} className={`rounded-2xl border bg-surface p-4 ${v.status === 'CANCELLED' ? 'border-border-subtle opacity-70' : 'border-border-subtle'}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-medium uppercase tracking-wide text-gold">{VENDOR_CATEGORY_LABELS[v.category]}</p>
                    <p className="truncate font-serif text-lg font-semibold text-ink">{v.name}</p>
                    {v.contactName ? <p className="text-xs text-ink-secondary">{v.contactName}</p> : null}
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <Tag color={STATUS_COLOR[v.status]}>{VENDOR_STATUS_LABELS[v.status]}</Tag>
                    <Button type="text" size="small" icon={<Pencil className="h-4 w-4" />} aria-label="Edit vendor" onClick={() => openForm(v)} />
                    <Popconfirm title="Delete this vendor and its payments?" onConfirm={() => remove.mutate(v.id, { onError })}>
                      <Button type="text" size="small" danger icon={<Trash2 className="h-4 w-4" />} aria-label="Delete vendor" />
                    </Popconfirm>
                  </div>
                </div>

                <div className="mt-2 flex flex-wrap gap-2 text-xs">
                  {v.phone ? (
                    <a href={telHref(v.phone)} className="inline-flex items-center gap-1 rounded-full bg-subtle px-2.5 py-1 text-ink-secondary">
                      <Phone className="h-3.5 w-3.5" /> {v.phone}
                    </a>
                  ) : null}
                  {v.whatsapp ? (
                    <a href={whatsappHref(v.whatsapp)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-full bg-subtle px-2.5 py-1 text-ink-secondary">
                      <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                    </a>
                  ) : null}
                  {v.email ? (
                    <a href={`mailto:${v.email}`} className="inline-flex items-center gap-1 rounded-full bg-subtle px-2.5 py-1 text-ink-secondary">
                      <Mail className="h-3.5 w-3.5" /> Email
                    </a>
                  ) : null}
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="rounded-lg bg-subtle px-2 py-1.5">
                    <p className="text-ink-muted">Quote</p>
                    <p className="font-semibold text-ink">{formatRupees(v.quoteRupees)}</p>
                  </div>
                  <div className="rounded-lg bg-subtle px-2 py-1.5">
                    <p className="text-ink-muted">Paid</p>
                    <p className="font-semibold text-emerald-700">{formatRupees(v.paidRupees)}</p>
                  </div>
                  <div className="rounded-lg bg-subtle px-2 py-1.5">
                    <p className="text-ink-muted">Balance</p>
                    <p className="font-semibold text-ink">{formatRupees(v.balanceRupees)}</p>
                  </div>
                </div>
                {v.nextDue ? (
                  <p className={`mt-2 text-xs ${overdue ? 'font-medium text-primary' : 'text-ink-secondary'}`}>
                    {overdue ? 'Overdue: ' : 'Next: '}
                    {v.nextDue.label} {formatRupees(v.nextDue.amountRupees)} by {formatDate(v.nextDue.dueDate as string)}
                  </p>
                ) : null}
                {v.notes ? <p className="mt-2 line-clamp-2 text-xs italic text-ink-muted">{v.notes}</p> : null}

                <div className="mt-3 border-t border-border-subtle pt-2">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-medium text-ink">Payment schedule</p>
                    <button type="button" className="cursor-pointer text-xs font-medium text-primary" onClick={() => openPayment(v, null)}>
                      + Add payment
                    </button>
                  </div>
                  {v.payments.length ? (
                    <ul className="mt-1 space-y-1">
                      {v.payments.map((p) => {
                        const late = !p.paidOn && p.dueDate && dayjs(p.dueDate).isBefore(today);
                        return (
                          <li key={p.id} className="flex items-center gap-2 text-xs">
                            <button type="button" className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left" onClick={() => openPayment(v, p)}>
                              <span className={`h-2 w-2 shrink-0 rounded-full ${p.paidOn ? 'bg-emerald-500' : late ? 'bg-primary' : 'bg-gold'}`} />
                              <span className="truncate text-ink-secondary">{p.label}</span>
                              <span className="ml-auto font-medium text-ink">{formatRupees(p.amountRupees)}</span>
                              <span className="w-24 text-right text-ink-muted">
                                {p.paidOn ? `Paid ${dayjs(p.paidOn).format('D MMM')}` : p.dueDate ? `Due ${dayjs(p.dueDate).format('D MMM')}` : 'No date'}
                              </span>
                            </button>
                            <Popconfirm title="Delete this payment?" onConfirm={() => removePayment.mutate({ vendorId: v.id, paymentId: p.id }, { onError })}>
                              <button type="button" aria-label="Delete payment" className="cursor-pointer text-ink-muted hover:text-primary">
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </Popconfirm>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <p className="mt-1 text-xs text-ink-muted">Add the advance and instalments to get reminders before each is due.</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={editing !== null}
        title={editing === 'new' ? 'Add vendor' : 'Edit vendor'}
        onCancel={() => setEditing(null)}
        onOk={() => form.submit()}
        okText="Save"
        confirmLoading={save.isPending}
        destroyOnHidden
      >
        <Form form={form} layout="vertical" requiredMark={false} onFinish={submit} preserve={false} initialValues={initial}>
          <div className="grid grid-cols-2 gap-x-3">
            <Form.Item name="category" label="Type">
              <Select options={options(VENDOR_CATEGORY_LABELS)} />
            </Form.Item>
            <Form.Item name="status" label="Status">
              <Select options={options(VENDOR_STATUS_LABELS)} />
            </Form.Item>
          </div>
          <Form.Item name="name" label="Business name" rules={[{ required: true, whitespace: true, message: 'Enter the vendor name' }]}>
            <Input maxLength={160} placeholder="Sri Annapoorna Caterers" />
          </Form.Item>
          <div className="grid grid-cols-2 gap-x-3">
            <Form.Item name="quoteRupees" label="Quote / agreed price (₹)">
              <InputNumber<number> {...rupeeInput} />
            </Form.Item>
            <Form.Item name="contactName" label="Contact person">
              <Input maxLength={120} />
            </Form.Item>
            <Form.Item name="phone" label="Phone">
              <Input maxLength={24} inputMode="tel" />
            </Form.Item>
            <Form.Item name="whatsapp" label="WhatsApp">
              <Input maxLength={24} inputMode="tel" />
            </Form.Item>
          </div>
          <Form.Item name="email" label="Email" rules={[{ type: 'email', message: 'Enter a valid email' }]}>
            <Input maxLength={255} />
          </Form.Item>
          <Form.Item name="notes" label="Notes">
            <Input.TextArea rows={2} maxLength={2000} placeholder="Menu, what's included, cancellation terms…" />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        open={payFor !== null}
        title={payFor ? `${payFor.payment ? 'Edit' : 'Add'} payment · ${payFor.vendor.name}` : ''}
        onCancel={() => setPayFor(null)}
        onOk={() => payForm.submit()}
        okText="Save"
        confirmLoading={savePayment.isPending}
        destroyOnHidden
      >
        <Form form={payForm} layout="vertical" requiredMark={false} onFinish={submitPayment} preserve={false} initialValues={payInitial}>
          <div className="grid grid-cols-2 gap-x-3">
            <Form.Item name="label" label="Payment" rules={[{ required: true, whitespace: true, message: 'Name this payment' }]}>
              <Input maxLength={120} placeholder="Advance" />
            </Form.Item>
            <Form.Item name="amountRupees" label="Amount (₹)" rules={[{ required: true, type: 'number', min: 1, message: 'Enter the amount' }]}>
              <InputNumber<number> {...rupeeInput} />
            </Form.Item>
            <Form.Item name="dueDate" label="Due on">
              <DatePicker format="DD MMM YYYY" className="!w-full" />
            </Form.Item>
            <Form.Item name="paid" valuePropName="checked" label="Already paid?">
              <Checkbox>Paid</Checkbox>
            </Form.Item>
          </div>
          <Form.Item noStyle shouldUpdate={(a, b) => a.paid !== b.paid}>
            {({ getFieldValue }) =>
              getFieldValue('paid') ? (
                <Form.Item name="paidOn" label="Paid on" extra="Leave empty for today">
                  <DatePicker format="DD MMM YYYY" className="!w-full" />
                </Form.Item>
              ) : null
            }
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border-subtle bg-surface p-3">
      <p className="text-xs text-ink-muted">{label}</p>
      <p className="mt-0.5 text-lg font-semibold text-ink">{value}</p>
    </div>
  );
}

// ---- Guests / headcount ---------------------------------------------------------------------------

export function Headcount({ eventId }: { eventId: string }) {
  const { data, isLoading, isError, refetch } = useHeadcount(eventId);
  if (isLoading) return <LoadingState label="Counting guests…" />;
  if (isError || !data) return <ErrorState message="Could not load the headcount" onRetry={() => void refetch()} />;

  const food = (f: { VEG: number; NON_VEG: number; JAIN: number; UNKNOWN: number }) => (
    <div className="flex flex-wrap gap-1.5 text-xs">
      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-700">Veg {f.VEG}</span>
      <span className="rounded-full bg-rose-50 px-2 py-0.5 text-rose-700">Non-veg {f.NON_VEG}</span>
      <span className="rounded-full bg-amber-50 px-2 py-0.5 text-amber-700">Jain {f.JAIN}</span>
      <span className="rounded-full bg-subtle px-2 py-0.5 text-ink-muted">Not told {f.UNKNOWN}</span>
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-border-subtle bg-surface p-4">
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-gold" />
          <p className="font-serif text-lg font-semibold text-ink">{data.totalGuests} guests invited</p>
        </div>
        <p className="mt-0.5 text-xs text-ink-muted">Guests who declined the wedding are not counted.</p>
        <div className="mt-3">{food(data.food)}</div>
      </div>
      <p className="text-sm text-ink-secondary">
        Guests answer “Going?” for each function they can see in their itinerary, and tell you their food preference. Use these numbers for the caterer.
      </p>
      {data.ceremonies.length === 0 ? (
        <EmptyState title="No functions yet" description="Add functions in the Functions tab to see who is coming to each." />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border-subtle bg-surface">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-subtle text-left text-xs uppercase tracking-wide text-ink-muted">
              <tr>
                <th className="px-3 py-2">Function</th>
                <th className="px-3 py-2 text-right">Going</th>
                <th className="px-3 py-2 text-right">Not going</th>
                <th className="px-3 py-2 text-right">No reply</th>
                <th className="px-3 py-2">Food (going)</th>
              </tr>
            </thead>
            <tbody>
              {data.ceremonies.map((c) => (
                <tr key={c.ceremonyId} className="border-t border-border-subtle align-top">
                  <td className="px-3 py-2">
                    <p className="font-medium text-ink">{c.name}</p>
                    <p className="text-xs text-ink-muted">{dayjs(c.startsAt).format('ddd D MMM, h:mm A')}</p>
                  </td>
                  {c.visibleToGuests ? (
                    <>
                      <td className="px-3 py-2 text-right text-lg font-semibold text-emerald-700">{c.going}</td>
                      <td className="px-3 py-2 text-right text-ink-secondary">{c.notGoing}</td>
                      <td className="px-3 py-2 text-right text-ink-muted">{c.noReply}</td>
                      <td className="px-3 py-2">{food(c.food)}</td>
                    </>
                  ) : (
                    <td colSpan={4} className="px-3 py-2 text-xs text-ink-muted">
                      Private function: hidden from guests, so no RSVPs.
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ---- Run sheet ------------------------------------------------------------------------------------

interface RunForm {
  startsAt: Dayjs;
  endsAt: Dayjs | null;
  title: string;
  details?: string;
  owner?: string;
  location?: string;
  ceremonyId?: string | null;
}

export function RunSheet({ eventId, data }: { eventId: string; data: PlannerOverview }) {
  const { message } = App.useApp();
  const [editing, setEditing] = useState<RunSheetEntry | 'new' | null>(null);
  const [initial, setInitial] = useState<Partial<RunForm>>({});
  const [form] = Form.useForm<RunForm>();
  const save = usePlannerMutation(eventId, ({ id, input }: { id?: string; input: RunSheetInput }) =>
    id ? plannerApi.updateRunItem(eventId, id, input) : plannerApi.createRunItem(eventId, input),
  );
  const setDone = usePlannerMutation(eventId, ({ id, done }: { id: string; done: boolean }) => plannerApi.setRunDone(eventId, id, done));
  const remove = usePlannerMutation(eventId, (id: string) => plannerApi.deleteRunItem(eventId, id));
  const share = usePlannerMutation(eventId, () => plannerApi.shareRunSheet(eventId));
  const unshare = usePlannerMutation(eventId, () => plannerApi.unshareRunSheet(eventId));
  const onError = (e: unknown) => void message.error(errorText(e, 'Could not save'));

  const ceremonies: CeremonyItem[] = data.ceremonies;
  const ceremonyName = useMemo(() => Object.fromEntries(ceremonies.map((c) => [c.id, c.name])), [ceremonies]);
  const token = data.settings.runSheetShareToken;
  const shareUrl = token && typeof window !== 'undefined' ? `${window.location.origin}/run-sheet/${token}` : null;

  const days = useMemo(() => {
    const groups = new Map<string, RunSheetEntry[]>();
    for (const item of data.runSheet) {
      const key = dayjs(item.startsAt).format('YYYY-MM-DD');
      groups.set(key, [...(groups.get(key) ?? []), item]);
    }
    return [...groups.entries()];
  }, [data.runSheet]);

  const openForm = (r: RunSheetEntry | 'new') => {
    setEditing(r);
    if (r === 'new') {
      const last = data.runSheet[data.runSheet.length - 1];
      const start = last ? dayjs(last.endsAt ?? last.startsAt) : dayjs(data.event.weddingDate).hour(9).minute(0);
      setInitial({ startsAt: start, endsAt: null, ceremonyId: last?.ceremonyId ?? null });
    } else {
      setInitial({
        startsAt: dayjs(r.startsAt),
        endsAt: r.endsAt ? dayjs(r.endsAt) : null,
        title: r.title,
        details: r.details ?? undefined,
        owner: r.owner ?? undefined,
        location: r.location ?? undefined,
        ceremonyId: r.ceremonyId,
      });
    }
  };

  const submit = (v: RunForm) =>
    save.mutate(
      {
        id: editing && editing !== 'new' ? editing.id : undefined,
        input: {
          startsAt: v.startsAt.toISOString(),
          endsAt: v.endsAt ? v.endsAt.toISOString() : null,
          title: v.title.trim(),
          details: trimOrNull(v.details),
          owner: trimOrNull(v.owner),
          location: trimOrNull(v.location),
          ceremonyId: v.ceremonyId ?? null,
          done: editing && editing !== 'new' ? editing.done : false,
        },
      },
      { onSuccess: () => setEditing(null), onError },
    );

  const copy = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      void message.success('Link copied');
    } catch {
      void message.info(shareUrl);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-border-subtle bg-surface p-4">
        <p className="font-medium text-ink">Share with your vendors and family</p>
        <p className="text-xs text-ink-muted">Anyone with the link can view the run sheet, no sign-in needed. Turn the link off any time.</p>
        {shareUrl ? (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Input readOnly value={shareUrl} className="min-w-0 flex-1" onFocus={(e) => e.target.select()} />
            <Button icon={<Copy className="h-4 w-4" />} onClick={() => void copy()}>
              Copy
            </Button>
            <a href={whatsappHref('', `Day-of run sheet for ${data.event.coupleNames}'s wedding: ${shareUrl}`)} target="_blank" rel="noopener noreferrer">
              <Button icon={<MessageCircle className="h-4 w-4" />}>WhatsApp</Button>
            </a>
            <a href={shareUrl} target="_blank" rel="noopener noreferrer">
              <Button icon={<ExternalLink className="h-4 w-4" />}>Open</Button>
            </a>
            <Popconfirm title="Turn off this link?" description="People with the old link will no longer see the run sheet." onConfirm={() => unshare.mutate(undefined, { onError })}>
              <Button danger icon={<Link2Off className="h-4 w-4" />} loading={unshare.isPending}>
                Turn off
              </Button>
            </Popconfirm>
          </div>
        ) : (
          <Button className="mt-3" icon={<Link2 className="h-4 w-4" />} loading={share.isPending} onClick={() => share.mutate(undefined, { onError })}>
            Create share link
          </Button>
        )}
      </div>

      <div className="flex items-center justify-between">
        <p className="font-serif text-lg font-semibold text-ink">Day-of timeline</p>
        <WedoraButton onClick={() => openForm('new')}>
          <Plus className="h-4 w-4" /> Add slot
        </WedoraButton>
      </div>

      {days.length === 0 ? (
        <EmptyState
          title="No run sheet yet"
          description="Plan the day minute by minute: baraat arrival, muhurtham, lunch, photos, vidaai. Add who is responsible for each slot."
        />
      ) : (
        days.map(([day, items]) => (
          <div key={day} className="rounded-2xl border border-border-subtle bg-surface">
            <p className="border-b border-border-subtle px-4 py-2 text-sm font-semibold text-ink">{dayjs(day).format('dddd, D MMMM YYYY')}</p>
            <ul>
              {items.map((r) => (
                <li key={r.id} className="flex items-start gap-3 border-t border-border-subtle px-4 py-3 first:border-t-0">
                  <Checkbox checked={r.done} onChange={(e) => setDone.mutate({ id: r.id, done: e.target.checked }, { onError })} aria-label="Mark done" className="mt-0.5" />
                  <div className="w-20 shrink-0 text-sm font-semibold text-ink">
                    {dayjs(r.startsAt).format('h:mm A')}
                    {r.endsAt ? <span className="block text-xs font-normal text-ink-muted">to {dayjs(r.endsAt).format('h:mm A')}</span> : null}
                  </div>
                  <button type="button" className="min-w-0 flex-1 cursor-pointer text-left" onClick={() => openForm(r)}>
                    <p className={`font-medium ${r.done ? 'text-ink-muted line-through' : 'text-ink'}`}>{r.title}</p>
                    <p className="text-xs text-ink-muted">
                      {[r.ceremonyId ? ceremonyName[r.ceremonyId] : null, r.location, r.owner ? `Owner: ${r.owner}` : null].filter(Boolean).join(' · ')}
                    </p>
                    {r.details ? <p className="mt-0.5 whitespace-pre-line text-xs text-ink-secondary">{r.details}</p> : null}
                  </button>
                  <Popconfirm title="Delete this slot?" onConfirm={() => remove.mutate(r.id, { onError })}>
                    <Button type="text" size="small" danger icon={<Trash2 className="h-4 w-4" />} aria-label="Delete slot" />
                  </Popconfirm>
                </li>
              ))}
            </ul>
          </div>
        ))
      )}

      <Modal
        open={editing !== null}
        title={editing === 'new' ? 'Add run sheet slot' : 'Edit slot'}
        onCancel={() => setEditing(null)}
        onOk={() => form.submit()}
        okText="Save"
        confirmLoading={save.isPending}
        destroyOnHidden
      >
        <Form form={form} layout="vertical" requiredMark={false} onFinish={submit} preserve={false} initialValues={initial}>
          <Form.Item name="title" label="What happens" rules={[{ required: true, whitespace: true, message: 'Describe this slot' }]}>
            <Input maxLength={200} placeholder="Baraat reaches the venue" />
          </Form.Item>
          <div className="grid grid-cols-2 gap-x-3">
            <Form.Item name="startsAt" label="Starts" rules={[{ required: true, message: 'Pick a time' }]}>
              <DatePicker showTime={{ format: 'h:mm A', minuteStep: 5 }} format="D MMM, h:mm A" className="!w-full" />
            </Form.Item>
            <Form.Item
              name="endsAt"
              label="Ends"
              dependencies={['startsAt']}
              rules={[
                ({ getFieldValue }) => ({
                  validator: (_, v: Dayjs | null) =>
                    !v || !getFieldValue('startsAt') || v.isAfter(getFieldValue('startsAt'))
                      ? Promise.resolve()
                      : Promise.reject(new Error('Must be after the start')),
                }),
              ]}
            >
              <DatePicker showTime={{ format: 'h:mm A', minuteStep: 5 }} format="D MMM, h:mm A" className="!w-full" />
            </Form.Item>
            <Form.Item name="owner" label="Who is responsible">
              <Input maxLength={120} placeholder="Uncle Ravi / decorator" />
            </Form.Item>
            <Form.Item name="location" label="Where">
              <Input maxLength={200} placeholder="Main hall entrance" />
            </Form.Item>
          </div>
          <Form.Item name="ceremonyId" label="Function">
            <Select allowClear placeholder="None" options={ceremonies.map((c) => ({ value: c.id, label: c.name }))} />
          </Form.Item>
          <Form.Item name="details" label="Details">
            <Input.TextArea rows={2} maxLength={2000} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
