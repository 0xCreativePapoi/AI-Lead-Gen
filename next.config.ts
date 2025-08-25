import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  webpack(config) {
    config.module.rules.push({
      test: /\.svg$/,
      use: ["@svgr/webpack"],
    });
    return config;
  },
  serverExternalPackages: ['@prisma/client'],
  // Fix for Vercel deployment issues
  experimental: {
    // Disable problematic features that cause Vercel issues
    serverComponentsExternalPackages: ['@prisma/client'],
    // Ensure proper client component handling
    clientRouterFilter: true,
  },
  // Optimize for Vercel
  output: 'standalone',
  // Ensure proper static generation
  trailingSlash: false,
  // Fix route group issues
  pageExtensions: ['tsx', 'ts', 'jsx', 'js'],
};

export default nextConfig;
