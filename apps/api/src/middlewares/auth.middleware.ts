import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { AppPrismaClient } from '../config/prisma';
import { AppError } from '../utils/app-error';
import { verifyAccessToken } from '../utils/jwt';

export const ACCESS_COOKIE_NAME = 'wedora_access_token';

function extractAccessToken(req: Request): string | null {
  const authHeader = req.header('authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice('Bearer '.length).trim();
    if (token.length > 0) {
      return token;
    }
  }

  const cookieToken = (req.cookies as Record<string, unknown> | undefined)?.[ACCESS_COOKIE_NAME];
  if (typeof cookieToken === 'string' && cookieToken.length > 0) {
    return cookieToken;
  }

  return null;
}

/**
 * Verifies the caller's JWT access token and resolves authoritative user state from PostgreSQL.
 */
export function createAuthMiddleware(db: AppPrismaClient): RequestHandler {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      const token = extractAccessToken(req);
      if (!token) {
        next(new AppError(401, 'UNAUTHORIZED', 'Authentication token is required'));
        return;
      }

      let claims;
      try {
        claims = verifyAccessToken(token);
      } catch {
        next(new AppError(401, 'INVALID_TOKEN', 'Authentication token is invalid or expired'));
        return;
      }

      const user = await db.user.findFirst({
        where: {
          id: claims.sub,
          deletedAt: null,
        },
        select: {
          id: true,
          globalRole: true,
          isActive: true,
          email: true,
          fullName: true,
        },
      });

      if (!user || !user.isActive) {
        next(new AppError(401, 'USER_INACTIVE', 'User account is inactive or unavailable'));
        return;
      }

      req.auth = {
        userId: user.id,
        globalRole: user.globalRole,
        jti: claims.jti,
        email: user.email,
        fullName: user.fullName,
      };

      next();
    } catch (err) {
      next(err);
    }
  };
}
