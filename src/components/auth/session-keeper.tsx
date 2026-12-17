'use client';

import { useQueryClient } from '@tanstack/react-query';
import { App } from 'antd';
import { useEffect } from 'react';
import { refreshSession } from '@/services/auth.service';
import {
  SESSION_EXPIRED_EVENT,
  getStoredAccessToken,
  readTokenTimes,
  setStoredAccessToken,
} from '@/services/api-client';

/** Renew at most once a minute while the user is active. */
const MIN_TOKEN_AGE_BEFORE_REFRESH_MS = 60_000;
const CHECK_INTERVAL_MS = 30_000;
const ACTIVITY_EVENTS = ['pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll'] as const;

/**
 * Keeps the 15-minute access token alive while the user is using Wedora.
 *
 * Any interaction (click, tap, typing, scrolling) renews the token, so an active session
 * never expires. After 15 minutes with no interaction the token lapses: the app then
 * clears it, tells the user, and the page falls back to its sign-in screen.
 * Background polling does not count as activity.
 */
export function SessionKeeper() {
  const queryClient = useQueryClient();
  const { message } = App.useApp();

  useEffect(() => {
    let lastActivityAt = Date.now();
    let lastRefreshAt = 0;
    let refreshing = false;
    let expiredNotified = false;

    const endSession = () => {
      if (expiredNotified) return;
      expiredNotified = true;
      void message.warning('Your session expired after 15 minutes of inactivity. Please sign in again.');
      void queryClient.resetQueries();
    };

    const tick = () => {
      const token = getStoredAccessToken();
      if (!token) return;
      expiredNotified = false;
      const times = readTokenTimes(token);
      if (!times) return;
      const now = Date.now();

      if (now >= times.expiresAt) {
        setStoredAccessToken(null);
        endSession();
        return;
      }

      const activeSinceRefresh = lastActivityAt > Math.max(lastRefreshAt, times.issuedAt);
      const oldEnough = now - times.issuedAt >= MIN_TOKEN_AGE_BEFORE_REFRESH_MS;
      if (!activeSinceRefresh || !oldEnough || refreshing) return;

      refreshing = true;
      lastRefreshAt = now;
      refreshSession()
        .catch(() => {
          // A 401 here is handled by the API client (clears the token, fires the event).
        })
        .finally(() => {
          refreshing = false;
        });
    };

    const onActivity = () => {
      lastActivityAt = Date.now();
      tick();
    };

    for (const name of ACTIVITY_EVENTS) {
      window.addEventListener(name, onActivity, { passive: true, capture: true });
    }
    document.addEventListener('visibilitychange', tick);
    window.addEventListener(SESSION_EXPIRED_EVENT, endSession);
    const interval = window.setInterval(tick, CHECK_INTERVAL_MS);

    return () => {
      for (const name of ACTIVITY_EVENTS) {
        window.removeEventListener(name, onActivity, { capture: true });
      }
      document.removeEventListener('visibilitychange', tick);
      window.removeEventListener(SESSION_EXPIRED_EVENT, endSession);
      window.clearInterval(interval);
    };
  }, [message, queryClient]);

  return null;
}
