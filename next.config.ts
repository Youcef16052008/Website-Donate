import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,

  // pdfkit reads its own data files from disk, so it has to stay outside the bundle.
  serverExternalPackages: ["pdfkit"],

  // Files read at runtime that serverless hosts would otherwise leave out.
  outputFileTracingIncludes: {
    "/*": ["./drizzle/**/*"],
    "/verify/\\[code\\]/pdf": ["./src/assets/pdf/**/*", "./public/brand/logo.png"],
  },

  experimental: {
    serverActions: {
      // Cover photos are shrunk in the browser first; this leaves a margin.
      bodySizeLimit: "3mb",
    },
  },

  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
        ],
      },
      {
        // Browsers must always see the newest service worker.
        source: "/sw.js",
        headers: [{ key: "Cache-Control", value: "no-cache, no-store, must-revalidate" }],
      },
    ];
  },
};

export default nextConfig;
