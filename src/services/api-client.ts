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
  window.dispatchEvent(new CustomEvent(AUTH_CHANGED_EVENT));
}

export const SESSION_EXPIRED_EVENT = 'wedora:session-expired';
/** Fired in this tab whenever the stored token is set or cleared (sign in, refresh, sign out). */
export const AUTH_CHANGED_EVENT = 'wedora:auth-changed';

/** Calls `onChange` when the session may have changed here or in another tab. Returns an unsubscribe. */
export function subscribeToSession(onChange: () => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === ACCESS_TOKEN_STORAGE_KEY) onChange();
  };
  window.addEventListener(AUTH_CHANGED_EVENT, onChange);
  window.addEventListener(SESSION_EXPIRED_EVENT, onChange);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(AUTH_CHANGED_EVENT, onChange);
    window.removeEventListener(SESSION_EXPIRED_EVENT, onChange);
    window.removeEventListener('storage', onStorage);
  };
}

/** Reads `iat`/`exp` (seconds) from the stored JWT without verifying it; the API verifies. */
export function readTokenTimes(token: string): { issuedAt: number; expiresAt: number } | null {
  try {
    const payload = token.split('.')[1];
    if (!payload) return null;
    const json = JSON.parse(
      atob(payload.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(payload.length / 4) * 4, '=')),
    ) as { iat?: number; exp?: number };
    if (typeof json.iat !== 'number' || typeof json.exp !== 'number') return null;
    return { issuedAt: json.iat * 1000, expiresAt: json.exp * 1000 };
  } catch {
    return null;
  }
}

/** Drops a token the API rejected and tells the app the session ended. */
function handleRejectedToken(sentToken: string | null, statusCode: number, code: string): void {
  if (typeof window === 'undefined' || !sentToken || statusCode !== 401) return;
  if (code !== 'INVALID_TOKEN' && code !== 'USER_INACTIVE') return;
  // Another tab may already have stored a newer token; only clear the one that failed.
  if (getStoredAccessToken() === sentToken) {
    setStoredAccessToken(null);
    window.dispatchEvent(new CustomEvent(SESSION_EXPIRED_EVENT));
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
  const sentToken = getStoredAccessToken();
  const response = await fetch(`${webEnv.apiBaseUrl}${path}`, {
    ...init,
    credentials: 'include',
    headers: buildAuthHeaders(init?.headers),
  });

  const payload = (await response.json()) as ApiResponse<TData>;

  if (!response.ok || !payload.success || payload.data === null) {
    const code = payload.error?.code ?? 'API_ERROR';
    handleRejectedToken(sentToken, response.status, code);
    throw new ApiClientError(response.status, code, payload.error?.message ?? 'Request failed');
  }

  return payload.data;
}

export async function apiPaginatedRequest<TItem>(
  path: string,
  init?: RequestInit,
): Promise<{ items: TItem[]; meta: PaginationMeta }> {
  const sentToken = getStoredAccessToken();
  const response = await fetch(`${webEnv.apiBaseUrl}${path}`, {
    ...init,
    credentials: 'include',
    headers: buildAuthHeaders(init?.headers),
  });

  const payload = (await response.json()) as PaginatedResponse<TItem>;

  if (!response.ok || !payload.success) {
    const code = payload.error?.code ?? 'API_ERROR';
    handleRejectedToken(sentToken, response.status, code);
    throw new ApiClientError(response.status, code, payload.error?.message ?? 'Request failed');
  }

  return {
    items: payload.data,
    meta: payload.meta,
  };
}
