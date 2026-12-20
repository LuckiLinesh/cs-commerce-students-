"use client";
import { useState } from "react";
import { notesThumbnailUrl } from "@/lib/notes-config";
import { fileTypeIcon } from "./FileTypeIcon";

/**
 * Page-1 thumbnail rendered at build time from the PDF's first page.
 * - Lazy loaded, so it never delays the chapter page.
 * - The wrapper reserves the exact aspect ratio, so nothing shifts while loading.
 * - If the image cannot load, a simple file-type mark fills the same space.
 */
export default function FileThumb({
  fileId,
  type,
  w,
  h,
  className = "",
}: {
  fileId: string;
  type: string;
  w: number;
  h: number;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const Icon = fileTypeIcon(type);
  return (
    <span
      className={`block overflow-hidden rounded-lg border border-[var(--card-line)] bg-[var(--surface-2)] ${className}`}
      style={{ aspectRatio: `${w} / ${h}` }}
    >
      {failed ? (
        <span className="grid h-full w-full place-items-center text-[var(--muted)]">
          <Icon size={28} />
        </span>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element -- static pre-rendered thumbnail on the file host
        <img
          src={notesThumbnailUrl(fileId)}
          alt=""
          width={w}
          height={h}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="block h-full w-full object-cover"
        />
      )}
    </span>
  );
}
