import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    cpus: 2,
  },
  serverExternalPackages: ["@electric-sql/pglite"],
};

export default nextConfig;
