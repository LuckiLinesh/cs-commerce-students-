// Readability, contrast, 200% zoom and tap-target measurements on the DEPLOYED site.
// Run: node scripts/notes/measure-readability.mjs
// Output: data/notes-readability.json, data/notes-readability.md

import { writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium, devices } from "@playwright/test";
import { DATA_DIR } from "./lib.mjs";

const SITE = (process.env.NOTES_SITE_URL || "https://cs-commerce-students.vercel.app").replace(/\/+$/, "");

const PAGES = [
  { key: "home", label: "Home", path: "/" },
  { key: "class", label: "Class page", path: "/classes/11" },
  { key: "subject", label: "Subject page", path: "/classes/11/subjects/accountancy" },
  { key: "subject-ip12", label: "Subject page (IP Class 12)", path: "/classes/12/subjects/informatics-practices" },
  { key: "chapter", label: "Chapter page", path: "/classes/11/subjects/accountancy/chapters/bank-reconciliation-statement" },
  { key: "pyqs", label: "PYQs", path: "/classes/12/papers" },
  { key: "search", label: "Search", path: "/search" },
];

const MEASURE = () => {
  const rgb = (s) => {
    const m = /rgba?\(([^)]+)\)/.exec(s || "");
    if (!m) return null;
    const p = m[1].split(/[,\s/]+/).map(Number);
    return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
  };
  const blend = (fg, bg) => ({ r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a), a: 1 });
  const lum = (c) => {
    const f = (v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
  };
  const ratio = (a, b) => {
    const l1 = lum(a);
    const l2 = lum(b);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  };
  const effectiveBg = (el) => {
    let cur = el;
    let stack = [];
    while (cur && cur.nodeType === 1) {
      const cs = getComputedStyle(cur);
      const c = rgb(cs.backgroundColor);
      if (c && c.a > 0) {
        stack.push(c);
        if (c.a >= 1) break;
      }
      cur = cur.parentElement;
    }
    let bg = { r: 255, g: 255, b: 255, a: 1 };
    for (const c of stack.reverse()) bg = blend(c, bg);
    return bg;
  };
  const visible = (el) => {
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) === 0) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const ownText = (el) =>
    [...el.childNodes]
      .filter((n) => n.nodeType === 3)
      .map((n) => n.textContent.trim())
      .join(" ")
      .trim();

  const body = getComputedStyle(document.body);
  const elements = [document.body, ...document.querySelectorAll("main *, header *, footer *")];
  let minFont = 999;
  let minFontInfo = null;
  const contrastRows = [];
  const below = [];
  const sizeHistogram = {};
  for (const el of elements) {
    if (!(el instanceof HTMLElement)) continue;
    if (!visible(el)) continue;
    const cs = getComputedStyle(el);
    const fs = parseFloat(cs.fontSize);
    const hasText = ownText(el).length > 0;
    if (hasText) {
      if (fs < minFont) {
        minFont = fs;
        minFontInfo = { text: ownText(el).slice(0, 50), tag: el.tagName.toLowerCase(), cls: String(el.className).slice(0, 60), fontSize: fs };
      }
      const key = String(Math.round(fs * 10) / 10);
      sizeHistogram[key] = (sizeHistogram[key] || 0) + 1;
      const fgRaw = rgb(cs.color);
      const bg = effectiveBg(el);
      const opacity = Number(cs.opacity);
      const fg = blend({ ...fgRaw, a: fgRaw.a * (Number.isFinite(opacity) ? opacity : 1) }, bg);
      const cr = ratio(fg, bg);
      const bold = Number(cs.fontWeight) >= 700;
      const large = fs >= 24 || (bold && fs >= 18.66);
      const need = large ? 3 : 4.5;
      const row = { text: ownText(el).slice(0, 40), tag: el.tagName.toLowerCase(), fontSize: fs, fontWeight: cs.fontWeight, color: cs.color, bg: `rgb(${Math.round(bg.r)}, ${Math.round(bg.g)}, ${Math.round(bg.b)})`, ratio: Math.round(cr * 100) / 100, need, pass: cr >= need };
      contrastRows.push(row);
      if (!row.pass) below.push(row);
    }
  }
  const pick = (sel) => {
    const el = document.querySelector(sel);
    if (!el) return null;
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return { sel, text: (el.textContent || "").trim().slice(0, 60), fontSize: parseFloat(cs.fontSize), lineHeight: cs.lineHeight, lineHeightRatio: cs.lineHeight === "normal" ? null : Math.round((parseFloat(cs.lineHeight) / parseFloat(cs.fontSize)) * 100) / 100, color: cs.color, bg: getComputedStyle(el).backgroundColor, height: Math.round(r.height), width: Math.round(r.width) };
  };
  const p = document.querySelector("main p") || document.querySelector("main p") || document.querySelector("footer p");
  let paragraph = null;
  if (p) {
    const cs = getComputedStyle(p);
    const c = document.createElement("canvas").getContext("2d");
    c.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const avg = c.measureText("The quick brown fox jumps over the lazy dog. ").width / 45;
    paragraph = { text: (p.textContent || "").trim().slice(0, 70), fontSize: parseFloat(cs.fontSize), lineHeightRatio: Math.round((parseFloat(cs.lineHeight) / parseFloat(cs.fontSize)) * 100) / 100, width: Math.round(p.getBoundingClientRect().width), approxCharsPerLine: Math.round(p.getBoundingClientRect().width / avg) };
  }
  const chapterH1 = pick("main h1");
  const fileName = pick("main a.file-name");
  const downloadBtn = pick("main a.btn-download");
  const chapterRow = pick("main a.chapter-row");
  const fileRow = pick("main li.list-row > div.file-row");
  const card = pick("main a.card");
  const minContrast = contrastRows.reduce((m, r) => (r.ratio < m ? r.ratio : m), 99);
  return {
    body: { fontSize: parseFloat(body.fontSize), lineHeightRatio: Math.round((parseFloat(body.lineHeight) / parseFloat(body.fontSize)) * 100) / 100, lineHeight: body.lineHeight },
    minFont,
    minFontInfo,
    minContrast,
    contrastChecked: contrastRows.length,
    contrastBelow: below,
    sizeHistogram,
    paragraph,
    chapterH1,
    fileName,
    downloadBtn,
    chapterRow,
    fileRow,
    card,
  };
};

const ZOOM_CHECK = () => {
  const vw = window.innerWidth;
  const doc = document.documentElement;
  const overflow = doc.scrollWidth - vw;
  const clipped = [];
  const all = [...document.querySelectorAll("main *, header *, footer *")];
  for (const el of all) {
    if (!(el instanceof HTMLElement)) continue;
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden") continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    if (r.right > vw + 1 || r.left < -1) {
      clipped.push({ tag: el.tagName.toLowerCase(), cls: String(el.className).slice(0, 50), left: Math.round(r.left), right: Math.round(r.right), text: (el.textContent || "").trim().slice(0, 30) });
      if (clipped.length > 8) break;
    }
  }
  const header = document.querySelector("header");
  const main = document.querySelector("main");
  return { viewport: vw, overflowPx: overflow, clipped, headerHeight: header ? Math.round(header.getBoundingClientRect().height) : null, mainWidth: main ? Math.round(main.getBoundingClientRect().width) : null, scrollHeight: doc.scrollHeight };
};

const browser = await chromium.launch();
const results = [];
for (const vp of [{ name: "phone-360", opts: { ...devices["Pixel 7"], viewport: { width: 360, height: 800 } } }, { name: "desktop-1440", opts: { viewport: { width: 1440, height: 900 } } }]) {
  const ctx = await browser.newContext(vp.opts);
  const page = await ctx.newPage();
  for (const pg of PAGES) {
    await page.goto(SITE + pg.path, { waitUntil: "networkidle", timeout: 90_000 });
    const m = await page.evaluate(MEASURE);
    results.push({ viewport: vp.name, ...pg, ...m });
    console.log(vp.name, pg.key, "body", m.body.fontSize, "minFont", m.minFont, "minContrast", m.minContrast, "below", m.contrastBelow.length);
  }
  await ctx.close();
}

// Search with a query (results state) on phone + desktop.
for (const vp of [{ name: "phone-360", opts: { ...devices["Pixel 7"], viewport: { width: 360, height: 800 } } }, { name: "desktop-1440", opts: { viewport: { width: 1440, height: 900 } } }]) {
  const ctx = await browser.newContext(vp.opts);
  const page = await ctx.newPage();
  await page.goto(SITE + "/search", { waitUntil: "networkidle", timeout: 90_000 });
  await page.getByLabel("Search chapters, subjects and files").fill("bank reconciliation");
  await page.waitForTimeout(800);
  const m = await page.evaluate(MEASURE);
  results.push({ viewport: vp.name, key: "search-results", label: "Search results", path: "/search?q=bank reconciliation", ...m });
  await ctx.close();
}

// 200% zoom: desktop viewport 1440 wide with CSS zoom 2 (layout width becomes 720 CSS px).
const zoomResults = [];
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  for (const pg of PAGES) {
    await page.goto(SITE + pg.path, { waitUntil: "networkidle", timeout: 90_000 });
    await page.evaluate(() => {
      document.documentElement.style.zoom = "2";
    });
    await page.waitForTimeout(300);
    const z = await page.evaluate(ZOOM_CHECK);
    zoomResults.push({ ...pg, ...z });
    console.log("zoom200", pg.key, "overflow", z.overflowPx, "clipped", z.clipped.length);
  }
  await ctx.close();
}
await browser.close();

const now = new Date().toUTCString();
const md = [
  "# Readability, contrast and 200% zoom on the deployed site",
  "",
  `Generated ${now} against ${SITE}. Real computed styles via Chromium.`,
  "",
  "## Sizes per page (phone 360 px and desktop 1440 px)",
  "",
  "| Page | Viewport | Body px / line-height | Body paragraph px / line-height | Smallest visible text px | Chapter h1 (or page h1) px | File name px | Download button px / height | Chapter row px / height | Approx chars per line (first paragraph) | Min contrast |",
  "| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |",
  ...results.map((r) => `| ${r.label} | ${r.viewport} | ${r.body.fontSize} / ${r.body.lineHeightRatio} | ${r.paragraph ? `${r.paragraph.fontSize} / ${r.paragraph.lineHeightRatio}` : "-"} | ${r.minFont}${r.minFontInfo ? ` (${r.minFontInfo.tag}: "${r.minFontInfo.text.replace(/\|/g, "/").slice(0, 28)}")` : ""} | ${r.chapterH1 ? r.chapterH1.fontSize : "-"} | ${r.fileName ? r.fileName.fontSize : "-"} | ${r.downloadBtn ? `${r.downloadBtn.fontSize} / ${r.downloadBtn.height}` : "-"} | ${r.chapterRow ? `${r.chapterRow.fontSize} / ${r.chapterRow.height}` : "-"} | ${r.paragraph ? r.paragraph.approxCharsPerLine : "-"} | ${r.minContrast}:1 |`),
  "",
  "## Contrast",
  "",
  `Text elements measured: ${results.reduce((n, r) => n + r.contrastChecked, 0)} across ${results.length} page/viewport runs. Below the WCAG AA threshold (4.5:1 normal, 3:1 large): **${results.reduce((n, r) => n + r.contrastBelow.length, 0)}**.`,
  "",
  ...results.flatMap((r) => r.contrastBelow.map((b) => `- ${r.label} (${r.viewport}): "${b.text}" ${b.fontSize}px ratio ${b.ratio}:1 (needs ${b.need})`)),
  "",
  "## 200% zoom (1440 px desktop viewport, page zoom 2, effective layout width 720 px)",
  "",
  "| Page | Horizontal overflow px | Elements outside viewport | Header height | Main width |",
  "| --- | --- | --- | --- | --- |",
  ...zoomResults.map((z) => `| ${z.label} (${z.path}) | ${z.overflowPx} | ${z.clipped.length}${z.clipped.length ? `: ${z.clipped.map((c) => `${c.tag}.${c.cls}`).join(", ")}` : ""} | ${z.headerHeight} | ${z.mainWidth} |`),
  "",
].join("\n");

const belowCount = results.reduce((n, r) => n + r.contrastBelow.length, 0);
const allOk = results.every((r) => r.minFont >= 15 && r.body.fontSize >= 18) && belowCount === 0 && zoomResults.every((z) => z.overflowPx <= 0 && z.clipped.length === 0);
await writeFile(path.join(DATA_DIR, "notes-readability.json"), JSON.stringify({ site: SITE, generatedAt: now, results, zoomResults, allOk }, null, 2) + "\n", "utf8");
await writeFile(path.join(DATA_DIR, "notes-readability.md"), md, "utf8");
console.log(`\n${allOk ? "PASS" : "CHECK"}: min font ok, contrast below ${belowCount}, zoom overflow ${Math.max(...zoomResults.map((z) => z.overflowPx))}`);
