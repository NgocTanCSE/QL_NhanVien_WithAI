import type { NextConfig } from 'next';

const backendUrl = process.env.BACKEND_URL || 'http://localhost:7860';

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: `${backendUrl.replace(/\/$/, '')}/:path*`,
      },
    ];
  },
};

export default nextConfig;
