import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  /* config options here */
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: 'http://localhost:7860/:path*', // Proxy to NestJS Backend
      },
    ];
  },
};

export default nextConfig;
