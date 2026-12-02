import type {
  EventManagerAssignmentItem,
  MyOrganisationContextItem,
  OrgEventDetail,
  OrgProfileDetail,
  OrgStaffMemberItem,
} from '@wedora/shared-types';
import {
  extractPlanFeatures,
  mapEventRow,
} from '../admin/admin.mapper';

export { extractPlanFeatures, mapEventRow };

export function mapMyOrganisationItem(row: {
  id: string;
  organisationId: string;
  role: MyOrganisationContextItem['role'];
  status: MyOrganisationContextItem['membershipStatus'];
  organisation: {
    name: string;
    slug: string;
    status: MyOrganisationContextItem['organisationStatus'];
  };
}): MyOrganisationContextItem {
  return {
    organisationId: row.organisationId,
    organisationName: row.organisation.name,
    organisationSlug: row.organisation.slug,
    organisationStatus: row.organisation.status,
    role: row.role,
    membershipStatus: row.status,
    memberId: row.id,
  };
}

export function mapOrgProfileDetail(
  org: {
    id: string;
    name: string;
    slug: string;
    legalName: string | null;
    gstin: string | null;
    supportEmail: string | null;
    supportPhone: string | null;
    logoUrl: string | null;
    status: OrgProfileDetail['status'];
    gatewayKycStatus: OrgProfileDetail['gatewayKycStatus'];
    createdAt: Date;
    updatedAt: Date;
    subscriptions: Array<{
      id: string;
      planId: string;
      status: NonNullable<OrgProfileDetail['currentSubscription']>['status'];
      billingCycle: NonNullable<OrgProfileDetail['currentSubscription']>['billingCycle'];
      currentPeriodStart: Date;
      currentPeriodEnd: Date;
      cancelAtPeriodEnd: boolean;
      plan: { code: string; name: string };
    }>;
  },
  counts: { events: number; publishedEvents: number; staffMembers: number },
  callerRole: OrgProfileDetail['callerRole'],
): OrgProfileDetail {
  const sub = org.subscriptions[0] ?? null;

  return {
    id: org.id,
    name: org.name,
    slug: org.slug,
    legalName: org.legalName,
    gstin: org.gstin,
    supportEmail: org.supportEmail,
    supportPhone: org.supportPhone,
    logoUrl: org.logoUrl,
    status: org.status,
    gatewayKycStatus: org.gatewayKycStatus,
    callerRole,
    counts,
    currentSubscription: sub
      ? {
          id: sub.id,
          planId: sub.planId,
          planCode: sub.plan.code,
          planName: sub.plan.name,
          status: sub.status,
          billingCycle: sub.billingCycle,
          currentPeriodStart: sub.currentPeriodStart.toISOString(),
          currentPeriodEnd: sub.currentPeriodEnd.toISOString(),
          cancelAtPeriodEnd: sub.cancelAtPeriodEnd,
        }
      : null,
    createdAt: org.createdAt.toISOString(),
    updatedAt: org.updatedAt.toISOString(),
  };
}

export function mapOrgStaffRow(
  row: {
    id: string;
    organisationId: string;
    userId: string;
    role: OrgStaffMemberItem['role'];
    status: OrgStaffMemberItem['status'];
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
  },
  assignedEventCount: number,
): OrgStaffMemberItem {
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
    assignedEventCount,
  };
}

export function mapEventManagerRow(
  row: {
    id: string;
    eventId: string;
    userId: string;
    createdAt: Date;
    user: {
      fullName: string | null;
      email: string | null;
      mobileCountryCode: string;
      mobileNumber: string | null;
    };
    assignedBy: {
      fullName: string | null;
      email: string | null;
    } | null;
  },
  orgRole: EventManagerAssignmentItem['orgRole'],
): EventManagerAssignmentItem {
  return {
    assignmentId: row.id,
    eventId: row.eventId,
    userId: row.userId,
    fullName: row.user.fullName,
    email: row.user.email,
    mobileE164: row.user.mobileNumber
      ? `${row.user.mobileCountryCode}${row.user.mobileNumber}`
      : null,
    orgRole,
    assignedByName: row.assignedBy?.fullName ?? row.assignedBy?.email ?? null,
    createdAt: row.createdAt.toISOString(),
  };
}

export function mapOrgEventDetail(
  row: Parameters<typeof mapEventRow>[0] & {
    coverImageUrl: string | null;
    storyText: string | null;
  },
  managers: EventManagerAssignmentItem[],
): OrgEventDetail {
  return {
    ...mapEventRow(row),
    coverImageUrl: row.coverImageUrl,
    storyText: row.storyText,
    managers,
  };
}
