'use client';

import { Tag, Typography } from 'antd';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { AdminVenueForm } from '@/components/venues/admin-venue-form';
import { ErrorState, LoadingState } from '@/components/ui/state-feedback';
import { useAdminVenue } from '@/hooks/use-venues';

export default function EditVenuePage() {
  const { venueId } = useParams<{ venueId: string }>();
  const { data: venue, isLoading, isError, refetch } = useAdminVenue(venueId);

  return (
    <div className="space-y-4">
      <Link href="/super-admin/venues" className="inline-flex items-center gap-1 text-sm text-ink-secondary hover:text-primary">
        <ArrowLeft className="h-4 w-4" /> Venues
      </Link>
      {isLoading ? (
        <LoadingState label="Loading venue…" />
      ) : isError || !venue ? (
        <ErrorState message="Could not load this venue" onRetry={() => void refetch()} />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <Typography.Title level={3} className="!mb-0 !font-serif">
              {venue.name}
            </Typography.Title>
            <Tag color={venue.status === 'PUBLISHED' ? 'green' : venue.status === 'ARCHIVED' ? 'volcano' : 'default'}>{venue.status}</Tag>
            {venue.status === 'PUBLISHED' ? (
              <a href={`/venues/${venue.slug}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm text-primary">
                View public page <ExternalLink className="h-3.5 w-3.5" />
              </a>
            ) : null}
          </div>
          <AdminVenueForm key={venue.updatedAt} venue={venue} />
        </>
      )}
    </div>
  );
}
