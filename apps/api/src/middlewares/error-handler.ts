import { Prisma } from '@prisma/client';
import type { NextFunction, Request, Response } from 'express';
import type { ApiResponse } from '@wedora/shared-types';
import { env } from '../config/env';
import { AppError } from '../utils/app-error';

function mapPrismaError(err: unknown): {
  statusCode: number;
  code: string;
  message: string;
} | null {
  if (
    err instanceof Prisma.PrismaClientInitializationError ||
    err instanceof Prisma.PrismaClientKnownRequestError
  ) {
    const errorCode =
      'errorCode' in err && typeof err.errorCode === 'string'
        ? err.errorCode
        : 'code' in err && typeof err.code === 'string'
          ? err.code
          : 'PRISMA_ERROR';
    const rawMsg = err.message ?? '';

    if (
      errorCode === 'P1000' ||
      rawMsg.includes('Authentication failed against database server')
    ) {
      return {
        statusCode: 503,
        code: 'DATABASE_AUTH_FAILED',
        message:
          'PostgreSQL authentication failed. Replace YOUR_PGADMIN_PASSWORD in DATABASE_URL inside .env and apps/api/.env, then restart dev:api.',
      };
    }

    if (
      errorCode === 'P1001' ||
      rawMsg.includes("Can't reach database server")
    ) {
      return {
        statusCode: 503,
        code: 'DATABASE_UNREACHABLE',
        message:
          'Cannot connect to PostgreSQL server at the configured DATABASE_URL.',
      };
    }

    if (
      errorCode === 'P1003' ||
      errorCode === 'P2021' ||
      rawMsg.includes('does not exist')
    ) {
      return {
        statusCode: 503,
        code: 'DATABASE_NOT_MIGRATED',
        message:
          'PostgreSQL database or schema tables are not initialized yet. Run prisma migrate dev and prisma seed.',
      };
    }

    if (err instanceof Prisma.PrismaClientInitializationError) {
      return {
        statusCode: 503,
        code: 'DATABASE_INITIALIZATION_ERROR',
        message: 'Failed to initialize PostgreSQL database connection.',
      };
    }
  }

  return null;
}

export function notFoundHandler(req: Request, _res: Response, next: NextFunction): void {
  next(new AppError(404, 'ROUTE_NOT_FOUND', `Route ${req.method} ${req.originalUrl} not found`));
}

export function errorHandler(
  err: unknown,
  req: Request,
  res: Response<ApiResponse<null>>,
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      data: null,
      error: {
        code: err.code,
        message: err.message,
        details: err.details,
        requestId: req.requestId,
      },
      timestamp: new Date().toISOString(),
    });
    return;
  }

  const mappedPrisma = mapPrismaError(err);
  if (mappedPrisma) {
    console.error('[Wedora DB Error]', {
      requestId: req.requestId,
      code: mappedPrisma.code,
      error: err,
    });
    res.status(mappedPrisma.statusCode).json({
      success: false,
      data: null,
      error: {
        code: mappedPrisma.code,
        message: mappedPrisma.message,
        requestId: req.requestId,
      },
      timestamp: new Date().toISOString(),
    });
    return;
  }

  const message =
    env.NODE_ENV === 'production'
      ? 'An unexpected internal server error occurred'
      : err instanceof Error
        ? err.message
        : 'Unknown server error';

  console.error('[Wedora API Error]', { requestId: req.requestId, error: err });

  res.status(500).json({
    success: false,
    data: null,
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message,
      requestId: req.requestId,
    },
    timestamp: new Date().toISOString(),
  });
}
