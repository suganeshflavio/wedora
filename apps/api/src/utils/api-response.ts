import type { Response } from 'express';
import type { ApiResponse, PaginatedResponse, PaginationMeta } from '@wedora/shared-types';

export function sendSuccess<TData>(
  res: Response,
  data: TData,
  statusCode = 200,
): Response<ApiResponse<TData>> {
  return res.status(statusCode).json({
    success: true,
    data,
    error: null,
    timestamp: new Date().toISOString(),
  });
}

export function sendPaginated<TItem>(
  res: Response,
  data: TItem[],
  meta: PaginationMeta,
  statusCode = 200,
): Response<PaginatedResponse<TItem>> {
  return res.status(statusCode).json({
    success: true,
    data,
    meta,
    error: null,
    timestamp: new Date().toISOString(),
  });
}
