'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  EmailOtpRequestInput,
  EmailOtpVerifyInput,
  OtpRequestInput,
  OtpVerifyInput,
  PasswordLoginInput,
} from '@wedora/validation';
import {
  fetchCurrentPrincipal,
  loginWithPassword,
  logoutSession,
  requestEmailOtp,
  requestMobileOtp,
  verifyEmailOtp,
  verifyMobileOtp,
} from '@/services/auth.service';

export const AUTH_QUERY_KEY = ['auth', 'me'] as const;

export function useCurrentPrincipal(enabled = true) {
  return useQuery({
    queryKey: AUTH_QUERY_KEY,
    queryFn: fetchCurrentPrincipal,
    retry: false,
    enabled,
    // The session rarely changes mid-visit: reuse it across page navigations
    // instead of re-fetching /auth/me on every route change.
    staleTime: 5 * 60 * 1000,
  });
}

export function usePasswordLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: PasswordLoginInput) => loginWithPassword(input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: AUTH_QUERY_KEY });
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: logoutSession,
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: AUTH_QUERY_KEY });
      queryClient.removeQueries({ queryKey: ['guest'] });
    },
  });
}

export function useRequestMobileOtp() {
  return useMutation({
    mutationFn: (input: OtpRequestInput) => requestMobileOtp(input),
  });
}

export function useVerifyMobileOtp() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: OtpVerifyInput) => verifyMobileOtp(input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: AUTH_QUERY_KEY });
      await queryClient.invalidateQueries({ queryKey: ['guest'] });
    },
  });
}

export function useRequestEmailOtp() {
  return useMutation({
    mutationFn: (input: EmailOtpRequestInput) => requestEmailOtp(input),
  });
}

export function useVerifyEmailOtp() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: EmailOtpVerifyInput) => verifyEmailOtp(input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: AUTH_QUERY_KEY });
      await queryClient.invalidateQueries({ queryKey: ['guest'] });
    },
  });
}
