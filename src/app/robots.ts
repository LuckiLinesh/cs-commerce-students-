import type { MetadataRoute } from "next";

const BASE = "https://cs-commerce-students.embarko.app";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/dashboard", "/admin", "/auth/", "/login", "/signup", "/forgot-password", "/reset-password"],
      },
    ],
    sitemap: `${BASE}/sitemap.xml`,
    host: BASE,
  };
}
