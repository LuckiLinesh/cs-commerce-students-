import type { MetadataRoute } from "next";
import { SUBJECTS } from "@/lib/subjects";

const BASE = (process.env.NEXT_PUBLIC_SITE_URL || "https://cs-commerce-students.vercel.app").replace(/\/$/, "");
const CLASSES = ["11", "12"] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const entries: MetadataRoute.Sitemap = [
    { url: `${BASE}/`, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${BASE}/login`, lastModified: now, changeFrequency: "monthly", priority: 0.3 },
    { url: `${BASE}/signup`, lastModified: now, changeFrequency: "monthly", priority: 0.3 },
  ];
  for (const cls of CLASSES) {
    entries.push({ url: `${BASE}/classes/${cls}`, lastModified: now, changeFrequency: "weekly", priority: 0.8 });
    for (const s of SUBJECTS) {
      if (!s.classes.includes(cls)) continue;
      entries.push({ url: `${BASE}/classes/${cls}/subjects/${s.slug}`, lastModified: now, changeFrequency: "weekly", priority: 0.7 });
    }
  }
  return entries;
}
