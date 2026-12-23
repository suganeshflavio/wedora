'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { VenueCard, VenueEnquiryStatus, VenueStatus } from '@wedora/shared-types';
import { getStoredAccessToken } from '@/services/api-client';
import {
  compareVenues,
  createAdminVenue,
  deleteAdminVenue,
  deleteMyVenueReview,
  fetchAdminReviews,
  fetchMyVenueReview,
  fetchPublicRunSheet,
  fetchVenueReviews,
  saveMyVenueReview,
  setAdminReviewStatus,
  fetchAdminEnquiries,
  fetchAdminVenue,
  fetchAdminVenues,
  fetchMyEnquiries,
  fetchShortlist,
  fetchVenue,
  fetchVenueCities,
  plannerApi,
  searchVenues,
  sendVenueEnquiry,
  setShortlisted,
  updateAdminEnquiry,
  updateAdminVenue,
  type VenueEnquiryInput,
  type VenueInput,
  type VenueSearchParams,
} from '@/services/venues.service';

export const VENUE_KEYS = {
  search: (params: VenueSearchParams) => ['venues', 'search', params] as const,
  cities: ['venues', 'cities'] as const,
  detail: (slug: string) => ['venues', 'detail', slug] as const,
  compare: (ids: string[]) => ['venues', 'compare', ids] as const,
  shortlist: ['venues', 'shortlist'] as const,
  enquiries: ['venues', 'my-enquiries'] as const,
  adminList: (params: object) => ['venues', 'admin', 'list', params] as const,
  adminDetail: (id: string) => ['venues', 'admin', 'detail', id] as const,
  adminEnquiries: (params: object) => ['venues', 'admin', 'enquiries', params] as const,
  planner: (eventId: string) => ['planner', eventId] as const,
  itinerary: (eventId: string) => ['planner', eventId, 'itinerary'] as const,
  headcount: (eventId: string) => ['planner', eventId, 'headcount'] as const,
  reviews: (venueId: string, page: number) => ['venues', 'reviews', venueId, page] as const,
  myReview: (venueId: string) => ['venues', 'my-review', venueId] as const,
  adminReviews: (params: object) => ['venues', 'admin', 'reviews', params] as const,
  runSheet: (token: string) => ['run-sheet', token] as const,
};

/** True once a session token exists (shortlist / enquiries need a signed-in user). */
export function useHasSession(): boolean {
  return typeof window !== 'undefined' && Boolean(getStoredAccessToken());
}

export function useVenueSearch(params: VenueSearchParams) {
  return useQuery({
    queryKey: VENUE_KEYS.search(params),
    queryFn: () => searchVenues(params),
    placeholderData: keepPreviousData,
  });
}

export function useVenueCities() {
  return useQuery({ queryKey: VENUE_KEYS.cities, queryFn: fetchVenueCities, staleTime: 10 * 60 * 1000 });
}

export function useVenue(slug: string) {
  return useQuery({ queryKey: VENUE_KEYS.detail(slug), queryFn: () => fetchVenue(slug), enabled: Boolean(slug) });
}

export function useCompareVenues(ids: string[]) {
  return useQuery({ queryKey: VENUE_KEYS.compare(ids), queryFn: () => compareVenues(ids), enabled: ids.length > 0 });
}

export function useShortlist(enabled = true) {
  return useQuery({ queryKey: VENUE_KEYS.shortlist, queryFn: fetchShortlist, enabled, retry: false });
}

export function useToggleShortlist() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ venue, shortlisted }: { venue: VenueCard; shortlisted: boolean }) =>
      setShortlisted(venue.id, shortlisted),
    onMutate: async ({ venue, shortlisted }) => {
      await qc.cancelQueries({ queryKey: VENUE_KEYS.shortlist });
      const previous = qc.getQueryData<VenueCard[]>(VENUE_KEYS.shortlist);
      qc.setQueryData<VenueCard[]>(VENUE_KEYS.shortlist, (old = []) =>
        shortlisted ? [venue, ...old.filter((v) => v.id !== venue.id)] : old.filter((v) => v.id !== venue.id),
      );
      return { previous };
    },
    onError: (_e, _v, ctx) => qc.setQueryData(VENUE_KEYS.shortlist, ctx?.previous),
    onSettled: () => qc.invalidateQueries({ queryKey: VENUE_KEYS.shortlist }),
  });
}

export function useSendEnquiry(venueId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: VenueEnquiryInput) => sendVenueEnquiry(venueId, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: VENUE_KEYS.enquiries }),
  });
}

export function useMyEnquiries(enabled = true) {
  return useQuery({ queryKey: VENUE_KEYS.enquiries, queryFn: fetchMyEnquiries, enabled, retry: false });
}

// ---- Super Admin ------------------------------------------------------------------------------

export function useAdminVenues(params: { q?: string; status?: VenueStatus; page?: number; limit?: number }) {
  return useQuery({
    queryKey: VENUE_KEYS.adminList(params),
    queryFn: () => fetchAdminVenues(params),
    placeholderData: keepPreviousData,
  });
}

export function useAdminVenue(venueId: string | undefined) {
  return useQuery({
    queryKey: VENUE_KEYS.adminDetail(venueId ?? ''),
    queryFn: () => fetchAdminVenue(venueId as string),
    enabled: Boolean(venueId),
  });
}

export function useSaveAdminVenue() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ venueId, input }: { venueId?: string; input: VenueInput }) =>
      venueId ? updateAdminVenue(venueId, input) : createAdminVenue(input),
    onSuccess: (venue) => {
      qc.setQueryData(VENUE_KEYS.adminDetail(venue.id), venue);
      void qc.invalidateQueries({ queryKey: ['venues'] });
    },
  });
}

export function useDeleteAdminVenue() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteAdminVenue,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['venues'] }),
  });
}

export function useAdminEnquiries(params: { status?: VenueEnquiryStatus; page?: number; limit?: number }) {
  return useQuery({
    queryKey: VENUE_KEYS.adminEnquiries(params),
    queryFn: () => fetchAdminEnquiries(params),
    placeholderData: keepPreviousData,
  });
}

export function useUpdateAdminEnquiry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status, adminReply }: { id: string; status: VenueEnquiryStatus; adminReply?: string | null }) =>
      updateAdminEnquiry(id, { status, adminReply }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['venues', 'admin', 'enquiries'] }),
  });
}

// ---- Planner ----------------------------------------------------------------------------------

export function usePlanner(eventId: string) {
  return useQuery({ queryKey: VENUE_KEYS.planner(eventId), queryFn: () => plannerApi.overview(eventId), enabled: Boolean(eventId) });
}

export function useGuestItinerary(eventId: string) {
  return useQuery({
    queryKey: VENUE_KEYS.itinerary(eventId),
    queryFn: () => plannerApi.itinerary(eventId),
    enabled: Boolean(eventId),
    retry: false,
  });
}

/** Runs a planner call, then refreshes the planner overview. */
export function usePlannerMutation<TArgs>(eventId: string, fn: (args: TArgs) => Promise<unknown>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => qc.invalidateQueries({ queryKey: VENUE_KEYS.planner(eventId) }),
  });
}

// ---- Phase 2 ----------------------------------------------------------------------------------

export function useVenueReviews(venueId: string, page = 1) {
  return useQuery({ queryKey: VENUE_KEYS.reviews(venueId, page), queryFn: () => fetchVenueReviews(venueId, page), placeholderData: keepPreviousData });
}

export function useMyVenueReview(venueId: string, enabled: boolean) {
  return useQuery({ queryKey: VENUE_KEYS.myReview(venueId), queryFn: () => fetchMyVenueReview(venueId), enabled, retry: false });
}

export function useSaveVenueReview(venueId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { rating: number; title?: string | null; body?: string | null } | null) =>
      (input ? saveMyVenueReview(venueId, input) : deleteMyVenueReview(venueId)) as Promise<unknown>,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['venues'] }),
  });
}

export function useAdminReviews(params: { status?: 'VISIBLE' | 'HIDDEN'; page?: number; limit?: number }) {
  return useQuery({ queryKey: VENUE_KEYS.adminReviews(params), queryFn: () => fetchAdminReviews(params), placeholderData: keepPreviousData });
}

export function useSetReviewStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'VISIBLE' | 'HIDDEN' }) => setAdminReviewStatus(id, status),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['venues'] }),
  });
}

export function useHeadcount(eventId: string, enabled = true) {
  return useQuery({ queryKey: VENUE_KEYS.headcount(eventId), queryFn: () => plannerApi.headcount(eventId), enabled });
}

export function usePublicRunSheet(token: string) {
  return useQuery({ queryKey: VENUE_KEYS.runSheet(token), queryFn: () => fetchPublicRunSheet(token), retry: false, refetchInterval: 60_000 });
}
