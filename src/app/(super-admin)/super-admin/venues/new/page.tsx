'use client';

import { Typography } from 'antd';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { AdminVenueForm } from '@/components/venues/admin-venue-form';

export default function NewVenuePage() {
  return (
    <div className="space-y-4">
      <Link href="/super-admin/venues" className="inline-flex items-center gap-1 text-sm text-ink-secondary hover:text-primary">
        <ArrowLeft className="h-4 w-4" /> Venues
      </Link>
      <Typography.Title level={3} className="!font-serif">
        Add a venue
      </Typography.Title>
      <AdminVenueForm />
    </div>
  );
}
