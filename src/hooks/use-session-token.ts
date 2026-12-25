'use client';

import { useSyncExternalStore } from 'react';
import { getStoredAccessToken, subscribeToSession } from '@/services/api-client';

const hasToken = () => Boolean(getStoredAccessToken());
const never = () => false;

/** Live "is there a session token?": updates on sign in / sign out, also from other tabs.
 *  False during server render and hydration, so markup always matches. */
export function useSessionToken(): boolean {
  return useSyncExternalStore(subscribeToSession, hasToken, never);
}

/** False on the server and the first client render, true after hydration. */
export function useHydrated(): boolean {
  return useSyncExternalStore(noopSubscribe, () => true, never);
}

function noopSubscribe(): () => void {
  return () => {};
}
