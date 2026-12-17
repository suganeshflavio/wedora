import type { EventGuestRole, EventGuestStatus, EventStatus, GuestSide, RsvpStatus } from './domain.enums';

export interface OtpRequestResponse {
  challengeId: string;
  maskedMobile: string;
  expiresInSeconds: number;
  devOtp?: string;
}

export interface EmailOtpRequestResponse {
  challengeId: string;
  maskedEmail: string;
  expiresInSeconds: number;
  devOtp?: string;
}

export interface OtpVerifyResponse {
  accessToken: string;
  isNewUser: boolean;
  user: {
    userId: string;
    globalRole: 'SUPER_ADMIN' | 'USER';
    fullName: string | null;
    /** Null for guests who signed in with an email OTP */
    mobileE164: string | null;
    email?: string | null;
  };
}

export interface EventInvitationItem {
  id: string;
  organisationId: string;
  eventId: string;
  token: string;
  joinUrl: string;
  label: string;
  qrSvg: string;
  maxUses: number | null;
  usesCount: number;
  expiresAt: string | null;
  isActive: boolean;
  createdByName: string | null;
  createdAt: string;
}

export interface PublicInvitationPreview {
  token: string;
  invitationLabel: string;
  eventId: string;
  eventSlug: string;
  eventTitle: string;
  coupleNames: string;
  brideName: string | null;
  groomName: string | null;
  weddingDate: string;
  venueName: string | null;
  venueCity: string | null;
  coverImageUrl: string | null;
  storyText: string | null;
  organisationName: string;
  matchmakingEnabled: boolean;
  giftsEnabled: boolean;
}

export interface GuestEventMembershipItem {
  eventGuestId: string;
  eventId: string;
  eventSlug: string;
  eventTitle: string;
  coupleNames: string;
  weddingDate: string;
  venueName: string | null;
  venueCity: string | null;
  coverImageUrl: string | null;
  storyText: string | null;
  organisationName: string;
  eventStatus: EventStatus;
  matchmakingEnabled: boolean;
  giftsEnabled: boolean;
  rsvpStatus: RsvpStatus;
  guestSide: GuestSide;
  matchmakingOptIn: boolean;
  matchmakingConsentAt: string | null;
  ageVerified18Plus: boolean;
  joinedAt: string;
}

/** A guest who joined a wedding (staff view: GET /events/:eventId/guests). */
export interface EventGuestListItem {
  id: string;
  userId: string;
  fullName: string | null;
  email: string | null;
  mobileE164: string | null;
  role: EventGuestRole;
  guestSide: GuestSide;
  rsvpStatus: RsvpStatus;
  status: EventGuestStatus;
  joinedAt: string;
  joinedVia: 'INVITATION' | 'DIRECT';
  invitationId: string | null;
  invitationLabel: string | null;
  matchmakingOptIn: boolean;
  profileComplete: boolean;
}
