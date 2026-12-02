export type EventGuestRole = 'GUEST' | 'COUPLE';
export type RsvpStatus = 'INVITED' | 'JOINED' | 'DECLINED';
export type GuestSide = 'BRIDE' | 'GROOM' | 'BOTH' | 'FRIENDS';
export type EventGuestStatus = 'ACTIVE' | 'SUSPENDED' | 'REMOVED';
export type EventStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED' | 'CANCELLED';
export type Gender = 'MAN' | 'WOMAN' | 'NON_BINARY' | 'PREFER_NOT_TO_SAY';
export type LookingFor = 'MEN' | 'WOMEN' | 'EVERYONE';
export type SwipeAction = 'LIKE' | 'SKIP';
export type MatchStatus = 'ACTIVE' | 'UNMATCHED' | 'BLOCKED';
export type MessageType = 'TEXT' | 'IMAGE' | 'SYSTEM';
export type ReportTargetType = 'GUEST_PROFILE' | 'CHAT_MESSAGE' | 'CONTRIBUTION_MESSAGE' | 'EVENT';
export type ReportReason =
  | 'HARASSMENT'
  | 'FAKE_PROFILE'
  | 'UNDERAGE_SUSPECTED'
  | 'SPAM'
  | 'INAPPROPRIATE_CONTENT'
  | 'OTHER';
export type ReportStatus = 'OPEN' | 'UNDER_REVIEW' | 'RESOLVED_ACTION_TAKEN' | 'DISMISSED';
export type GiftGoalVisibility = 'PUBLIC' | 'PRIVATE' | 'ARCHIVED';
export type PaymentGateway = 'RAZORPAY' | 'CASHFREE';
export type PaymentStatus =
  | 'CREATED'
  | 'ATTEMPTED'
  | 'CAPTURED'
  | 'FAILED'
  | 'REFUND_PENDING'
  | 'REFUNDED';
export type LedgerEntryType =
  | 'GROSS_CAPTURE'
  | 'GATEWAY_FEE'
  | 'PLATFORM_FEE'
  | 'BENEFICIARY_SETTLEMENT'
  | 'REFUND_DEBIT';
export type LedgerDirection = 'CREDIT' | 'DEBIT';
export type LedgerAccountBucket =
  | 'GATEWAY_ESCROW'
  | 'PLATFORM_REVENUE'
  | 'GATEWAY_COST'
  | 'COUPLE_BENEFICIARY';
