import type {
  AuthenticatedPrincipal,
  AuthLoginResult,
  EmailOtpRequestResponse,
  OtpRequestResponse,
  OtpVerifyResponse,
  PasswordTokenInfo,
} from '@wedora/shared-types';
import type {
  EmailOtpRequestInput,
  EmailOtpVerifyInput,
  OtpRequestInput,
  OtpVerifyInput,
  PasswordLoginInput,
} from '@wedora/validation';
import { apiRequest, setStoredAccessToken } from './api-client';

export async function loginWithPassword(input: PasswordLoginInput): Promise<AuthLoginResult> {
  const result = await apiRequest<AuthLoginResult>('/api/v1/auth/login', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  setStoredAccessToken(result.accessToken);
  return result;
}

export async function logoutSession(): Promise<void> {
  try {
    await apiRequest<{ loggedOut: boolean }>('/api/v1/auth/logout', {
      method: 'POST',
    });
  } finally {
    setStoredAccessToken(null);
  }
}

/** Sliding session: swaps the current (still valid) token for a fresh 15-minute one. */
export async function refreshSession(): Promise<{ accessToken: string; expiresInSeconds: number }> {
  const result = await apiRequest<{ accessToken: string; expiresInSeconds: number }>(
    '/api/v1/auth/session/refresh',
    { method: 'POST' },
  );
  setStoredAccessToken(result.accessToken);
  return result;
}

export function fetchCurrentPrincipal(): Promise<AuthenticatedPrincipal> {
  return apiRequest<AuthenticatedPrincipal>('/api/v1/auth/me');
}

export function requestMobileOtp(input: OtpRequestInput): Promise<OtpRequestResponse> {
  return apiRequest<OtpRequestResponse>('/api/v1/auth/otp/request', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function verifyMobileOtp(input: OtpVerifyInput): Promise<OtpVerifyResponse> {
  const result = await apiRequest<OtpVerifyResponse>('/api/v1/auth/otp/verify', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  setStoredAccessToken(result.accessToken);
  return result;
}

export function requestEmailOtp(input: EmailOtpRequestInput): Promise<EmailOtpRequestResponse> {
  return apiRequest<EmailOtpRequestResponse>('/api/v1/auth/otp/email/request', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function verifyEmailOtp(input: EmailOtpVerifyInput): Promise<OtpVerifyResponse> {
  const result = await apiRequest<OtpVerifyResponse>('/api/v1/auth/otp/email/verify', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  setStoredAccessToken(result.accessToken);
  return result;
}

export function fetchPasswordTokenInfo(token: string): Promise<PasswordTokenInfo> {
  return apiRequest<PasswordTokenInfo>('/api/v1/auth/password/token', {
    method: 'POST',
    body: JSON.stringify({ token }),
  });
}

/** Sets the password from an invite/reset link; the API signs the user in (same shape as /login). */
export async function setPasswordWithToken(token: string, password: string): Promise<AuthLoginResult> {
  const result = await apiRequest<AuthLoginResult>('/api/v1/auth/password/set', {
    method: 'POST',
    body: JSON.stringify({ token, password }),
  });
  setStoredAccessToken(result.accessToken);
  return result;
}

export function requestPasswordReset(email: string): Promise<{ sent: boolean }> {
  return apiRequest<{ sent: boolean }>('/api/v1/auth/password/forgot', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}
