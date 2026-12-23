'use client';

import { App, Button, DatePicker, Form, Input, InputNumber, Popconfirm, Select, Switch } from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import { ArrowLeft, ArrowRight, ImagePlus, MapPinned, Plus, Search, Trash2 } from 'lucide-react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import type { AdminVenueDetail, VenueAmenity, VenueFoodType, VenueHall, VenueStatus, VenueType } from '@wedora/shared-types';
import { WedoraButton } from '@/components/ui/wedora-button';
import { useDeleteAdminVenue, useSaveAdminVenue, VENUE_KEYS } from '@/hooks/use-venues';
import { prepareProfilePhoto } from '@/lib/photo-upload';
import { AMENITY_LABELS, FOOD_TYPE_LABELS, VENUE_TYPE_LABELS, options, venuePhotoSrc } from '@/lib/venues';
import { deleteVenuePhoto, reorderVenuePhotos, uploadVenuePhoto, type VenueInput } from '@/services/venues.service';
import { useQueryClient } from '@tanstack/react-query';

const VenueMap = dynamic(() => import('@/components/venues/venue-map').then((m) => m.VenueMap), {
  ssr: false,
  loading: () => <div className="h-72 animate-pulse rounded-2xl bg-subtle" />,
});

interface FormValues {
  name: string;
  venueType: VenueType;
  description?: string;
  addressLine: string;
  area?: string;
  city: string;
  state?: string;
  pincode?: string;
  latitude?: number | null;
  longitude?: number | null;
  phone?: string;
  whatsapp?: string;
  email?: string;
  website?: string;
  capacitySeating?: number | null;
  capacityFloating?: number | null;
  rentalPriceRupees?: number | null;
  vegPlateRupees?: number | null;
  nonvegPlateRupees?: number | null;
  foodType: VenueFoodType;
  amenities: VenueAmenity[];
  guestRooms?: number | null;
  parkingCapacity?: number | null;
  halls: VenueHall[];
  rules?: string;
  blockedDates: Dayjs[];
  status: VenueStatus;
  isVerified: boolean;
}

function toValues(v?: AdminVenueDetail): Partial<FormValues> {
  if (!v) {
    return { venueType: 'MARRIAGE_HALL', foodType: 'VEG_AND_NON_VEG', amenities: [], halls: [], blockedDates: [], status: 'DRAFT', isVerified: false, state: 'Tamil Nadu' };
  }
  return {
    ...v,
    description: v.description ?? undefined,
    area: v.area ?? undefined,
    state: v.state ?? undefined,
    pincode: v.pincode ?? undefined,
    phone: v.phone ?? undefined,
    whatsapp: v.whatsapp ?? undefined,
    email: v.email ?? undefined,
    website: v.website ?? undefined,
    rules: v.rules ?? undefined,
    blockedDates: v.bookedDates.map((d) => dayjs(d)),
  };
}

const blank = (s?: string | null) => (s && s.trim() ? s.trim() : null);
const num = (n?: number | null) => (typeof n === 'number' && Number.isFinite(n) ? n : null);

function toInput(values: FormValues): VenueInput {
  return {
    name: values.name.trim(),
    venueType: values.venueType,
    description: blank(values.description),
    addressLine: values.addressLine.trim(),
    area: blank(values.area),
    city: values.city.trim(),
    state: blank(values.state),
    pincode: blank(values.pincode),
    latitude: num(values.latitude),
    longitude: num(values.longitude),
    phone: blank(values.phone),
    whatsapp: blank(values.whatsapp),
    email: blank(values.email),
    website: blank(values.website),
    capacitySeating: num(values.capacitySeating),
    capacityFloating: num(values.capacityFloating),
    rentalPriceRupees: num(values.rentalPriceRupees),
    vegPlateRupees: num(values.vegPlateRupees),
    nonvegPlateRupees: num(values.nonvegPlateRupees),
    foodType: values.foodType,
    amenities: values.amenities ?? [],
    guestRooms: num(values.guestRooms),
    parkingCapacity: num(values.parkingCapacity),
    halls: (values.halls ?? [])
      .filter((h) => h?.name?.trim())
      .map((h) => ({ name: h.name.trim(), seating: num(h.seating), floating: num(h.floating) })),
    rules: blank(values.rules),
    blockedDates: Array.from(new Set((values.blockedDates ?? []).map((d) => d.format('YYYY-MM-DD')))).sort(),
    status: values.status,
    isVerified: Boolean(values.isVerified),
  };
}

const rupee = {
  min: 0,
  step: 1000,
  className: '!w-full',
  formatter: (v?: number | string) => (v ? Number(v).toLocaleString('en-IN') : ''),
  parser: (v?: string) => Number((v ?? '').replace(/[^\d]/g, '')),
};

export function AdminVenueForm({ venue }: { venue?: AdminVenueDetail }) {
  const { message } = App.useApp();
  const router = useRouter();
  const [form] = Form.useForm<FormValues>();
  const save = useSaveAdminVenue();
  const remove = useDeleteAdminVenue();
  const lat = Form.useWatch('latitude', form);
  const lng = Form.useWatch('longitude', form);
  const [geocoding, setGeocoding] = useState(false);

  const onFinish = (values: FormValues) => {
    save.mutate(
      { venueId: venue?.id, input: toInput(values) },
      {
        onSuccess: (saved) => {
          void message.success(venue ? 'Venue saved' : 'Venue created. Add photos next.');
          if (!venue) router.replace(`/super-admin/venues/${saved.id}`);
        },
        onError: (e) => void message.error(e instanceof Error ? e.message : 'Could not save the venue'),
      },
    );
  };

  const findOnMap = async () => {
    const v = form.getFieldsValue();
    const q = [v.name, v.addressLine, v.area, v.city, v.state, v.pincode].filter(Boolean).join(', ');
    if (!v.city) {
      void message.info('Enter the address and city first');
      return;
    }
    setGeocoding(true);
    try {
      const tryQuery = async (query: string) => {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=in&q=${encodeURIComponent(query)}`,
          { headers: { Accept: 'application/json' } },
        );
        const json = (await res.json()) as { lat: string; lon: string }[];
        return json[0];
      };
      const hit =
        (await tryQuery(q)) ?? (await tryQuery([v.addressLine, v.area, v.city].filter(Boolean).join(', '))) ?? (await tryQuery([v.area, v.city].filter(Boolean).join(', ')));
      if (!hit) {
        void message.warning('Could not find that address. Click the map to drop the pin.');
        return;
      }
      form.setFieldsValue({ latitude: Number(Number(hit.lat).toFixed(6)), longitude: Number(Number(hit.lon).toFixed(6)) });
      void message.success('Pin placed. Drag it to the exact gate if needed.');
    } catch {
      void message.error('Map search is unavailable right now. Click the map to drop the pin.');
    } finally {
      setGeocoding(false);
    }
  };

  const hasPin = typeof lat === 'number' && typeof lng === 'number';

  return (
    <div className="space-y-6">
      <Form form={form} layout="vertical" requiredMark="optional" initialValues={toValues(venue)} onFinish={onFinish} scrollToFirstError>
        <Card title="Basics">
          <div className="grid gap-x-4 md:grid-cols-2">
            <Form.Item name="name" label="Venue name" rules={[{ required: true, whitespace: true, message: 'Enter the venue name' }]}>
              <Input maxLength={160} placeholder="Sri Lakshmi Mahal" />
            </Form.Item>
            <Form.Item name="venueType" label="Type" rules={[{ required: true }]}>
              <Select options={options(VENUE_TYPE_LABELS)} />
            </Form.Item>
          </div>
          <Form.Item name="description" label="About">
            <Input.TextArea rows={4} maxLength={5000} showCount />
          </Form.Item>
          <div className="grid gap-x-4 md:grid-cols-3">
            <Form.Item name="status" label="Status" extra="Only Published venues are visible to users">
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
          </div>
        </Card>

        <Card title="Address & map pin">
          <Form.Item name="addressLine" label="Address" rules={[{ required: true, whitespace: true, message: 'Enter the street address' }]}>
            <Input maxLength={255} />
          </Form.Item>
          <div className="grid gap-x-4 md:grid-cols-4">
            <Form.Item name="area" label="Area / locality">
              <Input maxLength={120} />
            </Form.Item>
            <Form.Item name="city" label="City" rules={[{ required: true, whitespace: true, message: 'Enter the city' }]}>
              <Input maxLength={100} />
            </Form.Item>
            <Form.Item name="state" label="State">
              <Input maxLength={80} />
            </Form.Item>
            <Form.Item name="pincode" label="PIN code" rules={[{ pattern: /^\d{6}$/, message: '6 digits' }]}>
              <Input maxLength={6} inputMode="numeric" />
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
              Find address on map
            </Button>
            {hasPin ? (
              <Button type="text" danger onClick={() => form.setFieldsValue({ latitude: null, longitude: null })}>
                Clear pin
              </Button>
            ) : null}
          </div>
          <p className="mb-2 flex items-center gap-1 text-xs text-ink-muted">
            <MapPinned className="h-3.5 w-3.5" /> Click the map to drop the pin, or drag it. The pin powers “Near me” and directions.
          </p>
          <VenueMap
            pickable
            className="h-80"
            zoom={16}
            points={hasPin ? [{ id: 'pin', latitude: lat as number, longitude: lng as number, label: form.getFieldValue('name') || 'Venue' }] : []}
            activeId="pin"
            onPick={(la, ln) => form.setFieldsValue({ latitude: Number(la.toFixed(6)), longitude: Number(ln.toFixed(6)) })}
          />
        </Card>

        <Card title="Capacity, halls & pricing">
          <div className="grid gap-x-4 md:grid-cols-4">
            <Form.Item name="capacitySeating" label="Seated capacity">
              <InputNumber min={0} className="!w-full" />
            </Form.Item>
            <Form.Item name="capacityFloating" label="Floating capacity">
              <InputNumber min={0} className="!w-full" />
            </Form.Item>
            <Form.Item name="guestRooms" label="Guest rooms">
              <InputNumber min={0} className="!w-full" />
            </Form.Item>
            <Form.Item name="parkingCapacity" label="Parking (cars)">
              <InputNumber min={0} className="!w-full" />
            </Form.Item>
            <Form.Item name="rentalPriceRupees" label="Hall rent per day (₹)">
              <InputNumber<number> {...rupee} />
            </Form.Item>
            <Form.Item name="vegPlateRupees" label="Veg plate (₹)">
              <InputNumber<number> {...rupee} step={10} />
            </Form.Item>
            <Form.Item name="nonvegPlateRupees" label="Non-veg plate (₹)">
              <InputNumber<number> {...rupee} step={10} />
            </Form.Item>
            <Form.Item name="foodType" label="Food">
              <Select options={options(FOOD_TYPE_LABELS)} />
            </Form.Item>
          </div>
          <p className="mb-2 text-sm font-medium text-ink">Halls inside this venue</p>
          <Form.List name="halls">
            {(fields, { add, remove: removeHall }) => (
              <div className="space-y-2">
                {fields.map((field) => (
                  <div key={field.key} className="flex flex-wrap items-start gap-2">
                    <Form.Item name={[field.name, 'name']} className="!mb-0 min-w-48 flex-1" rules={[{ required: true, whitespace: true, message: 'Hall name' }]}>
                      <Input placeholder="Main hall / Dining hall / Lawn" maxLength={80} />
                    </Form.Item>
                    <Form.Item name={[field.name, 'seating']} className="!mb-0">
                      <InputNumber min={0} placeholder="Seated" />
                    </Form.Item>
                    <Form.Item name={[field.name, 'floating']} className="!mb-0">
                      <InputNumber min={0} placeholder="Floating" />
                    </Form.Item>
                    <Button type="text" danger icon={<Trash2 className="h-4 w-4" />} onClick={() => removeHall(field.name)} aria-label="Remove hall" />
                  </div>
                ))}
                <Button icon={<Plus className="h-4 w-4" />} onClick={() => add({ name: '', seating: null, floating: null })}>
                  Add hall
                </Button>
              </div>
            )}
          </Form.List>
        </Card>

        <Card title="Amenities & rules">
          <Form.Item name="amenities" label="Amenities">
            <Select mode="multiple" options={options(AMENITY_LABELS)} placeholder="Pick all that apply" />
          </Form.Item>
          <Form.Item name="rules" label="Venue rules">
            <Input.TextArea rows={3} maxLength={5000} placeholder="Music till 10 pm, no crackers, advance 50%…" />
          </Form.Item>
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
            {venue ? (
              <Popconfirm
                title="Delete this venue?"
                description="It disappears from the directory and from linked weddings."
                okText="Delete"
                okButtonProps={{ danger: true }}
                onConfirm={() =>
                  remove.mutate(venue.id, {
                    onSuccess: () => {
                      void message.success('Venue deleted');
                      router.replace('/super-admin/venues');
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
            <Button onClick={() => router.push('/super-admin/venues')}>Cancel</Button>
            <WedoraButton type="submit" disabled={save.isPending}>
              {save.isPending ? 'Saving…' : venue ? 'Save venue' : 'Create venue'}
            </WedoraButton>
          </div>
        </div>
      </Form>

      {venue ? <PhotoManager venue={venue} /> : null}
    </div>
  );
}

function PhotoManager({ venue }: { venue: AdminVenueDetail }) {
  const { message } = App.useApp();
  const qc = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const refresh = () => qc.invalidateQueries({ queryKey: VENUE_KEYS.adminDetail(venue.id) });

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    try {
      for (const file of Array.from(files)) {
        const { dataBase64, contentType } = await prepareProfilePhoto(file, { max: 1600, quality: 0.8 });
        await uploadVenuePhoto(venue.id, dataBase64, contentType);
      }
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
    const ids = venue.photos.map((p) => p.id);
    const target = index + delta;
    if (target < 0 || target >= ids.length) return;
    [ids[index], ids[target]] = [ids[target], ids[index]];
    await reorderVenuePhotos(venue.id, ids);
    await refresh();
  };

  return (
    <Card title={`Photos (${venue.photos.length}/20)`}>
      <p className="mb-3 text-xs text-ink-muted">The first photo is the cover. Photos are resized before upload.</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {venue.photos.map((p, i) => (
          <div key={p.id} className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-border-subtle bg-subtle">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={venuePhotoSrc(p.url) as string} alt="" className="h-full w-full object-cover" />
            {i === 0 ? <span className="absolute left-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-semibold text-white">Cover</span> : null}
            <div className="absolute inset-x-0 bottom-0 flex justify-between bg-black/55 p-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100">
              <div className="flex">
                <Button size="small" type="text" className="!text-white" icon={<ArrowLeft className="h-3.5 w-3.5" />} onClick={() => void move(i, -1)} disabled={i === 0} aria-label="Move earlier" />
                <Button size="small" type="text" className="!text-white" icon={<ArrowRight className="h-3.5 w-3.5" />} onClick={() => void move(i, 1)} disabled={i === venue.photos.length - 1} aria-label="Move later" />
              </div>
              <Popconfirm
                title="Remove this photo?"
                onConfirm={async () => {
                  await deleteVenuePhoto(venue.id, p.id);
                  await refresh();
                }}
              >
                <Button size="small" type="text" className="!text-white" icon={<Trash2 className="h-3.5 w-3.5" />} aria-label="Remove photo" />
              </Popconfirm>
            </div>
          </div>
        ))}
        {venue.photos.length < 20 ? (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={busy}
            className="flex aspect-[4/3] cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-border-gold/60 text-sm text-ink-secondary hover:bg-surface-tinted disabled:opacity-60"
          >
            <ImagePlus className="h-6 w-6 text-gold" />
            {busy ? 'Uploading…' : 'Add photos'}
          </button>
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
