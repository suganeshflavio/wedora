import type { NextFunction, Request, Response } from 'express';
import type { ZodSchema } from 'zod';
import { AppError } from '../utils/app-error';

interface ValidationSchemas {
  body?: ZodSchema;
  query?: ZodSchema;
  params?: ZodSchema;
}

export function validateRequest(schemas: ValidationSchemas) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const details: Array<{ field?: string; message: string; code?: string }> = [];

    if (schemas.params) {
      const parsed = schemas.params.safeParse(req.params);
      if (!parsed.success) {
        for (const issue of parsed.error.issues) {
          details.push({ field: `params.${issue.path.join('.')}`, message: issue.message, code: issue.code });
        }
      } else {
        req.params = parsed.data as Request['params'];
      }
    }

    if (schemas.query) {
      const parsed = schemas.query.safeParse(req.query);
      if (!parsed.success) {
        for (const issue of parsed.error.issues) {
          details.push({ field: `query.${issue.path.join('.')}`, message: issue.message, code: issue.code });
        }
      } else {
        req.query = parsed.data as Request['query'];
      }
    }

    if (schemas.body) {
      const parsed = schemas.body.safeParse(req.body);
      if (!parsed.success) {
        for (const issue of parsed.error.issues) {
          details.push({ field: `body.${issue.path.join('.')}`, message: issue.message, code: issue.code });
        }
      } else {
        req.body = parsed.data;
      }
    }

    if (details.length > 0) {
      next(new AppError(400, 'VALIDATION_ERROR', 'Request validation failed', details));
      return;
    }

    next();
  };
}
