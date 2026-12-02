export const webEnv = {
  apiBaseUrl: process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000',
  socketUrl: process.env.NEXT_PUBLIC_SOCKET_URL ?? 'http://localhost:4000',
  appName: process.env.NEXT_PUBLIC_APP_NAME ?? 'Wedora',
} as const;
