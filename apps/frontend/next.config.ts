import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  transpilePackages: ["@repo/shared-types"],
  experimental: {
    externalDir: true,
  },
};

export default nextConfig;
