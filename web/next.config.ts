import path from 'node:path';
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Offers whose dates have passed (Diwali pandit booking, 8 Nov 2026; Gita course, 20 Dec 2026).
  // Temporary: to bring one back, put new dates on its page, remove its line here, and take it out
  // of CLOSED_OFFERS in app/api/demand-request/route.ts.
  async redirects() {
    return [
      { source: '/gita', destination: '/gurukul', permanent: false },
      { source: '/lakshmi-puja', destination: '/diwali', permanent: false },
    ];
  },
  experimental: {
    externalDir: true,
  },
  outputFileTracingRoot: path.join(__dirname, '..'),
  webpack: (config) => {
    config.resolve.alias = {
      ...(config.resolve.alias ?? {}),
      '@core': path.join(__dirname, '../core'),
    };

    config.resolve.modules = [
      path.join(__dirname, 'node_modules'),
      ...(config.resolve.modules ?? []),
    ];

    return config;
  },
};

export default nextConfig;
