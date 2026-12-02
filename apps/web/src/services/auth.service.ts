import type {
  AuthenticatedPrincipal,
  AuthLoginResult,
  OtpRequestResponse,
  OtpVerifyResponse,
} from '@wedora/shared-types';
import type {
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
