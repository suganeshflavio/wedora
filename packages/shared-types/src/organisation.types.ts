import type {
  AdminEventItem,
  AdminRecentTransactionItem,
  AdminSubscriptionPlanFeatures,
  AdminSubscriptionSummary,
  BillingCycle,
  EventStatus,
  GatewayKycStatus,
  MemberStatus,
  OrgMemberRole,
  OrganisationStatus,
  SubscriptionStatus,
} from './super-admin.types';

export interface MyOrganisationContextItem {
  organisationId: string;
  organisationName: string;
  organisationSlug: string;
  organisationStatus: OrganisationStatus;
  role: OrgMemberRole;
  membershipStatus: MemberStatus;
  memberId: string;
}

export interface OrgProfileDetail {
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
  callerRole: OrgMemberRole;
  counts: {
    events: number;
    publishedEvents: number;
    staffMembers: number;
  };
  currentSubscription: AdminSubscriptionSummary | null;
  createdAt: string;
  updatedAt: string;
}

export interface OrgStaffMemberItem {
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
  assignedEventCount: number;
}

export interface EventManagerAssignmentItem {
  assignmentId: string;
  eventId: string;
  userId: string;
  fullName: string | null;
  email: string | null;
  mobileE164: string | null;
  orgRole: OrgMemberRole | null;
  assignedByName: string | null;
  createdAt: string;
}

export interface OrgEventDetail extends AdminEventItem {
  coverImageUrl: string | null;
  storyText: string | null;
  managers: EventManagerAssignmentItem[];
}

export interface OrgSubscriptionOverview {
  hasSubscription: boolean;
  subscription: {
    id: string;
    planId: string;
    planCode: string;
    planName: string;
    description: string | null;
    status: SubscriptionStatus;
    billingCycle: BillingCycle;
    monthlyPricePaise: number;
    annualPricePaise: number;
    maxEventsPerYear: number;
    maxGuestsPerEvent: number;
    features: AdminSubscriptionPlanFeatures;
    currentPeriodStart: string;
    currentPeriodEnd: string;
    cancelAtPeriodEnd: boolean;
  } | null;
  usage: {
    eventsThisYear: number;
    activeStaffCount: number;
  };
}

export interface OrgAnalyticsOverview {
  totals: {
    totalEvents: number;
    draftEvents: number;
    publishedEvents: number;
    archivedEvents: number;
    totalRegisteredGuests: number;
    activeMatchmakingGuests: number;
    totalGiftGoals: number;
    successfulContributionsCount: number;
    totalGrossContributionsPaise: number;
    totalNetCouplePaise: number;
  };
  recentEvents: AdminEventItem[];
  recentContributions: AdminRecentTransactionItem[];
}

export type OrgEventSummary = {
  id: string;
  title: string;
  coupleNames: string;
  status: EventStatus;
  weddingDate: string;
};
