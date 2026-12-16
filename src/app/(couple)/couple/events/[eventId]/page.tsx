'use client';

import { useParams } from 'next/navigation';
import { CoupleGiftStudio } from '@/components/dreams/couple-gift-studio';

export default function CoupleEventStudioPage() {
  const params = useParams<{ eventId: string }>();
  return <CoupleGiftStudio eventId={params.eventId} surface="COUPLE" />;
}
