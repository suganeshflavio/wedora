import { z } from 'zod';

export const uuidSchema = z.string().uuid('Invalid UUID identifier');

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  sortBy: z.string().trim().min(1).max(64).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
  search: z.string().trim().max(120).optional(),
});

export type PaginationQuery = z.infer<typeof paginationQuerySchema>;

export const indianMobileSchema = z
  .string()
  .trim()
  .regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number');

export const countryCodeSchema = z
  .string()
  .trim()
  .regex(/^\+\d{1,4}$/, 'Enter a valid country calling code (e.g. +91)')
  .default('+91');

export const paiseAmountSchema = z
  .number()
  .int('Monetary amounts must be integer paise')
  .positive('Amount must be greater than zero')
  .max(2_000_000_000, 'Amount exceeds single transaction limit');
