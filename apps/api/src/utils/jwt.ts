import { randomUUID } from 'node:crypto';
import jwt, { type SignOptions } from 'jsonwebtoken';
import type { JwtAccessClaims, UserGlobalRole } from '@wedora/shared-types';
import { env } from '../config/env';

export function signAccessToken(payload: {
  userId: string;
  globalRole: UserGlobalRole;
}): string {
  const claims: JwtAccessClaims = {
    sub: payload.userId,
    jti: randomUUID(),
    globalRole: payload.globalRole,
  };

  return jwt.sign(claims, env.JWT_ACCESS_SECRET, {
    algorithm: 'HS256',
    expiresIn: env.JWT_ACCESS_EXPIRES_IN as SignOptions['expiresIn'],
  });
}

export function verifyAccessToken(token: string): JwtAccessClaims {
  const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET, {
    algorithms: ['HS256'],
  });

  if (typeof decoded === 'string' || !decoded.sub || !decoded.jti || !decoded.globalRole) {
    throw new Error('Malformed JWT access claims');
  }

  return decoded as JwtAccessClaims;
}
