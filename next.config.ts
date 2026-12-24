import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      allowedOrigins: [
        "localhost:3000",
        "*.app.github.dev",
        "sneaker-shop-tau.vercel.app",
        "*.vercel.app",
        "*.vercel.sh",
      ],
    },
  },
};

export default nextConfig;
