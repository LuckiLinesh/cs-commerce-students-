import { test, expect } from "@playwright/test";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import manifestJson from "../../data/notes-manifest.json";
import { expectNoHorizontalOverflow } from "./helpers";

// The manifest is the single source of truth for every assertion here.
const manifest = manifestJson as unknown as {
  classes: Record<string, { subjects: Array<{ slug: string; name: string; chapters: Array<{ slug: string; name: string; files: Array<{ id: string; filename: string; bytes: number; pages: number; sha256: string; type: string; storagePath: string }>; expectedTypes: string[]; missing: string[] }>; index: { id: string; filename: string } }> }>;
  papers: { index: { id: string; filename: string } | null; subjects: Array<{ slug: string; name: string; years: Array<{ year: number; files: Array<{ id: string; filename: string; type: string }> }> }> };
};

function subject(cls: string, slug: string) {
  return manifest.classes[cls].subjects.find((s) => s.slug === slug)!;
}

const sha256 = (buf: Uint8Array) => createHash("sha256").update(buf).digest("hex");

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
    expect(full.headers()["etag"]).toBe(`"${NOTES_FILE.sha256}"`);
    expect(full.headers()["cache-control"]).toContain("s-maxage=86400");
    const disposition = full.headers()["content-disposition"];
    expect(disposition).toContain("attachment");
    expect(disposition).toContain(NOTES_FILE.filename);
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

    // Preview is inline and may be framed only by this site.
    const inline = await request.get(`/api/notes/${NOTES_FILE.id}?inline=1`);
    expect(inline.status()).toBe(200);
    expect(inline.headers()["content-disposition"]).toContain("inline;");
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
  test("stay small and request no PDFs or previews until the reader asks", async ({ page, request, isMobile }) => {
    const seen: string[] = [];
    page.on("request", (r) => seen.push(r.url()));
    await page.goto(BRS_PATH);
    await page.waitForLoadState("networkidle");

    const trigger = isMobile ? page.getByRole("link", { name: `Open preview of Notes for ${BRS.name}` }) : page.getByRole("button", { name: `Preview Notes for ${BRS.name}` });
    await expect(trigger).toBeVisible();

    // No PDF fetch (neither via the API route nor from the storage host) before a preview opens.
    const pdfRequests = seen.filter((u) => u.includes("/api/notes/") || /\.pdf(\?|$)/i.test(u));
    expect(pdfRequests, `unexpected file fetches on load: ${pdfRequests.join(", ")}`).toEqual([]);
    const previewFrames = page.locator("iframe");
    expect(await previewFrames.count()).toBe(0);

    // HTML document itself is well under 300 KB.
    const html = await (await request.get(BRS_PATH)).text();
    expect(Buffer.byteLength(html), "chapter HTML size in bytes").toBeLessThan(300 * 1024);

    // Heading, context line and honest file count.
    await expect(page.getByRole("heading", { level: 1, name: BRS.name })).toBeVisible();
    await expect(page.locator("header .eyebrow")).toContainText(`Class 11 · Accountancy`);
    await expect(page.getByText(`${BRS.files.length} files in this chapter`)).toBeVisible();

    // Tabs exist only for types that are really in the chapter (plus Overview).
    const expectedTypes = Array.from(new Set(BRS.files.map((f) => f.type)));
    await expect(page.getByRole("tab")).toHaveCount(expectedTypes.length + 1);
    await expect(page.getByRole("tab", { name: "Overview" })).toHaveAttribute("aria-selected", "true");

    // Every file is listed with a real name, page count, size and accessible download label.
    for (const f of BRS.files) {
      await expect(page.getByRole("heading", { level: 3, name: f.filename })).toBeVisible();
      await expect(page.getByRole("link", { name: new RegExp(`^Download .+ — ${f.type} for ${BRS.name}, PDF$`) })).toHaveAttribute("href", `/api/notes/${f.id}`);
    }

    if (isMobile) {
      // Mobile: preview link opens the PDF in a new tab; no inline iframe.
      await expect(trigger).toHaveAttribute("href", `/api/notes/${NOTES_FILE.id}?inline=1`);
      await expect(trigger).toHaveAttribute("target", "_blank");
    } else {
      // Desktop: preview loads inline only when clicked, then shows the PDF in a same-origin frame.
      const previewResponse = page.waitForResponse((r) => r.url().includes(`/api/notes/${NOTES_FILE.id}?inline=1`));
      await trigger.click();
      const response = await previewResponse;
      expect(response.status()).toBe(200);
      expect(response.headers()["content-type"]).toBe("application/pdf");
      const frame = page.locator("iframe");
      await expect(frame).toHaveCount(1);
      await expect(frame).toHaveAttribute("src", `/api/notes/${NOTES_FILE.id}?inline=1`);
      await expect(page.getByRole("button", { name: `Close preview of Notes for ${BRS.name}` })).toHaveAttribute("aria-expanded", "true");
    }
  });

  test("keyboard-only download via Enter saves the real filename and exact bytes", async ({ page, isMobile }) => {
    test.skip(isMobile, "keyboard Enter download is verified on the desktop project");
    await page.goto(BRS_PATH);
    const link = page.getByRole("link", { name: new RegExp(`^Download .+ — Notes for ${BRS.name}, PDF$`) });
    await link.focus();
    await expect(link).toBeFocused();
    const [download] = await Promise.all([page.waitForEvent("download"), page.keyboard.press("Enter")]);
    expect(download.suggestedFilename()).toBe(NOTES_FILE.filename);
    const saved = await download.path();
    const bytes = await readFile(saved!);
    expect(bytes.byteLength).toBe(NOTES_FILE.bytes);
    expect(sha256(bytes)).toBe(NOTES_FILE.sha256);
  });

  test("partial subject says so honestly and lists only the chapter that exists", async ({ page }) => {
    const ent = subject("11", "entrepreneurship");
    const ch = ent.chapters[0];
    await page.goto("/classes/11/subjects/entrepreneurship");
    await expect(page.getByRole("heading", { level: 1, name: "Entrepreneurship" })).toBeVisible();
    await expect(page.getByText("1 chapter so far").first()).toBeVisible();
    await expect(page.getByText(/Only the first chapter written so far is published here/)).toBeVisible();
    await expect(page.getByText(/More chapters are coming for this subject/)).toBeVisible();
    // No placeholder rows for chapters that are not written yet: only the one real chapter link.
    await expect(page.locator('main a[href*="/chapters/"]')).toHaveCount(1);
    await page.goto(`/classes/11/subjects/entrepreneurship/chapters/${ch.slug}`);
    await expect(page.getByRole("heading", { level: 1, name: ch.name })).toBeVisible();
    // The one published chapter is complete (7 of 7 files) — nothing is marked missing.
    await expect(page.getByText(`${ch.files.length} files in this chapter`)).toBeVisible();
    await expect(page.locator("article[data-file-id]")).toHaveCount(ch.files.length);
    await expect(page.getByRole("link", { name: /^Download / })).toHaveCount(ch.files.length);
    await expect(page.getByText(/not finished yet/i)).toHaveCount(0);
  });

  test("every notes page has working breadcrumb and back links", async ({ page }) => {
    await page.goto(BRS_PATH);
    const crumbs = page.getByRole("navigation", { name: "Breadcrumb" });
    await crumbs.getByRole("link", { name: "Class 11" }).click();
    await page.waitForURL("**/classes/11");
    await page.goto(BRS_PATH);
    await crumbs.getByRole("link", { name: "Accountancy" }).click();
    await page.waitForURL("**/classes/11/subjects/accountancy");
    await page.goto(BRS_PATH);
    await page.getByRole("link", { name: "Back to Accountancy" }).click();
    await page.waitForURL("**/classes/11/subjects/accountancy");
  });
});

test.describe("Search", () => {
  test("finds real names, combines chips, rejects abbreviations and offers both class links on no results", async ({ page }) => {
    await page.goto("/search");
    const input = page.getByLabel("Search chapters, subjects and files");
    await expect(input).toBeVisible();

    // Wait for the static index to load (filters appear only once it is ready).
    await expect(page.getByRole("button", { name: /^Class 11/ })).toBeVisible();

    // No invented abbreviations: "brs" must not match Bank Reconciliation Statement.
    await input.fill("brs");
    await expect(page.getByRole("heading", { name: "No chapter or file matches" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Class 11 notes" })).toHaveAttribute("href", "/classes/11");
    await expect(page.getByRole("link", { name: "Class 12 notes" })).toHaveAttribute("href", "/classes/12");
    await expect(page.getByRole("link", { name: "Bank Reconciliation Statement" })).toHaveCount(0);

    // Real chapter name finds it, chapter-first with class/subject context and file downloads.
    await input.fill("bank reconciliation");
    await expect(page.getByRole("heading", { name: "Bank Reconciliation Statement" })).toBeVisible();
    const result = page.locator("article", { has: page.getByRole("heading", { name: "Bank Reconciliation Statement" }) });
    await expect(result).toContainText("Class 11 · Accountancy");
    await expect(result.getByRole("link", { name: /^Download .+ — Notes for Bank Reconciliation Statement, PDF$/ })).toBeVisible();

    // Chips are combinable, toggle aria-pressed, and carry real counts.
    const class11 = page.getByRole("button", { name: /^Class 11 \(\d+\)$/ });
    await class11.click();
    await expect(class11).toHaveAttribute("aria-pressed", "true");
    const mcqs = page.getByRole("button", { name: /^MCQs \(\d+\)$/ });
    await mcqs.click();
    await expect(mcqs).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("link", { name: /^Download .+ — MCQs for Bank Reconciliation Statement, PDF$/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /^Download .+ — Notes for Bank Reconciliation Statement, PDF$/ })).toHaveCount(0);

    // File-name search works too.
    await page.getByRole("button", { name: "Clear filters" }).click();
    await input.fill("quick revision");
    await expect(page.getByRole("heading", { name: "Bank Reconciliation Statement" })).toBeVisible();
    await expect(page.getByRole("link", { name: /^Download .+ — Quick Revision for Bank Reconciliation Statement, PDF$/ })).toBeVisible();

    // A nonsense query has no results and both class links.
    await input.fill("zzzznotarealchapter");
    await expect(page.getByRole("heading", { name: "No chapter or file matches" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Class 11 notes" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Class 12 notes" })).toBeVisible();
  });
});

test.describe("Papers", () => {
  test("Class 12 papers show index on top, subjects, newest year first and question paper before worked answers", async ({ page, request }) => {
    await page.goto("/classes/12/papers");
    await expect(page.getByRole("heading", { level: 1, name: "Previous year papers" })).toBeVisible();
    await expect(page.locator("article[data-file-id]").first()).toContainText(manifest.papers.index!.filename);
    for (const s of manifest.papers.subjects) {
      await expect(page.getByRole("link", { name: new RegExp(s.name) })).toHaveAttribute("href", `/classes/12/subjects/${s.slug}/papers`);
    }
    // Class 12 only: no Class 11 papers link or empty page.
    expect(await page.locator('main a[href^="/classes/11"]').count()).toBe(0);
    expect((await request.get("/classes/11/papers")).status()).toBe(404);
    expect((await request.get("/classes/11/subjects/accountancy/papers")).status()).toBe(404);

    await page.goto("/classes/12/subjects/accountancy/papers");
    await expect(page.getByRole("heading", { level: 1, name: "Accountancy previous year papers" })).toBeVisible();
    await expect(page.locator("article[data-file-id]").first()).toContainText(manifest.papers.index!.filename);

    const paperSubject = manifest.papers.subjects.find((s) => s.slug === "accountancy")!;
    const years = paperSubject.years.map((y) => y.year);
    const sorted = [...years].sort((a, b) => b - a);
    expect(years).toEqual(sorted);
    const yearHeadings = await page.locator("section[aria-labelledby^='year-'] h2").allTextContents();
    expect(yearHeadings.map((t) => t.trim())).toEqual(sorted.map(String));

    // Inside the newest year, Question Paper appears before Worked Answers.
    const newest = paperSubject.years[0];
    const newestSection = page.locator(`section[aria-labelledby='year-${newest.year}']`);
    const order = await newestSection.locator("article[data-file-id]").evaluateAll((els) => els.map((e) => e.getAttribute("data-file-type")));
    expect(order.indexOf("Question Paper")).toBeGreaterThanOrEqual(0);
    expect(order.indexOf("Worked Answers")).toBeGreaterThan(order.indexOf("Question Paper"));
    await expect(newestSection.getByRole("link", { name: /^Download .+ — Question Paper for Accountancy/ }).first()).toBeVisible();
  });
});

test.describe("Home page", () => {
  test("has no badge pill, shows the real counts and library links", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(".badge")).toHaveCount(0);
    await expect(page.locator("main #classes")).toBeVisible();
    await expect(page.locator("main").getByText("Every file is free. No account needed.")).toBeVisible();
    const links = page.getByRole("navigation", { name: "Library links" });
    await expect(links.getByRole("link", { name: "All notes" })).toHaveAttribute("href", "#classes");
    await expect(links.getByRole("link", { name: "Previous year papers" })).toHaveAttribute("href", "/classes/12/papers");
    await expect(links.getByRole("link", { name: "Start here" })).toHaveAttribute("href", "#start-here");
    await expect(page.locator("#start-here")).toBeVisible();
    await expect(page.getByText("140 chapters").first()).toBeVisible();
    await expect(page.getByText(/coming soon/i)).toHaveCount(0);
    // Class 12 Entrepreneurship and Informatics Practices are catalogue entries, not links.
    await expect(page.getByRole("link", { name: "Entrepreneurship" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Informatics Practices" })).toHaveCount(0);
    await expect(page.getByText("1 chapter so far").first()).toBeVisible();
  });
});

test.describe("Mobile layout (360 / 390 / 414)", () => {
  const pages = [
    "/",
    "/classes/11",
    "/classes/12",
    "/classes/11/subjects/economics",
    "/classes/12/subjects/economics",
    "/classes/11/subjects/entrepreneurship",
    BRS_PATH,
    "/classes/12/papers",
    "/classes/12/subjects/accountancy/papers",
    "/search",
  ];

  test("no sideways scroll at 360, 390 and 414 px and the menu opens and closes", async ({ page, isMobile }) => {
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
    await expect(mobileNav.getByRole("link", { name: "Class 11" })).toBeVisible();
    await page.screenshot({ path: path.join("test-results", `menu-open-${test.info().project.name}.png`) }).catch(() => undefined);
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(page.getByRole("navigation", { name: "Mobile" })).toHaveCount(0);
    await expectNoHorizontalOverflow(page);

    // Download button is full-width and thumb-reachable (>= 48 px tall) on mobile.
    const download = page.getByRole("link", { name: new RegExp(`^Download .+ — Notes for ${BRS.name}, PDF$`) });
    const box = await download.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.height).toBeGreaterThanOrEqual(48);
    expect(box!.width).toBeGreaterThan(280);
  });
});
