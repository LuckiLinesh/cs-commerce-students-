import type { NextConfig } from "next";
import { readFileSync } from "node:fs";
import path from "node:path";

type ManifestChapter = { slug: string };
type ManifestSubject = { slug: string; chapters: ManifestChapter[] };
type ManifestShape = { classes: Record<"11" | "12", { subjects: ManifestSubject[] }> };

function economicsRedirects() {
  const manifest = JSON.parse(
    readFileSync(path.join(process.cwd(), "data", "notes-manifest.json"), "utf8"),
  ) as ManifestShape;
  const redirects: { source: string; destination: string; statusCode: 301 }[] = [];
  for (const bookSlug of ["introductory-macroeconomics", "indian-economic-development"]) {
    const book = manifest.classes["12"].subjects.find((subject) => subject.slug === bookSlug);
    if (!book) continue;
    for (const chapter of book.chapters) {
      redirects.push({
        source: `/classes/12/subjects/economics/chapters/${chapter.slug}`,
        destination: `/classes/12/subjects/${bookSlug}/chapters/${chapter.slug}`,
        statusCode: 301,
      });
    }
  }
  redirects.push({
    source: "/classes/12/subjects/economics",
    destination: "/classes/12",
    statusCode: 301,
  });
  return redirects;
}

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  experimental: {
    // Inline the small critical stylesheet into each page so the first screen
    // does not wait for a second round trip on slow 3G.
    inlineCss: true,
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // X-Frame-Options is set per request in middleware so the same-origin PDF
          // preview route can be framed by this site while every page stays DENY.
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
      ...economicsRedirects(),
    ];
  },
};
export default nextConfig;