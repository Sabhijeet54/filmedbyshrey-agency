import type { NextConfig } from "next";

const backend = process.env.BACKEND_URL || (process.env.NODE_ENV === "production" ? "" : "http://127.0.0.1:8000");

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  images: { unoptimized: true },
  // In development, proxy API/staff/media to Django. In production nginx routes these paths.
  async rewrites() {
    // Production behind nginx: nginx routes these paths, so no rewrites unless BACKEND_URL is set.
    if (!backend) return [];
    return [
      { source: "/api/:path*", destination: `${backend}/api/:path*` },
      { source: "/staff/:path*", destination: `${backend}/staff/:path*` },
      { source: "/static/:path*", destination: `${backend}/static/:path*` },
      { source: "/media/public/:path*", destination: `${backend}/media/public/:path*` },
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "same-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      { source: "/(model|brand|notifications)/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex" }] },
    ];
  },
};

export default nextConfig;
