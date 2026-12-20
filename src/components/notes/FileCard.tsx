"use client";
import { useState } from "react";
import { Download, ExternalLink, Eye, EyeOff } from "lucide-react";
import { downloadHref, downloadLabel, formatBytes, formatPages, previewHref } from "@/lib/notes-format";
import FileThumb from "./FileThumb";
import FileTypeIcon from "./FileTypeIcon";

export interface FileCardFile {
  id: string;
  type: string;
  filename: string;
  bytes: number;
  pages: number;
}

/**
 * One PDF file: real filename, page count, size, standard description, preview
 * (desktop: inline on request; mobile: page-1 thumbnail + "Open preview") and a
 * full-width Download button. Nothing is fetched from the file host until the
 * reader asks for a preview or a download.
 */
export default function FileCard({
  file,
  labelName,
  description,
  thumb,
}: {
  file: FileCardFile;
  /** Name used in accessible labels, e.g. the chapter name or subject name. */
  labelName: string;
  description: string;
  thumb: { w: number; h: number } | null;
}) {
  const [open, setOpen] = useState(false);
  return (
    <article className="card p-4 sm:p-6" data-file-id={file.id} data-file-type={file.type}>
      <div className="flex gap-4 sm:gap-5">
        <div className="w-[78px] shrink-0 sm:w-[104px]">
          {thumb ? (
            <FileThumb fileId={file.id} type={file.type} w={thumb.w} h={thumb.h} />
          ) : (
            <span
              className="grid aspect-[360/510] w-full place-items-center rounded-lg border border-[var(--card-line)] bg-[var(--surface-2)] text-[var(--muted)]"
              aria-hidden
            >
              <FileTypeIcon type={file.type} size={26} />
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-sm text-[var(--muted)]">
            <span className="pill">
              <FileTypeIcon type={file.type} size={13} />
              {file.type}
            </span>
            <span>PDF</span>
            <span aria-hidden>·</span>
            <span>{formatPages(file.pages)}</span>
            <span aria-hidden>·</span>
            <span>{formatBytes(file.bytes)}</span>
          </p>
          <h3 className="mt-2 break-words font-display text-[1.0625rem] font-semibold leading-snug text-[var(--fg)] sm:text-lg">
            {file.filename}
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[var(--muted)]">{description}</p>

          {/* Desktop: preview opens inline only when asked. */}
          <div className="mt-4 hidden md:block">
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-label={open ? `Close preview of ${file.type} for ${labelName}` : `Preview ${file.type} for ${labelName}`}
              className="btn-ghost !min-h-11 !px-4 !text-sm"
            >
              {open ? <EyeOff size={16} aria-hidden /> : <Eye size={16} aria-hidden />}
              {open ? "Close preview" : "Preview"}
            </button>
          </div>
          {/* Mobile: opens the browser's PDF viewer in a new tab. */}
          <div className="mt-4 md:hidden">
            <a
              href={previewHref(file.id)}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Open preview of ${file.type} for ${labelName}`}
              className="btn-ghost !min-h-11 w-full !px-4 !text-sm"
            >
              <ExternalLink size={16} aria-hidden /> Open preview
            </a>
          </div>
        </div>
      </div>

      {open && (
        <div className="mt-4 overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--surface-2)]">
          <iframe
            src={previewHref(file.id)}
            title={`Preview of ${file.filename}`}
            className="block h-[65vh] min-h-[340px] w-full"
          />
        </div>
      )}

      <a
        href={downloadHref(file.id)}
        download
        aria-label={downloadLabel(file.type, labelName, file.bytes)}
        className="btn-download mt-5"
      >
        <Download size={18} aria-hidden />
        <span>Download</span>
        <span aria-hidden="true" className="font-normal opacity-90">· {formatBytes(file.bytes)}</span>
      </a>
    </article>
  );
}
