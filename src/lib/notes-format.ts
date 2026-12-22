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

/** Accessible name for a download link. Starts with the visible "Download" label. */
export function downloadLabel(filename: string): string {
  return `Download ${filename}`;
}

/**
 * A short plain label is only needed when the real file name does not already say
 * what kind of file it is. Every library file includes its type in the name; paper
 * files include "Question Paper" or "Worked Answers".
 */
export function visibleTypeLabel(filename: string, type: string): string | null {
  return filename.toLowerCase().includes(type.toLowerCase()) ? null : type;
}
