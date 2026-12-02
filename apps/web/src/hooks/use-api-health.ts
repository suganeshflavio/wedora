'use client';

import { useQuery } from '@tanstack/react-query';
import { fetchApiHealth } from '@/services/health.service';

export function useApiHealth() {
  return useQuery({
    queryKey: ['system', 'health'],
    queryFn: fetchApiHealth,
    retry: 0,
  });
}
