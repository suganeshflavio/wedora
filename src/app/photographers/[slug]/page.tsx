'use client';

import { useParams } from 'next/navigation';
import { ProDetailPage } from '@/components/pros/pro-detail';

export default function Page() {
  const { slug } = useParams<{ slug: string }>();
  return <ProDetailPage category="PHOTOGRAPHY" slug={slug} />;
}
