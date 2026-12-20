import type { MetadataRoute } from "next";
import { CLASS_LEVELS, getPapers, manifest } from "@/lib/notes";
import { chapterHref, paperSubjectHref, subjectHref } from "@/lib/notes-format";

const BASE = (process.env.NEXT_PUBLIC_SITE_URL || "https://cs-commerce-students.vercel.app").replace(/\/$/, "");

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const entries: MetadataRoute.Sitemap = [
    { url: `${BASE}/`, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${BASE}/search`, lastModified: now, changeFrequency: "weekly", priority: 0.6 },
    { url: `${BASE}/login`, lastModified: now, changeFrequency: "monthly", priority: 0.3 },
    { url: `${BASE}/signup`, lastModified: now, changeFrequency: "monthly", priority: 0.3 },
  ];
  for (const cls of CLASS_LEVELS) {
    entries.push({ url: `${BASE}/classes/${cls}`, lastModified: now, changeFrequency: "weekly", priority: 0.8 });
    for (const subject of manifest.classes[cls].subjects) {
      if (!subject.chapters.length) continue;
      entries.push({ url: `${BASE}${subjectHref(cls, subject.slug)}`, lastModified: now, changeFrequency: "weekly", priority: 0.7 });
      for (const chapter of subject.chapters) {
        if (!chapter.files.length) continue;
        entries.push({
          url: `${BASE}${chapterHref(cls, subject.slug, chapter.slug)}`,
          lastModified: now,
          changeFrequency: "monthly",
          priority: 0.6,
        });
      }
    }
  }
  const papers = getPapers();
  if (papers.subjects.length > 0) {
    entries.push({ url: `${BASE}/classes/12/papers`, lastModified: now, changeFrequency: "weekly", priority: 0.7 });
    for (const subject of papers.subjects) {
      entries.push({ url: `${BASE}${paperSubjectHref(subject.slug)}`, lastModified: now, changeFrequency: "monthly", priority: 0.6 });
    }
  }
  return entries;
}
