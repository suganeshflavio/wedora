import '@fontsource/cormorant-garamond/500.css';
import '@fontsource/cormorant-garamond/600.css';
import '@fontsource/cormorant-garamond/700.css';
import '@fontsource/plus-jakarta-sans/400.css';
import '@fontsource/plus-jakarta-sans/500.css';
import '@fontsource/plus-jakarta-sans/600.css';
import '@fontsource/plus-jakarta-sans/700.css';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { RootProviders } from '@/providers/root-providers';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'Wedora — Multi-Tenant Indian Wedding Experience Platform',
    template: '%s | Wedora',
  },
  description:
    'Private event-scoped wedding matchmaking (Wedora Connect) and digital gift goals (Wedora Dreams) for modern Indian weddings.',
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/icon.svg', type: 'image/svg+xml' },
    ],
    apple: [{ url: '/apple-icon.png', sizes: '180x180', type: 'image/png' }],
  },
};

const THEME_INIT_SCRIPT = `
(function() {
  try {
    var saved = localStorage.getItem('wedora_theme');
    var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    var mode = (saved === 'dark' || saved === 'light') ? saved : (prefersDark ? 'dark' : 'light');
    if (mode === 'dark') document.documentElement.classList.add('dark');
    document.documentElement.setAttribute('data-theme', mode);
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Fix CSS layer order before any stylesheet (Tailwind or Ant Design) can declare one */}
        <style dangerouslySetInnerHTML={{ __html: '@layer theme, base, antd, components, utilities;' }} />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body>
        <RootProviders>{children}</RootProviders>
      </body>
    </html>
  );
}
