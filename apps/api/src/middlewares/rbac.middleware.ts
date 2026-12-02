import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { OrgMemberRole, UserGlobalRole } from '@wedora/shared-types';
import { uuidSchema } from '@wedora/validation';
import type { AppPrismaClient } from '../config/prisma';
import { AppError } from '../utils/app-error';

/**
 * Enforces that the authenticated caller holds one of the permitted global platform roles.
 * Authoritative role is loaded from PostgreSQL via authMiddleware (never from request headers).
 */
export function requireGlobalRole(...allowedRoles: UserGlobalRole[]): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.auth) {
      next(new AppError(401, 'UNAUTHORIZED', 'Authentication is required'));
      return;
    }

    if (!allowedRoles.includes(req.auth.globalRole)) {
      next(
        new AppError(
          403,
          'INSUFFICIENT_PERMISSIONS',
          'You do not have permission to access this platform resource',
        ),
      );
      return;
    }

    next();
  };
}

/**
 * Strict SUPER_ADMIN-only RBAC guard for /api/v1/admin/* endpoints.
 */
export const requireSuperAdmin: RequestHandler = requireGlobalRole('SUPER_ADMIN');

/**
 * Enforces strict tenant isolation for organisation-scoped resources.
 * Verifies active OrganisationMember assignment and active Organisation status in PostgreSQL.
 */
export function requireOrgAccess(
  db: AppPrismaClient,
  allowedRoles: OrgMemberRole[],
  paramKey = 'orgId',
): RequestHandler {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.auth) {
        next(new AppError(401, 'UNAUTHORIZED', 'Authentication is required'));
        return;
      }

      const rawOrgId = req.params[paramKey];
      const parsedId = uuidSchema.safeParse(rawOrgId);
      if (!parsedId.success) {
        next(new AppError(400, 'INVALID_ORGANISATION_ID', 'Invalid organisation identifier'));
        return;
      }

      const organisationId = parsedId.data;

      const organisation = await db.organisation.findFirst({
        where: {
          id: organisationId,
          deletedAt: null,
        },
        select: {
          id: true,
          status: true,
        },
      });

      if (!organisation) {
        next(new AppError(404, 'ORGANISATION_NOT_FOUND', 'Organisation not found'));
        return;
      }

      if (organisation.status !== 'ACTIVE') {
        next(
          new AppError(
            403,
            'ORGANISATION_INACTIVE',
            `Organisation is currently ${organisation.status.toLowerCase()}`,
          ),
        );
        return;
      }

      const membership = await db.organisationMember.findFirst({
        where: {
          organisationId,
          userId: req.auth.userId,
          status: 'ACTIVE',
          deletedAt: null,
        },
        select: {
          role: true,
        },
      });

      if (!membership || !allowedRoles.includes(membership.role)) {
        next(
          new AppError(
            403,
            'TENANT_ACCESS_DENIED',
            'You do not have access to this organisation',
          ),
        );
        return;
      }

      req.tenant = {
        organisationId,
        orgRole: membership.role,
      };

      next();
    } catch (err) {
      next(err);
    }
  };
}

/**
 * Verifies tenant and event-level access for event operations (ORG_OWNER, ORG_ADMIN, or assigned EVENT_MANAGER).
 */
export function requireEventOpsAccess(
  db: AppPrismaClient,
  allowedRoles: OrgMemberRole[] = ['ORG_OWNER', 'ORG_ADMIN', 'EVENT_MANAGER'],
  paramKey = 'eventId',
): RequestHandler {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.auth) {
        next(new AppError(401, 'UNAUTHORIZED', 'Authentication is required'));
        return;
      }

      const parsedId = uuidSchema.safeParse(req.params[paramKey]);
      if (!parsedId.success) {
        next(new AppError(400, 'INVALID_EVENT_ID', 'Invalid wedding event identifier'));
        return;
      }

      const eventId = parsedId.data;
      const event = await db.event.findFirst({
        where: { id: eventId, deletedAt: null },
        select: {
          id: true,
          organisationId: true,
          organisation: {
            select: { status: true, deletedAt: true },
          },
        },
      });

      if (!event || event.organisation.deletedAt !== null) {
        next(new AppError(404, 'EVENT_NOT_FOUND', 'Wedding event not found'));
        return;
      }

      if (event.organisation.status !== 'ACTIVE') {
        next(
          new AppError(
            403,
            'ORGANISATION_INACTIVE',
            `Organisation is currently ${event.organisation.status.toLowerCase()}`,
          ),
        );
        return;
      }

      const orgMember = await db.organisationMember.findFirst({
        where: {
          organisationId: event.organisationId,
          userId: req.auth.userId,
          status: 'ACTIVE',
          deletedAt: null,
        },
        select: { role: true },
      });

      if (!orgMember || !allowedRoles.includes(orgMember.role)) {
        next(new AppError(403, 'EVENT_ACCESS_DENIED', 'You do not have access to this event'));
        return;
      }

      if (orgMember.role === 'EVENT_MANAGER') {
        const assignment = await db.eventMember.findFirst({
          where: {
            organisationId: event.organisationId,
            eventId,
            userId: req.auth.userId,
            role: 'EVENT_MANAGER',
          },
          select: { id: true },
        });
        if (!assignment) {
          next(
            new AppError(
              403,
              'EVENT_ACCESS_DENIED',
              'You are not assigned to manage this wedding event',
            ),
          );
          return;
        }
      }

      req.eventContext = {
        eventId,
        organisationId: event.organisationId,
        effectiveRole: orgMember.role,
      };
      next();
    } catch (err) {
      next(err);
    }
  };
}

/**
 * Strictly isolates guest routes to events the authenticated guest has actively joined.
 * Blocks access to unrelated weddings, suspended/removed guests, and inactive organisations.
 */
export function requireGuestEventAccess(
  db: AppPrismaClient,
  paramKey = 'eventId',
): RequestHandler {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.auth) {
        next(new AppError(401, 'UNAUTHORIZED', 'Authentication is required'));
        return;
      }

      const parsedId = uuidSchema.safeParse(req.params[paramKey]);
      if (!parsedId.success) {
        next(new AppError(400, 'INVALID_EVENT_ID', 'Invalid wedding event identifier'));
        return;
      }

      const eventId = parsedId.data;
      const event = await db.event.findFirst({
        where: { id: eventId, deletedAt: null },
        select: {
          id: true,
          organisationId: true,
          status: true,
          organisation: {
            select: { status: true, deletedAt: true },
          },
        },
      });

      if (!event || event.organisation.deletedAt !== null) {
        next(new AppError(404, 'EVENT_NOT_FOUND', 'Wedding event not found'));
        return;
      }

      if (event.organisation.status !== 'ACTIVE') {
        next(
          new AppError(
            403,
            'ORGANISATION_INACTIVE',
            'This wedding event is temporarily unavailable',
          ),
        );
        return;
      }

      const guest = await db.eventGuest.findFirst({
        where: {
          eventId,
          organisationId: event.organisationId,
          userId: req.auth.userId,
          status: 'ACTIVE',
          deletedAt: null,
        },
        select: {
          id: true,
          matchmakingOptIn: true,
          ageVerified18Plus: true,
        },
      });

      if (!guest) {
        next(
          new AppError(
            403,
            'EVENT_ACCESS_DENIED',
            'You are not an active registered guest of this wedding event',
          ),
        );
        return;
      }

      req.guestContext = {
        eventId,
        organisationId: event.organisationId,
        eventGuestId: guest.id,
        matchmakingOptIn: guest.matchmakingOptIn,
        ageVerified18Plus: guest.ageVerified18Plus,
      };
      next();
    } catch (err) {
      next(err);
    }
  };
}

/**
 * Enforces strict Wedora Connect participation rules:
 * - Event must have matchmakingEnabled
 * - Guest must have explicitly opted in for THIS event
 * - Guest must be age-verified 18+
 */
export function requireMatchmakingParticipant(db: AppPrismaClient): RequestHandler {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.auth || !req.guestContext) {
        next(new AppError(403, 'EVENT_ACCESS_DENIED', 'Verified guest event access is required'));
        return;
      }

      const event = await db.event.findFirst({
        where: {
          id: req.guestContext.eventId,
          organisationId: req.guestContext.organisationId,
          deletedAt: null,
        },
        select: { matchmakingEnabled: true },
      });

      if (!event || !event.matchmakingEnabled) {
        next(
          new AppError(
            403,
            'MATCHMAKING_DISABLED',
            'Wedora Connect matchmaking is not enabled for this wedding event',
          ),
        );
        return;
      }

      if (!req.guestContext.ageVerified18Plus) {
        next(
          new AppError(
            403,
            'AGE_VERIFICATION_REQUIRED',
            'Only verified adults aged 18 or above may participate in Wedora Connect',
          ),
        );
        return;
      }

      if (!req.guestContext.matchmakingOptIn) {
        next(
          new AppError(
            403,
            'MATCHMAKING_OPT_IN_REQUIRED',
            'You must explicitly opt into Wedora Connect for this wedding to access matchmaking',
          ),
        );
        return;
      }

      next();
    } catch (err) {
      next(err);
    }
  };
}

/**
 * Grants access to Couple-managed & Event Ops endpoints for:
 * - Assigned Couple (EventMember COUPLE or EventGuest COUPLE)
 * - Active Org Owner / Org Admin of the event's organisation
 * - Assigned Event Manager (EventMember EVENT_MANAGER)
 */
export function requireCoupleOrEventOpsAccess(
  db: AppPrismaClient,
  paramKey = 'eventId',
): RequestHandler {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.auth) {
        next(new AppError(401, 'UNAUTHORIZED', 'Authentication is required'));
        return;
      }

      const parsedId = uuidSchema.safeParse(req.params[paramKey]);
      if (!parsedId.success) {
        next(new AppError(400, 'INVALID_EVENT_ID', 'Invalid wedding event identifier'));
        return;
      }

      const eventId = parsedId.data;
      const event = await db.event.findFirst({
        where: { id: eventId, deletedAt: null },
        select: {
          id: true,
          organisationId: true,
          organisation: {
            select: { status: true, deletedAt: true },
          },
        },
      });

      if (!event || event.organisation.deletedAt !== null) {
        next(new AppError(404, 'EVENT_NOT_FOUND', 'Wedding event not found'));
        return;
      }

      if (event.organisation.status !== 'ACTIVE') {
        next(
          new AppError(
            403,
            'ORGANISATION_INACTIVE',
            `Organisation is currently ${event.organisation.status.toLowerCase()}`,
          ),
        );
        return;
      }

      const [coupleMember, coupleGuest, orgMember] = await Promise.all([
        db.eventMember.findFirst({
          where: {
            eventId,
            organisationId: event.organisationId,
            userId: req.auth.userId,
            role: 'COUPLE',
          },
          select: { id: true },
        }),
        db.eventGuest.findFirst({
          where: {
            eventId,
            organisationId: event.organisationId,
            userId: req.auth.userId,
            role: 'COUPLE',
            status: 'ACTIVE',
            deletedAt: null,
          },
          select: { id: true },
        }),
        db.organisationMember.findFirst({
          where: {
            organisationId: event.organisationId,
            userId: req.auth.userId,
            status: 'ACTIVE',
            deletedAt: null,
          },
          select: { role: true },
        }),
      ]);

      if (coupleMember || coupleGuest) {
        req.eventContext = {
          eventId,
          organisationId: event.organisationId,
          effectiveRole: 'COUPLE',
        };
        next();
        return;
      }

      if (orgMember) {
        if (orgMember.role === 'ORG_OWNER' || orgMember.role === 'ORG_ADMIN') {
          req.eventContext = {
            eventId,
            organisationId: event.organisationId,
            effectiveRole: orgMember.role,
          };
          next();
          return;
        }

        if (orgMember.role === 'EVENT_MANAGER') {
          const managerAssignment = await db.eventMember.findFirst({
            where: {
              organisationId: event.organisationId,
              eventId,
              userId: req.auth.userId,
              role: 'EVENT_MANAGER',
            },
            select: { id: true },
          });
          if (managerAssignment) {
            req.eventContext = {
              eventId,
              organisationId: event.organisationId,
              effectiveRole: 'EVENT_MANAGER',
            };
            next();
            return;
          }
        }
      }

      next(
        new AppError(
          403,
          'EVENT_ACCESS_DENIED',
          'Couple or assigned event team permissions are required for this wedding',
        ),
      );
    } catch (err) {
      next(err);
    }
  };
}
