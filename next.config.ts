import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // `next start` is the default deployment path (VPS, Railway, Render…). The
  // container build sets BUILD_STANDALONE=true to emit .next/standalone instead,
  // because Next warns (rightly) that `next start` is not supported alongside it.
  output: process.env.BUILD_STANDALONE === "true" ? "standalone" : undefined,
  serverExternalPackages: ["node:sqlite"],
  images: {
    remotePatterns: [{ protocol: "https", hostname: "**" }],
  },
  async headers() {
    return [
      // NOTE: no X-Frame-Options / frame-ancestors here on purpose — the app is
      // embedded in the hosted preview iframe. Add `frame-ancestors 'self'` to a
      // Content-Security-Policy before running this on your own domain.
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self)" },
        ],
      },
    ];
  },
};

export default nextConfig;
