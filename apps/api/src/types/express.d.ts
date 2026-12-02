import type { OrgMemberRole, UserGlobalRole } from '@wedora/shared-types';

declare global {
  namespace Express {
    interface Request {
      requestId?: string;
      rawBody?: Buffer;
      auth?: {
        userId: string;
        globalRole: UserGlobalRole;
        jti: string;
        email: string | null;
        fullName: string | null;
      };
      tenant?: {
        organisationId: string;
        orgRole: OrgMemberRole;
      };
      eventContext?: {
        eventId: string;
        organisationId: string;
        effectiveRole: OrgMemberRole | 'COUPLE';
      };
      guestContext?: {
        eventId: string;
        organisationId: string;
        eventGuestId: string;
        matchmakingOptIn: boolean;
        ageVerified18Plus: boolean;
      };
    }
  }
}

export {};
