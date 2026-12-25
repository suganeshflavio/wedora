'use client';

import { App, Button, DatePicker, Form, Input, InputNumber, Popconfirm, Select, Switch } from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import { ArrowLeft, ArrowRight, ImagePlus, MapPinned, Plus, Search, Trash2 } from 'lucide-react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { AdminProDetail, ProCategory, ProPriceUnit, ProService, ProStatus } from '@wedora/shared-types';
import { WedoraButton } from '@/components/ui/wedora-button';
import { PRO_KEYS, useDeleteAdminPro, useSaveAdminPro } from '@/hooks/use-pros';
import { prepareProfilePhoto } from '@/lib/photo-upload';
import { FILM_LINK_PATTERN, PRICE_UNIT_LABELS, PRO_CATEGORIES, proPhotoSrc } from '@/lib/pros';
import { options } from '@/lib/venues';
import { deleteProPhoto, reorderProPhotos, uploadProPhoto, type ProInput } from '@/services/pros.service';

const VenueMap = dynamic(() => import('@/components/venues/venue-map').then((m) => m.VenueMap), {
  ssr: false,
  loading: () => <div className="h-72 animate-pulse rounded-2xl bg-subtle" />,
});

const MAX_PHOTOS = 30;

interface PackageValues {
  name: string;
  priceRupees?: number | null;
  description?: string;
  inclusionsText?: string;
}

interface FormValues {
  category: ProCategory;
  name: string;
  tagline?: string;
  description?: string;
  area?: string;
  city: string;
  state?: string;
  studioAddress?: string;
  latitude?: number | null;
  longitude?: number | null;
  phone?: string;
  whatsapp?: string;
  email?: string;
  website?: string;
  instagram?: string;
  startingPriceRupees?: number | null;
  priceUnit: ProPriceUnit;
  yearsExperience?: number | null;
  teamSize?: number | null;
  travelsOutstation: boolean;
  services: ProService[];
  languages: string[];
  filmLinks: { url: string }[];
  packages: PackageValues[];
  blockedDates: Dayjs[];
  status: ProStatus;
  isVerified: boolean;
}

function toValues(category: ProCategory, p?: AdminProDetail): Partial<FormValues> {
  if (!p) {
    return {
      category,
      priceUnit: PRO_CATEGORIES[category].defaultPriceUnit,
      travelsOutstation: true,
      services: [],
      languages: ['Tamil', 'English'],
      filmLinks: [],
      packages: [],
      blockedDates: [],
      status: 'DRAFT',
      isVerified: false,
      state: 'Tamil Nadu',
    };
  }
  return {
    category: p.category,
    name: p.name,
    tagline: p.tagline ?? undefined,
    description: p.description ?? undefined,
    area: p.area ?? undefined,
    city: p.city,
    state: p.state ?? undefined,
    studioAddress: p.studioAddress ?? undefined,
    latitude: p.latitude,
    longitude: p.longitude,
    phone: p.phone ?? undefined,
    whatsapp: p.whatsapp ?? undefined,
    email: p.email ?? undefined,
    website: p.website ?? undefined,
    instagram: p.instagram ?? undefined,
    startingPriceRupees: p.startingPriceRupees,
    priceUnit: p.priceUnit,
    yearsExperience: p.yearsExperience,
    teamSize: p.teamSize,
    travelsOutstation: p.travelsOutstation,
    services: p.services,
    languages: p.languages,
    filmLinks: p.filmLinks.map((url) => ({ url })),
    packages: p.packages.map((pk) => ({
      name: pk.name,
      priceRupees: pk.priceRupees,
      description: pk.description ?? undefined,
      inclusionsText: pk.inclusions.join('\n'),
    })),
    blockedDates: p.bookedDates.map((d) => dayjs(d)),
    status: p.status,
    isVerified: p.isVerified,
  };
}

const blank = (s?: string | null) => (s && s.trim() ? s.trim() : null);
const num = (n?: number | null) => (typeof n === 'number' && Number.isFinite(n) ? n : null);

function toInput(v: FormValues): ProInput {
  return {
    category: v.category,
    name: v.name.trim(),
    tagline: blank(v.tagline),
    description: blank(v.description),
    area: blank(v.area),
    city: v.city.trim(),
    state: blank(v.state),
    studioAddress: blank(v.studioAddress),
    latitude: num(v.latitude),
    longitude: num(v.longitude),
    phone: blank(v.phone),
    whatsapp: blank(v.whatsapp),
    email: blank(v.email),
    website: blank(v.website),
    instagram: blank(v.instagram),
    startingPriceRupees: num(v.startingPriceRupees),
    priceUnit: v.priceUnit,
    yearsExperience: num(v.yearsExperience),
    teamSize: num(v.teamSize),
    travelsOutstation: Boolean(v.travelsOutstation),
    services: v.services ?? [],
    languages: (v.languages ?? []).map((l) => l.trim()).filter(Boolean),
    filmLinks: (v.filmLinks ?? []).map((f) => f?.url?.trim()).filter((u): u is string => Boolean(u)),
    packages: (v.packages ?? [])
      .filter((p) => p?.name?.trim())
      .map((p) => ({
        name: p.name.trim(),
        priceRupees: num(p.priceRupees),
        description: blank(p.description),
        inclusions: (p.inclusionsText ?? '')
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 15),
      })),
    blockedDates: Array.from(new Set((v.blockedDates ?? []).map((d) => d.format('YYYY-MM-DD')))).sort(),
    status: v.status,
    isVerified: Boolean(v.isVerified),
  };
}

const rupee = {
  min: 0,
  step: 1000,
  className: '!w-full',
  formatter: (v?: number | string) => (v ? Number(v).toLocaleString('en-IN') : ''),
  parser: (v?: string) => Number((v ?? '').replace(/[^\d]/g, '')),
};

export function AdminProForm({ pro, category: initialCategory = 'PHOTOGRAPHY' }: { pro?: AdminProDetail; category?: ProCategory }) {
  const { message } = App.useApp();
  const router = useRouter();
  const [form] = Form.useForm<FormValues>();
  const save = useSaveAdminPro();
  const remove = useDeleteAdminPro();
  const category = (Form.useWatch('category', form) ?? pro?.category ?? initialCategory) as ProCategory;
  const lat = Form.useWatch('latitude', form);
  const lng = Form.useWatch('longitude', form);
  const [geocoding, setGeocoding] = useState(false);
  const config = PRO_CATEGORIES[category];

  const onFinish = (values: FormValues) => {
    save.mutate(
      { id: pro?.id, input: toInput(values) },
      {
        onSuccess: (saved) => {
          void message.success(pro ? 'Saved' : 'Created. Add portfolio photos next.');
          if (!pro) router.replace(`/super-admin/pros/${saved.id}`);
        },
        onError: (e) => void message.error(e instanceof Error ? e.message : 'Could not save'),
      },
    );
  };

  const findOnMap = async () => {
    const v = form.getFieldsValue();
    if (!v.city) {
      void message.info('Enter the city first');
      return;
    }
    setGeocoding(true);
    try {
      const tryQuery = async (query: string) => {
        const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=in&q=${encodeURIComponent(query)}`, {
          headers: { Accept: 'application/json' },
        });
        const json = (await res.json()) as { lat: string; lon: string }[];
        return json[0];
      };
      const hit = (await tryQuery([v.studioAddress, v.area, v.city].filter(Boolean).join(', '))) ?? (await tryQuery([v.area, v.city].filter(Boolean).join(', ')));
      if (!hit) {
        void message.warning('Could not find that address. Click the map to drop the pin.');
        return;
      }
      form.setFieldsValue({ latitude: Number(Number(hit.lat).toFixed(6)), longitude: Number(Number(hit.lon).toFixed(6)) });
      void message.success('Pin placed. Drag it if needed.');
    } catch {
      void message.error('Map search is unavailable right now. Click the map to drop the pin.');
    } finally {
      setGeocoding(false);
    }
  };

  const hasPin = typeof lat === 'number' && typeof lng === 'number';

  return (
    <div className="space-y-6">
      <Form form={form} layout="vertical" requiredMark="optional" initialValues={toValues(initialCategory, pro)} onFinish={onFinish} scrollToFirstError>
        <Card title="Basics">
          <div className="grid gap-x-4 md:grid-cols-2">
            <Form.Item name="category" label="Category" rules={[{ required: true }]}>
              <Select
                disabled={Boolean(pro)}
                onChange={(c: ProCategory) => form.setFieldsValue({ services: [], priceUnit: PRO_CATEGORIES[c].defaultPriceUnit })}
                options={[
                  { value: 'PHOTOGRAPHY', label: 'Photography & Films' },
                  { value: 'MAKEUP', label: 'Makeup Artist' },
                  { value: 'CATERING', label: 'Catering & Feasts' },
                  { value: 'MUSIC', label: 'DJ & Music' },
                ]}
              />
            </Form.Item>
            <Form.Item name="name" label="Studio / artist name" rules={[{ required: true, whitespace: true, message: 'Enter the name' }]}>
              <Input maxLength={160} placeholder={config.examples.name} />
            </Form.Item>
          </div>
          <Form.Item name="tagline" label="Tagline">
            <Input maxLength={160} placeholder={config.examples.tagline} />
          </Form.Item>
          <Form.Item name="description" label="About">
            <Input.TextArea rows={4} maxLength={5000} showCount />
          </Form.Item>
          <div className="grid gap-x-4 md:grid-cols-3">
            <Form.Item name="status" label="Status" extra="Only Published listings are visible to users">
              <Select
                options={[
                  { value: 'DRAFT', label: 'Draft' },
                  { value: 'PUBLISHED', label: 'Published' },
                  { value: 'ARCHIVED', label: 'Archived' },
                ]}
              />
            </Form.Item>
            <Form.Item name="isVerified" label="Verified by Wedora" valuePropName="checked" extra="Shows a verified badge">
              <Switch />
            </Form.Item>
            <Form.Item name="travelsOutstation" label="Travels outstation" valuePropName="checked">
              <Switch />
            </Form.Item>
          </div>
        </Card>

        <Card title="Services & pricing">
          <Form.Item name="services" label="Services">
            <Select mode="multiple" options={options(config.serviceLabels)} placeholder="Pick all that apply" />
          </Form.Item>
          <div className="grid gap-x-4 md:grid-cols-4">
            <Form.Item name="startingPriceRupees" label="Starting price (₹)">
              <InputNumber<number> {...rupee} />
            </Form.Item>
            <Form.Item name="priceUnit" label="Price is">
              <Select options={options(PRICE_UNIT_LABELS)} />
            </Form.Item>
            <Form.Item name="yearsExperience" label="Years of experience">
              <InputNumber min={0} max={80} className="!w-full" />
            </Form.Item>
            <Form.Item name="teamSize" label="Team size">
              <InputNumber min={1} max={500} className="!w-full" />
            </Form.Item>
          </div>
          <Form.Item name="languages" label="Languages">
            <Select mode="tags" tokenSeparators={[',']} placeholder="Tamil, English…" />
          </Form.Item>
          <p className="mb-2 text-sm font-medium text-ink">Packages</p>
          <Form.List name="packages">
            {(fields, { add, remove: removePkg }) => (
              <div className="space-y-3">
                {fields.map((field) => (
                  <div key={field.key} className="rounded-xl border border-border-subtle p-3">
                    <div className="flex flex-wrap items-start gap-2">
                      <Form.Item name={[field.name, 'name']} className="!mb-2 min-w-48 flex-1" rules={[{ required: true, whitespace: true, message: 'Package name' }]}>
                        <Input placeholder={config.examples.packageName} maxLength={80} />
                      </Form.Item>
                      <Form.Item name={[field.name, 'priceRupees']} className="!mb-2 w-40">
                        <InputNumber<number> {...rupee} placeholder="Price ₹" />
                      </Form.Item>
                      <Button type="text" danger icon={<Trash2 className="h-4 w-4" />} onClick={() => removePkg(field.name)} aria-label="Remove package" />
                    </div>
                    <Form.Item name={[field.name, 'description']} className="!mb-2">
                      <Input maxLength={600} placeholder="Short description" />
                    </Form.Item>
                    <Form.Item name={[field.name, 'inclusionsText']} className="!mb-0" extra="One inclusion per line (up to 15)">
                      <Input.TextArea rows={3} placeholder={config.examples.inclusions} />
                    </Form.Item>
                  </div>
                ))}
                {fields.length < 8 ? (
                  <Button icon={<Plus className="h-4 w-4" />} onClick={() => add({ name: '', priceRupees: null, description: '', inclusionsText: '' })}>
                    Add package
                  </Button>
                ) : null}
              </div>
            )}
          </Form.List>
        </Card>

        {PRO_CATEGORIES[category].hasFilms || (pro?.filmLinks.length ?? 0) > 0 ? (
        <Card title={PRO_CATEGORIES[category].filmsTitle}>
          <p className="mb-2 text-xs text-ink-muted">YouTube or Vimeo links only. They play on the listing page.</p>
          <Form.List name="filmLinks">
            {(fields, { add, remove: removeFilm }) => (
              <div className="space-y-2">
                {fields.map((field) => (
                  <div key={field.key} className="flex items-start gap-2">
                    <Form.Item
                      name={[field.name, 'url']}
                      className="!mb-0 flex-1"
                      rules={[
                        { required: true, message: 'Paste a link' },
                        { pattern: FILM_LINK_PATTERN, message: 'Use a YouTube (watch / youtu.be / shorts) or Vimeo link' },
                      ]}
                    >
                      <Input placeholder="https://www.youtube.com/watch?v=…" maxLength={300} />
                    </Form.Item>
                    <Button type="text" danger icon={<Trash2 className="h-4 w-4" />} onClick={() => removeFilm(field.name)} aria-label="Remove film" />
                  </div>
                ))}
                {fields.length < 12 ? (
                  <Button icon={<Plus className="h-4 w-4" />} onClick={() => add({ url: '' })}>
                    Add film link
                  </Button>
                ) : null}
              </div>
            )}
          </Form.List>
        </Card>
        ) : null}

        <Card title="Location">
          <Form.Item name="studioAddress" label="Studio address">
            <Input maxLength={255} placeholder="Leave empty if they only work on location" />
          </Form.Item>
          <div className="grid gap-x-4 md:grid-cols-3">
            <Form.Item name="area" label="Area / locality">
              <Input maxLength={120} />
            </Form.Item>
            <Form.Item name="city" label="City" rules={[{ required: true, whitespace: true, message: 'Enter the city' }]}>
              <Input maxLength={100} />
            </Form.Item>
            <Form.Item name="state" label="State">
              <Input maxLength={80} />
            </Form.Item>
          </div>
          <div className="mb-3 flex flex-wrap items-end gap-3">
            <Form.Item name="latitude" label="Latitude" className="!mb-0">
              <InputNumber min={-90} max={90} step={0.0001} className="!w-40" />
            </Form.Item>
            <Form.Item name="longitude" label="Longitude" className="!mb-0">
              <InputNumber min={-180} max={180} step={0.0001} className="!w-40" />
            </Form.Item>
            <Button icon={<Search className="h-4 w-4" />} onClick={() => void findOnMap()} loading={geocoding}>
              Find on map
            </Button>
            {hasPin ? (
              <Button type="text" danger onClick={() => form.setFieldsValue({ latitude: null, longitude: null })}>
                Clear pin
              </Button>
            ) : null}
          </div>
          <p className="mb-2 flex items-center gap-1 text-xs text-ink-muted">
            <MapPinned className="h-3.5 w-3.5" /> The pin powers “Near me”. Use the studio, or the area they are based in.
          </p>
          <VenueMap
            pickable
            className="h-72"
            zoom={13}
            points={hasPin ? [{ id: 'pin', latitude: lat as number, longitude: lng as number, label: form.getFieldValue('name') || 'Studio' }] : []}
            activeId="pin"
            onPick={(la, ln) => form.setFieldsValue({ latitude: Number(la.toFixed(6)), longitude: Number(ln.toFixed(6)) })}
          />
        </Card>

        <Card title="Contact">
          <div className="grid gap-x-4 md:grid-cols-2">
            <Form.Item name="phone" label="Phone" rules={[{ pattern: /^\+?[0-9 -]{8,20}$/, message: 'Enter a valid phone number' }]}>
              <Input maxLength={24} inputMode="tel" />
            </Form.Item>
            <Form.Item name="whatsapp" label="WhatsApp" rules={[{ pattern: /^\+?[0-9 -]{8,20}$/, message: 'Enter a valid number' }]}>
              <Input maxLength={24} inputMode="tel" />
            </Form.Item>
            <Form.Item name="email" label="Email" rules={[{ type: 'email', message: 'Enter a valid email' }]} extra="New enquiries are forwarded here">
              <Input maxLength={255} />
            </Form.Item>
            <Form.Item name="instagram" label="Instagram">
              <Input maxLength={80} placeholder="studio.name or instagram.com/studio.name" />
            </Form.Item>
            <Form.Item name="website" label="Website">
              <Input maxLength={255} placeholder="https://" />
            </Form.Item>
          </div>
        </Card>

        <Card title="Booked dates">
          <Form.Item name="blockedDates" extra="Users see these as already booked and can filter them out">
            <DatePicker multiple format="DD MMM YYYY" className="!w-full" maxTagCount="responsive" placeholder="Pick booked dates" />
          </Form.Item>
        </Card>

        <div className="sticky bottom-0 z-10 -mx-1 flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle bg-canvas/95 px-1 py-3 backdrop-blur">
          <div>
            {pro ? (
              <Popconfirm
                title="Delete this listing?"
                description="It disappears from the directory."
                okText="Delete"
                okButtonProps={{ danger: true }}
                onConfirm={() =>
                  remove.mutate(pro.id, {
                    onSuccess: () => {
                      void message.success('Deleted');
                      router.replace('/super-admin/pros');
                    },
                  })
                }
              >
                <Button danger icon={<Trash2 className="h-4 w-4" />}>
                  Delete
                </Button>
              </Popconfirm>
            ) : null}
          </div>
          <div className="flex gap-2">
            <Button onClick={() => router.push('/super-admin/pros')}>Cancel</Button>
            <WedoraButton type="submit" disabled={save.isPending}>
              {save.isPending ? 'Saving…' : pro ? 'Save' : 'Create'}
            </WedoraButton>
          </div>
        </div>
      </Form>

      {pro ? <PhotoManager pro={pro} /> : null}
    </div>
  );
}

function PhotoManager({ pro }: { pro: AdminProDetail }) {
  const { message } = App.useApp();
  const qc = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [caption, setCaption] = useState('');
  const refresh = () => qc.invalidateQueries({ queryKey: PRO_KEYS.adminDetail(pro.id) });

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    try {
      for (const file of Array.from(files)) {
        const { dataBase64, contentType } = await prepareProfilePhoto(file, { max: 1600, quality: 0.8 });
        await uploadProPhoto(pro.id, dataBase64, contentType, caption.trim() || null);
      }
      setCaption('');
      void message.success(files.length > 1 ? `${files.length} photos added` : 'Photo added');
    } catch (e) {
      void message.error(e instanceof Error ? e.message : 'Upload failed');
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
      await refresh();
    }
  };

  const move = async (index: number, delta: number) => {
    const ids = pro.photos.map((p) => p.id);
    const target = index + delta;
    if (target < 0 || target >= ids.length) return;
    [ids[index], ids[target]] = [ids[target], ids[index]];
    await reorderProPhotos(pro.id, ids);
    await refresh();
  };

  return (
    <Card title={`Portfolio (${pro.photos.length}/${MAX_PHOTOS})`}>
      <p className="mb-3 text-xs text-ink-muted">The first photo is the cover. Photos are resized before upload.</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {pro.photos.map((p, i) => (
          <div key={p.id} className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-border-subtle bg-subtle">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={proPhotoSrc(p.url) as string} alt={p.caption ?? ''} className="h-full w-full object-cover" />
            {i === 0 ? <span className="absolute left-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-semibold text-white">Cover</span> : null}
            {p.caption ? <span className="absolute right-2 top-2 max-w-[70%] truncate rounded-full bg-black/60 px-2 py-0.5 text-[10px] text-white">{p.caption}</span> : null}
            <div className="absolute inset-x-0 bottom-0 flex justify-between bg-black/55 p-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100">
              <div className="flex">
                <Button size="small" type="text" className="!text-white" icon={<ArrowLeft className="h-3.5 w-3.5" />} onClick={() => void move(i, -1)} disabled={i === 0} aria-label="Move earlier" />
                <Button size="small" type="text" className="!text-white" icon={<ArrowRight className="h-3.5 w-3.5" />} onClick={() => void move(i, 1)} disabled={i === pro.photos.length - 1} aria-label="Move later" />
              </div>
              <Popconfirm
                title="Remove this photo?"
                onConfirm={async () => {
                  await deleteProPhoto(pro.id, p.id);
                  await refresh();
                }}
              >
                <Button size="small" type="text" className="!text-white" icon={<Trash2 className="h-3.5 w-3.5" />} aria-label="Remove photo" />
              </Popconfirm>
            </div>
          </div>
        ))}
        {pro.photos.length < MAX_PHOTOS ? (
          <div className="flex aspect-[4/3] flex-col gap-1.5">
            <Input size="small" value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={160} placeholder="Caption (optional)" />
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={busy}
              className="flex flex-1 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-border-gold/60 text-sm text-ink-secondary hover:bg-surface-tinted disabled:opacity-60"
            >
              <ImagePlus className="h-6 w-6 text-gold" />
              {busy ? 'Uploading…' : 'Add photos'}
            </button>
          </div>
        ) : null}
      </div>
      <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => void upload(e.target.files)} />
    </Card>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-4 rounded-2xl border border-border-subtle bg-surface p-5">
      <h2 className="mb-4 font-serif text-lg font-semibold text-ink">{title}</h2>
      {children}
    </section>
  );
}
