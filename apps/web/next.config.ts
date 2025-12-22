import type { NextConfig } from "next";

const API_URL = process.env.API_URL || 'http://localhost:3001';

const nextConfig: NextConfig = {
  output: 'standalone',
  reactCompiler: true,

  // Proxy API and webhook routes to backend
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: `${API_URL}/api/:path*`,
      },
      {
        source: '/hook/:path*',
        destination: `${API_URL}/hook/:path*`,
      },
    ];
  },
};

export default nextConfig;
