import type { NextConfig } from "next";

const nextConfig = {
  output: "standalone",
  transpilePackages: ["@repo/shared-types"],
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
      {
        protocol: 'http',
        hostname: 'localhost',
      },
    ],
    unoptimized: process.env.NODE_ENV === 'development',
  },

};

export default nextConfig;
