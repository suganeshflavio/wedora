/** Event Halls & Venues directory and the Event Planner. */

export type VenueType =
  | 'MARRIAGE_HALL'
  | 'BANQUET_HALL'
  | 'LAWN'
  | 'RESORT'
  | 'HOTEL'
  | 'BEACH'
  | 'TEMPLE_MANDAPAM'
  | 'CONVENTION_CENTRE'
  | 'FARMHOUSE';

export type VenueFoodType = 'VEG_ONLY' | 'VEG_AND_NON_VEG' | 'OUTSIDE_CATERING_ONLY';

export type VenueAmenity =
  | 'AC'
  | 'PARKING'
  | 'GUEST_ROOMS'
  | 'IN_HOUSE_CATERING'
  | 'IN_HOUSE_DECOR'
  | 'OUTSIDE_CATERING_ALLOWED'
  | 'OUTSIDE_DECOR_ALLOWED'
  | 'POWER_BACKUP'
  | 'LIFT'
  | 'BRIDAL_ROOM'
  | 'ALCOHOL_ALLOWED'
  | 'WHEELCHAIR_ACCESS'
  | 'VALET'
  | 'DJ_ALLOWED'
  | 'FIRE_CRACKERS_ALLOWED';

export type VenueStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
export type VenueEnquiryStatus = 'SENT' | 'REPLIED' | 'VISIT_BOOKED' | 'CLOSED';

export interface VenueHall {
  name: string;
  seating: number | null;
  floating: number | null;
}

export interface VenuePhotoItem {
  id: string;
  /** Path on the API, e.g. /api/v1/venues/photos/<id>. Prefix with the API base URL. */
  url: string;
}

export interface VenueCard {
  id: string;
  slug: string;
  name: string;
  venueType: VenueType;
  venueTypeLabel: string;
  area: string | null;
  city: string;
  state: string | null;
  latitude: number | null;
  longitude: number | null;
  capacitySeating: number | null;
  capacityFloating: number | null;
  rentalPriceRupees: number | null;
  vegPlateRupees: number | null;
  nonvegPlateRupees: number | null;
  foodType: VenueFoodType;
  amenities: VenueAmenity[];
  guestRooms: number | null;
  isVerified: boolean;
  coverPhotoUrl: string | null;
  photoCount: number;
  distanceKm: number | null;
}

export interface VenueDetail extends VenueCard {
  description: string | null;
  addressLine: string;
  pincode: string | null;
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  website: string | null;
  parkingCapacity: number | null;
  halls: VenueHall[];
  rules: string | null;
  photos: VenuePhotoItem[];
  /** ISO dates (YYYY-MM-DD) the venue is already booked. */
  bookedDates: string[];
}

export interface AdminVenueDetail extends VenueDetail {
  status: VenueStatus;
  createdAt: string;
  updatedAt: string;
}

export interface AdminVenueListItem extends VenueCard {
  status: VenueStatus;
  updatedAt: string;
  enquiryCount: number;
}

export interface VenueCityItem {
  city: string;
  venueCount: number;
}

export interface VenueShortlistResult {
  venueId: string;
  shortlisted: boolean;
}

export interface VenueEnquiryItem {
  id: string;
  status: VenueEnquiryStatus;
  statusLabel: string;
  venue: { id: string; slug: string; name: string; city: string; area: string | null };
  contactName: string;
  contactPhone: string;
  contactEmail: string | null;
  eventDate: string | null;
  guestCount: number | null;
  budgetRupees: number | null;
  wantsSiteVisit: boolean;
  preferredVisitDate: string | null;
  message: string | null;
  adminReply: string | null;
  eventId: string | null;
  createdAt: string;
  updatedAt: string;
  user?: { id: string; fullName: string | null; email: string | null };
}

export interface LinkedVenueSummary extends VenueCard {
  addressLine: string;
  phone: string | null;
  isPublic: boolean;
}

// ---- Planner ------------------------------------------------------------------------------

export type CeremonyType =
  | 'ENGAGEMENT'
  | 'NICHAYATHARTHAM'
  | 'MEHENDI'
  | 'HALDI'
  | 'SANGEET'
  | 'WEDDING'
  | 'MUHURTHAM'
  | 'RECEPTION'
  | 'OTHER';

export type PlannerTaskCategory =
  | 'VENUE'
  | 'CATERING'
  | 'DECOR'
  | 'ATTIRE'
  | 'PHOTO_VIDEO'
  | 'INVITATIONS'
  | 'RITUALS'
  | 'MUSIC'
  | 'TRAVEL_STAY'
  | 'BEAUTY'
  | 'GIFTS'
  | 'LEGAL'
  | 'OTHER';

export type PlannerTaskStatus = 'TODO' | 'IN_PROGRESS' | 'DONE';

export type BudgetCategory =
  | 'VENUE'
  | 'CATERING'
  | 'DECOR'
  | 'ATTIRE'
  | 'JEWELLERY'
  | 'PHOTO_VIDEO'
  | 'INVITATIONS'
  | 'MUSIC'
  | 'TRAVEL_STAY'
  | 'BEAUTY'
  | 'GIFTS'
  | 'RITUALS'
  | 'OTHER';

export interface CeremonyItem {
  id: string;
  name: string;
  ceremonyType: CeremonyType;
  startsAt: string;
  endsAt: string | null;
  venueId: string | null;
  venueName: string | null;
  venueSlug: string | null;
  locationText: string | null;
  latitude: number | null;
  longitude: number | null;
  dressCode: string | null;
  notes: string | null;
  visibleToGuests: boolean;
}

export interface PlannerTaskItem {
  id: string;
  title: string;
  category: PlannerTaskCategory;
  status: PlannerTaskStatus;
  dueDate: string | null;
  assignee: string | null;
  notes: string | null;
  completedAt: string | null;
}

export interface BudgetLineItem {
  id: string;
  category: BudgetCategory;
  title: string;
  estimatedRupees: number;
  actualRupees: number | null;
  paidRupees: number;
  vendorName: string | null;
  dueDate: string | null;
  notes: string | null;
}

export interface BudgetSummary {
  totalRupees: number | null;
  estimatedRupees: number;
  expectedSpendRupees: number;
  paidRupees: number;
  balanceDueRupees: number;
  remainingRupees: number | null;
  byCategory: { category: BudgetCategory; estimatedRupees: number; actualRupees: number; paidRupees: number }[];
  items: BudgetLineItem[];
}

export interface PlannerOverview {
  event: {
    id: string;
    title: string;
    coupleNames: string;
    weddingDate: string;
    venueName: string | null;
    venueCity: string | null;
  };
  role: string;
  venue: LinkedVenueSummary | null;
  ceremonies: CeremonyItem[];
  tasks: PlannerTaskItem[];
  budget: BudgetSummary;
}

export interface GuestItinerary {
  venue: LinkedVenueSummary | null;
  ceremonies: CeremonyItem[];
}
