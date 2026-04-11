import type { NextConfig } from "next";

const nextConfig = {
  /* config options here */
  output: "standalone",
  transpilePackages: ["@repo/shared-types"],
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
} as any;

export default nextConfig;
