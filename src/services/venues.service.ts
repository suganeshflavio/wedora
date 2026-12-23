import type {
  AdminVenueReviewItem,
  FoodPreference,
  MyVenueReview,
  PlannerHeadcount,
  PublicRunSheet,
  RunSheetEntry,
  VendorCategory,
  VendorItem,
  VendorStatus,
  VenueReviewsPage,
  AdminVenueDetail,
  AdminVenueListItem,
  BudgetCategory,
  BudgetSummary,
  CeremonyItem,
  CeremonyType,
  GuestItinerary,
  LinkedVenueSummary,
  PaginationMeta,
  PlannerOverview,
  PlannerTaskCategory,
  PlannerTaskItem,
  PlannerTaskStatus,
  VenueAmenity,
  VenueCard,
  VenueCityItem,
  VenueDetail,
  VenueEnquiryItem,
  VenueEnquiryStatus,
  VenueFoodType,
  VenueHall,
  VenuePhotoItem,
  VenueShortlistResult,
  VenueStatus,
  VenueType,
} from '@wedora/shared-types';
import { apiPaginatedRequest, apiRequest, buildQueryString } from './api-client';

// ---- Directory --------------------------------------------------------------------------------

export interface VenueSearchParams {
  q?: string;
  city?: string;
  type?: VenueType;
  minCapacity?: number;
  maxRent?: number;
  maxPlatePrice?: number;
  food?: VenueFoodType;
  amenities?: string;
  date?: string;
  lat?: number;
  lng?: number;
  radiusKm?: number;
  verifiedOnly?: boolean;
  sort?: 'recommended' | 'distance' | 'price_low' | 'price_high' | 'capacity' | 'rating';
  page?: number;
  limit?: number;
}

export function searchVenues(params: VenueSearchParams): Promise<{ items: VenueCard[]; meta: PaginationMeta }> {
  return apiPaginatedRequest<VenueCard>(`/api/v1/venues${buildQueryString({ ...params })}`);
}

export function fetchVenueCities(): Promise<VenueCityItem[]> {
  return apiRequest<VenueCityItem[]>('/api/v1/venues/cities');
}

export function fetchVenue(slug: string): Promise<VenueDetail> {
  return apiRequest<VenueDetail>(`/api/v1/venues/${encodeURIComponent(slug)}`);
}

export function compareVenues(ids: string[]): Promise<VenueDetail[]> {
  return apiRequest<VenueDetail[]>(`/api/v1/venues/compare${buildQueryString({ ids: ids.join(',') })}`);
}

export function fetchShortlist(): Promise<VenueCard[]> {
  return apiRequest<VenueCard[]>('/api/v1/venues/me/shortlist');
}

export function setShortlisted(venueId: string, shortlisted: boolean): Promise<VenueShortlistResult> {
  return apiRequest<VenueShortlistResult>(`/api/v1/venues/me/shortlist/${venueId}`, {
    method: shortlisted ? 'PUT' : 'DELETE',
  });
}

export interface VenueEnquiryInput {
  contactName: string;
  contactPhone: string;
  contactEmail?: string | null;
  eventDate?: string | null;
  guestCount?: number | null;
  budgetRupees?: number | null;
  wantsSiteVisit: boolean;
  preferredVisitDate?: string | null;
  message?: string | null;
  eventId?: string | null;
}

export function sendVenueEnquiry(venueId: string, input: VenueEnquiryInput): Promise<VenueEnquiryItem> {
  return apiRequest<VenueEnquiryItem>(`/api/v1/venues/${venueId}/enquiries`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function fetchVenueReviews(venueId: string, page = 1): Promise<VenueReviewsPage> {
  return apiRequest<VenueReviewsPage>(`/api/v1/venues/${venueId}/reviews${buildQueryString({ page, limit: 10 })}`);
}

export function fetchMyVenueReview(venueId: string): Promise<MyVenueReview> {
  return apiRequest<MyVenueReview>(`/api/v1/venues/${venueId}/reviews/me`);
}

export function saveMyVenueReview(venueId: string, input: { rating: number; title?: string | null; body?: string | null }) {
  return apiRequest<MyVenueReview>(`/api/v1/venues/${venueId}/reviews/me`, { method: 'PUT', body: JSON.stringify(input) });
}

export function deleteMyVenueReview(venueId: string) {
  return apiRequest<{ deleted: boolean }>(`/api/v1/venues/${venueId}/reviews/me`, { method: 'DELETE' });
}

export function fetchAdminReviews(params: { status?: 'VISIBLE' | 'HIDDEN'; page?: number; limit?: number }) {
  return apiPaginatedRequest<AdminVenueReviewItem>(`/api/v1/admin/venue-reviews${buildQueryString({ ...params })}`);
}

export function setAdminReviewStatus(reviewId: string, status: 'VISIBLE' | 'HIDDEN') {
  return apiRequest<AdminVenueReviewItem>(`/api/v1/admin/venue-reviews/${reviewId}`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export function fetchPublicRunSheet(token: string): Promise<PublicRunSheet> {
  return apiRequest<PublicRunSheet>(`/api/v1/run-sheets/${encodeURIComponent(token)}`);
}

export function fetchMyEnquiries(): Promise<VenueEnquiryItem[]> {
  return apiRequest<VenueEnquiryItem[]>('/api/v1/venues/me/enquiries');
}

// ---- Super Admin --------------------------------------------------------------------------------

export interface VenueInput {
  name: string;
  venueType: VenueType;
  description?: string | null;
  addressLine: string;
  area?: string | null;
  city: string;
  state?: string | null;
  pincode?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  phone?: string | null;
  whatsapp?: string | null;
  email?: string | null;
  website?: string | null;
  capacitySeating?: number | null;
  capacityFloating?: number | null;
  rentalPriceRupees?: number | null;
  vegPlateRupees?: number | null;
  nonvegPlateRupees?: number | null;
  foodType: VenueFoodType;
  amenities: VenueAmenity[];
  guestRooms?: number | null;
  parkingCapacity?: number | null;
  halls: VenueHall[];
  rules?: string | null;
  blockedDates: string[];
  status: VenueStatus;
  isVerified: boolean;
}

export function fetchAdminVenues(params: { q?: string; status?: VenueStatus; page?: number; limit?: number }) {
  return apiPaginatedRequest<AdminVenueListItem>(`/api/v1/admin/venues${buildQueryString({ ...params })}`);
}

export function fetchAdminVenue(venueId: string): Promise<AdminVenueDetail> {
  return apiRequest<AdminVenueDetail>(`/api/v1/admin/venues/${venueId}`);
}

export function createAdminVenue(input: VenueInput): Promise<AdminVenueDetail> {
  return apiRequest<AdminVenueDetail>('/api/v1/admin/venues', { method: 'POST', body: JSON.stringify(input) });
}

export function updateAdminVenue(venueId: string, input: VenueInput): Promise<AdminVenueDetail> {
  return apiRequest<AdminVenueDetail>(`/api/v1/admin/venues/${venueId}`, { method: 'PUT', body: JSON.stringify(input) });
}

export function deleteAdminVenue(venueId: string) {
  return apiRequest<{ id: string; deleted: boolean }>(`/api/v1/admin/venues/${venueId}`, { method: 'DELETE' });
}

export function uploadVenuePhoto(venueId: string, dataBase64: string, contentType: string): Promise<VenuePhotoItem> {
  return apiRequest<VenuePhotoItem>(`/api/v1/admin/venues/${venueId}/photos`, {
    method: 'POST',
    body: JSON.stringify({ dataBase64, contentType }),
  });
}

export function deleteVenuePhoto(venueId: string, photoId: string) {
  return apiRequest<{ id: string; deleted: boolean }>(`/api/v1/admin/venues/${venueId}/photos/${photoId}`, {
    method: 'DELETE',
  });
}

export function reorderVenuePhotos(venueId: string, photoIds: string[]) {
  return apiRequest<{ photos: VenuePhotoItem[] }>(`/api/v1/admin/venues/${venueId}/photos/order`, {
    method: 'PUT',
    body: JSON.stringify({ photoIds }),
  });
}

export function fetchAdminEnquiries(params: { status?: VenueEnquiryStatus; page?: number; limit?: number }) {
  return apiPaginatedRequest<VenueEnquiryItem>(`/api/v1/admin/venue-enquiries${buildQueryString({ ...params })}`);
}

export function updateAdminEnquiry(enquiryId: string, input: { status: VenueEnquiryStatus; adminReply?: string | null }) {
  return apiRequest<VenueEnquiryItem>(`/api/v1/admin/venue-enquiries/${enquiryId}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

// ---- Planner ------------------------------------------------------------------------------------

export interface CeremonyInput {
  name: string;
  ceremonyType: CeremonyType;
  startsAt: string;
  endsAt?: string | null;
  venueId?: string | null;
  locationText?: string | null;
  dressCode?: string | null;
  notes?: string | null;
  visibleToGuests: boolean;
}

export interface TaskInput {
  title: string;
  category: PlannerTaskCategory;
  dueDate?: string | null;
  status: PlannerTaskStatus;
  assignee?: string | null;
  notes?: string | null;
}

export interface BudgetItemInput {
  category: BudgetCategory;
  title: string;
  estimatedRupees: number;
  actualRupees?: number | null;
  paidRupees: number;
  vendorName?: string | null;
  dueDate?: string | null;
  notes?: string | null;
}

export interface VendorInput {
  category: VendorCategory;
  name: string;
  status: VendorStatus;
  quoteRupees: number;
  contactName?: string | null;
  phone?: string | null;
  whatsapp?: string | null;
  email?: string | null;
  notes?: string | null;
}

export interface VendorPaymentInput {
  label: string;
  amountRupees: number;
  dueDate?: string | null;
  paidOn?: string | null;
}

export interface RunSheetInput {
  startsAt: string;
  endsAt?: string | null;
  title: string;
  details?: string | null;
  owner?: string | null;
  location?: string | null;
  ceremonyId?: string | null;
  done: boolean;
}

const P = (eventId: string) => `/api/v1/planner/${eventId}`;
const json = (method: string, body?: unknown): RequestInit => ({
  method,
  ...(body === undefined ? {} : { body: JSON.stringify(body) }),
});

export const plannerApi = {
  overview: (eventId: string) => apiRequest<PlannerOverview>(P(eventId)),
  itinerary: (eventId: string) => apiRequest<GuestItinerary>(`${P(eventId)}/itinerary`),
  setVenue: (eventId: string, venueId: string | null) =>
    apiRequest<{ venue: LinkedVenueSummary | null; venueName: string | null; venueCity: string | null }>(
      `${P(eventId)}/venue`,
      json('PUT', { venueId }),
    ),
  createCeremony: (eventId: string, input: CeremonyInput) =>
    apiRequest<CeremonyItem>(`${P(eventId)}/ceremonies`, json('POST', input)),
  updateCeremony: (eventId: string, id: string, input: CeremonyInput) =>
    apiRequest<CeremonyItem>(`${P(eventId)}/ceremonies/${id}`, json('PUT', input)),
  deleteCeremony: (eventId: string, id: string) =>
    apiRequest<{ id: string }>(`${P(eventId)}/ceremonies/${id}`, json('DELETE')),
  applyTemplate: (eventId: string) => apiRequest<PlannerTaskItem[]>(`${P(eventId)}/tasks/template`, json('POST')),
  createTask: (eventId: string, input: TaskInput) =>
    apiRequest<PlannerTaskItem>(`${P(eventId)}/tasks`, json('POST', input)),
  updateTask: (eventId: string, id: string, input: TaskInput) =>
    apiRequest<PlannerTaskItem>(`${P(eventId)}/tasks/${id}`, json('PUT', input)),
  setTaskStatus: (eventId: string, id: string, status: PlannerTaskStatus) =>
    apiRequest<PlannerTaskItem>(`${P(eventId)}/tasks/${id}/status`, json('PATCH', { status })),
  deleteTask: (eventId: string, id: string) => apiRequest<{ id: string }>(`${P(eventId)}/tasks/${id}`, json('DELETE')),
  setBudgetTotal: (eventId: string, totalRupees: number | null) =>
    apiRequest<BudgetSummary>(`${P(eventId)}/budget`, json('PUT', { totalRupees })),
  createBudgetItem: (eventId: string, input: BudgetItemInput) =>
    apiRequest<BudgetSummary>(`${P(eventId)}/budget/items`, json('POST', input)),
  updateBudgetItem: (eventId: string, id: string, input: BudgetItemInput) =>
    apiRequest<BudgetSummary>(`${P(eventId)}/budget/items/${id}`, json('PUT', input)),
  deleteBudgetItem: (eventId: string, id: string) =>
    apiRequest<BudgetSummary>(`${P(eventId)}/budget/items/${id}`, json('DELETE')),
  setSettings: (eventId: string, remindersEnabled: boolean) =>
    apiRequest<{ remindersEnabled: boolean }>(`${P(eventId)}/settings`, json('PUT', { remindersEnabled })),
  headcount: (eventId: string) => apiRequest<PlannerHeadcount>(`${P(eventId)}/headcount`),
  createVendor: (eventId: string, input: VendorInput) => apiRequest<VendorItem[]>(`${P(eventId)}/vendors`, json('POST', input)),
  updateVendor: (eventId: string, id: string, input: VendorInput) =>
    apiRequest<VendorItem[]>(`${P(eventId)}/vendors/${id}`, json('PUT', input)),
  deleteVendor: (eventId: string, id: string) => apiRequest<VendorItem[]>(`${P(eventId)}/vendors/${id}`, json('DELETE')),
  addPayment: (eventId: string, vendorId: string, input: VendorPaymentInput) =>
    apiRequest<VendorItem[]>(`${P(eventId)}/vendors/${vendorId}/payments`, json('POST', input)),
  updatePayment: (eventId: string, vendorId: string, paymentId: string, input: VendorPaymentInput) =>
    apiRequest<VendorItem[]>(`${P(eventId)}/vendors/${vendorId}/payments/${paymentId}`, json('PUT', input)),
  deletePayment: (eventId: string, vendorId: string, paymentId: string) =>
    apiRequest<VendorItem[]>(`${P(eventId)}/vendors/${vendorId}/payments/${paymentId}`, json('DELETE')),
  createRunItem: (eventId: string, input: RunSheetInput) =>
    apiRequest<RunSheetEntry[]>(`${P(eventId)}/run-sheet`, json('POST', input)),
  updateRunItem: (eventId: string, id: string, input: RunSheetInput) =>
    apiRequest<RunSheetEntry[]>(`${P(eventId)}/run-sheet/${id}`, json('PUT', input)),
  setRunDone: (eventId: string, id: string, done: boolean) =>
    apiRequest<RunSheetEntry[]>(`${P(eventId)}/run-sheet/${id}/done`, json('PATCH', { done })),
  deleteRunItem: (eventId: string, id: string) => apiRequest<RunSheetEntry[]>(`${P(eventId)}/run-sheet/${id}`, json('DELETE')),
  shareRunSheet: (eventId: string) =>
    apiRequest<{ runSheetShareToken: string }>(`${P(eventId)}/run-sheet/share`, json('POST')),
  unshareRunSheet: (eventId: string) =>
    apiRequest<{ runSheetShareToken: null }>(`${P(eventId)}/run-sheet/share`, json('DELETE')),
  setCeremonyRsvp: (eventId: string, ceremonyId: string, attending: boolean) =>
    apiRequest<{ ceremonyId: string; attending: boolean }>(`${P(eventId)}/itinerary/${ceremonyId}/rsvp`, json('PUT', { attending })),
  setFoodPreference: (eventId: string, foodPreference: FoodPreference | null) =>
    apiRequest<{ foodPreference: FoodPreference | null }>(`${P(eventId)}/itinerary/food-preference`, json('PUT', { foodPreference })),
};
