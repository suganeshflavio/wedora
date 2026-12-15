import type { NextConfig } from 'next';
import { PHASE_DEVELOPMENT_SERVER } from 'next/constants';

export default function nextConfig(phase: string): NextConfig {
  return {
    distDir: phase === PHASE_DEVELOPMENT_SERVER ? '.next-dev' : '.next',
    reactStrictMode: true,
    transpilePackages: ['@wedora/shared-types', '@wedora/validation'],
    experimental: {
      // Tree-shake these barrel packages so each page compiles/loads only what it uses
      optimizePackageImports: ['antd', 'lucide-react', '@ant-design/icons', 'dayjs'],
    },
    images: {
      formats: ['image/avif', 'image/webp'],
    },
  };
}
