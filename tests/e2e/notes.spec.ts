import { test, expect } from "@playwright/test";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import manifestJson from "../../data/notes-manifest.json";
import descriptionsJson from "../../data/notes-descriptions.json";
import { expectNoHorizontalOverflow } from "./helpers";

interface MFile {
  id: string;
  type: string;
  variant?: string | null;
  filename: string;
  bytes: number;
  pages: number;
  sha256: string;
  storagePath: string;
}
interface MChapter {
  slug: string;
  name: string;
  order: number;
  files: MFile[];
  missing: string[];
  expectedTypes: string[];
}
interface MSubject {
  slug: string;
  name: string;
  chapters: MChapter[];
  sections?: Array<{ name: string; chapters: MChapter[] }>;
  chapterCount: number;
  fileCount: number;
}
interface MManifest {
  classes: Record<string, { subjects: MSubject[] }>;
  papers: {
    subjects: Array<{ slug: string; name: string; years: Array<{ year: string; files: MFile[] }> }>;
  };
}

const manifest = manifestJson as unknown as MManifest;

function subject(cls: string, slug: string) {
  return manifest.classes[cls].subjects.find((s) => s.slug === slug)!;
}

const sha256 = (buf: Uint8Array) => createHash("sha256").update(buf).digest("hex");
const norm = (s: string) => s.replace(/\s+/g, " ").trim();

const BRS = subject("11", "accountancy").chapters.find((c) => c.slug === "bank-reconciliation-statement")!;
const BRS_PATH = "/classes/11/subjects/accountancy/chapters/bank-reconciliation-statement";
const NOTES_FILE = BRS.files.find((f) => f.type === "Notes")!;

test.describe("Notes download API", () => {
  test("serves the exact bytes, real filename and cache headers; inline preview is same-origin frameable", async ({ request, isMobile }) => {
    test.skip(isMobile, "one network pass is enough for the API contract");

    const full = await request.get(`/api/notes/${NOTES_FILE.id}`);
    expect(full.status()).toBe(200);
    expect(full.headers()["content-type"]).toBe("application/pdf");
    expect(full.headers()["x-content-type-options"]).toBe("nosniff");
    expect(full.headers()["x-frame-options"]).toBe("DENY");
    expect(full.headers()["content-security-policy"] || "").toContain("frame-ancestors 'none'");
    expect(full.headers()["etag"]).toBe(`"${NOTES_FILE.sha256}"`);
    expect(full.headers()["cache-control"]).toContain("s-maxage=86400");
    const disposition = full.headers()["content-disposition"];
    expect(disposition).toContain("attachment");
    expect(disposition).toContain(`filename="${NOTES_FILE.filename}"`);
    expect(disposition).toContain("filename*=UTF-8''");
    expect(disposition).toContain(encodeURIComponent(NOTES_FILE.filename));
    const body = await full.body();
    expect(body.byteLength).toBe(NOTES_FILE.bytes);
    expect(sha256(body)).toBe(NOTES_FILE.sha256);
    expect(body.subarray(0, 5).toString("latin1")).toBe("%PDF-");

    // Conditional request revalidates without touching the file host.
    const cached = await request.get(`/api/notes/${NOTES_FILE.id}`, { headers: { "If-None-Match": `"${NOTES_FILE.sha256}"` } });
    expect(cached.status()).toBe(304);
    expect(cached.headers()["etag"]).toBe(`"${NOTES_FILE.sha256}"`);

    // Single byte range is supported without changing the bytes.
    const range = await request.get(`/api/notes/${NOTES_FILE.id}`, { headers: { Range: "bytes=0-99" } });
    expect(range.status()).toBe(206);
    expect(range.headers()["content-range"]).toBe(`bytes 0-99/${NOTES_FILE.bytes}`);
    expect((await range.body()).byteLength).toBe(100);

    // Preview (new-tab PDF viewer) is inline and may be framed only by this site.
    const inline = await request.get(`/api/notes/${NOTES_FILE.id}?inline=1`);
    expect(inline.status()).toBe(200);
    expect(inline.headers()["content-type"]).toBe("application/pdf");
    expect(inline.headers()["content-disposition"]).toContain("inline;");
    expect(inline.headers()["content-disposition"]).toContain(NOTES_FILE.filename);
    expect(inline.headers()["x-frame-options"]).toBe("SAMEORIGIN");
    expect(inline.headers()["content-security-policy"] || "").toContain("frame-ancestors 'self'");
    expect(sha256(await inline.body())).toBe(NOTES_FILE.sha256);

    // Unknown id: real 404 with no PDF body.
    const missing = await request.get("/api/notes/not-a-real-file-id");
    expect(missing.status()).toBe(404);
    expect(missing.headers()["content-type"]).toContain("text/plain");
  });
});

test.describe("Chapter pages", () => {
  test("list name and Download only, open the PDF in a new tab, and request no PDFs on load", async ({ page, request }) => {
    const seen: string[] = [];
    page.on("request", (r) => seen.push(r.url()));
    await page.goto(BRS_PATH);
    await page.waitForLoadState("networkidle");

    // No PDF fetch (neither via the API route nor from the storage host) before a reader asks.
    const pdfRequests = seen.filter((u) => u.includes("/api/notes/") || /\.pdf(\?|$)/i.test(u));
    expect(pdfRequests, `unexpected file fetches on load: ${pdfRequests.join(", ")}`).toEqual([]);
    expect(await page.locator("iframe").count()).toBe(0);

    // HTML document itself is well under 300 KB.
    const html = await (await request.get(BRS_PATH)).text();
    expect(Buffer.byteLength(html), "chapter HTML size in bytes").toBeLessThan(300 * 1024);

    // Title only: the description stays in metadata and is not printed under the title.
    // No chips, tabs or count row.
    await expect(page.getByRole("heading", { level: 1, name: BRS.name })).toBeVisible();
    const headerText = norm(await page.locator("main header").innerText());
    expect(headerText).toBe(BRS.name);
    const description = (descriptionsJson as Record<string, { text: string }>)[`11/accountancy/${BRS.slug}`].text;
    expect(description.length).toBeGreaterThan(20);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", description);
    await expect(page.locator("main header p")).toHaveCount(0);
    await expect(page.locator("main p")).toHaveCount(0);
    await expect(page.locator("main")).not.toContainText(description);
    await expect(page.locator("main header .eyebrow")).toHaveCount(0);
    await expect(page.getByRole("tab")).toHaveCount(0);
    await expect(page.getByText(/files in this chapter|\d+ files\b/i)).toHaveCount(0);
    await expect(page.getByText(/not complete yet|Still missing/i)).toHaveCount(0);

    // Every file is one row: file name (opens in a new tab) + Download at the right end.
    const rows = page.locator("main li.list-row");
    await expect(rows).toHaveCount(BRS.files.length);
    for (let i = 0; i < BRS.files.length; i += 1) {
      const f = BRS.files[i];
      const row = rows.nth(i);
      const nameLink = row.locator("a.file-name");
      await expect(nameLink).toHaveText(f.filename);
      await expect(nameLink).toHaveAttribute("href", `/api/notes/${f.id}?inline=1`);
      await expect(nameLink).toHaveAttribute("target", "_blank");
      await expect(nameLink).toHaveAttribute("rel", /noopener/);
      // BRS file names already say what the file is, so no extra type label is shown.
      await expect(row.locator("div.min-w-0 > span")).toHaveCount(0);
      const download = row.getByRole("link", { name: `Download ${f.filename}`, exact: true });
      await expect(download).toHaveText("Download");
      await expect(download).toHaveAttribute("href", `/api/notes/${f.id}`);
      await expect(download).toHaveAttribute("download", /.*/);
    }
  });

  test("keyboard-only download via Enter saves the real filename and exact bytes", async ({ page, isMobile }) => {
    test.skip(isMobile, "keyboard Enter download is verified on the desktop project");
    await page.goto(BRS_PATH);
    const link = page.getByRole("link", { name: `Download ${NOTES_FILE.filename}`, exact: true });
    await link.focus();
    await expect(link).toBeFocused();
    const [download] = await Promise.all([page.waitForEvent("download"), page.keyboard.press("Enter")]);
    expect(download.suggestedFilename()).toBe(NOTES_FILE.filename);
    const saved = await download.path();
    const bytes = await readFile(saved!);
    expect(bytes.byteLength).toBe(NOTES_FILE.bytes);
    expect(sha256(bytes)).toBe(NOTES_FILE.sha256);
  });
});

test.describe("Subject pages", () => {
  test("Class 11 Economics lists both books in order with full-row chapter links", async ({ page }) => {
    const eco = subject("11", "economics");
    await page.goto("/classes/11/subjects/economics");
    await expect(page.getByRole("heading", { level: 1, name: "Economics" })).toBeVisible();
    await expect(page.locator("main p")).toHaveCount(0);

    const sections = page.locator("main section");
    await expect(sections).toHaveCount(2);
    const stats = eco.sections![0];
    const micro = eco.sections![1];
    await expect(sections.nth(0).getByRole("heading", { level: 2 })).toHaveText(stats.name);
    await expect(sections.nth(1).getByRole("heading", { level: 2 })).toHaveText(micro.name);

    await expect(sections.nth(0).locator("a.chapter-row")).toHaveCount(8);
    await expect(sections.nth(1).locator("a.chapter-row")).toHaveCount(5);
    const statsNames = await sections.nth(0).locator("a.chapter-row span.min-w-0").allTextContents();
    expect(statsNames.map(norm)).toEqual(stats.chapters.map((c) => c.name));
    const microNames = await sections.nth(1).locator("a.chapter-row span.min-w-0").allTextContents();
    expect(microNames.map(norm)).toEqual(micro.chapters.map((c) => c.name));

    // No index card or index link: every link in main is a chapter row or a breadcrumb link.
    await expect(page.locator("main p")).toHaveCount(0);
    await expect(page.locator("main a.chapter-row")).toHaveCount(eco.chapterCount);
    const crumbLinks = page.locator("main a:not(.chapter-row)");
    expect(await crumbLinks.count()).toBeGreaterThanOrEqual(1);
    for (const link of await crumbLinks.all()) await expect(link).toHaveAttribute("data-crumb", "");
    await expect(page.locator("main")).not.toContainText(/so far|\d+ files\b|all chapters/i);

    // Row is a single tappable target at least 56px tall with an 18-20px label; focus ring is visible.
    const first = sections.nth(0).locator("a.chapter-row").first();
    const box = await first.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.height).toBeGreaterThanOrEqual(56);
    const info = await first.locator("span.min-w-0").evaluate((el) => {
      const cs = getComputedStyle(el);
      return { fontSize: parseFloat(cs.fontSize) };
    });
    expect(info.fontSize).toBeGreaterThanOrEqual(18);
    expect(info.fontSize).toBeLessThanOrEqual(20.5);

    let focused = false;
    for (let i = 0; i < 30; i += 1) {
      await page.keyboard.press("Tab");
      const active = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null;
        if (!el || !el.matches("a.chapter-row")) return null;
        const cs = getComputedStyle(el);
        return { outlineStyle: cs.outlineStyle, outlineWidth: parseFloat(cs.outlineWidth) };
      });
      if (active) {
        focused = true;
        expect(active.outlineStyle).not.toBe("none");
        expect(active.outlineWidth).toBeGreaterThanOrEqual(2);
        break;
      }
    }
    expect(focused, "a chapter row must be reachable with Tab").toBe(true);
  });

  test("Class 12 Economics opens as two book libraries and the old address redirects permanently", async ({ page, request }) => {
    const im = subject("12", "introductory-macroeconomics");
    await page.goto("/classes/12/subjects/introductory-macroeconomics");
    await expect(page.getByRole("heading", { level: 1, name: "Introductory Macroeconomics" })).toBeVisible();
    await expect(page.locator("main h2")).toHaveCount(0);
    await expect(page.locator("main a.chapter-row")).toHaveCount(6);
    expect((await page.locator("main a.chapter-row span.min-w-0").allTextContents()).map(norm)).toEqual(im.chapters.map((c) => c.name));

    const ied = subject("12", "indian-economic-development");
    await page.goto("/classes/12/subjects/indian-economic-development");
    await expect(page.getByRole("heading", { level: 1, name: "Indian Economic Development" })).toBeVisible();
    await expect(page.locator("main a.chapter-row")).toHaveCount(9);
    expect((await page.locator("main a.chapter-row span.min-w-0").allTextContents()).map(norm)).toEqual(ied.chapters.map((c) => c.name));

    const old = await request.get("/classes/12/subjects/economics", { maxRedirects: 0 });
    expect(old.status()).toBe(301);
    expect(old.headers()["location"]).toBe("/classes/12");
  });

  test("new subject libraries list every chapter and only a chapter page carries a missing-files note", async ({ page, request }) => {
    const ent11 = subject("11", "entrepreneurship");
    await page.goto("/classes/11/subjects/entrepreneurship");
    const rows = page.locator("main a.chapter-row");
    await expect(rows).toHaveCount(ent11.chapters.length);
    expect(ent11.chapters.length).toBe(7);
    expect((await rows.locator("span.min-w-0").allTextContents()).map(norm)).toEqual(ent11.chapters.map((c) => c.name));
    await expect(page.getByText(/so far|not complete|missing/i)).toHaveCount(0);

    // First chapter page: 7 files, no missing note.
    const ch = ent11.chapters[0];
    await page.goto(`/classes/11/subjects/entrepreneurship/chapters/${ch.slug}`);
    await expect(page.getByRole("heading", { level: 1, name: ch.name })).toBeVisible();
    await expect(page.locator("main li.list-row")).toHaveCount(7);
    await expect(page.getByText(/not complete yet|Still missing/i)).toHaveCount(0);

    // Class 12 Informatics Practices publishes 14 of 15 chapters; the unpublished one is not a page.
    const ip12 = subject("12", "informatics-practices");
    await page.goto("/classes/12/subjects/informatics-practices");
    await expect(page.getByRole("heading", { level: 1, name: "Informatics Practices" })).toBeVisible();
    await expect(page.locator("main a.chapter-row")).toHaveCount(14);
    expect(ip12.chapterCount).toBe(14);
    await expect(page.locator("main a.chapter-row").last().locator("span.min-w-0")).toHaveText(ip12.chapters[13].name);
    expect((await request.get("/classes/12/subjects/informatics-practices/chapters/e-waste-and-health-concerns", { failOnStatusCode: false })).status()).toBe(404);

    // Complete chapters carry no missing note on any published chapter page.
    for (const cls of ["11", "12"]) {
      for (const s of manifest.classes[cls].subjects) {
        for (const c of s.chapters) expect(c.missing, `${cls}/${s.slug}/${c.slug}`).toEqual([]);
      }
    }
  });
});

test.describe("Search", () => {
  test("shows real counts, combines filters, rejects abbreviations and has a plain empty state", async ({ page }) => {
    await page.goto("/search");
    const input = page.getByLabel("Search chapters, subjects and files");
    await expect(input).toBeVisible();

    // Wait for the static index to load (filters appear only once it is ready).
    await expect(page.getByRole("button", { name: "Class 11 (89)", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Class 12 (91)", exact: true })).toBeVisible();
    // Idle state.
    await expect(page.getByRole("heading", { level: 2, name: "Search by name" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Browse Class 11" })).toHaveAttribute("href", "/classes/11");
    await expect(page.getByRole("link", { name: "Browse Class 12" })).toHaveAttribute("href", "/classes/12");
    await expect(page.getByText("Search or choose a filter to see chapter options.")).toBeVisible();

    // No invented abbreviations: "brs" must not match Bank Reconciliation Statement.
    await input.fill("brs");
    await expect(page.getByRole("heading", { level: 2, name: "No results" })).toBeVisible();
    await expect(page.getByText('Nothing matches "brs".')).toBeVisible();
    await expect(page.getByRole("link", { name: "Bank Reconciliation Statement" })).toHaveCount(0);

    // Real chapter name finds it, chapter-first with class/subject context and file downloads.
    await input.fill("bank reconciliation");
    await expect(page.getByRole("heading", { level: 2, name: "Bank Reconciliation Statement" })).toBeVisible();
    const result = page.locator("article", { has: page.getByRole("heading", { name: "Bank Reconciliation Statement" }) });
    await expect(result).toContainText("Class 11 | Accountancy");
    await expect(result.getByRole("link", { name: "Download Bank Reconciliation Statement - Notes.pdf", exact: true })).toBeVisible();
    await expect(page.getByText("1 chapter, 7 files.")).toBeVisible();

    // Real facet counts for this query.
    const class11 = page.getByRole("button", { name: "Class 11 (1)", exact: true });
    const mcqs = page.getByRole("button", { name: "MCQs (1)", exact: true });
    const chapterChip = page.getByRole("button", { name: "Bank Reconciliation Statement (7)", exact: true });
    await expect(page.getByRole("button", { name: "Class 12 (0)", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Accountancy (1)", exact: true }).first()).toBeVisible();
    await expect(chapterChip).toBeVisible();

    // Chips are combinable and toggle aria-pressed.
    await class11.click();
    await expect(class11).toHaveAttribute("aria-pressed", "true");
    await mcqs.click();
    await expect(mcqs).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("link", { name: "Download Bank Reconciliation Statement - MCQs.pdf", exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "Download Bank Reconciliation Statement - Notes.pdf", exact: true })).toHaveCount(0);
    // Counts update to match the selected filters.
    await expect(page.getByRole("button", { name: "Bank Reconciliation Statement (1)", exact: true })).toBeVisible();

    // File-name search works too.
    await page.getByRole("button", { name: "Clear filters" }).click();
    // The search text stays; filters reset to zero.
    await expect(page.getByRole("button", { name: "Class 11 (1)", exact: true })).toHaveAttribute("aria-pressed", "false");
    await expect(page.getByRole("button", { name: "MCQs (1)", exact: true })).toHaveAttribute("aria-pressed", "false");
    await input.fill("");
    await expect(page.getByRole("button", { name: "Class 11 (89)", exact: true })).toHaveAttribute("aria-pressed", "false");
    await input.fill("quick revision");
    await expect(page.getByRole("heading", { level: 2, name: "Bank Reconciliation Statement" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Download Bank Reconciliation Statement - Quick Revision.pdf", exact: true })).toBeVisible();

    // A nonsense query has a plain empty state with no leftover filters copy.
    await input.fill("zzzznotarealchapter");
    await expect(page.getByRole("heading", { level: 2, name: "No results" })).toBeVisible();
    await expect(page.getByText('Nothing matches "zzzznotarealchapter".')).toBeVisible();
  });
});

test.describe("PYQs", () => {
  test("hub is the heading PYQs straight into subject cards, with no index block", async ({ page, request }) => {
    await page.goto("/classes/12/papers");
    await expect(page.getByRole("heading", { level: 1, name: "PYQs" })).toBeVisible();
    await expect(page).toHaveTitle(/^PYQs \|/);
    // Visible name is PYQs in the nav and footer too.
    const primaryNav = page.getByRole("navigation", { name: "Primary" });
    const toggle = page.getByRole("button", { name: "Toggle menu" });
    if (await toggle.isVisible()) await toggle.click();
    const nav = (await primaryNav.isVisible()) ? primaryNav : page.getByRole("navigation", { name: "Mobile" });
    await expect(nav.getByRole("link", { name: "PYQs" })).toHaveAttribute("href", "/classes/12/papers");
    await expect(page.getByRole("navigation", { name: "Library" }).getByRole("link", { name: "PYQs" })).toHaveAttribute("href", "/classes/12/papers");

    const cards = page.locator("main a.card");
    await expect(cards).toHaveCount(manifest.papers.subjects.length);
    for (let i = 0; i < manifest.papers.subjects.length; i += 1) {
      const s = manifest.papers.subjects[i];
      const card = cards.nth(i);
      await expect(card).toHaveAttribute("href", `/classes/12/subjects/${s.slug}/papers`);
      await expect(card.locator("span").first()).toHaveText(s.name);
    }
    await expect(page.locator("main p")).toHaveCount(0);
    await expect(page.locator("main article[data-file-id]")).toHaveCount(0);
    await expect(page.getByText(/Papers index|Previous year papers|Looking for notes|question papers/i).first()).toHaveCount(0);
    expect(await page.locator('main a[href^="/classes/11"]').count()).toBe(0);
    // Class 12 only: no Class 11 papers page.
    expect((await request.get("/classes/11/papers")).status()).toBe(404);
    expect((await request.get("/classes/11/subjects/accountancy/papers")).status()).toBe(404);
  });

  test("paper subject page keeps question papers first, newest year first, no index card", async ({ page }) => {
    const paperSubject = manifest.papers.subjects.find((s) => s.slug === "accountancy")!;
    await page.goto("/classes/12/subjects/accountancy/papers");
    await expect(page.getByRole("heading", { level: 1, name: "Accountancy PYQs" })).toBeVisible();
    await expect(page.getByText(/Papers index|Index/i)).toHaveCount(0);
    await expect(page.locator("main article[data-file-id]")).toHaveCount(0);

    const years = paperSubject.years.map((y) => y.year);
    const sorted = [...years].sort((a, b) => Number(b) - Number(a));
    expect(years).toEqual(sorted);
    const yearHeadings = await page.locator("section[aria-labelledby^='year-'] h2").allTextContents();
    expect(yearHeadings.map(norm)).toEqual(sorted);

    const typeOrder = (type: string) => (type === "Question Paper" ? 0 : type === "Worked Answers" ? 1 : 2);
    for (const year of paperSubject.years) {
      const section = page.locator(`section[aria-labelledby='year-${year.year}']`);
      const expected = year.files.slice().sort((a, b) => typeOrder(a.type) - typeOrder(b.type));
      const rows = section.locator("li.list-row");
      await expect(rows, `year ${year.year}`).toHaveCount(expected.length);
      const names = await section.locator("a.file-name").allTextContents();
      expect(names.map(norm)).toEqual(expected.map((f) => f.filename));
      for (let i = 0; i < expected.length; i += 1) {
        const f = expected[i];
        const row = rows.nth(i);
        const nameLink = row.locator("a.file-name");
        await expect(nameLink).toHaveAttribute("href", `/api/notes/${f.id}?inline=1`);
        await expect(nameLink).toHaveAttribute("target", "_blank");
        const download = row.getByRole("link", { name: `Download ${f.filename}`, exact: true });
        await expect(download).toHaveAttribute("href", `/api/notes/${f.id}`);
        await expect(download).toHaveAttribute("download", /.*/);
        // A plain type label is shown only when the file name does not say what the file is.
        const needsLabel = !f.filename.toLowerCase().includes(f.type.toLowerCase());
        await expect(row.locator("div.min-w-0 > span"), `${year.year} ${f.filename}`).toHaveCount(needsLabel ? 1 : 0);
        if (needsLabel) await expect(row.locator("div.min-w-0 > span")).toHaveText(f.type);
        const rowBox = await row.boundingBox();
        const btnBox = await download.boundingBox();
        expect(rowBox!.height).toBeGreaterThanOrEqual(56);
        expect(btnBox!.height).toBeGreaterThanOrEqual(48);
        expect(btnBox!.x + btnBox!.width).toBeGreaterThan(rowBox!.x + rowBox!.width - 24);
        expect(btnBox!.y).toBeLessThan(rowBox!.y + rowBox!.height);
        expect(btnBox!.y + btnBox!.height).toBeGreaterThan(rowBox!.y);
      }
    }

    // Newest year: Question Paper before Worked Answers.
    const newest = paperSubject.years[0];
    const newestSection = page.locator(`section[aria-labelledby='year-${newest.year}']`);
    const order = await newestSection.locator("a.file-name").allTextContents();
    const qpIndex = order.findIndex((t) => /question paper/i.test(t) && !/answers/i.test(t));
    const ansIndex = order.findIndex((t) => /answers|worked/i.test(t));
    expect(qpIndex).toBe(0);
    expect(ansIndex).toBeGreaterThan(0);
  });
});

test.describe("Home page and chrome", () => {
  test("hero shows only the fixed headline, paragraph and two Browse buttons; two class cards below", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Notes for Class 11 and 12 commerce");

    const hero = page.locator('section[aria-labelledby="home-heading"]');
    const paragraph = norm(
      await hero.locator("p").innerText()
    );
    expect(paragraph).toBe(
      "Accountancy, Business Studies, Economics, English Core, Information Technology, Entrepreneurship and Informatics Practices, chapter by chapter. Each chapter has notes, a quick revision sheet, MCQs, short and long answers and a practice test."
    );
    // Hero contains nothing else: no badge, link row, stats or visual.
    await expect(hero.locator("h1, p, a, button, svg, img, canvas")).toHaveCount(4);
    await expect(hero.getByRole("link")).toHaveCount(2);
    await expect(hero.getByRole("link", { name: "Browse Class 11 notes" })).toHaveAttribute("href", "/classes/11");
    await expect(hero.getByRole("link", { name: "Browse Class 12 notes" })).toHaveAttribute("href", "/classes/12");
    // One blue primary action on the page.
    await expect(page.locator("main .btn-primary")).toHaveCount(1);

    // Two class cards only: class name plus the way to open.
    const classes = page.locator('section[aria-label="Classes"]');
    const cards = classes.locator("a.card");
    await expect(cards).toHaveCount(2);
    await expect(cards.nth(0)).toHaveAttribute("href", "/classes/11");
    await expect(cards.nth(0)).toContainText("Class 11");
    await expect(cards.nth(0)).toContainText("Open");
    await expect(cards.nth(1)).toHaveAttribute("href", "/classes/12");
    await expect(cards.nth(1)).toContainText("Class 12");
    await expect(cards.nth(1)).toContainText("Open");

    // Removed blocks and links are gone from the page body.
    const mainText = norm(await page.locator("main").innerText());
    for (const gone of [
      "Every file is free",
      "Start here",
      "What is in the library",
      "Ready to study",
      "Previous year papers",
      "PYQs",
      "chapters",
      "files",
      "FAQ",
      "coming soon",
      "beautifully",
      "calm",
      "seamless",
      "effortlessly",
      "everything you need",
    ]) {
      expect(mainText.toLowerCase(), `home page must not say ${gone}`).not.toContain(gone.toLowerCase());
    }
    expect(mainText).not.toContain("\u2014");
    expect(mainText).not.toContain("!");
    await expect(page.locator("main .badge")).toHaveCount(0);
    await expect(page.locator("#start-here")).toHaveCount(0);
    await expect(page.locator("main").getByRole("link")).toHaveCount(4);
  });

  test("header has no Ctrl K chip, and the footer keeps only the logo, two link columns and copyright", async ({ page }) => {
    await page.goto("/");
    const primary = page.getByRole("navigation", { name: "Primary" });
    const toggle = page.getByRole("button", { name: "Toggle menu" });
    if (await toggle.isVisible()) await toggle.click();
    const nav = (await primary.isVisible()) ? primary : page.getByRole("navigation", { name: "Mobile" });
    for (const [name, href] of [
      ["Class 11", "/classes/11"],
      ["Class 12", "/classes/12"],
      ["PYQs", "/classes/12/papers"],
      ["Search", "/search"],
      ["Dashboard", "/dashboard"],
    ] as const) {
      await expect(nav.getByRole("link", { name, exact: true })).toHaveAttribute("href", href);
    }
    await expect(page.locator("header").getByText(/Ctrl\s*K/i)).toHaveCount(0);
    await expect(page.locator("header").getByRole("link", { name: /CS Commerce Students/ })).toHaveAttribute("href", "/");

    const footer = page.locator("footer");
    await expect(footer.locator("img")).toHaveCount(0);
    await expect(footer.locator("svg").first()).toBeVisible();
    expect(norm(await footer.innerText())).toMatch(/CS\s+Commerce Students/);
    const library = footer.getByRole("navigation", { name: "Library" });
    await expect(library.getByRole("heading", { name: "Library" })).toBeVisible();
    await expect(library.getByRole("link")).toHaveCount(3);
    await expect(library.getByRole("link", { name: "Class 11" })).toHaveAttribute("href", "/classes/11");
    await expect(library.getByRole("link", { name: "Class 12" })).toHaveAttribute("href", "/classes/12");
    await expect(library.getByRole("link", { name: "PYQs" })).toHaveAttribute("href", "/classes/12/papers");
    const account = footer.getByRole("navigation", { name: "Account" });
    await expect(account.getByRole("heading", { name: "Account" })).toBeVisible();
    await expect(account.getByRole("link", { name: "Sign up" })).toHaveAttribute("href", "/signup");
    await expect(account.getByRole("link", { name: "Log in" })).toHaveAttribute("href", "/login");
    await expect(account.getByRole("link", { name: "Dashboard" })).toHaveAttribute("href", "/dashboard");
    const footerText = norm(await footer.innerText());
    expect(footerText).toContain(`\u00a9 ${new Date().getFullYear()} CS, Commerce Students. Not affiliated with CBSE.`);
    for (const gone of ["Search notes", "Start here", "Previous year papers"]) {
      expect(footerText).not.toContain(gone);
    }
    expect(await footer.getByRole("link").count()).toBe(6);
  });
});

test.describe("Mobile layout (360 / 390 / 414)", () => {
  const pages = [
    "/",
    "/classes/11",
    "/classes/12",
    "/classes/11/subjects/economics",
    "/classes/12/subjects/introductory-macroeconomics",
    "/classes/12/subjects/indian-economic-development",
    "/classes/11/subjects/entrepreneurship",
    "/classes/11/subjects/informatics-practices",
    "/classes/12/subjects/entrepreneurship",
    "/classes/12/subjects/informatics-practices",
    BRS_PATH,
    "/classes/12/papers",
    "/classes/12/subjects/accountancy/papers",
    "/search",
  ];

  test("no sideways scroll at 360, 390 and 414 px; menu works; download sits at the right end of the same row", async ({ page, isMobile }) => {
    test.skip(!isMobile, "mobile layout is verified on the mobile project");
    for (const width of [360, 390, 414]) {
      await page.setViewportSize({ width, height: 800 });
      for (const p of pages) {
        await page.goto(p);
        await page.waitForLoadState("networkidle");
        await expectNoHorizontalOverflow(page);
      }
    }

    // Menu open → links visible → closes again.
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto(BRS_PATH);
    const toggle = page.getByRole("button", { name: "Toggle menu" });
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    const mobileNav = page.getByRole("navigation", { name: "Mobile" });
    await expect(mobileNav).toBeVisible();
    for (const [name, href] of [
      ["Class 11", "/classes/11"],
      ["Class 12", "/classes/12"],
      ["PYQs", "/classes/12/papers"],
      ["Search", "/search"],
      ["Dashboard", "/dashboard"],
    ] as const) {
      await expect(mobileNav.getByRole("link", { name, exact: true })).toHaveAttribute("href", href);
    }
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(page.getByRole("navigation", { name: "Mobile" })).toHaveCount(0);
    await expectNoHorizontalOverflow(page);

    // Download button is >= 48 px tall and sits on the same row as the file name, at the right end.
    const row = page.locator("main li.list-row").first();
    const nameLink = row.locator("a.file-name");
    const download = row.getByRole("link", { name: `Download ${NOTES_FILE.filename}`, exact: true });
    const rowBox = await row.boundingBox();
    const nameBox = await nameLink.boundingBox();
    const btnBox = await download.boundingBox();
    expect(rowBox).not.toBeNull();
    expect(btnBox).not.toBeNull();
    expect(rowBox!.height).toBeGreaterThanOrEqual(56);
    expect(btnBox!.height).toBeGreaterThanOrEqual(48);
    expect(btnBox!.width).toBeGreaterThanOrEqual(48);
    expect(btnBox!.x).toBeGreaterThan(nameBox!.x + nameBox!.width - 1);
    expect(btnBox!.y).toBeLessThan(rowBox!.y + rowBox!.height);
    expect(btnBox!.y + btnBox!.height).toBeGreaterThan(rowBox!.y);
    expect(btnBox!.x + btnBox!.width).toBeGreaterThan(rowBox!.x + rowBox!.width - 24);
    // File name is 18px on a phone.
    const nameSize = await nameLink.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    expect(nameSize).toBeGreaterThanOrEqual(18);
  });
});

test.describe("Round 3: dark theme, download button and breadcrumbs", () => {
  const DARK_PAGES = [
    "/",
    "/classes/11",
    "/classes/11/subjects/accountancy",
    BRS_PATH,
    "/classes/11/subjects/economics",
    "/classes/12/papers",
    "/classes/12/subjects/accountancy/papers",
    "/search",
    "/login",
    "/signup",
    "/forgot-password",
    "/reset-password",
    "/not-a-real-page",
  ];

  test("every page is dark with no light panels and a 4.5:1 body colour", async ({ page }) => {
    for (const path of DARK_PAGES) {
      await page.goto(path, { waitUntil: "domcontentloaded" });
      const info = await page.evaluate(() => {
        const rgb = (s: string) => {
          const m = /rgba?\(([^)]+)\)/.exec(s || "");
          if (!m) return null;
          const p = m[1].split(/[,\s/]+/).map(Number);
          return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
        };
        const lum = (c: { r: number; g: number; b: number }) => {
          const f = (v: number) => {
            const x = v / 255;
            return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
          };
          return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
        };
        const root = getComputedStyle(document.documentElement);
        const body = getComputedStyle(document.body);
        const bodyBg = rgb(body.backgroundColor)!;
        const bodyFg = rgb(body.color)!;
        const lb = lum(bodyBg);
        const lf = lum(bodyFg);
        const contrast = (Math.max(lb, lf) + 0.05) / (Math.min(lb, lf) + 0.05);
        const lightPanels: string[] = [];
        for (const el of document.querySelectorAll("body *")) {
          if (!(el instanceof HTMLElement)) continue;
          const cs = getComputedStyle(el);
          if (cs.display === "none" || cs.visibility === "hidden") continue;
          const r = el.getBoundingClientRect();
          if (r.width * r.height < 900) continue;
          const c = rgb(cs.backgroundColor);
          if (c && c.a > 0.5 && lum(c) > 0.5) {
            lightPanels.push(`${el.tagName.toLowerCase()}.${String(el.className).slice(0, 50)} ${Math.round(r.width)}x${Math.round(r.height)} ${cs.backgroundColor}`);
          }
        }
        // Resolve the tokens through a probe element: the minified CSS may shorten hex values
        // (#0066cc -> #06c), so compare the real computed colours instead of the raw strings.
        const probe = document.createElement("span");
        document.body.appendChild(probe);
        const resolve = (token: string) => {
          probe.style.color = `var(${token})`;
          return getComputedStyle(probe).color;
        };
        const bgRgb = resolve("--bg");
        const accentRgb = resolve("--accent");
        const surfaceRgb = resolve("--surface");
        probe.remove();
        return {
          colorScheme: root.colorScheme,
          bg: bgRgb,
          accent: accentRgb,
          surface: surfaceRgb,
          bodyBg: `${bodyBg.r},${bodyBg.g},${bodyBg.b}`,
          bodyContrast: Math.round(contrast * 100) / 100,
          lightPanels,
        };
      });
      expect(info.colorScheme, path).toContain("dark");
      expect(info.bg, path).toBe("rgb(14, 14, 16)");
      expect(info.accent, path).toBe("rgb(0, 102, 204)");
      expect(info.surface, path).toBe("rgb(28, 28, 30)");
      expect(info.bodyBg, path).toBe("14,14,16");
      expect(info.bodyContrast, path).toBeGreaterThanOrEqual(4.5);
      expect(info.lightPanels, `${path} has light panels`).toEqual([]);
    }
  });

  test(".btn-download is accent blue with white text and darkens on hover", async ({ page, isMobile }) => {
    await page.goto(BRS_PATH);
    const button = page.locator("main a.btn-download").first();
    await expect(button).toBeVisible();
    await expect(button).toHaveCSS("background-color", "rgb(0, 102, 204)");
    await expect(button).toHaveCSS("border-top-color", "rgb(0, 102, 204)");
    await expect(button).toHaveCSS("border-left-color", "rgb(0, 102, 204)");
    await expect(button).toHaveCSS("border-top-width", "1px");
    await expect(button).toHaveCSS("color", "rgb(255, 255, 255)");
    if (!isMobile) {
      await button.hover();
      await expect(button).toHaveCSS("background-color", "rgb(0, 85, 173)");
      await expect(button).toHaveCSS("border-top-color", "rgb(0, 85, 173)");
    }
  });

  test("breadcrumbs: full trail on desktop, links except current, 44px targets, parent-only on phones", async ({ page }) => {
    const readCrumbs = () =>
      page.evaluate(() => {
        const nav = document.querySelector('nav[aria-label="Breadcrumb"]');
        if (!nav) return null;
        const lis = [...nav.querySelectorAll("li")].filter((li) => getComputedStyle(li).display !== "none");
        return {
          visible: lis.map((li) => {
            const a = li.querySelector("a");
            const cur = li.querySelector('[aria-current="page"]');
            const target = (a || cur) as HTMLElement | null;
            const r = (target || li).getBoundingClientRect();
            return {
              label: target ? (target.textContent || "").trim() : null,
              href: a ? a.getAttribute("href") : null,
              current: cur ? (cur.textContent || "").trim() : null,
              height: Math.round(r.height),
            };
          }),
          separators: [...nav.querySelectorAll("li > span[aria-hidden='true']")].filter((s) => getComputedStyle(s).display !== "none").length,
        };
      });

    const cases = [
      {
        path: "/classes/11",
        desktop: [
          { label: "Home", href: "/", current: null },
          { label: "Class 11", href: null, current: "Class 11" },
        ],
        phone: [{ label: "Home", href: "/", current: null }],
      },
      {
        path: "/classes/11/subjects/accountancy",
        desktop: [
          { label: "Home", href: "/", current: null },
          { label: "Class 11", href: "/classes/11", current: null },
          { label: "Accountancy", href: null, current: "Accountancy" },
        ],
        phone: [{ label: "Class 11", href: "/classes/11", current: null }],
      },
      {
        path: BRS_PATH,
        desktop: [
          { label: "Home", href: "/", current: null },
          { label: "Class 11", href: "/classes/11", current: null },
          { label: "Accountancy", href: "/classes/11/subjects/accountancy", current: null },
          { label: BRS.name, href: null, current: BRS.name },
        ],
        phone: [{ label: "Accountancy", href: "/classes/11/subjects/accountancy", current: null }],
      },
    ];

    for (const c of cases) {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(c.path);
      const desktop = await readCrumbs();
      expect(desktop, `${c.path} has a breadcrumb nav`).not.toBeNull();
      expect(desktop!.visible.map((v) => ({ label: v.label, href: v.href, current: v.current })), `${c.path} desktop`).toEqual(c.desktop);
      expect(desktop!.separators, `${c.path} desktop separators`).toBe(c.desktop.length - 1);
      for (const v of desktop!.visible) expect(v.height, `${c.path} desktop crumb height`).toBeGreaterThanOrEqual(44);
      // The current page is never a link.
      expect(await page.locator('main nav[aria-label="Breadcrumb"] a[aria-current]').count()).toBe(0);
      expect(await page.locator('main nav[aria-label="Breadcrumb"] [aria-current="page"]').count()).toBe(1);

      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(100);
      const phone = await readCrumbs();
      expect(phone!.visible.map((v) => ({ label: v.label, href: v.href, current: v.current })), `${c.path} phone`).toEqual(c.phone);
      expect(phone!.separators, `${c.path} phone separators`).toBe(0);
      for (const v of phone!.visible) expect(v.height, `${c.path} phone crumb height`).toBeGreaterThanOrEqual(44);
      await expectNoHorizontalOverflow(page);
    }
  });
});
