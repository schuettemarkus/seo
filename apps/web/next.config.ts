import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@seo-platform/ui', '@seo-platform/config', '@seo-platform/db'],
};

export default nextConfig;
