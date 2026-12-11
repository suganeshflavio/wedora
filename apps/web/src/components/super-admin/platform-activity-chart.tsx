'use client';

import { Card, Segmented, Space, Typography } from 'antd';
import { useMemo, useState } from 'react';
import type { AdminActivityPoint } from '@wedora/shared-types';
import { formatDate, formatInrFromPaise } from '@/lib/format';

interface PlatformActivityChartProps {
  series: AdminActivityPoint[];
  days: number;
  onDaysChange: (days: number) => void;
}

type MetricKey = 'eventsCount' | 'guestsCount' | 'contributionsPaise';

const METRIC_META: Record<
  MetricKey,
  { label: string; color: string; formatter: (v: number) => string }
> = {
  eventsCount: {
    label: 'Wedding Events',
    color: 'var(--brand-primary)',
    formatter: (v) => `${v} events`,
  },
  guestsCount: {
    label: 'Guest Joins',
    color: 'var(--brand-secondary)',
    formatter: (v) => `${v} guests`,
  },
  contributionsPaise: {
    label: 'Gift Volume',
    color: 'var(--brand-gold)',
    formatter: (v) => formatInrFromPaise(v),
  },
};

export function PlatformActivityChart({
  series,
  days,
  onDaysChange,
}: PlatformActivityChartProps) {
  const [metric, setMetric] = useState<MetricKey>('eventsCount');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const meta = METRIC_META[metric];

  const { maxVal, points } = useMemo(() => {
    const values = series.map((item) => item[metric]);
    const peak = Math.max(1, ...values);
    return { maxVal: peak, points: series };
  }, [series, metric]);

  const hoveredPoint = hoveredIdx !== null ? points[hoveredIdx] : null;

  return (
    <Card
      title={
        <div className="flex flex-wrap items-center justify-between gap-3 py-1">
          <div>
            <Typography.Text strong className="text-base text-ink">
              Platform Activity Timeline
            </Typography.Text>
            <div className="text-xs text-ink-secondary">
              {hoveredPoint
                ? `${formatDate(hoveredPoint.date)} — ${meta.formatter(hoveredPoint[metric])} · ${hoveredPoint.organisationsCount} orgs`
                : `Daily ${meta.label.toLowerCase()} across the last ${days} days`}
            </div>
          </div>
          <Space wrap size="small">
            <Segmented<MetricKey>
              size="small"
              value={metric}
              onChange={(val) => setMetric(val)}
              options={[
                { label: 'Events', value: 'eventsCount' },
                { label: 'Guests', value: 'guestsCount' },
                { label: 'Gifts (₹)', value: 'contributionsPaise' },
              ]}
            />
            <Segmented<number>
              size="small"
              value={days}
              onChange={(val) => onDaysChange(val)}
              options={[
                { label: '7D', value: 7 },
                { label: '14D', value: 14 },
                { label: '30D', value: 30 },
              ]}
            />
          </Space>
        </div>
      }
      className="border-border-subtle bg-surface shadow-[var(--shadow-soft)]"
    >
      {points.length === 0 ? (
        <div className="flex h-48 items-center justify-center text-sm text-ink-muted">
          No activity recorded in this period.
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex h-48 items-end gap-1.5 sm:gap-2.5 pt-4">
            {points.map((point, idx) => {
              const value = point[metric];
              const pct = Math.max(6, Math.round((value / maxVal) * 100));
              const isActive = hoveredIdx === idx;

              return (
                <div
                  key={point.date}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className="group flex flex-1 flex-col items-center justify-end h-full cursor-pointer"
                >
                  <div
                    className="w-full max-w-[32px] rounded-t-md transition-all duration-200"
                    style={{
                      height: `${pct}%`,
                      backgroundColor: meta.color,
                      opacity: value === 0 ? 0.22 : isActive ? 1 : 0.82,
                      transform: isActive ? 'translateY(-2px)' : undefined,
                    }}
                    title={`${formatDate(point.date)}: ${meta.formatter(value)}`}
                  />
                </div>
              );
            })}
          </div>
          <div className="flex items-center justify-between text-[11px] text-ink-muted border-t border-border-subtle pt-2">
            <span>{formatDate(points[0].date)}</span>
            <span>Peak: {meta.formatter(maxVal)}</span>
            <span>{formatDate(points[points.length - 1].date)}</span>
          </div>
        </div>
      )}
    </Card>
  );
}
