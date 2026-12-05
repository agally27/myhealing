import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), geolocation=(), microphone=(self)" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  // The card route reads its font from disk at runtime; make sure Vercel
  // bundles it with the function even if tracing misses the dynamic path.
  outputFileTracingIncludes: {
    "/api/affirmations/card": ["./assets/fonts/YoungSerif-Regular.ttf"],
  },
  images: {
    // Podcast artwork is fetched by our server (next/image), so members'
    // browsers never contact Apple's or Spotify's image hosts directly.
    remotePatterns: [
      { protocol: "https", hostname: "*.mzstatic.com" },
      { protocol: "https", hostname: "i.scdn.co" },
    ],
  },
  experimental: {
    // Journal photos are resized in the browser first (typically < 1 MB);
    // this stays below Vercel's 4.5 MB request limit.
    serverActions: { bodySizeLimit: "4mb" },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
