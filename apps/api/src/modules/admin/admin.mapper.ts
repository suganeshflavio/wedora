import type { Prisma } from '@prisma/client';
import type {
  AdminAuditLogItem,
  AdminEventItem,
  AdminOrganisationItem,
  AdminOwnerInvitationItem,
  AdminSubscriptionItem,
  AdminSubscriptionPlanFeatures,
  AdminSubscriptionPlanItem,
  AdminSubscriptionSummary,
} from '@wedora/shared-types';

export interface AuditActorContext {
  userId: string;
  role: string;
  ipAddress?: string;
  userAgent?: string;
  requestId?: string;
}

export function slugifyText(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100);
}

export function extractPlanFeatures(value: Prisma.JsonValue): AdminSubscriptionPlanFeatures {
  const obj =
    value && typeof value === 'object' && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : {};

  return {
    matchmaking: Boolean(obj.matchmaking ?? true),
    giftGoals: Boolean(obj.giftGoals ?? true),
    customBranding: Boolean(obj.customBranding ?? false),
    analyticsExport: Boolean(obj.analyticsExport ?? false),
    prioritySupport: Boolean(obj.prioritySupport ?? false),
  };
}

export function mapOrganisationRow(row: {
  id: string;
  name: string;
  slug: string;
  legalName: string | null;
  gstin: string | null;
  supportEmail: string | null;
  supportPhone: string | null;
  logoUrl: string | null;
  status: AdminOrganisationItem['status'];
  gatewayKycStatus: AdminOrganisationItem['gatewayKycStatus'];
  createdAt: Date;
  updatedAt: Date;
  _count: { events: number; members: number };
  subscriptions?: Array<{
    id: string;
    planId: string;
    status: AdminSubscriptionSummary['status'];
    billingCycle: AdminSubscriptionSummary['billingCycle'];
    currentPeriodStart: Date;
    currentPeriodEnd: Date;
    cancelAtPeriodEnd: boolean;
    plan: { code: string; name: string };
  }>;
}): AdminOrganisationItem {
  const activeSub = row.subscriptions?.[0] ?? null;

  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    legalName: row.legalName,
    gstin: row.gstin,
    supportEmail: row.supportEmail,
    supportPhone: row.supportPhone,
    logoUrl: row.logoUrl,
    status: row.status,
    gatewayKycStatus: row.gatewayKycStatus,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    counts: {
      events: row._count.events,
      members: row._count.members,
    },
    currentSubscription: activeSub
      ? {
          id: activeSub.id,
          planId: activeSub.planId,
          planCode: activeSub.plan.code,
          planName: activeSub.plan.name,
          status: activeSub.status,
          billingCycle: activeSub.billingCycle,
          currentPeriodStart: activeSub.currentPeriodStart.toISOString(),
          currentPeriodEnd: activeSub.currentPeriodEnd.toISOString(),
          cancelAtPeriodEnd: activeSub.cancelAtPeriodEnd,
        }
      : null,
  };
}

export function mapOwnerInvitationRow(row: {
  id: string;
  organisationId: string;
  userId: string;
  role: AdminOwnerInvitationItem['role'];
  status: AdminOwnerInvitationItem['status'];
  joinedAt: Date | null;
  createdAt: Date;
  user: {
    fullName: string | null;
    email: string | null;
    mobileCountryCode: string;
    mobileNumber: string | null;
  };
  invitedBy: {
    fullName: string | null;
    email: string | null;
  } | null;
}): AdminOwnerInvitationItem {
  return {
    memberId: row.id,
    organisationId: row.organisationId,
    userId: row.userId,
    fullName: row.user.fullName,
    email: row.user.email,
    mobileE164: row.user.mobileNumber
      ? `${row.user.mobileCountryCode}${row.user.mobileNumber}`
      : null,
    role: row.role,
    status: row.status,
    invitedByName: row.invitedBy?.fullName ?? row.invitedBy?.email ?? null,
    joinedAt: row.joinedAt ? row.joinedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
  };
}

export function mapSubscriptionPlanRow(row: {
  id: string;
  code: string;
  name: string;
  description: string | null;
  monthlyPricePaise: number;
  annualPricePaise: number;
  maxEventsPerYear: number;
  maxGuestsPerEvent: number;
  featuresJson: Prisma.JsonValue;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  _count?: { subscriptions: number };
}): AdminSubscriptionPlanItem {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    description: row.description,
    monthlyPricePaise: row.monthlyPricePaise,
    annualPricePaise: row.annualPricePaise,
    maxEventsPerYear: row.maxEventsPerYear,
    maxGuestsPerEvent: row.maxGuestsPerEvent,
    features: extractPlanFeatures(row.featuresJson),
    isActive: row.isActive,
    activeSubscriptionsCount: row._count?.subscriptions ?? 0,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function mapSubscriptionRow(row: {
  id: string;
  organisationId: string;
  planId: string;
  status: AdminSubscriptionItem['status'];
  billingCycle: AdminSubscriptionItem['billingCycle'];
  currentPeriodStart: Date;
  currentPeriodEnd: Date;
  cancelAtPeriodEnd: boolean;
  createdAt: Date;
  updatedAt: Date;
  organisation: { name: string; slug: string };
  plan: { code: string; name: string };
}): AdminSubscriptionItem {
  return {
    id: row.id,
    organisationId: row.organisationId,
    organisationName: row.organisation.name,
    organisationSlug: row.organisation.slug,
    planId: row.planId,
    planCode: row.plan.code,
    planName: row.plan.name,
    status: row.status,
    billingCycle: row.billingCycle,
    currentPeriodStart: row.currentPeriodStart.toISOString(),
    currentPeriodEnd: row.currentPeriodEnd.toISOString(),
    cancelAtPeriodEnd: row.cancelAtPeriodEnd,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function mapEventRow(row: {
  id: string;
  organisationId: string;
  slug: string;
  title: string;
  coupleNames: string;
  brideName: string | null;
  groomName: string | null;
  weddingDate: Date;
  venueName: string | null;
  venueCity: string | null;
  status: AdminEventItem['status'];
  matchmakingEnabled: boolean;
  giftsEnabled: boolean;
  platformFeeBps: number;
  createdAt: Date;
  updatedAt: Date;
  organisation: { name: string; slug: string };
  _count: { eventGuests: number; giftGoals: number };
}): AdminEventItem {
  return {
    id: row.id,
    organisationId: row.organisationId,
    organisationName: row.organisation.name,
    organisationSlug: row.organisation.slug,
    slug: row.slug,
    title: row.title,
    coupleNames: row.coupleNames,
    brideName: row.brideName,
    groomName: row.groomName,
    weddingDate: row.weddingDate.toISOString(),
    venueName: row.venueName,
    venueCity: row.venueCity,
    status: row.status,
    matchmakingEnabled: row.matchmakingEnabled,
    giftsEnabled: row.giftsEnabled,
    platformFeeBps: row.platformFeeBps,
    guestCount: row._count.eventGuests,
    giftGoalCount: row._count.giftGoals,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function mapAuditLogRow(row: {
  id: string;
  organisationId: string | null;
  eventId: string | null;
  actorUserId: string | null;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string | null;
  metadataJson: Prisma.JsonValue | null;
  ipAddress: string | null;
  userAgent: string | null;
  requestId: string | null;
  createdAt: Date;
  organisation: { name: string } | null;
  event: { title: string } | null;
  actorUser: { fullName: string | null; email: string | null } | null;
}): AdminAuditLogItem {
  const metadata =
    row.metadataJson && typeof row.metadataJson === 'object' && !Array.isArray(row.metadataJson)
      ? (row.metadataJson as Record<string, unknown>)
      : null;

  return {
    id: row.id,
    organisationId: row.organisationId,
    organisationName: row.organisation?.name ?? null,
    eventId: row.eventId,
    eventTitle: row.event?.title ?? null,
    actorUserId: row.actorUserId,
    actorName: row.actorUser?.fullName ?? null,
    actorEmail: row.actorUser?.email ?? null,
    actorRole: row.actorRole,
    action: row.action,
    entityType: row.entityType,
    entityId: row.entityId,
    metadataJson: metadata,
    ipAddress: row.ipAddress,
    userAgent: row.userAgent,
    requestId: row.requestId,
    createdAt: row.createdAt.toISOString(),
  };
}
