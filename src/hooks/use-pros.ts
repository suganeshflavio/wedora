'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ProCard, ProCategory, ProEnquiryStatus, ProStatus } from '@wedora/shared-types';
import {
  createAdminPro,
  deleteAdminPro,
  deleteMyProReview,
  fetchAdminPro,
  fetchAdminProEnquiries,
  fetchAdminProReviews,
  fetchAdminPros,
  fetchMyProEnquiries,
  fetchMyProReview,
  fetchPro,
  fetchProCities,
  fetchProReviews,
  fetchProShortlist,
  saveMyProReview,
  searchPros,
  sendProEnquiry,
  setAdminProReviewStatus,
  setProShortlisted,
  updateAdminPro,
  updateAdminProEnquiry,
  type ProEnquiryInput,
  type ProInput,
  type ProSearchParams,
} from '@/services/pros.service';

export const PRO_KEYS = {
  all: ['pros'] as const,
  search: (p: ProSearchParams) => ['pros', 'search', p] as const,
  cities: (c: ProCategory) => ['pros', 'cities', c] as const,
  detail: (slug: string) => ['pros', 'detail', slug] as const,
  shortlist: ['pros', 'shortlist'] as const,
  enquiries: ['pros', 'my-enquiries'] as const,
  reviews: (id: string, page: number) => ['pros', 'reviews', id, page] as const,
  myReview: (id: string) => ['pros', 'my-review', id] as const,
  adminList: (p: object) => ['pros', 'admin', 'list', p] as const,
  adminDetail: (id: string) => ['pros', 'admin', 'detail', id] as const,
  adminEnquiries: (p: object) => ['pros', 'admin', 'enquiries', p] as const,
  adminReviews: (p: object) => ['pros', 'admin', 'reviews', p] as const,
};

export const useProSearch = (params: ProSearchParams) =>
  useQuery({ queryKey: PRO_KEYS.search(params), queryFn: () => searchPros(params), placeholderData: keepPreviousData });
export const useProCities = (category: ProCategory) =>
  useQuery({ queryKey: PRO_KEYS.cities(category), queryFn: () => fetchProCities(category), staleTime: 10 * 60 * 1000 });
export const usePro = (slug: string) => useQuery({ queryKey: PRO_KEYS.detail(slug), queryFn: () => fetchPro(slug), enabled: Boolean(slug) });

/** All shortlisted pros (both categories); filter on the client. */
export const useProShortlist = (enabled = true) =>
  useQuery({ queryKey: PRO_KEYS.shortlist, queryFn: () => fetchProShortlist(), enabled, retry: false });

export function useToggleProShortlist() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ pro, shortlisted }: { pro: ProCard; shortlisted: boolean }) => setProShortlisted(pro.id, shortlisted),
    onMutate: async ({ pro, shortlisted }) => {
      await qc.cancelQueries({ queryKey: PRO_KEYS.shortlist });
      const previous = qc.getQueryData<ProCard[]>(PRO_KEYS.shortlist);
      qc.setQueryData<ProCard[]>(PRO_KEYS.shortlist, (old = []) =>
        shortlisted ? [pro, ...old.filter((p) => p.id !== pro.id)] : old.filter((p) => p.id !== pro.id),
      );
      return { previous };
    },
    onError: (_e, _v, ctx) => qc.setQueryData(PRO_KEYS.shortlist, ctx?.previous),
    onSettled: () => qc.invalidateQueries({ queryKey: PRO_KEYS.shortlist }),
  });
}

export function useSendProEnquiry(proId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: ProEnquiryInput) => sendProEnquiry(proId, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: PRO_KEYS.enquiries }),
  });
}

export const useMyProEnquiries = (enabled = true) =>
  useQuery({ queryKey: PRO_KEYS.enquiries, queryFn: fetchMyProEnquiries, enabled, retry: false });

export const useProReviews = (proId: string, page = 1) =>
  useQuery({ queryKey: PRO_KEYS.reviews(proId, page), queryFn: () => fetchProReviews(proId, page), placeholderData: keepPreviousData });
export const useMyProReview = (proId: string, enabled: boolean) =>
  useQuery({ queryKey: PRO_KEYS.myReview(proId), queryFn: () => fetchMyProReview(proId), enabled, retry: false });

export function useSaveProReview(proId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { rating: number; title?: string | null; body?: string | null } | null) =>
      (input ? saveMyProReview(proId, input) : deleteMyProReview(proId)) as Promise<unknown>,
    onSuccess: () => qc.invalidateQueries({ queryKey: PRO_KEYS.all }),
  });
}

// ---- Super Admin --------------------------------------------------------------------------------

export const useAdminPros = (params: { category?: ProCategory; q?: string; status?: ProStatus; page?: number; limit?: number }) =>
  useQuery({ queryKey: PRO_KEYS.adminList(params), queryFn: () => fetchAdminPros(params), placeholderData: keepPreviousData });
export const useAdminPro = (id: string | undefined) =>
  useQuery({ queryKey: PRO_KEYS.adminDetail(id ?? ''), queryFn: () => fetchAdminPro(id as string), enabled: Boolean(id) });

export function useSaveAdminPro() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id?: string; input: ProInput }) => (id ? updateAdminPro(id, input) : createAdminPro(input)),
    onSuccess: (pro) => {
      qc.setQueryData(PRO_KEYS.adminDetail(pro.id), pro);
      void qc.invalidateQueries({ queryKey: PRO_KEYS.all });
    },
  });
}

export function useDeleteAdminPro() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: deleteAdminPro, onSuccess: () => qc.invalidateQueries({ queryKey: PRO_KEYS.all }) });
}

export const useAdminProEnquiries = (params: { category?: ProCategory; status?: ProEnquiryStatus; page?: number; limit?: number }) =>
  useQuery({ queryKey: PRO_KEYS.adminEnquiries(params), queryFn: () => fetchAdminProEnquiries(params), placeholderData: keepPreviousData });

export function useUpdateAdminProEnquiry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status, adminReply }: { id: string; status: ProEnquiryStatus; adminReply: string | null }) =>
      updateAdminProEnquiry(id, status, adminReply),
    onSuccess: () => qc.invalidateQueries({ queryKey: PRO_KEYS.all }),
  });
}

export const useAdminProReviews = (params: { category?: ProCategory; status?: 'VISIBLE' | 'HIDDEN'; page?: number; limit?: number }) =>
  useQuery({ queryKey: PRO_KEYS.adminReviews(params), queryFn: () => fetchAdminProReviews(params), placeholderData: keepPreviousData });

export function useSetProReviewStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'VISIBLE' | 'HIDDEN' }) => setAdminProReviewStatus(id, status),
    onSuccess: () => qc.invalidateQueries({ queryKey: PRO_KEYS.all }),
  });
}
