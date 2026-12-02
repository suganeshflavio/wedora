import type { EventStatus } from './domain.enums';

export type OrganisationStatus = 'PENDING' | 'ACTIVE' | 'SUSPENDED';

export type GatewayKycStatus = 'NOT_STARTED' | 'PENDING' | 'VERIFIED' | 'REJECTED';

export type OrgMemberRole = 'ORG_OWNER' | 'ORG_ADMIN' | 'EVENT_MANAGER';

export type MemberStatus = 'INVITED' | 'ACTIVE' | 'SUSPENDED';

export type BillingCycle = 'MONTHLY' | 'ANNUAL';

export type SubscriptionStatus = 'TRIAL' | 'ACTIVE' | 'PAST_DUE' | 'CANCELLED' | 'EXPIRED';

export type { EventStatus };

export type ContributionStatus =
  | 'PENDING'
  | 'AUTHORIZED'
  | 'CAPTURED'
  | 'FAILED'
  | 'REFUNDED'
  | 'PARTIALLY_REFUNDED';

export interface AdminSubscriptionSummary {
  id: string;
  planId: string;
  planCode: string;
  planName: string;
  status: SubscriptionStatus;
  billingCycle: BillingCycle;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  cancelAtPeriodEnd: boolean;
}

export interface AdminOrganisationItem {
  id: string;
  name: string;
  slug: string;
  legalName: string | null;
  gstin: string | null;
  supportEmail: string | null;
  supportPhone: string | null;
  logoUrl: string | null;
  status: OrganisationStatus;
  gatewayKycStatus: GatewayKycStatus;
  createdAt: string;
  updatedAt: string;
  counts: {
    events: number;
    members: number;
  };
  currentSubscription: AdminSubscriptionSummary | null;
}

export interface AdminOwnerInvitationItem {
  memberId: string;
  organisationId: string;
  userId: string;
  fullName: string | null;
  email: string | null;
  mobileE164: string | null;
  role: OrgMemberRole;
  status: MemberStatus;
  invitedByName: string | null;
  joinedAt: string | null;
  createdAt: string;
}

export interface AdminSubscriptionPlanFeatures {
  matchmaking: boolean;
  giftGoals: boolean;
  customBranding: boolean;
  analyticsExport: boolean;
  prioritySupport: boolean;
}

export interface AdminSubscriptionPlanItem {
  id: string;
  code: string;
  name: string;
  description: string | null;
  monthlyPricePaise: number;
  annualPricePaise: number;
  maxEventsPerYear: number;
  maxGuestsPerEvent: number;
  features: AdminSubscriptionPlanFeatures;
  isActive: boolean;
  activeSubscriptionsCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface AdminSubscriptionItem {
  id: string;
  organisationId: string;
  organisationName: string;
  organisationSlug: string;
  planId: string;
  planCode: string;
  planName: string;
  status: SubscriptionStatus;
  billingCycle: BillingCycle;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  cancelAtPeriodEnd: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AdminEventItem {
  id: string;
  organisationId: string;
  organisationName: string;
  organisationSlug: string;
  slug: string;
  title: string;
  coupleNames: string;
  brideName: string | null;
  groomName: string | null;
  weddingDate: string;
  venueName: string | null;
  venueCity: string | null;
  status: EventStatus;
  matchmakingEnabled: boolean;
  giftsEnabled: boolean;
  platformFeeBps: number;
  guestCount: number;
  giftGoalCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface AdminOrganisationDetail extends AdminOrganisationItem {
  owners: AdminOwnerInvitationItem[];
  subscriptions: AdminSubscriptionItem[];
  recentEvents: AdminEventItem[];
}

export interface AdminAuditLogItem {
  id: string;
  organisationId: string | null;
  organisationName: string | null;
  eventId: string | null;
  eventTitle: string | null;
  actorUserId: string | null;
  actorName: string | null;
  actorEmail: string | null;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string | null;
  metadataJson: Record<string, unknown> | null;
  ipAddress: string | null;
  userAgent: string | null;
  requestId: string | null;
  createdAt: string;
}

export interface AdminRecentTransactionItem {
  id: string;
  organisationId: string;
  organisationName: string;
  eventId: string;
  eventTitle: string;
  giftGoalTitle: string;
  contributorName: string;
  grossAmountPaise: number;
  platformFeePaise: number;
  netBeneficiaryPaise: number;
  status: ContributionStatus;
  receiptNumber: string | null;
  createdAt: string;
}

export interface AdminActivityPoint {
  date: string;
  organisationsCount: number;
  eventsCount: number;
  guestsCount: number;
  contributionsPaise: number;
}

export interface AdminPlatformAnalyticsOverview {
  totals: {
    totalOrganisations: number;
    activeOrganisations: number;
    suspendedOrganisations: number;
    pendingOrganisations: number;
    totalEvents: number;
    publishedEvents: number;
    totalGuests: number;
    activeMatchmakingGuests: number;
    totalSuccessfulContributions: number;
    totalContributionVolumePaise: number;
    platformRevenuePaise: number;
    activeSubscriptions: number;
  };
  recentOrganisations: AdminOrganisationItem[];
  recentEvents: AdminEventItem[];
  recentTransactions: AdminRecentTransactionItem[];
  activitySeries: AdminActivityPoint[];
}

export interface AuthLoginResult {
  accessToken: string;
  user: {
    userId: string;
    globalRole: 'SUPER_ADMIN' | 'USER';
    fullName: string | null;
    email: string | null;
  };
}
