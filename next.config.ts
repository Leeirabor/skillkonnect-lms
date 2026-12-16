import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  images: { unoptimized: true },
  serverExternalPackages: ["@electric-sql/pglite", "@resvg/resvg-js"],
  experimental: { serverActions: { bodySizeLimit: "80mb" } },
};

export default nextConfig;
