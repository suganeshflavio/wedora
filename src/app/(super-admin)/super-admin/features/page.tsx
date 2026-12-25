'use client';

import { App, Popconfirm, Switch, Typography } from 'antd';
import { CalendarHeart, Camera, ClipboardList, Gift, HeartHandshake, Landmark, Music2, Sparkles, UtensilsCrossed, type LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { ErrorState, LoadingState } from '@/components/ui/state-feedback';
import { useAdminFeatures, useUpdateFeatures } from '@/hooks/use-features';
import { formatDateTime } from '@/lib/format';
import type { FeatureKey } from '@/lib/features';

const ICONS: Record<FeatureKey, LucideIcon> = {
  CONNECT: HeartHandshake,
  GIFTS: Gift,
  VENUES: Landmark,
  PHOTOGRAPHY: Camera,
  MAKEUP: Sparkles,
  CATERING: UtensilsCrossed,
  MUSIC: Music2,
  PLANNER: ClipboardList,
};

export default function AdminFeaturesPage() {
  const { message } = App.useApp();
  const { data, isLoading, isError, refetch } = useAdminFeatures();
  const update = useUpdateFeatures();
  const [pending, setPending] = useState<FeatureKey | null>(null);

  const toggle = (key: FeatureKey, enabled: boolean, label: string) => {
    setPending(key);
    update.mutate(
      { [key]: enabled },
      {
        onSuccess: () => void message.success(`${label} turned ${enabled ? 'on' : 'off'}`),
        onError: (e) => void message.error(e instanceof Error ? e.message : 'Could not update'),
        onSettled: () => setPending(null),
      },
    );
  };

  return (
    <div className="space-y-5">
      <div>
        <Typography.Title level={3} className="!mb-1 !font-serif">
          Features
        </Typography.Title>
        <Typography.Text type="secondary">
          Switch Wedora modules on or off for everyone. A switched-off module disappears from menus and its pages show a short “taking a break” note.
          Data is kept, and Super Admin pages keep working, so you can switch it back on any time.
        </Typography.Text>
      </div>
      {isLoading ? (
        <LoadingState />
      ) : isError || !data ? (
        <ErrorState message="Could not load features" onRetry={() => void refetch()} />
      ) : (
        <>
          <div className="grid gap-3 md:grid-cols-2">
            {data.items.map((f) => {
              const Icon = ICONS[f.key] ?? CalendarHeart;
              const sw = (
                <Switch
                  checked={f.enabled}
                  loading={pending === f.key}
                  onChange={f.enabled ? undefined : () => toggle(f.key, true, f.label)}
                  aria-label={`${f.label} ${f.enabled ? 'on' : 'off'}`}
                />
              );
              return (
                <div
                  key={f.key}
                  className={`flex items-start gap-3 rounded-2xl border bg-surface p-4 transition ${f.enabled ? 'border-border-subtle' : 'border-dashed border-border-subtle opacity-75'}`}
                >
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${f.enabled ? 'bg-[image:var(--brand-gradient)] text-white' : 'bg-subtle text-ink-muted'}`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-ink">{f.label}</p>
                    <p className="text-xs text-ink-secondary">{f.description}</p>
                    <p className={`mt-1 text-xs font-medium ${f.enabled ? 'text-emerald-600 dark:text-emerald-300' : 'text-ink-muted'}`}>{f.enabled ? 'On' : 'Off'}</p>
                  </div>
                  {f.enabled ? (
                    <Popconfirm
                      title={`Turn off ${f.label}?`}
                      description="Users will no longer see it. You can turn it back on any time."
                      okText="Turn off"
                      okButtonProps={{ danger: true }}
                      onConfirm={() => toggle(f.key, false, f.label)}
                    >
                      {sw}
                    </Popconfirm>
                  ) : (
                    sw
                  )}
                </div>
              );
            })}
          </div>
          {data.updatedAt ? (
            <p className="text-xs text-ink-muted">
              Last changed {formatDateTime(data.updatedAt)}
              {data.updatedBy ? ` by ${data.updatedBy}` : ''}. Every change is recorded in Audit Logs.
            </p>
          ) : null}
        </>
      )}
    </div>
  );
}
