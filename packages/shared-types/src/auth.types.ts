export type WedoraRole =
  | 'SUPER_ADMIN'
  | 'ORG_OWNER'
  | 'ORG_ADMIN'
  | 'EVENT_MANAGER'
  | 'COUPLE'
  | 'GUEST';

export type UserGlobalRole = 'SUPER_ADMIN' | 'USER';

export interface OrganisationMembershipSummary {
  organisationId: string;
  organisationName: string;
  organisationSlug: string;
  role: 'ORG_OWNER' | 'ORG_ADMIN' | 'EVENT_MANAGER';
}

export interface EventAssignmentSummary {
  eventId: string;
  organisationId: string;
  eventTitle: string;
  role: 'EVENT_MANAGER' | 'COUPLE' | 'GUEST';
}

export interface AuthenticatedPrincipal {
  userId: string;
  globalRole: UserGlobalRole;
  fullName: string | null;
  email: string | null;
  mobileE164: string | null;
  organisations: OrganisationMembershipSummary[];
  events: EventAssignmentSummary[];
}

export interface JwtAccessClaims {
  sub: string;
  jti: string;
  globalRole: UserGlobalRole;
  iat?: number;
  exp?: number;
}

export interface PasswordTokenInfo {
  purpose: 'invite' | 'reset';
  email: string | null;
  fullName: string | null;
  hasPassword: boolean;
}
