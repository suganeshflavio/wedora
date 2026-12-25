'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createBusinessLead,
  fetchAdminBusinessLeads,
  updateAdminBusinessLead,
  type AdminBusinessLeadParams,
  type BusinessLeadInput,
  type BusinessLeadStatus,
} from '@/services/business.service';

const KEYS = {
  all: ['business-leads'] as const,
  admin: (params: AdminBusinessLeadParams) => ['business-leads', 'admin', params] as const,
};

export const useCreateBusinessLead = () => useMutation({ mutationFn: (input: BusinessLeadInput) => createBusinessLead(input) });

export const useAdminBusinessLeads = (params: AdminBusinessLeadParams) =>
  useQuery({ queryKey: KEYS.admin(params), queryFn: () => fetchAdminBusinessLeads(params), placeholderData: keepPreviousData });

export function useUpdateBusinessLead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status, adminNote }: { id: string; status: BusinessLeadStatus; adminNote: string | null }) =>
      updateAdminBusinessLead(id, status, adminNote),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEYS.all }),
  });
}
