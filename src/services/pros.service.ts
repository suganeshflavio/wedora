import type {
  AdminProDetail,
  AdminProListItem,
  AdminProReviewItem,
  MyProReview,
  PaginationMeta,
  ProCard,
  ProCategory,
  ProCityItem,
  ProDetail,
  ProEnquiryItem,
  ProEnquiryStatus,
  ProPackage,
  ProPhotoItem,
  ProPriceUnit,
  ProReviewsPage,
  ProService,
  ProStatus,
} from '@wedora/shared-types';
import { apiPaginatedRequest, apiRequest, buildQueryString } from './api-client';

const json = (method: string, body?: unknown): RequestInit => ({ method, body: body === undefined ? undefined : JSON.stringify(body) });

export interface ProSearchParams {
  category: ProCategory;
  q?: string;
  city?: string;
  service?: string;
  maxPrice?: number;
  date?: string;
  lat?: number;
  lng?: number;
  radiusKm?: number;
  verifiedOnly?: boolean;
  sort?: 'recommended' | 'distance' | 'price_low' | 'price_high' | 'rating' | 'experience';
  page?: number;
  limit?: number;
}

export const searchPros = (params: ProSearchParams): Promise<{ items: ProCard[]; meta: PaginationMeta }> =>
  apiPaginatedRequest<ProCard>(`/api/v1/pros${buildQueryString({ ...params })}`);
export const fetchProCities = (category: ProCategory) => apiRequest<ProCityItem[]>(`/api/v1/pros/cities${buildQueryString({ category })}`);
export const fetchPro = (slug: string) => apiRequest<ProDetail>(`/api/v1/pros/${encodeURIComponent(slug)}`);
export const fetchProShortlist = (category?: ProCategory) =>
  apiRequest<ProCard[]>(`/api/v1/pros/me/shortlist${buildQueryString({ category })}`);
export const setProShortlisted = (proId: string, shortlisted: boolean) =>
  apiRequest<{ proId: string; shortlisted: boolean }>(`/api/v1/pros/me/shortlist/${proId}`, { method: shortlisted ? 'PUT' : 'DELETE' });

export interface ProEnquiryInput {
  contactName: string;
  contactPhone: string;
  contactEmail?: string | null;
  eventDate?: string | null;
  eventCity?: string | null;
  services: ProService[];
  packageName?: string | null;
  peopleCount?: number | null;
  budgetRupees?: number | null;
  message?: string | null;
}

export const sendProEnquiry = (proId: string, input: ProEnquiryInput) =>
  apiRequest<ProEnquiryItem>(`/api/v1/pros/${proId}/enquiries`, json('POST', input));
export const fetchMyProEnquiries = () => apiRequest<ProEnquiryItem[]>('/api/v1/pros/me/enquiries');

export const fetchProReviews = (proId: string, page = 1) =>
  apiRequest<ProReviewsPage>(`/api/v1/pros/${proId}/reviews${buildQueryString({ page, limit: 10 })}`);
export const fetchMyProReview = (proId: string) => apiRequest<MyProReview>(`/api/v1/pros/${proId}/reviews/me`);
export const saveMyProReview = (proId: string, input: { rating: number; title?: string | null; body?: string | null }) =>
  apiRequest<MyProReview>(`/api/v1/pros/${proId}/reviews/me`, json('PUT', input));
export const deleteMyProReview = (proId: string) => apiRequest<{ deleted: boolean }>(`/api/v1/pros/${proId}/reviews/me`, json('DELETE'));

// ---- Super Admin --------------------------------------------------------------------------------

export interface ProInput {
  category: ProCategory;
  name: string;
  tagline?: string | null;
  description?: string | null;
  area?: string | null;
  city: string;
  state?: string | null;
  studioAddress?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  phone?: string | null;
  whatsapp?: string | null;
  email?: string | null;
  website?: string | null;
  instagram?: string | null;
  startingPriceRupees?: number | null;
  priceUnit: ProPriceUnit;
  yearsExperience?: number | null;
  teamSize?: number | null;
  travelsOutstation: boolean;
  services: ProService[];
  languages: string[];
  filmLinks: string[];
  packages: ProPackage[];
  blockedDates: string[];
  status: ProStatus;
  isVerified: boolean;
}

export const fetchAdminPros = (params: { category?: ProCategory; q?: string; status?: ProStatus; page?: number; limit?: number }) =>
  apiPaginatedRequest<AdminProListItem>(`/api/v1/admin/pros${buildQueryString({ ...params })}`);
export const fetchAdminPro = (id: string) => apiRequest<AdminProDetail>(`/api/v1/admin/pros/${id}`);
export const createAdminPro = (input: ProInput) => apiRequest<AdminProDetail>('/api/v1/admin/pros', json('POST', input));
export const updateAdminPro = (id: string, input: ProInput) => apiRequest<AdminProDetail>(`/api/v1/admin/pros/${id}`, json('PUT', input));
export const deleteAdminPro = (id: string) => apiRequest<{ deleted: boolean }>(`/api/v1/admin/pros/${id}`, json('DELETE'));
export const uploadProPhoto = (id: string, dataBase64: string, contentType: string, caption?: string | null) =>
  apiRequest<ProPhotoItem>(`/api/v1/admin/pros/${id}/photos`, json('POST', { dataBase64, contentType, caption }));
export const deleteProPhoto = (id: string, photoId: string) =>
  apiRequest<{ deleted: boolean }>(`/api/v1/admin/pros/${id}/photos/${photoId}`, json('DELETE'));
export const reorderProPhotos = (id: string, photoIds: string[]) =>
  apiRequest<{ photos: ProPhotoItem[] }>(`/api/v1/admin/pros/${id}/photos/order`, json('PUT', { photoIds }));

export const fetchAdminProEnquiries = (params: { category?: ProCategory; status?: ProEnquiryStatus; page?: number; limit?: number }) =>
  apiPaginatedRequest<ProEnquiryItem>(`/api/v1/admin/pro-enquiries${buildQueryString({ ...params })}`);
export const updateAdminProEnquiry = (id: string, status: ProEnquiryStatus, adminReply: string | null) =>
  apiRequest<ProEnquiryItem>(`/api/v1/admin/pro-enquiries/${id}`, json('PATCH', { status, adminReply }));
export const fetchAdminProReviews = (params: { category?: ProCategory; status?: 'VISIBLE' | 'HIDDEN'; page?: number; limit?: number }) =>
  apiPaginatedRequest<AdminProReviewItem>(`/api/v1/admin/pro-reviews${buildQueryString({ ...params })}`);
export const setAdminProReviewStatus = (id: string, status: 'VISIBLE' | 'HIDDEN') =>
  apiRequest<AdminProReviewItem>(`/api/v1/admin/pro-reviews/${id}`, json('PATCH', { status }));
