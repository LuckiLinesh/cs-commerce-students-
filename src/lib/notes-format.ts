// Small shared formatting/link helpers used by server and client components.
import type { ClassLevel } from "./types";

/** Human file size: decimal units, e.g. "956 KB", "1.1 MB", "8.2 MB". */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 KB";
  if (bytes < 1_000_000) {
    const kb = Math.max(1, Math.round(bytes / 1000));
    return `${kb} KB`;
  }
  const mb = bytes / 1_000_000;
  return `${mb >= 100 ? Math.round(mb) : mb.toFixed(1)} MB`;
}

export function formatPages(pages: number): string {
  return `${pages} ${pages === 1 ? "page" : "pages"}`;
}

export function classHref(cls: ClassLevel | string): string {
  return `/classes/${cls}`;
}

export function subjectHref(cls: ClassLevel | string, subject: string): string {
  return `/classes/${cls}/subjects/${subject}`;
}

export function chapterHref(cls: ClassLevel | string, subject: string, chapter: string): string {
  return `/classes/${cls}/subjects/${subject}/chapters/${chapter}`;
}

export function paperSubjectHref(subject: string): string {
  return `/classes/12/subjects/${subject}/papers`;
}

export function downloadHref(fileId: string): string {
  return `/api/notes/${encodeURIComponent(fileId)}`;
}

export function previewHref(fileId: string): string {
  return `/api/notes/${encodeURIComponent(fileId)}?inline=1`;
}

/**
 * Accessible name for a download link, e.g. "Download 1.1 MB — Notes for Bank
 * Reconciliation Statement, PDF". The size leads so the name starts with the
 * visible button text ("Download · 1.1 MB"), which assistive tech and axe's
 * label-in-name rule expect.
 */
export function downloadLabel(type: string, chapterName: string, bytes: number): string {
  return `Download ${formatBytes(bytes)} — ${type} for ${chapterName}, PDF`;
}

/** "7 files" / "5 of 7 files" — honest count for chapter rows. */
export function chapterFilesLabel(found: number, expected: number): string {
  if (expected > 0 && found < expected) return `${found} of ${expected} files`;
  return `${found} ${found === 1 ? "file" : "files"}`;
}

/** "1 chapter so far" vs "15 chapters" for subject cards. */
export function subjectChapterLabel(found: number, expected: number | null | undefined): string {
  const expectedNum = typeof expected === "number" && expected > 0 ? expected : found;
  if (found < expectedNum) return `${found} ${found === 1 ? "chapter" : "chapters"} so far`;
  return `${found} ${found === 1 ? "chapter" : "chapters"}`;
}
