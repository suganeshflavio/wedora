import type {
  ApiResponse,
  PaginatedResponse,
  PaginationMeta,
} from '@wedora/shared-types';
import { webEnv } from '@/lib/env';

const ACCESS_TOKEN_STORAGE_KEY = 'wedora_access_token';

export function getStoredAccessToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(ACCESS_TOKEN_STORAGE_KEY);
}

export function setStoredAccessToken(token: string | null): void {
  if (typeof window === 'undefined') return;
  if (token) {
    window.localStorage.setItem(ACCESS_TOKEN_STORAGE_KEY, token);
  } else {
    window.localStorage.removeItem(ACCESS_TOKEN_STORAGE_KEY);
  }
}

export function buildQueryString(
  params: Record<string, string | number | boolean | undefined | null>,
): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      search.set(key, String(value));
    }
  }
  const encoded = search.toString();
  return encoded ? `?${encoded}` : '';
}

export class ApiClientError extends Error {
  public readonly statusCode: number;
  public readonly code: string;

  constructor(statusCode: number, code: string, message: string) {
    super(message);
    this.name = 'ApiClientError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

function buildAuthHeaders(extra?: HeadersInit): HeadersInit {
  const token = getStoredAccessToken();
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(extra ?? {}),
  };
}

export async function apiRequest<TData>(
  path: string,
  init?: RequestInit,
): Promise<TData> {
  const response = await fetch(`${webEnv.apiBaseUrl}${path}`, {
    ...init,
    credentials: 'include',
    headers: buildAuthHeaders(init?.headers),
  });

  const payload = (await response.json()) as ApiResponse<TData>;

  if (!response.ok || !payload.success || payload.data === null) {
    throw new ApiClientError(
      response.status,
      payload.error?.code ?? 'API_ERROR',
      payload.error?.message ?? 'Request failed',
    );
  }

  return payload.data;
}

export async function apiPaginatedRequest<TItem>(
  path: string,
  init?: RequestInit,
): Promise<{ items: TItem[]; meta: PaginationMeta }> {
  const response = await fetch(`${webEnv.apiBaseUrl}${path}`, {
    ...init,
    credentials: 'include',
    headers: buildAuthHeaders(init?.headers),
  });

  const payload = (await response.json()) as PaginatedResponse<TItem>;

  if (!response.ok || !payload.success) {
    throw new ApiClientError(
      response.status,
      payload.error?.code ?? 'API_ERROR',
      payload.error?.message ?? 'Request failed',
    );
  }

  return {
    items: payload.data,
    meta: payload.meta,
  };
}
