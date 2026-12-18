import type {
  Gender,
  GuestSide,
  LookingFor,
  MatchStatus,
  MessageType,
  ReportReason,
  ReportStatus,
  ReportTargetType,
  SwipeAction,
} from './domain.enums';

/**
 * Privacy-safe guest matchmaking profile DTO.
 * Strictly omits mobileNumber, mobileCountryCode, email, and dateOfBirth.
 */
export interface GuestMatchProfileItem {
  id: string;
  eventId: string;
  eventGuestId: string;
  displayName: string;
  age: number | null;
  gender: Gender;
  lookingFor: LookingFor;
  bio: string | null;
  city: string | null;
  occupation: string | null;
  interests: string[];
  photos: string[];
  guestSide: GuestSide;
  preferredMinAge: number;
  preferredMaxAge: number;
  preferredSides: GuestSide[];
  showInDiscovery: boolean;
  showAge: boolean;
  isProfileComplete: boolean;
  updatedAt: string;
  /** YYYY-MM-DD; only ever returned to the profile's owner. Null for profiles made before DOB. */
  dateOfBirth: string | null;
}

export interface UploadedPhotoResult {
  photoId: string;
  /** Reference stored in a profile's photos list: `wedora-photo:<id>`. */
  ref: string;
  /** The updated photos list when uploaded as the main photo, else null. */
  photos: string[] | null;
}

export interface MyGuestProfileResponse {
  eventId: string;
  eventGuestId: string;
  matchmakingEnabled: boolean;
  matchmakingOptIn: boolean;
  ageVerified18Plus: boolean;
  profile: GuestMatchProfileItem | null;
}

export interface DiscoveryProfileCard {
  eventGuestId: string;
  displayName: string;
  age: number | null;
  gender: Gender;
  bio: string | null;
  city: string | null;
  occupation: string | null;
  interests: string[];
  photos: string[];
  guestSide: GuestSide;
}

export interface MatchSummaryItem {
  matchId: string;
  conversationId: string;
  eventId: string;
  status: MatchStatus;
  matchedAt: string;
  lastMessageAt: string | null;
  lastMessagePreview: string | null;
  partner: DiscoveryProfileCard;
}

export interface SwipeActionResult {
  action: SwipeAction;
  targetEventGuestId: string;
  matched: boolean;
  match: MatchSummaryItem | null;
}

export interface ChatConversationItem {
  conversationId: string;
  matchId: string;
  eventId: string;
  lastMessageAt: string | null;
  lastMessagePreview: string | null;
  partner: DiscoveryProfileCard;
}

export interface ChatMessageItem {
  id: string;
  conversationId: string;
  eventId: string;
  senderEventGuestId: string;
  isMine: boolean;
  messageType: MessageType;
  body: string;
  readAt: string | null;
  createdAt: string;
}

export interface BlockedGuestItem {
  eventGuestId: string;
  displayName: string;
  photos: string[];
  blockedAt: string;
}

export interface GuestUnblockResult {
  unblocked: true;
  unblockedEventGuestId: string;
  /** The chat that came back, or null if there was none (or the other guest also blocked you). */
  conversationId: string | null;
}

export interface GuestBlockResult {
  blocked: true;
  blockedEventGuestId: string;
}

export interface GuestReportResult {
  reportId: string;
  targetType: ReportTargetType;
  targetId: string;
  reason: ReportReason;
  status: ReportStatus;
  createdAt: string;
}
