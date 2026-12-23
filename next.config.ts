import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      allowedOrigins: [
        "localhost:3000",
        "*.app.github.dev",
        "the-sneaker-shop-pos.vercel.app",
      ],
    },
  },
};

export default nextConfig;
