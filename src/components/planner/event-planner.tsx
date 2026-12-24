'use client';

import {
  App,
  Button,
  Checkbox,
  DatePicker,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Progress,
  Segmented,
  Select,
  Switch,
  Tabs,
  Tag,
} from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import {
  BadgeCheck,
  ClipboardList,
  Handshake,
  UsersRound,
  Building2,
  CalendarClock,
  CalendarHeart,
  ListChecks,
  MapPin,
  Navigation,
  Pencil,
  Plus,
  Search,
  Shirt,
  Sparkles,
  Trash2,
  Wallet,
} from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import type {
  BudgetCategory,
  BudgetLineItem,
  BudgetSummary,
  CeremonyItem,
  CeremonyType,
  LinkedVenueSummary,
  PlannerOverview,
  PlannerTaskCategory,
  PlannerTaskItem,
  PlannerTaskStatus,
} from '@wedora/shared-types';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/state-feedback';
import { Headcount, RemindersSwitch, RunSheet, Vendors } from '@/components/planner/planner-phase2';
import { CelebrationBurst } from '@/components/brand/worlds';
import { WedoraButton } from '@/components/ui/wedora-button';
import { usePlanner, usePlannerMutation, useVenueSearch } from '@/hooks/use-venues';
import { formatDate } from '@/lib/format';
import {
  BUDGET_CATEGORY_LABELS,
  CEREMONY_TYPE_LABELS,
  TASK_CATEGORY_LABELS,
  directionsUrl,
  formatRupees,
  options,
  venueCapacity,
  venuePhotoSrc,
} from '@/lib/venues';
import { plannerApi, type BudgetItemInput, type CeremonyInput, type TaskInput } from '@/services/venues.service';

const errorText = (e: unknown, fallback: string) => (e instanceof Error ? e.message : fallback);

export function EventPlanner({ eventId }: { eventId: string }) {
  const { data, isLoading, isError, error, refetch } = usePlanner(eventId);
  const [tab, setTab] = useState('ceremonies');

  if (isLoading) return <LoadingState label="Opening your wedding planner…" />;
  if (isError || !data) {
    return <ErrorState message={errorText(error, 'You do not have access to this planner')} onRetry={() => void refetch()} />;
  }

  const days = dayjs(data.event.weddingDate).startOf('day').diff(dayjs().startOf('day'), 'day');
  const done = data.tasks.filter((t) => t.status === 'DONE').length;

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-2xl bg-[image:var(--brand-gradient)] p-6 text-white shadow-[var(--shadow-gold)]">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/80">Wedding planner</p>
        <h1 className="mt-1 font-serif text-3xl font-semibold">{data.event.coupleNames}</h1>
        <p className="mt-1 text-sm text-white/85">
          {formatDate(data.event.weddingDate)}
          {data.event.venueName ? ` · ${data.event.venueName}${data.event.venueCity ? `, ${data.event.venueCity}` : ''}` : ''}
        </p>
        <div className="mt-4 grid grid-cols-3 gap-3 text-center sm:max-w-lg">
          <Stat label={days >= 0 ? 'days to go' : 'days ago'} value={Math.abs(days).toString()} />
          <Stat label="tasks done" value={`${done}/${data.tasks.length}`} />
          <Stat label="functions" value={data.ceremonies.length.toString()} />
        </div>
      </section>

      <VenueLink eventId={eventId} venue={data.venue} />
      <RemindersSwitch eventId={eventId} enabled={data.settings.remindersEnabled} />

      <Tabs
        activeKey={tab}
        onChange={setTab}
        items={[
          {
            key: 'ceremonies',
            label: (
              <span className="flex items-center gap-1.5">
                <CalendarHeart className="h-4 w-4" /> Functions
              </span>
            ),
            children: <Ceremonies eventId={eventId} data={data} />,
          },
          {
            key: 'checklist',
            label: (
              <span className="flex items-center gap-1.5">
                <ListChecks className="h-4 w-4" /> Checklist
              </span>
            ),
            children: <Checklist eventId={eventId} tasks={data.tasks} />,
          },
          {
            key: 'budget',
            label: (
              <span className="flex items-center gap-1.5">
                <Wallet className="h-4 w-4" /> Budget
              </span>
            ),
            children: <Budget eventId={eventId} budget={data.budget} onOpenVendors={() => setTab('vendors')} />,
          },
          {
            key: 'vendors',
            label: (
              <span className="flex items-center gap-1.5">
                <Handshake className="h-4 w-4" /> Vendors
              </span>
            ),
            children: <Vendors eventId={eventId} vendors={data.vendors} />,
          },
          {
            key: 'guests',
            label: (
              <span className="flex items-center gap-1.5">
                <UsersRound className="h-4 w-4" /> Headcount
              </span>
            ),
            children: <Headcount eventId={eventId} />,
          },
          {
            key: 'run-sheet',
            label: (
              <span className="flex items-center gap-1.5">
                <ClipboardList className="h-4 w-4" /> Run sheet
              </span>
            ),
            children: <RunSheet eventId={eventId} data={data} />,
          },
        ]}
      />
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-white/15 px-2 py-2.5 backdrop-blur">
      <p className="text-2xl font-semibold">{value}</p>
      <p className="text-[11px] uppercase tracking-wide text-white/80">{label}</p>
    </div>
  );
}

// ---- Venue link -------------------------------------------------------------------------------

function VenueLink({ eventId, venue }: { eventId: string; venue: LinkedVenueSummary | null }) {
  const { message } = App.useApp();
  const [open, setOpen] = useState(false);
  const setVenue = usePlannerMutation(eventId, (venueId: string | null) => plannerApi.setVenue(eventId, venueId));

  const cover = venuePhotoSrc(venue?.coverPhotoUrl);
  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-border-subtle bg-surface p-4 sm:flex-row sm:items-center">
      {venue ? (
        <>
          <div className="h-24 w-full shrink-0 overflow-hidden rounded-xl bg-subtle sm:w-36">
            {cover ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={cover} alt="" className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center">
                <Building2 className="h-8 w-8 text-gold/60" />
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-gold">Wedding venue</p>
            <p className="flex items-center gap-1 font-serif text-xl font-semibold text-ink">
              {venue.name}
              {venue.isVerified ? <BadgeCheck className="h-4 w-4 text-gold" /> : null}
            </p>
            <p className="text-sm text-ink-secondary">{[venue.addressLine, venue.area, venue.city].filter(Boolean).join(', ')}</p>
            <p className="text-xs text-ink-muted">{venueCapacity(venue)}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {venue.isPublic ? (
              <Link href={`/venues/${venue.slug}`}>
                <Button>View</Button>
              </Link>
            ) : null}
            <a href={directionsUrl(venue)} target="_blank" rel="noopener noreferrer">
              <Button icon={<Navigation className="h-4 w-4" />}>Directions</Button>
            </a>
            <Button onClick={() => setOpen(true)}>Change</Button>
          </div>
        </>
      ) : (
        <>
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-surface-tinted">
            <Building2 className="h-6 w-6 text-gold" />
          </div>
          <div className="flex-1">
            <p className="font-serif text-lg font-semibold text-ink">Pick your wedding venue</p>
            <p className="text-sm text-ink-secondary">Link a hall from the Wedora directory. Guests see it with a map and directions.</p>
          </div>
          <div className="flex gap-2">
            <Link href="/venues" target="_blank">
              <Button>Browse venues</Button>
            </Link>
            <WedoraButton onClick={() => setOpen(true)}>
              <Search className="h-4 w-4" /> Choose venue
            </WedoraButton>
          </div>
        </>
      )}
      <VenuePicker
        open={open}
        onClose={() => setOpen(false)}
        currentId={venue?.id}
        onPick={(id) =>
          setVenue.mutate(id, {
            onSuccess: () => {
              void message.success(id ? 'Wedding venue saved' : 'Venue removed');
              setOpen(false);
            },
            onError: (e) => void message.error(errorText(e, 'Could not save the venue')),
          })
        }
      />
    </section>
  );
}

function VenuePicker({
  open,
  onClose,
  onPick,
  currentId,
}: {
  open: boolean;
  onClose: () => void;
  onPick: (venueId: string | null) => void;
  currentId?: string;
}) {
  const [q, setQ] = useState('');
  const { data, isFetching } = useVenueSearch({ q: q || undefined, limit: 20, page: 1 });
  return (
    <Modal open={open} onCancel={onClose} footer={null} title="Choose the wedding venue" destroyOnHidden>
      <Input.Search placeholder="Search hall name, area or city" allowClear onSearch={(v) => setQ(v.trim())} loading={isFetching} className="mb-3" />
      <ul className="max-h-[50vh] space-y-2 overflow-y-auto">
        {(data?.items ?? []).map((v) => (
          <li key={v.id}>
            <button
              type="button"
              onClick={() => onPick(v.id)}
              className={`flex w-full cursor-pointer items-center gap-3 rounded-xl border p-2 text-left hover:border-border-gold ${v.id === currentId ? 'border-primary' : 'border-border-subtle'}`}
            >
              <div className="h-12 w-16 shrink-0 overflow-hidden rounded-lg bg-subtle">
                {v.coverPhotoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={venuePhotoSrc(v.coverPhotoUrl) as string} alt="" className="h-full w-full object-cover" />
                ) : null}
              </div>
              <div className="min-w-0">
                <p className="truncate font-medium text-ink">{v.name}</p>
                <p className="truncate text-xs text-ink-muted">
                  {v.venueTypeLabel} · {[v.area, v.city].filter(Boolean).join(', ')}
                </p>
              </div>
            </button>
          </li>
        ))}
        {data && data.items.length === 0 ? <p className="py-6 text-center text-sm text-ink-muted">No venues found</p> : null}
      </ul>
      {currentId ? (
        <Button danger type="text" className="mt-3" onClick={() => onPick(null)}>
          Remove linked venue
        </Button>
      ) : null}
    </Modal>
  );
}

// ---- Ceremonies -------------------------------------------------------------------------------

interface CeremonyForm {
  name: string;
  ceremonyType: CeremonyType;
  startsAt: Dayjs;
  endsAt?: Dayjs | null;
  where: 'VENUE' | 'OTHER';
  locationText?: string;
  dressCode?: string;
  notes?: string;
  visibleToGuests: boolean;
}

function Ceremonies({ eventId, data }: { eventId: string; data: PlannerOverview }) {
  const { message } = App.useApp();
  const [editing, setEditing] = useState<CeremonyItem | 'new' | null>(null);
  const [form] = Form.useForm<CeremonyForm>();
  const where = Form.useWatch('where', form);
  const save = usePlannerMutation(eventId, ({ id, input }: { id?: string; input: CeremonyInput }) =>
    id ? plannerApi.updateCeremony(eventId, id, input) : plannerApi.createCeremony(eventId, input),
  );
  const remove = usePlannerMutation(eventId, (id: string) => plannerApi.deleteCeremony(eventId, id));
  const venue = data.venue;

  const [initial, setInitial] = useState<Partial<CeremonyForm>>({});
  const openForm = (c: CeremonyItem | 'new') => {
    setEditing(c);
    if (c === 'new') {
      setInitial({
        ceremonyType: 'WEDDING',
        startsAt: dayjs(data.event.weddingDate),
        where: venue ? 'VENUE' : 'OTHER',
        visibleToGuests: true,
      });
    } else {
      setInitial({
        name: c.name,
        ceremonyType: c.ceremonyType,
        startsAt: dayjs(c.startsAt),
        endsAt: c.endsAt ? dayjs(c.endsAt) : null,
        where: c.venueId ? 'VENUE' : 'OTHER',
        locationText: c.locationText ?? undefined,
        dressCode: c.dressCode ?? undefined,
        notes: c.notes ?? undefined,
        visibleToGuests: c.visibleToGuests,
      });
    }
  };

  const submit = (v: CeremonyForm) => {
    const useVenue = v.where === 'VENUE' && venue;
    save.mutate(
      {
        id: editing && editing !== 'new' ? editing.id : undefined,
        input: {
          name: v.name.trim(),
          ceremonyType: v.ceremonyType,
          startsAt: v.startsAt.toISOString(),
          endsAt: v.endsAt ? v.endsAt.toISOString() : null,
          venueId: useVenue ? venue.id : editing && editing !== 'new' && v.where === 'VENUE' ? editing.venueId : null,
          locationText: v.locationText?.trim() || null,
          dressCode: v.dressCode?.trim() || null,
          notes: v.notes?.trim() || null,
          visibleToGuests: v.visibleToGuests,
        },
      },
      {
        onSuccess: () => {
          void message.success('Saved');
          setEditing(null);
        },
        onError: (e) => void message.error(errorText(e, 'Could not save')),
      },
    );
  };

  const byDay = useMemo(() => {
    const groups = new Map<string, CeremonyItem[]>();
    for (const c of data.ceremonies) {
      const key = dayjs(c.startsAt).format('YYYY-MM-DD');
      groups.set(key, [...(groups.get(key) ?? []), c]);
    }
    return Array.from(groups.entries());
  }, [data.ceremonies]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-ink-secondary">Engagement, mehendi, sangeet, muhurtham, reception… Guests see the ones you mark visible.</p>
        <WedoraButton onClick={() => openForm('new')}>
          <Plus className="h-4 w-4" /> Add function
        </WedoraButton>
      </div>
      {data.ceremonies.length === 0 ? (
        <EmptyState title="No functions yet" description="Add each function with its date, time and place to build your wedding schedule." />
      ) : (
        <div className="space-y-5">
          {byDay.map(([day, items]) => (
            <div key={day}>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gold">{dayjs(day).format('dddd, D MMM YYYY')}</p>
              <ol className="space-y-2 border-l-2 border-border-gold/50 pl-4">
                {items.map((c) => (
                  <li key={c.id} className="relative rounded-xl border border-border-subtle bg-surface p-3">
                    <span className="absolute -left-[23px] top-4 h-3 w-3 rounded-full bg-[image:var(--brand-gradient)] ring-4 ring-canvas" />
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-serif text-lg font-semibold text-ink">
                          {c.name}{' '}
                          <Tag className="!ml-1 align-middle">{CEREMONY_TYPE_LABELS[c.ceremonyType]}</Tag>
                          {!c.visibleToGuests ? <Tag color="default">Private</Tag> : null}
                        </p>
                        <p className="flex items-center gap-1 text-sm text-ink-secondary">
                          <CalendarClock className="h-4 w-4" />
                          {dayjs(c.startsAt).format('h:mm A')}
                          {c.endsAt ? ` – ${dayjs(c.endsAt).format('h:mm A')}` : ''}
                        </p>
                        {c.venueName || c.locationText ? (
                          <p className="flex items-center gap-1 text-sm text-ink-secondary">
                            <MapPin className="h-4 w-4" /> {[c.venueName, c.locationText].filter(Boolean).join(' · ')}
                          </p>
                        ) : null}
                        {c.dressCode ? (
                          <p className="flex items-center gap-1 text-sm text-ink-secondary">
                            <Shirt className="h-4 w-4" /> {c.dressCode}
                          </p>
                        ) : null}
                        {c.notes ? <p className="mt-1 text-xs text-ink-muted">{c.notes}</p> : null}
                      </div>
                      <div className="flex gap-1">
                        <Button type="text" icon={<Pencil className="h-4 w-4" />} onClick={() => openForm(c)} aria-label="Edit" />
                        <Popconfirm title="Delete this function?" onConfirm={() => remove.mutate(c.id)}>
                          <Button type="text" danger icon={<Trash2 className="h-4 w-4" />} aria-label="Delete" />
                        </Popconfirm>
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={editing !== null}
        title={editing === 'new' ? 'Add function' : 'Edit function'}
        onCancel={() => setEditing(null)}
        onOk={() => form.submit()}
        okText="Save"
        confirmLoading={save.isPending}
        destroyOnHidden
      >
        <Form form={form} layout="vertical" requiredMark={false} onFinish={submit} preserve={false} initialValues={initial}>
          <div className="grid grid-cols-2 gap-x-3">
            <Form.Item name="ceremonyType" label="Type">
              <Select
                options={options(CEREMONY_TYPE_LABELS)}
                onChange={(t: CeremonyType) => {
                  if (!form.getFieldValue('name')) form.setFieldValue('name', CEREMONY_TYPE_LABELS[t]);
                }}
              />
            </Form.Item>
            <Form.Item name="name" label="Name" rules={[{ required: true, whitespace: true, message: 'Enter a name' }]}>
              <Input maxLength={120} placeholder="Mehendi" />
            </Form.Item>
            <Form.Item name="startsAt" label="Starts" rules={[{ required: true, message: 'Pick a start time' }]}>
              <DatePicker showTime={{ format: 'h:mm A', minuteStep: 5 }} format="DD MMM YYYY, h:mm A" className="!w-full" />
            </Form.Item>
            <Form.Item
              name="endsAt"
              label="Ends"
              dependencies={['startsAt']}
              rules={[
                ({ getFieldValue }) => ({
                  validator: (_, value?: Dayjs | null) =>
                    !value || !getFieldValue('startsAt') || value.isAfter(getFieldValue('startsAt'))
                      ? Promise.resolve()
                      : Promise.reject(new Error('Must be after the start')),
                }),
              ]}
            >
              <DatePicker showTime={{ format: 'h:mm A', minuteStep: 5 }} format="DD MMM YYYY, h:mm A" className="!w-full" />
            </Form.Item>
          </div>
          <Form.Item name="where" label="Where">
            <Segmented
              block
              options={[
                { value: 'VENUE', label: venue ? `At ${venue.name}` : 'Wedding venue', disabled: !venue },
                { value: 'OTHER', label: 'Somewhere else' },
              ]}
            />
          </Form.Item>
          <Form.Item name="locationText" label={where === 'VENUE' ? 'Hall / spot (optional)' : 'Place'}>
            <Input maxLength={255} placeholder={where === 'VENUE' ? 'Dining hall, lawn…' : "Bride's home, temple…"} />
          </Form.Item>
          <Form.Item name="dressCode" label="Dress code">
            <Input maxLength={120} placeholder="Shades of yellow" />
          </Form.Item>
          <Form.Item name="notes" label="Notes">
            <Input.TextArea rows={2} maxLength={2000} />
          </Form.Item>
          <Form.Item name="visibleToGuests" label="Show to guests" valuePropName="checked">
            <Switch />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

// ---- Checklist --------------------------------------------------------------------------------

interface TaskForm {
  title: string;
  category: PlannerTaskCategory;
  dueDate?: Dayjs | null;
  status: PlannerTaskStatus;
  assignee?: string;
  notes?: string;
}

function Checklist({ eventId, tasks }: { eventId: string; tasks: PlannerTaskItem[] }) {
  const { message } = App.useApp();
  const [filter, setFilter] = useState<'open' | 'all' | 'done'>('open');
  const [category, setCategory] = useState<PlannerTaskCategory | undefined>();
  const [editing, setEditing] = useState<PlannerTaskItem | 'new' | null>(null);
  const [form] = Form.useForm<TaskForm>();
  const template = usePlannerMutation(eventId, () => plannerApi.applyTemplate(eventId));
  const [burst, setBurst] = useState<{ id: string; n: number } | null>(null);
  const setStatus = usePlannerMutation(eventId, ({ id, status }: { id: string; status: PlannerTaskStatus }) =>
    plannerApi.setTaskStatus(eventId, id, status),
  );
  const save = usePlannerMutation(eventId, ({ id, input }: { id?: string; input: TaskInput }) =>
    id ? plannerApi.updateTask(eventId, id, input) : plannerApi.createTask(eventId, input),
  );
  const remove = usePlannerMutation(eventId, (id: string) => plannerApi.deleteTask(eventId, id));

  const done = tasks.filter((t) => t.status === 'DONE').length;
  const today = dayjs().format('YYYY-MM-DD');
  const visible = tasks.filter(
    (t) =>
      (filter === 'all' || (filter === 'done' ? t.status === 'DONE' : t.status !== 'DONE')) && (!category || t.category === category),
  );

  const [initial, setInitial] = useState<Partial<TaskForm>>({});
  const openForm = (t: PlannerTaskItem | 'new') => {
    setEditing(t);
    setInitial(
      t === 'new'
        ? { category: 'OTHER', status: 'TODO' }
        : {
            title: t.title,
            category: t.category,
            status: t.status,
            dueDate: t.dueDate ? dayjs(t.dueDate) : null,
            assignee: t.assignee ?? undefined,
            notes: t.notes ?? undefined,
          },
    );
  };

  const submit = (v: TaskForm) =>
    save.mutate(
      {
        id: editing && editing !== 'new' ? editing.id : undefined,
        input: {
          title: v.title.trim(),
          category: v.category,
          status: v.status,
          dueDate: v.dueDate ? v.dueDate.format('YYYY-MM-DD') : null,
          assignee: v.assignee?.trim() || null,
          notes: v.notes?.trim() || null,
        },
      },
      {
        onSuccess: () => setEditing(null),
        onError: (e) => void message.error(errorText(e, 'Could not save')),
      },
    );

  const applyTemplate = () =>
    template.mutate(undefined, {
      onSuccess: () => void message.success('Indian wedding checklist added'),
      onError: (e) => void message.error(errorText(e, 'Could not add the checklist')),
    });

  return (
    <div className="space-y-4">
      {tasks.length ? (
        <div className="rounded-2xl border border-border-subtle bg-surface p-4">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium text-ink">
              {done} of {tasks.length} done
            </span>
            <span className="text-ink-muted">{tasks.filter((t) => t.status !== 'DONE' && t.dueDate && t.dueDate < today).length} overdue</span>
          </div>
          <Progress percent={Math.round((done / tasks.length) * 100)} strokeColor={{ from: '#E0263F', to: '#D4920A' }} showInfo={false} />
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          <Segmented
            value={filter}
            onChange={(v) => setFilter(v as typeof filter)}
            options={[
              { value: 'open', label: 'To do' },
              { value: 'done', label: 'Done' },
              { value: 'all', label: 'All' },
            ]}
          />
          <Select allowClear placeholder="All categories" value={category} onChange={setCategory} options={options(TASK_CATEGORY_LABELS)} className="w-44" />
        </div>
        <div className="flex gap-2">
          <Button icon={<Sparkles className="h-4 w-4" />} onClick={applyTemplate} loading={template.isPending}>
            {tasks.length ? 'Add missing template tasks' : 'Use Indian wedding checklist'}
          </Button>
          <WedoraButton onClick={() => openForm('new')}>
            <Plus className="h-4 w-4" /> Add task
          </WedoraButton>
        </div>
      </div>

      {tasks.length === 0 ? (
        <EmptyState
          title="Start with a ready checklist"
          description="Get a classic Indian wedding to-do list (venue, caterer, muhurtham, invitations, return gifts…) with due dates counted back from your wedding day."
          action={
            <WedoraButton onClick={applyTemplate} disabled={template.isPending}>
              <Sparkles className="h-4 w-4" /> Use Indian wedding checklist
            </WedoraButton>
          }
        />
      ) : visible.length === 0 ? (
        <p className="py-8 text-center text-sm text-ink-muted">{filter === 'open' ? 'Everything here is done. 🎉' : 'Nothing here yet.'}</p>
      ) : (
        <ul className="divide-y divide-border-subtle overflow-hidden rounded-2xl border border-border-subtle bg-surface">
          {visible.map((t) => {
            const overdue = t.status !== 'DONE' && t.dueDate && t.dueDate < today;
            return (
              <li key={t.id} className="flex items-start gap-3 p-3">
                <span className="relative mt-0.5">
                  <Checkbox
                    checked={t.status === 'DONE'}
                    onChange={(e) => {
                      if (e.target.checked) setBurst((b) => ({ id: t.id, n: (b?.n ?? 0) + 1 }));
                      setStatus.mutate({ id: t.id, status: e.target.checked ? 'DONE' : 'TODO' });
                    }}
                    aria-label={`Mark ${t.title} done`}
                  />
                  {burst?.id === t.id ? <CelebrationBurst key={burst.n} kind="confetti" count={12} /> : null}
                </span>
                <button type="button" onClick={() => openForm(t)} className="min-w-0 flex-1 cursor-pointer text-left">
                  <p className={`text-sm font-medium ${t.status === 'DONE' ? 'text-ink-muted line-through' : 'text-ink'}`}>{t.title}</p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-ink-muted">
                    <span>{TASK_CATEGORY_LABELS[t.category]}</span>
                    {t.dueDate ? <span className={overdue ? 'font-semibold text-primary' : ''}>Due {formatDate(t.dueDate)}</span> : null}
                    {t.assignee ? <span>· {t.assignee}</span> : null}
                    {t.status === 'IN_PROGRESS' ? <Tag color="blue" className="!m-0">In progress</Tag> : null}
                  </p>
                </button>
                <Popconfirm title="Delete this task?" onConfirm={() => remove.mutate(t.id)}>
                  <Button type="text" size="small" danger icon={<Trash2 className="h-4 w-4" />} aria-label="Delete task" />
                </Popconfirm>
              </li>
            );
          })}
        </ul>
      )}

      <Modal
        open={editing !== null}
        title={editing === 'new' ? 'Add task' : 'Edit task'}
        onCancel={() => setEditing(null)}
        onOk={() => form.submit()}
        okText="Save"
        confirmLoading={save.isPending}
        destroyOnHidden
      >
        <Form form={form} layout="vertical" requiredMark={false} onFinish={submit} preserve={false} initialValues={initial}>
          <Form.Item name="title" label="Task" rules={[{ required: true, whitespace: true, message: 'Enter the task' }]}>
            <Input maxLength={200} />
          </Form.Item>
          <div className="grid grid-cols-2 gap-x-3">
            <Form.Item name="category" label="Category">
              <Select options={options(TASK_CATEGORY_LABELS)} />
            </Form.Item>
            <Form.Item name="status" label="Status">
              <Select
                options={[
                  { value: 'TODO', label: 'To do' },
                  { value: 'IN_PROGRESS', label: 'In progress' },
                  { value: 'DONE', label: 'Done' },
                ]}
              />
            </Form.Item>
            <Form.Item name="dueDate" label="Due date">
              <DatePicker format="DD MMM YYYY" className="!w-full" />
            </Form.Item>
            <Form.Item name="assignee" label="Who's on it">
              <Input maxLength={120} placeholder="Appa, cousin Ravi…" />
            </Form.Item>
          </div>
          <Form.Item name="notes" label="Notes">
            <Input.TextArea rows={2} maxLength={2000} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

// ---- Budget -----------------------------------------------------------------------------------

interface BudgetForm {
  category: BudgetCategory;
  title: string;
  estimatedRupees?: number | null;
  actualRupees?: number | null;
  paidRupees?: number | null;
  vendorName?: string;
  dueDate?: Dayjs | null;
  notes?: string;
}

const rupeeInput = {
  min: 0,
  step: 1000,
  className: '!w-full',
  formatter: (v?: number | string) => (v || v === 0 ? Number(v).toLocaleString('en-IN') : ''),
  parser: (v?: string) => Number((v ?? '').replace(/[^\d]/g, '')),
};

function Budget({ eventId, budget, onOpenVendors }: { eventId: string; budget: BudgetSummary; onOpenVendors: () => void }) {
  const { message } = App.useApp();
  const [total, setTotal] = useState<number | null>(budget.totalRupees);
  const [editing, setEditing] = useState<BudgetLineItem | 'new' | null>(null);
  const [form] = Form.useForm<BudgetForm>();
  const saveTotal = usePlannerMutation(eventId, (value: number | null) => plannerApi.setBudgetTotal(eventId, value));
  const save = usePlannerMutation(eventId, ({ id, input }: { id?: string; input: BudgetItemInput }) =>
    id ? plannerApi.updateBudgetItem(eventId, id, input) : plannerApi.createBudgetItem(eventId, input),
  );
  const remove = usePlannerMutation(eventId, (id: string) => plannerApi.deleteBudgetItem(eventId, id));

  const [initial, setInitial] = useState<Partial<BudgetForm>>({});
  const openForm = (b: BudgetLineItem | 'new') => {
    setEditing(b);
    setInitial(
      b === 'new'
        ? { category: 'VENUE', estimatedRupees: null, paidRupees: 0 }
        : {
            category: b.category,
            title: b.title,
            estimatedRupees: b.estimatedRupees,
            actualRupees: b.actualRupees,
            paidRupees: b.paidRupees,
            vendorName: b.vendorName ?? undefined,
            dueDate: b.dueDate ? dayjs(b.dueDate) : null,
            notes: b.notes ?? undefined,
          },
    );
  };

  const submit = (v: BudgetForm) =>
    save.mutate(
      {
        id: editing && editing !== 'new' ? editing.id : undefined,
        input: {
          category: v.category,
          title: v.title.trim(),
          estimatedRupees: v.estimatedRupees ?? 0,
          actualRupees: v.actualRupees ?? null,
          paidRupees: v.paidRupees ?? 0,
          vendorName: v.vendorName?.trim() || null,
          dueDate: v.dueDate ? v.dueDate.format('YYYY-MM-DD') : null,
          notes: v.notes?.trim() || null,
        },
      },
      {
        onSuccess: () => setEditing(null),
        onError: (e) => void message.error(errorText(e, 'Could not save')),
      },
    );

  const over = budget.remainingRupees !== null && budget.remainingRupees < 0;
  const spendPct = budget.totalRupees ? Math.min(100, Math.round((budget.expectedSpendRupees / budget.totalRupees) * 100)) : 0;
  const maxCat = Math.max(1, ...budget.byCategory.map((c) => c.actualRupees));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-border-subtle bg-surface p-4">
        <div className="flex-1">
          <p className="mb-1 text-sm font-medium text-ink">Total wedding budget</p>
          <InputNumber<number> {...rupeeInput} step={50000} value={total} onChange={(v) => setTotal(v)} placeholder="e.g. 15,00,000" prefix="₹" className="!w-full sm:!w-64" />
        </div>
        <Button
          type="primary"
          loading={saveTotal.isPending}
          disabled={total === budget.totalRupees}
          onClick={() => saveTotal.mutate(total, { onSuccess: () => void message.success('Budget saved') })}
        >
          Save budget
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Money label="Budget" value={budget.totalRupees} />
        <Money label="Expected spend" value={budget.expectedSpendRupees} />
        <Money label="Paid so far" value={budget.paidRupees} />
        <Money label={over ? 'Over budget by' : 'Left in budget'} value={budget.remainingRupees === null ? null : Math.abs(budget.remainingRupees)} danger={over} />
      </div>
      {budget.totalRupees ? (
        <Progress percent={spendPct} status={over ? 'exception' : 'normal'} strokeColor={over ? undefined : { from: '#E0263F', to: '#D4920A' }} format={() => `${spendPct}% planned`} />
      ) : null}
      {budget.balanceDueRupees > 0 ? (
        <p className="text-sm text-ink-secondary">
          Balance still to pay vendors: <span className="font-semibold text-ink">{formatRupees(budget.balanceDueRupees)}</span>
        </p>
      ) : null}

      {budget.byCategory.length ? (
        <div className="space-y-2 rounded-2xl border border-border-subtle bg-surface p-4">
          <p className="text-sm font-medium text-ink">By category</p>
          {budget.byCategory
            .slice()
            .sort((a, b) => b.actualRupees - a.actualRupees)
            .map((c) => (
              <div key={c.category} className="grid grid-cols-[110px_1fr_90px] items-center gap-2 text-xs">
                <span className="text-ink-secondary">{BUDGET_CATEGORY_LABELS[c.category]}</span>
                <div className="h-2.5 overflow-hidden rounded-full bg-subtle">
                  <div className="h-full rounded-full bg-[image:var(--brand-gradient)]" style={{ width: `${(c.actualRupees / maxCat) * 100}%` }} />
                </div>
                <span className="text-right font-medium text-ink">{formatRupees(c.actualRupees)}</span>
              </div>
            ))}
        </div>
      ) : null}

      <div className="flex items-center justify-between">
        <p className="font-serif text-lg font-semibold text-ink">Expenses</p>
        <WedoraButton onClick={() => openForm('new')}>
          <Plus className="h-4 w-4" /> Add expense
        </WedoraButton>
      </div>
      {budget.items.length === 0 ? (
        <EmptyState title="No expenses yet" description="Add the hall, caterer, decorator, photographer… with the quote and what you've paid." />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border-subtle bg-surface">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-subtle text-left text-xs uppercase tracking-wide text-ink-muted">
              <tr>
                <th className="px-3 py-2">Item</th>
                <th className="px-3 py-2 text-right">Estimate</th>
                <th className="px-3 py-2 text-right">Final</th>
                <th className="px-3 py-2 text-right">Paid</th>
                <th className="px-3 py-2 text-right">Due</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody>
              {budget.items.map((b) => {
                const finalAmount = b.actualRupees ?? b.estimatedRupees;
                const due = Math.max(finalAmount - b.paidRupees, 0);
                const fromVendor = b.source === 'VENDOR';
                return (
                  <tr key={b.id} className="border-t border-border-subtle">
                    <td className="px-3 py-2">
                      <button type="button" className="cursor-pointer text-left" onClick={() => (fromVendor ? onOpenVendors() : openForm(b))}>
                        <p className="font-medium text-ink">
                          {b.title}
                          {fromVendor ? <Tag className="ml-2 !text-[10px]" color="green">from Vendors</Tag> : null}
                        </p>
                        <p className="text-xs text-ink-muted">
                          {BUDGET_CATEGORY_LABELS[b.category]}
                          {b.vendorName ? ` · ${b.vendorName}` : ''}
                          {b.dueDate ? ` · pay by ${formatDate(b.dueDate)}` : ''}
                        </p>
                      </button>
                    </td>
                    <td className="px-3 py-2 text-right text-ink-secondary">{formatRupees(b.estimatedRupees)}</td>
                    <td className="px-3 py-2 text-right text-ink-secondary">{b.actualRupees !== null ? formatRupees(b.actualRupees) : '—'}</td>
                    <td className="px-3 py-2 text-right text-ink-secondary">{formatRupees(b.paidRupees)}</td>
                    <td className={`px-3 py-2 text-right font-medium ${due ? 'text-ink' : 'text-emerald-600'}`}>{due ? formatRupees(due) : 'Paid'}</td>
                    <td className="px-2 py-2 text-right">
                      {fromVendor ? null : (
                        <Popconfirm title="Delete this expense?" onConfirm={() => remove.mutate(b.id)}>
                          <Button type="text" size="small" danger icon={<Trash2 className="h-4 w-4" />} aria-label="Delete expense" />
                        </Popconfirm>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={editing !== null}
        title={editing === 'new' ? 'Add expense' : 'Edit expense'}
        onCancel={() => setEditing(null)}
        onOk={() => form.submit()}
        okText="Save"
        confirmLoading={save.isPending}
        destroyOnHidden
      >
        <Form form={form} layout="vertical" requiredMark={false} onFinish={submit} preserve={false} initialValues={initial}>
          <div className="grid grid-cols-2 gap-x-3">
            <Form.Item name="category" label="Category">
              <Select options={options(BUDGET_CATEGORY_LABELS)} />
            </Form.Item>
            <Form.Item name="title" label="What" rules={[{ required: true, whitespace: true, message: 'Enter the item' }]}>
              <Input maxLength={160} placeholder="Hall rent" />
            </Form.Item>
            <Form.Item name="estimatedRupees" label="Estimate / quote (₹)">
              <InputNumber<number> {...rupeeInput} />
            </Form.Item>
            <Form.Item name="actualRupees" label="Final amount (₹)">
              <InputNumber<number> {...rupeeInput} />
            </Form.Item>
            <Form.Item name="paidRupees" label="Paid so far (₹)">
              <InputNumber<number> {...rupeeInput} />
            </Form.Item>
            <Form.Item name="dueDate" label="Pay by">
              <DatePicker format="DD MMM YYYY" className="!w-full" />
            </Form.Item>
          </div>
          <Form.Item name="vendorName" label="Vendor">
            <Input maxLength={160} />
          </Form.Item>
          <Form.Item name="notes" label="Notes">
            <Input.TextArea rows={2} maxLength={2000} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

function Money({ label, value, danger }: { label: string; value: number | null; danger?: boolean }) {
  return (
    <div className="rounded-xl border border-border-subtle bg-surface p-3">
      <p className="text-xs text-ink-muted">{label}</p>
      <p className={`mt-0.5 text-lg font-semibold ${danger ? 'text-primary' : 'text-ink'}`}>{value === null ? '—' : formatRupees(value)}</p>
    </div>
  );
}
