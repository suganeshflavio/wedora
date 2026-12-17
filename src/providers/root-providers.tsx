'use client';

import '@ant-design/v5-patch-for-react-19';
import { AntdRegistry } from '@ant-design/nextjs-registry';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { App as AntdApp, ConfigProvider } from 'antd';
import { useEffect, useState, type ReactNode } from 'react';
import { Provider as ReduxProvider } from 'react-redux';
import type { ThemeMode } from '@wedora/shared-types';
import { store } from '@/store';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { setThemeMode } from '@/store/slices/theme.slice';
import { buildAntdTheme } from '@/styles/antd-theme';
import { SessionKeeper } from '@/components/auth/session-keeper';

const THEME_STORAGE_KEY = 'wedora_theme';

function ThemeSynchronizer({ children }: { children: ReactNode }) {
  const dispatch = useAppDispatch();
  const mode = useAppSelector((state) => state.theme.mode);
  const hydrated = useAppSelector((state) => state.theme.hydrated);

  useEffect(() => {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') {
      dispatch(setThemeMode(saved));
      return;
    }
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    dispatch(setThemeMode(prefersDark ? 'dark' : 'light'));
  }, [dispatch]);

  useEffect(() => {
    if (!hydrated) return;
    const root = document.documentElement;
    root.classList.toggle('dark', mode === 'dark');
    root.setAttribute('data-theme', mode);
    window.localStorage.setItem(THEME_STORAGE_KEY, mode);
  }, [mode, hydrated]);

  const effectiveMode: ThemeMode = hydrated ? mode : 'light';

  return (
    <ConfigProvider theme={buildAntdTheme(effectiveMode)}>
      <AntdApp>
        <SessionKeeper />
        {children}
      </AntdApp>
    </ConfigProvider>
  );
}

export function RootProviders({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            retry: 1,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );

  return (
    <ReduxProvider store={store}>
      <QueryClientProvider client={queryClient}>
        <AntdRegistry layer>
          <ThemeSynchronizer>{children}</ThemeSynchronizer>
        </AntdRegistry>
      </QueryClientProvider>
    </ReduxProvider>
  );
}
