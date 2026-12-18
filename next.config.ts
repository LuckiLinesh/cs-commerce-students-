import type { NextConfig } from "next";
const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
  async redirects() {
    return [
      { source: "/settings", destination: "/dashboard/settings", permanent: false },
      { source: "/profile", destination: "/dashboard/settings", permanent: false },
      { source: "/planner", destination: "/dashboard/planner", permanent: false },
      { source: "/notes", destination: "/dashboard/notes", permanent: false },
      { source: "/bookmarks", destination: "/dashboard/bookmarks", permanent: false },
      { source: "/notifications", destination: "/dashboard/notifications", permanent: false },
    ];
  },
};
export default nextConfig;
