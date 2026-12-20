import { NextResponse, type NextRequest } from "next/server";
import { getFileById } from "@/lib/notes";
import { notesObjectUrl } from "@/lib/notes-config";

export const dynamic = "force-dynamic";

const UNAVAILABLE_MESSAGE =
  "This download is temporarily unavailable. The file host did not return the file just now. Please try again later.";
const NOT_FOUND_MESSAGE = "The file could not be found.";

function contentDisposition(kind: "inline" | "attachment", filename: string): string {
  // Plain ASCII fallback for old clients, plus RFC 5987 UTF-8 name so the saved
  // file keeps its real name (spaces, dashes and any non-ASCII characters).
  const ascii = filename.replace(/[^\x20-\x7e]/g, "_").replace(/["\\]/g, "_");
  const encoded = encodeURIComponent(filename).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
  return `${kind}; filename="${ascii}"; filename*=UTF-8''${encoded}`;
}

function unavailable(status = 503) {
  return new NextResponse(UNAVAILABLE_MESSAGE, {
    status,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "Retry-After": "300",
    },
  });
}

/** Parses a single `bytes=start-end` range. Returns null for anything else (serve the full file). */
function parseRange(header: string | null, size: number): { start: number; end: number } | "invalid" | null {
  if (!header) return null;
  const match = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!match) return null;
  const [, rawStart, rawEnd] = match;
  if (rawStart === "" && rawEnd === "") return "invalid";
  let start: number;
  let end: number;
  if (rawStart === "") {
    // Suffix range: last N bytes.
    const suffix = Number(rawEnd);
    if (!Number.isFinite(suffix) || suffix <= 0) return "invalid";
    start = Math.max(0, size - suffix);
    end = size - 1;
  } else {
    start = Number(rawStart);
    end = rawEnd === "" ? size - 1 : Number(rawEnd);
  }
  if (!Number.isFinite(start) || !Number.isFinite(end) || start > end || start >= size) return "invalid";
  return { start, end: Math.min(end, size - 1) };
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ fileId: string }> }) {
  const { fileId } = await params;
  const located = getFileById(fileId);
  if (!located) {
    return new NextResponse(NOT_FOUND_MESSAGE, {
      status: 404,
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
    });
  }
  const { file } = located;
  const inline = request.nextUrl.searchParams.get("inline") === "1";
  const etag = `"${file.sha256}"`;

  if (request.headers.get("if-none-match") === etag) {
    return new NextResponse(null, {
      status: 304,
      headers: {
        ETag: etag,
        "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
      },
    });
  }

  let upstreamUrl: string;
  try {
    upstreamUrl = notesObjectUrl(file.storagePath);
  } catch {
    return unavailable();
  }

  // Read the whole object from the file host before replying. This decouples the
  // upstream fetch from how slowly the reader's phone downloads: a slow client can
  // never cause a half-sent PDF, and the bytes are passed through untouched.
  let upstream: Response;
  try {
    upstream = await fetch(upstreamUrl, {
      cache: "no-store",
      signal: AbortSignal.timeout(60_000),
    });
  } catch (error) {
    console.error("notes download upstream request failed", { fileId, error: String(error) });
    return unavailable();
  }

  if (!upstream.ok) {
    // Includes 402/403 when the file host restricts downloads (for example after
    // a monthly bandwidth limit is reached). The reader gets a clear message,
    // never a broken or partial PDF.
    console.error("notes download upstream returned an error", { fileId, status: upstream.status });
    return unavailable(503);
  }

  let body: ArrayBuffer;
  try {
    body = await upstream.arrayBuffer();
  } catch (error) {
    console.error("notes download upstream body failed", { fileId, error: String(error) });
    return unavailable();
  }

  const size = body.byteLength;
  const headers = new Headers();
  headers.set("Content-Type", "application/pdf");
  headers.set("Content-Disposition", contentDisposition(inline ? "inline" : "attachment", file.filename));
  headers.set("Accept-Ranges", "bytes");
  headers.set("ETag", etag);
  headers.set("Cache-Control", "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800");
  // Same-origin framing is allowed only for the inline preview; downloads cannot be framed.
  headers.set("X-Frame-Options", inline ? "SAMEORIGIN" : "DENY");
  headers.set("X-Content-Type-Options", "nosniff");

  const range = parseRange(request.headers.get("range"), size);
  if (range === "invalid") {
    headers.set("Content-Range", `bytes */${size}`);
    return new NextResponse(null, { status: 416, headers });
  }
  if (range) {
    const chunk = body.slice(range.start, range.end + 1);
    headers.set("Content-Range", `bytes ${range.start}-${range.end}/${size}`);
    headers.set("Content-Length", String(chunk.byteLength));
    return new NextResponse(chunk, { status: 206, headers });
  }

  headers.set("Content-Length", String(size));
  return new NextResponse(body, { status: 200, headers });
}
