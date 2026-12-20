// The ONE place the notes file host is configured. Every download, preview,
// thumbnail and search download link is built from this base, so moving the files
// to another host changes only this value (or NEXT_PUBLIC_NOTES_STORAGE_BASE_URL
// in the environment). The server route reads the same value, so a plain HTTP
// host that serves files at <base>/<storagePath> works without Supabase.
//
// Object URL = base + "/" + manifest storagePath (storagePath starts with "notes/").
export const DEFAULT_NOTES_STORAGE_BASE_URL =
  "https://gpaaftblnwmhhhrawwoa.supabase.co/storage/v1/object/public/notes";

export const NOTES_STORAGE_BASE_URL = (
  process.env.NEXT_PUBLIC_NOTES_STORAGE_BASE_URL || DEFAULT_NOTES_STORAGE_BASE_URL
).replace(/\/+$/, "");

/** Encode each path segment, keeping the slashes. */
export function encodeStoragePath(storagePath: string): string {
  return String(storagePath)
    .replace(/^\/+/, "")
    .split("/")
    .map(encodeURIComponent)
    .join("/");
}

/** Public URL for a manifest storagePath. No account or key is needed to fetch it. */
export function notesObjectUrl(storagePath: string): string {
  const clean = String(storagePath || "").replace(/^\/+/, "");
  if (!clean) throw new Error("storagePath is required");
  return `${NOTES_STORAGE_BASE_URL}/${encodeStoragePath(clean)}`;
}

/** Small page-1 thumbnails live next to the PDFs as derived files: notes/thumbs/<id>.jpg. */
export function notesThumbnailUrl(fileId: string): string {
  return notesObjectUrl(`notes/thumbs/${fileId}.jpg`);
}
