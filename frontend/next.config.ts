import type { NextConfig } from 'next';

/**
 * Where the backend lives. Server-side only (never NEXT_PUBLIC_*).
 * Switching from the mock API to the real backend only means changing this value.
 */
const API_BASE_URL = (process.env.API_BASE_URL ?? 'http://localhost:4000').replace(/\/+$/, '');

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async rewrites() {
    return [
      // Browser calls /api/v1/... → backend /v1/... (cookies stay first-party, no CORS).
      { source: '/api/:path*', destination: `${API_BASE_URL}/:path*` },
      // Public product images uploaded by farmers.
      { source: '/files/:path*', destination: `${API_BASE_URL}/files/:path*` },
    ];
  },
  images: {
    // Product photos are served from /files/... (proxied above). Only farmer uploads are shown.
    localPatterns: [{ pathname: '/files/**' }],
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [360, 480, 640, 828, 1080, 1280],
    imageSizes: [80, 112, 160, 240, 320],
    minimumCacheTTL: 3600,
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Permissions-Policy', value: 'camera=(self), geolocation=(), microphone=()' },
        ],
      },
    ];
  },
};

export default nextConfig;
