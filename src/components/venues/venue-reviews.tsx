'use client';

import { App, Form, Input, Pagination, Popconfirm, Rate } from 'antd';
import { MessageSquareQuote, Star } from 'lucide-react';
import { useState } from 'react';
import type { VenueDetail } from '@wedora/shared-types';
import { WedoraButton } from '@/components/ui/wedora-button';
import { useMyVenueReview, useSaveVenueReview, useVenueReviews } from '@/hooks/use-venues';
import { formatDate } from '@/lib/format';
import { ApiClientError } from '@/services/api-client';

export function StarRating({ value, count, size = 'sm' }: { value: number | null; count: number; size?: 'sm' | 'md' }) {
  if (!count || value === null) return null;
  const icon = size === 'md' ? 'h-4 w-4' : 'h-3.5 w-3.5';
  return (
    <span className={`inline-flex items-center gap-1 ${size === 'md' ? 'text-sm' : 'text-xs'}`}>
      <Star className={`${icon} fill-[var(--brand-gold,#C9A227)] text-gold`} />
      <span className="font-semibold text-ink">{value.toFixed(1)}</span>
      <span className="text-ink-muted">({count})</span>
    </span>
  );
}

interface ReviewForm {
  rating: number;
  title?: string;
  body?: string;
}

export function VenueReviews({ venue, signedIn }: { venue: VenueDetail; signedIn: boolean }) {
  const [page, setPage] = useState(1);
  const { data } = useVenueReviews(venue.id, page);
  const { data: mine } = useMyVenueReview(venue.id, signedIn);
  const [writing, setWriting] = useState(false);

  const total = data?.reviewCount ?? 0;
  const dist = data?.distribution;

  return (
    <section className="rounded-2xl border border-border-subtle bg-surface p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-serif text-xl font-semibold text-ink">Ratings &amp; reviews</h2>
        {mine?.canReview && !writing ? (
          <WedoraButton variant="outline" className="h-9 px-3 text-xs" onClick={() => setWriting(true)}>
            <MessageSquareQuote className="h-4 w-4" /> {mine.review ? 'Edit your review' : 'Write a review'}
          </WedoraButton>
        ) : null}
      </div>

      {total > 0 && data && dist ? (
        <div className="mb-5 grid gap-4 sm:grid-cols-[160px_1fr]">
          <div className="text-center sm:text-left">
            <p className="font-serif text-4xl font-semibold text-ink">{data.ratingAvg?.toFixed(1)}</p>
            <Rate disabled allowHalf value={Math.round((data.ratingAvg ?? 0) * 2) / 2} className="text-sm" />
            <p className="text-xs text-ink-muted">
              {total} review{total === 1 ? '' : 's'}
            </p>
          </div>
          <div className="space-y-1">
            {(['5', '4', '3', '2', '1'] as const).map((star) => (
              <div key={star} className="flex items-center gap-2 text-xs text-ink-secondary">
                <span className="w-3">{star}</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-subtle">
                  <div className="h-full rounded-full bg-gold" style={{ width: `${total ? (dist[star] / total) * 100 : 0}%` }} />
                </div>
                <span className="w-6 text-right">{dist[star]}</span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <p className="mb-4 text-sm text-ink-secondary">
          No reviews yet. Reviews come only from couples and planners whose wedding was held here.
        </p>
      )}

      {writing && mine?.canReview ? <ReviewEditor venueId={venue.id} existing={mine.review} onDone={() => setWriting(false)} /> : null}
      {mine?.review && !writing ? (
        <p className="mb-4 rounded-xl bg-surface-tinted px-3 py-2 text-xs text-ink-secondary">
          {mine.review.status === 'HIDDEN'
            ? 'Your review has been hidden by the Wedora team.'
            : `You rated this venue ${mine.review.rating}/5.`}
        </p>
      ) : null}

      <ul className="space-y-4">
        {(data?.items ?? []).map((r) => (
          <li key={r.id} className="border-t border-border-subtle pt-4 first:border-t-0 first:pt-0">
            <div className="flex flex-wrap items-center gap-2">
              <Rate disabled value={r.rating} className="text-xs" />
              {r.title ? <span className="font-semibold text-ink">{r.title}</span> : null}
            </div>
            {r.body ? <p className="mt-1 whitespace-pre-line text-sm text-ink-secondary">{r.body}</p> : null}
            <p className="mt-1 text-xs text-ink-muted">
              {r.reviewerName}
              {r.heldHere ? ' · Wedding held here' : ''} · {formatDate(r.createdAt)}
            </p>
          </li>
        ))}
      </ul>
      {data && data.meta.totalPages > 1 ? (
        <div className="mt-4 flex justify-center">
          <Pagination size="small" current={page} total={data.meta.totalItems} pageSize={data.meta.limit} onChange={setPage} showSizeChanger={false} />
        </div>
      ) : null}
    </section>
  );
}

function ReviewEditor({
  venueId,
  existing,
  onDone,
}: {
  venueId: string;
  existing: { rating: number; title: string | null; body: string | null } | null;
  onDone: () => void;
}) {
  const { message } = App.useApp();
  const save = useSaveVenueReview(venueId);
  const onError = (e: unknown) => message.error(e instanceof ApiClientError ? e.message : 'Could not save your review');

  return (
    <Form<ReviewForm>
      layout="vertical"
      className="mb-5 rounded-xl border border-border-gold p-4"
      initialValues={{ rating: existing?.rating ?? 0, title: existing?.title ?? '', body: existing?.body ?? '' }}
      onFinish={(v) =>
        save.mutate(
          { rating: v.rating, title: v.title?.trim() || null, body: v.body?.trim() || null },
          {
            onSuccess: () => {
              message.success('Thanks, your review is live');
              onDone();
            },
            onError,
          },
        )
      }
    >
      <Form.Item name="rating" label="Your rating" rules={[{ validator: (_, v) => (v >= 1 ? Promise.resolve() : Promise.reject(new Error('Pick 1 to 5 stars'))) }]}>
        <Rate />
      </Form.Item>
      <Form.Item name="title" label="Headline">
        <Input maxLength={120} placeholder="e.g. Beautiful hall, very helpful staff" />
      </Form.Item>
      <Form.Item name="body" label="Your experience">
        <Input.TextArea maxLength={3000} rows={4} showCount placeholder="Food, decor, staff, parking, anything future couples should know" />
      </Form.Item>
      <div className="flex flex-wrap gap-2">
        <WedoraButton type="submit" disabled={save.isPending} className="h-9 px-4 text-sm">
          {existing ? 'Update review' : 'Post review'}
        </WedoraButton>
        <WedoraButton type="button" variant="ghost" className="h-9 px-4 text-sm" onClick={onDone}>
          Cancel
        </WedoraButton>
        {existing ? (
          <Popconfirm
            title="Delete your review?"
            okText="Delete"
            okButtonProps={{ danger: true }}
            onConfirm={() => save.mutate(null, { onSuccess: () => { message.success('Review deleted'); onDone(); }, onError })}
          >
            <WedoraButton type="button" variant="ghost" className="ml-auto h-9 px-4 text-sm text-red-600!">
              Delete
            </WedoraButton>
          </Popconfirm>
        ) : null}
      </div>
    </Form>
  );
}
