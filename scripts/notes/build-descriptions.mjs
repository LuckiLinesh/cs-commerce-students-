// Derive one short description sentence for every chapter from its own Notes PDF.
// It reads page 2 of the real file: the first big-font section heading and the first
// sentence of the paragraph under it. Nothing is invented; if a chapter cannot be
// extracted cleanly the script records it as missing and exits non-zero so it is
// reviewed instead of guessed.
//
// Run: node scripts/notes/build-descriptions.mjs

import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { MANIFEST_PATH, DATA_DIR, NOTES_SOURCE } from "./lib.mjs";

const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
const STANDARD_FONTS = path.resolve("node_modules/pdfjs-dist/standard_fonts").replace(/\\/g, "/") + "/";

const manifest = JSON.parse(await readFile(MANIFEST_PATH, "utf8"));
const chapters = [];
for (const [cls, data] of Object.entries(manifest.classes)) {
  for (const subject of data.subjects) {
    for (const chapter of subject.chapters) {
      chapters.push({ cls, subject, chapter });
    }
  }
}

function cleanLine(s) {
  return String(s).replace(/\s+/g, " ").trim();
}

async function describeChapter({ chapter }) {
  const notes = chapter.files.find((f) => f.type === "Notes");
  if (!notes) return { ok: false, reason: "no Notes file" };
  const abs = path.join(NOTES_SOURCE, notes.sourcePath);
  const buffer = await readFile(abs);
  const task = pdfjs.getDocument({
    data: new Uint8Array(buffer),
    useWorkerFetch: false,
    isEvalSupported: false,
    disableFontFace: true,
    standardFontDataUrl: STANDARD_FONTS,
  });
  try {
    const doc = await task.promise;
    const page = await doc.getPage(2);
    const content = await page.getTextContent();
    // Rebuild visual lines: items that share a baseline (rounded y) and are not EOL-separated.
    const lines = [];
    let current = null;
    for (const item of content.items) {
      if (typeof item.str !== "string") continue;
      const text = item.str;
      const y = Math.round(item.transform[5]);
      const h = Math.round((item.height || 0) * 10) / 10;
      if (!current || Math.abs(current.y - y) > 2 || (current.eol && text.trim())) {
        if (current && cleanLine(current.text)) lines.push(current);
        current = { y, text: "", maxH: 0, eol: false };
      }
      current.text += text;
      current.maxH = Math.max(current.maxH, h);
      if (item.hasEOL) current.eol = true;
    }
    if (current && cleanLine(current.text)) lines.push(current);

    // Drop running header/footer tokens (page number etc.).
    const cleaned = lines
      .map((l) => ({ ...l, text: cleanLine(l.text) }))
      .filter((l) => l.text && !/^(?:notes|\d{1,3})$/i.test(l.text));

    const maxH = Math.max(...cleaned.slice(0, 12).map((l) => l.maxH));
    // A heading may wrap onto two or three lines, all set in the large font.
    let i = 0;
    const headingParts = [];
    while (i < cleaned.length && cleaned[i].maxH >= 18 && cleaned[i].maxH >= maxH - 3) {
      headingParts.push(cleaned[i].text);
      i++;
    }
    if (!headingParts.length) return { ok: false, reason: "no heading found on page 2" };
    const heading = headingParts.join(" ").replace(/^\d+\s+/, "").replace(/\s+\d+$/, "").trim();
    const body = [];
    for (; i < cleaned.length; i++) {
      if (cleaned[i].maxH >= 18) break; // next section heading
      body.push(cleaned[i].text);
    }
    const paragraph = body
      .join(" ")
      .replace(/[\u2700-\u27bf\uFE0F]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    if (!paragraph) return { ok: false, reason: "no body paragraph under the first heading" };

    // Split into sentences. Initials (A. R. Barton, J.B. Priestley) and common
    // abbreviations must not end a sentence.
    const protectedText = paragraph
      .replace(/\b(O|Mr|Mrs|Ms|Dr|St|Jr|Sr|Prof|No|vs|etc)\./g, "$1\u0001")
      .replace(/(?<=\b[A-Z])\./g, "\u0001");
    const sentences = (protectedText.match(/[^.!?]+[.!?]+(?=\s|$)/g) || [protectedText])
      .map((s) => s.replace(/\u0001/g, ".").trim())
      .filter(Boolean);

    // Prefer a sentence that says what the chapter does. If that sentence is very
    // short, keep the sentence after it so the description still says something.
    const saysThisChapter = (s) => /^this (chapter|one|story)\b/i.test(s);
    const thisIdx = sentences.findIndex((s) => saysThisChapter(s) && s.length >= 35);
    let chosen;
    if (thisIdx >= 0) {
      chosen = sentences[thisIdx];
      if (chosen.length < 70 && sentences[thisIdx + 1]) chosen += " " + sentences[thisIdx + 1];
    } else if (sentences[0] && sentences[0].length >= 70) {
      chosen = sentences[0];
    } else if (sentences[0] && sentences[1]) {
      chosen = sentences[0] + " " + sentences[1];
    } else {
      chosen = sentences[0] || paragraph;
    }
    let cleanSentence = chosen.replace(/\s+/g, " ").trim();
    if (cleanSentence.length > 230) {
      let cut = cleanSentence.slice(0, 230);
      const lastSpace = cut.lastIndexOf(" ");
      if (lastSpace > 150) cut = cut.slice(0, lastSpace);
      cleanSentence = cut.replace(/[\s,;:]+$/, "") + "…";
    }
    const genericHeading =
      /^(?:what this chapter is about|the chapter at a glance|chapter at a glance|the story at a glance|what kind of chapter this is|overview)$/i.test(heading);
    let desc = genericHeading ? cleanSentence : `${heading}${/[?!.…]$/.test(heading) ? " " : ": "}${cleanSentence}`;
    if (!/[.!?…]$/.test(desc)) desc += ".";
    return { ok: true, text: desc, heading, sentence: cleanSentence, pages: doc.numPages };
  } catch (error) {
    return { ok: false, reason: String(error?.message || error) };
  } finally {
    await task.destroy();
  }
}

const out = {};
const failures = [];
let cursor = 0;
async function worker() {
  for (;;) {
    const i = cursor++;
    if (i >= chapters.length) return;
    const entry = chapters[i];
    const key = `${entry.cls}/${entry.subject.slug}/${entry.chapter.slug}`;
    const result = await describeChapter(entry);
    if (result.ok) out[key] = { text: result.text, heading: result.heading, sentence: result.sentence };
    else failures.push({ key, chapter: entry.chapter.name, reason: result.reason });
  }
}
await Promise.all(Array.from({ length: 4 }, worker));

await mkdir(DATA_DIR, { recursive: true });
await writeFile(path.join(DATA_DIR, "notes-descriptions.json"), JSON.stringify(out, null, 2) + "\n", "utf8");

for (const [key, v] of Object.entries(out)) console.log(`${key} :: ${v.text}`);
console.log(`\nDescriptions: ${Object.keys(out).length}/${chapters.length}. Failed: ${failures.length}.`);
for (const f of failures) console.log(`  FAILED ${f.key} (${f.chapter}): ${f.reason}`);
if (failures.length) process.exitCode = 1;
