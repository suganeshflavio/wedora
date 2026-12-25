'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { featureForHref, type FeatureKey } from '@/lib/features';
import { fetchAdminFeatures, fetchFeatures, updateAdminFeatures } from '@/services/features.service';

const KEYS = { public: ['features'] as const, admin: ['features', 'admin'] as const };

/** Platform feature switches. Everything counts as on until the answer arrives (or if it fails). */
export function useFeatures() {
  const query = useQuery({ queryKey: KEYS.public, queryFn: fetchFeatures, staleTime: 60 * 1000, retry: 1 });
  const flags = query.data?.features;
  const isEnabled = useCallback((key: FeatureKey) => flags?.[key] ?? true, [flags]);
  const showHref = useCallback(
    (href: string) => {
      const key = featureForHref(href);
      return key ? isEnabled(key) : true;
    },
    [isEnabled],
  );
  return { isEnabled, showHref, isLoading: query.isLoading };
}

export const useAdminFeatures = () => useQuery({ queryKey: KEYS.admin, queryFn: fetchAdminFeatures });

export function useUpdateFeatures() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: updateAdminFeatures,
    onSuccess: (data) => {
      qc.setQueryData(KEYS.admin, data);
      void qc.invalidateQueries({ queryKey: KEYS.public });
    },
  });
}
