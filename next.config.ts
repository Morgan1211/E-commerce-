import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Produces .next/standalone with only the files needed at runtime — used by the
  // Dockerfile. `next start` still works unchanged.
  output: "standalone",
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
