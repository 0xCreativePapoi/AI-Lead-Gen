import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  webpack(config) {
    config.module.rules.push({
      test: /\.svg$/,
      use: ["@svgr/webpack"],
    });
    return config;
  },
  experimental: {
    serverComponentsExternalPackages: ['@prisma/client']
  }
  // serverExternalPackages: ['@prisma/client']
};

export default nextConfig;
