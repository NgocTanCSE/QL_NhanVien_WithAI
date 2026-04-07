import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  output: "standalone",
  transpilePackages: ["@repo/shared-types"],
  experimental: {
    externalDir: true,
  },
};

export default nextConfig;
