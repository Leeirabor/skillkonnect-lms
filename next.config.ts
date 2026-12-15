import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Stay on the free Cloudflare path (OpenNext on Workers or Pages).
  // The Next image optimiser needs a separate image service, so SVG and CSS
  // are served as static files instead.
  images: { unoptimized: true },
};

export default nextConfig;
