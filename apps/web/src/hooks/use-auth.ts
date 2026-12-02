'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  OtpRequestInput,
  OtpVerifyInput,
  PasswordLoginInput,
} from '@wedora/validation';
import {
  fetchCurrentPrincipal,
  loginWithPassword,
  logoutSession,
  requestMobileOtp,
  verifyMobileOtp,
} from '@/services/auth.service';

export const AUTH_QUERY_KEY = ['auth', 'me'] as const;

export function useCurrentPrincipal() {
  return useQuery({
    queryKey: AUTH_QUERY_KEY,
    queryFn: fetchCurrentPrincipal,
    retry: false,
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
