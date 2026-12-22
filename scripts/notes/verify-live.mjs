// Checks against the DEPLOYED site for the items that are not downloads:
// axe on every page (desktop + phone), mobile overflow at 360/390/414, mobile menu,
// chapter-list rows, real 404s + 301s, robots/sitemap, forbidden copy, home/footer/PYQs copy,
// library chapter counts, search counts + filters + empty state, Ctrl+K palette,
// no PDF requests on chapter load, keyboard-only Enter download, and 6 new-tab checks
// (3 phone + 3 desktop) from chapter, search and PYQs in real Chrome including the
// Chrome PDF viewer's own Download button.
//
// Run: node scripts/notes/verify-live.mjs
// Env: NOTES_SITE_URL (default https://cs-commerce-students.vercel.app)
// Output: data/notes-site-checks.md, data/notes-site-checks.json

import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { chromium, devices, request as pwRequest } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { DATA_DIR, MANIFEST_PATH, ECON12_MAPPING } from "./lib.mjs";

const SITE = (process.env.NOTES_SITE_URL || "https://cs-commerce-students.vercel.app").replace(/\/+$/, "");
const manifest = JSON.parse(await readFile(MANIFEST_PATH, "utf8"));
const descriptions = JSON.parse(await readFile(`${DATA_DIR}/notes-descriptions.json`, "utf8"));
const sha256 = (buf) => createHash("sha256").update(buf).digest("hex");
const norm = (s) => s.replace(/\s+/g, " ").trim();

const subject = (cls, slug) => manifest.classes[cls].subjects.find((s) => s.slug === slug);
const brs = subject("11", "accountancy").chapters.find((c) => c.slug === "bank-reconciliation-statement");
const notesFile = brs.files.find((f) => f.type === "Notes");
const BRS_PATH = "/classes/11/subjects/accountancy/chapters/bank-reconciliation-statement";

const ENT11 = subject("11", "entrepreneurship").chapters[0];
const IP12 = subject("12", "informatics-practices");
const papersAcc = manifest.papers.subjects.find((s) => s.slug === "accountancy");
const paperFile = papersAcc.years[0].files.find((f) => f.type === "Question Paper");

const PUBLIC_PAGES = [
  "/",
  "/classes/11",
  "/classes/12",
  "/classes/11/subjects/accountancy",
  "/classes/11/subjects/economics",
  "/classes/11/subjects/entrepreneurship",
  "/classes/11/subjects/informatics-practices",
  "/classes/11/subjects/information-technology",
  "/classes/12/subjects/accountancy",
  "/classes/12/subjects/entrepreneurship",
  "/classes/12/subjects/informatics-practices",
  "/classes/12/subjects/introductory-macroeconomics",
  "/classes/12/subjects/indian-economic-development",
  "/classes/11/subjects/accountancy/chapters/bank-reconciliation-statement",
  `/classes/11/subjects/entrepreneurship/chapters/${ENT11.slug}`,
  "/classes/12/papers",
  "/classes/12/subjects/accountancy/papers",
  "/search",
];
const AUTH_PAGES = ["/login", "/signup", "/forgot-password", "/reset-password"];
const PAGES = [...PUBLIC_PAGES, ...AUTH_PAGES];
const HERO_COPY =
  "Accountancy, Business Studies, Economics, English Core, Information Technology, Entrepreneurship and Informatics Practices, chapter by chapter. Each chapter has notes, a quick revision sheet, MCQs, short and long answers and a practice test.";
const FORBIDDEN_MARKETING = ["beautifully", "calm", "seamless", "effortlessly", "everything you need"];
const FORBIDDEN_BUILD = ["structure ready", "coming soon", "configurable per school", "catalogue", "not published yet", "in the catalogue", "no chapters", "planned", "expected", "template"];
const FORBIDDEN_ALWAYS = ["start here", "google drive", "drive.google"];

const result = {
  site: SITE,
  generatedAt: new Date().toUTCString(),
  axe: [],
  overflow: [],
  menu: null,
  chapterPage: null,
  redirects: { economics: [], chapters: [], legacy: [] },
  notFound: [],
  robots: null,
  sitemap: null,
  copy: { home: null, footer: null, classPages: [], pyqs: null, paperSubject: null, scan: [], eyebrow: [], primaryButtons: [] },
  libraries: [],
  search: null,
  palette: null,
  keyboard: null,
  newTabs: [],
  missingFile: null,
  signedOutAccess: [],
};

const browser = await chromium.launch();

/* ---------- 1. axe on every page, desktop + phone ---------- */
{
  const desktop = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const dPage = await desktop.newPage();
  for (const path of PAGES) {
    await dPage.goto(SITE + path, { waitUntil: "networkidle", timeout: 60_000 });
    await dPage.waitForTimeout(300);
    const r = await new AxeBuilder({ page: dPage }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    result.axe.push({ path, viewport: "desktop 1440x900", violations: r.violations.map((v) => `${v.id} (${v.nodes.length})`) });
  }
  await desktop.close();
  const phone = await browser.newContext({ ...devices["Pixel 7"] });
  const pPage = await phone.newPage();
  for (const path of PAGES) {
    await pPage.goto(SITE + path, { waitUntil: "networkidle", timeout: 60_000 });
    await pPage.waitForTimeout(300);
    const r = await new AxeBuilder({ page: pPage }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    result.axe.push({ path, viewport: "phone Pixel 7", violations: r.violations.map((v) => `${v.id} (${v.nodes.length})`) });
  }
  await phone.close();
}

/* ---------- 2. phone: overflow 360/390/414, menu, chapter row geometry ---------- */
const phoneCtx = await browser.newContext({ ...devices["Pixel 7"] });
const pPage = await phoneCtx.newPage();
const overflowPages = [...PUBLIC_PAGES, ...AUTH_PAGES];
for (const width of [360, 390, 414]) {
  await pPage.setViewportSize({ width, height: 800 });
  for (const path of overflowPages) {
    await pPage.goto(SITE + path, { waitUntil: "networkidle", timeout: 60_000 });
    const over = await pPage.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    result.overflow.push({ width, path, overflowPx: over });
  }
}
await pPage.setViewportSize({ width: 360, height: 800 });
await pPage.goto(SITE + BRS_PATH, { waitUntil: "networkidle" });
{
  const toggle = pPage.getByRole("button", { name: "Toggle menu" });
  const expandedBefore = await toggle.getAttribute("aria-expanded");
  await toggle.click();
  const expandedOpen = await toggle.getAttribute("aria-expanded");
  const nav = pPage.getByRole("navigation", { name: "Mobile" });
  const openState = await nav.isVisible();
  const linkNames = [];
  for (const [name, href] of [["Class 11", "/classes/11"], ["Class 12", "/classes/12"], ["PYQs", "/classes/12/papers"], ["Search", "/search"], ["Dashboard", "/dashboard"]]) {
    linkNames.push({ name, href, actual: await nav.getByRole("link", { name, exact: true }).getAttribute("href").catch(() => null) });
  }
  await toggle.click();
  const expandedClosed = await toggle.getAttribute("aria-expanded");
  const closedState = (await pPage.getByRole("navigation", { name: "Mobile" }).count()) === 0;
  const row = pPage.locator("main li.list-row").first();
  const nameLink = row.locator("a.file-name");
  const download = row.getByRole("link", { name: `Download ${notesFile.filename}`, exact: true });
  const rowBox = await row.boundingBox();
  const nameBox = await nameLink.boundingBox();
  const btnBox = await download.boundingBox();
  const nameFont = await nameLink.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  const rowRadius = await row.evaluate((el) => getComputedStyle(el).borderRadius);
  result.menu = {
    expandedBefore, expandedOpen, expandedClosed, opened: openState, closed: closedState, links: linkNames,
    row: { height: rowBox?.height ?? 0, radius: rowRadius, nameFont, nameLeft: nameBox?.x ?? 0, nameRight: (nameBox?.x ?? 0) + (nameBox?.width ?? 0) },
    download: { height: btnBox?.height ?? 0, width: btnBox?.width ?? 0, rightEdge: (btnBox?.x ?? 0) + (btnBox?.width ?? 0), rowRightEdge: (rowBox?.x ?? 0) + (rowBox?.width ?? 0), sameRow: !!rowBox && !!btnBox && btnBox.y < rowBox.y + rowBox.height && btnBox.y + btnBox.height > rowBox.y },
  };
}

/* ---------- 3. chapter page (desktop): no PDF requests, rows, HTML size ---------- */
const desktopCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const dPage = await desktopCtx.newPage();
const loadRequests = [];
dPage.on("request", (r) => loadRequests.push(r.url()));
await dPage.goto(SITE + BRS_PATH, { waitUntil: "networkidle" });
await dPage.waitForTimeout(1000);
{
  const pdfAtLoad = loadRequests.filter((u) => u.includes("/api/notes/") || /\.pdf(\?|$)/i.test(u) || /supabase\.co\/storage/i.test(u));
  const html = await dPage.request.get(SITE + BRS_PATH).then((r) => r.text());
  const rows = dPage.locator("main li.list-row");
  const rowCount = await rows.count();
  const rowShape = [];
  for (let i = 0; i < Math.min(rowCount, 2); i += 1) {
    const r = rows.nth(i);
    rowShape.push({
      name: norm(await r.locator("a.file-name").innerText()),
      nameHref: await r.locator("a.file-name").getAttribute("href"),
      nameTarget: await r.locator("a.file-name").getAttribute("target"),
      nameRel: await r.locator("a.file-name").getAttribute("rel"),
      downloadText: norm(await r.getByRole("link", { name: /^Download / }).innerText()),
      downloadHref: await r.getByRole("link", { name: /^Download / }).getAttribute("href"),
      extraLabelCount: await r.locator("div.min-w-0 > span").count(),
    });
  }
  const firstRowBox = await rows.first().boundingBox();
  const firstBtnBox = await rows.first().getByRole("link", { name: /^Download / }).boundingBox();
  const brsDescription = descriptions[`11/accountancy/${brs.slug}`]?.text || "";
  const mainText = norm(await dPage.locator("main").innerText());
  const breadcrumbLabels = await dPage.locator('nav[aria-label="Breadcrumb"] li').evaluateAll((lis) =>
    lis
      .filter((li) => getComputedStyle(li).display !== "none")
      .map((li) => {
        const target = li.querySelector("a") || li.querySelector('[aria-current="page"]');
        return target ? (target.textContent || "").trim() : "";
      }),
  );
  result.chapterPage = {
    path: BRS_PATH,
    pdfRequestsAtLoad: pdfAtLoad,
    iframeCount: await dPage.locator("iframe").count(),
    htmlBytes: Buffer.byteLength(html),
    rows: rowCount,
    expectedRows: brs.files.length,
    tabs: await dPage.getByRole("tab").count(),
    countRowText: await dPage.getByText(/files in this chapter|\d+ files\b/i).count(),
    missingNote: await dPage.getByText(/not complete yet|Still missing/i).count(),
    h1: norm(await dPage.locator("h1").first().innerText()),
    paragraphs: await dPage.locator("main p").count(),
    headerParagraphs: await dPage.locator("main header p").count(),
    descriptionExpected: brsDescription,
    descriptionInMain: brsDescription.length > 0 && mainText.includes(norm(brsDescription)),
    metaDescription: await dPage.locator('meta[name="description"]').getAttribute("content"),
    breadcrumbLabels,
    eyebrowInHeader: await dPage.locator("main header .eyebrow").count(),
    rowShape,
    firstRowHeight: firstRowBox?.height ?? 0,
    firstBtn: { height: firstBtnBox?.height ?? 0, width: firstBtnBox?.width ?? 0, rightEdge: (firstBtnBox?.x ?? 0) + (firstBtnBox?.width ?? 0), rowRightEdge: (firstRowBox?.x ?? 0) + (firstRowBox?.width ?? 0) },
    htmlHasInlineStyle: /<style data-precedence/.test(html),
    htmlCssLinks: (html.match(/<link[^>]+stylesheet/g) || []).length,
  };
}

/* ---------- 4. redirects: economics 301s + legacy 307s ---------- */
{
  const api = await pwRequest.newContext();
  const old = await api.get(SITE + "/classes/12/subjects/economics", { maxRedirects: 0 });
  result.redirects.economics.push({ path: "/classes/12/subjects/economics", status: old.status(), location: old.headers()["location"] });
  for (const bookSlug of ["introductory-macroeconomics", "indian-economic-development"]) {
    for (const ch of subject("12", bookSlug).chapters) {
      const path = `/classes/12/subjects/economics/chapters/${ch.slug}`;
      const res = await api.get(SITE + path, { maxRedirects: 0 });
      result.redirects.chapters.push({ path, status: res.status(), location: res.headers()["location"], expected: `/classes/12/subjects/${bookSlug}/chapters/${ch.slug}` });
    }
  }
  for (const [from, to] of [["/settings", "/dashboard/settings"], ["/profile", "/dashboard/settings"], ["/planner", "/dashboard/planner"], ["/notes", "/dashboard/notes"], ["/bookmarks", "/dashboard/bookmarks"], ["/notifications", "/dashboard/notifications"]]) {
    const res = await api.get(SITE + from, { maxRedirects: 0 });
    result.redirects.legacy.push({ path: from, status: res.status(), location: res.headers()["location"], expected: to });
  }
  await api.dispose();
}

/* ---------- 5. real 404s ---------- */
{
  const api = await pwRequest.newContext();
  for (const path of [
    "/classes/13",
    "/classes/11/subjects/not-a-subject",
    "/classes/11/subjects/accountancy/chapters/not-a-chapter",
    "/classes/12/subjects/accountancy/papers/no-such-year",
    "/classes/11/papers",
    "/classes/11/subjects/accountancy/papers",
    "/classes/12/subjects/not-a-subject/papers",
    "/classes/12/subjects/informatics-practices/chapters/e-waste-and-health-concerns",
    "/admin",
    "/admin/login",
    "/admin/users",
    "/admin/notes",
    "/admin/upload",
    "/admin/dashboard",
  ]) {
    const res = await api.get(SITE + path, { maxRedirects: 0 });
    result.notFound.push({ path, status: res.status() });
  }
  /* ---------- 6. robots.txt + sitemap.xml ---------- */
  const robots = await (await api.get(SITE + "/robots.txt")).text();
  const sitemap = await (await api.get(SITE + "/sitemap.xml")).text();
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  result.robots = {
    body: robots.trim().split(/\r?\n/),
    adminMentioned: /admin/i.test(robots),
    disallow: robots.split(/\r?\n/).map((l) => l.trim()).filter((l) => /^Disallow:/i.test(l)),
    sitemapLine: robots.split(/\r?\n/).map((l) => l.trim()).find((l) => /^Sitemap:/i.test(l)) || null,
  };
  result.sitemap = {
    entries: locs.length,
    hasOldEconomics: locs.some((l) => l.replace(/\/$/, "") === `${SITE}/classes/12/subjects/economics`),
    hasEconomicsPapers: locs.includes(`${SITE}/classes/12/subjects/economics/papers`),
    hasAdmin: locs.filter((l) => /admin/i.test(l)),
    hasNewLibraries: ["entrepreneurship", "informatics-practices", "introductory-macroeconomics", "indian-economic-development"].map((slug) => ({ slug, count: locs.filter((l) => l.includes(`/subjects/${slug}`)).length })),
    hasNewChapters: [
      "/classes/11/subjects/informatics-practices/chapters/",
      "/classes/12/subjects/entrepreneurship/chapters/",
      "/classes/12/subjects/introductory-macroeconomics/chapters/",
      "/classes/12/subjects/indian-economic-development/chapters/",
    ].map((needle) => ({ needle, count: locs.filter((l) => l.includes(needle)).length })),
    hasUnpublishedIp12: locs.some((l) => l.includes("e-waste-and-health-concerns")),
    hasAuthPages: locs.filter((l) => /\/(login|signup|dashboard|forgot-password|reset-password)$/.test(l)),
  };
  /* ---------- missing file message ---------- */
  const miss = await api.get(SITE + "/api/notes/no-such-file-id", { maxRedirects: 0 });
  const missBody = await miss.text();
  result.missingFile = { status: miss.status(), contentType: miss.headers()["content-type"], body: missBody.trim(), startsWithPdf: missBody.startsWith("%PDF") };
  await api.dispose();
}

/* ---------- 7. copy checks: home hero, class pages, PYQs, paper subject, footer, forbidden wording ---------- */
{
  const page = dPage;
  // Home
  await page.goto(SITE + "/", { waitUntil: "networkidle" });
  const hero = page.locator('section[aria-labelledby="home-heading"]');
  const heroChildCount = await hero.locator("h1, p, a, button, svg, img, canvas").count();
  const heroLinks = await hero.getByRole("link").all();
  const heroLinkInfo = [];
  for (const l of heroLinks) heroLinkInfo.push({ name: norm(await l.innerText()), href: await l.getAttribute("href") });
  const homeCards = page.locator('section[aria-label="Classes"] a.card');
  const homeCardInfo = [];
  for (let i = 0; i < await homeCards.count(); i += 1) homeCardInfo.push({ href: await homeCards.nth(i).getAttribute("href"), text: norm(await homeCards.nth(i).innerText()) });
  const homeMainText = norm(await page.locator("main").innerText());
  result.copy.home = {
    h1: norm(await page.locator("h1").first().innerText()),
    paragraph: norm(await hero.locator("p").innerText()),
    paragraphMatches: norm(await hero.locator("p").innerText()) === HERO_COPY,
    heroChildCount,
    heroLinkInfo,
    primaryButtonsInMain: await page.locator("main .btn-primary").count(),
    cards: homeCardInfo,
    mainLinks: await page.locator("main").getByRole("link").count(),
    removedPhrases: ["Every file is free", "Start here", "What is in the library", "Ready to study", "Previous year papers", "PYQs", "FAQ", "coming soon", "beautifully", "calm", "seamless", "effortlessly", "everything you need"].filter((p) => homeMainText.toLowerCase().includes(p.toLowerCase())),
    hasEmDash: homeMainText.includes("\u2014"),
    hasExclamation: homeMainText.includes("!"),
    badgeCount: await page.locator("main .badge").count(),
    startHereCount: await page.locator("#start-here").count(),
    headerCtrlK: await page.locator("header").getByText(/Ctrl\s*K/i).count(),
  };
  // Footer
  const footer = page.locator("footer");
  const library = footer.getByRole("navigation", { name: "Library" });
  const account = footer.getByRole("navigation", { name: "Account" });
  const footerTextNorm = norm(await footer.innerText());
  result.copy.footer = {
    images: await footer.locator("img").count(),
    text: footerTextNorm,
    linkCount: await footer.getByRole("link").count(),
    libraryLinks: await library.getByRole("link").allInnerTexts(),
    libraryHrefs: await library.getByRole("link").evaluateAll((els) => els.map((e) => e.getAttribute("href"))),
    accountLinks: await account.getByRole("link").allInnerTexts(),
    accountHrefs: await account.getByRole("link").evaluateAll((els) => els.map((e) => e.getAttribute("href"))),
    hasCopyright: footerTextNorm.includes(`\u00a9 ${new Date().getFullYear()} CS, Commerce Students. Not affiliated with CBSE.`),
    removedLinks: ["Search notes", "Start here"].filter((p) => footerTextNorm.includes(p)),
  };
  // Class pages: heading straight into subject cards
  for (const cls of ["11", "12"]) {
    await page.goto(SITE + `/classes/${cls}`, { waitUntil: "networkidle" });
    const cards = page.locator("main a.card");
    const names = [];
    for (let i = 0; i < await cards.count(); i += 1) names.push({ text: norm(await cards.nth(i).innerText()), href: await cards.nth(i).getAttribute("href") });
    const mainText = norm(await page.locator("main").innerText());
    result.copy.classPages.push({
      cls,
      h1: norm(await page.locator("h1").first().innerText()),
      paragraphs: await page.locator("main p").count(),
      subjectCards: await cards.count(),
      expectedSubjects: manifest.classes[cls].subjects.length,
      names,
      removedPhrases: ["Switch class", "subjects", "chapters", "files", "Start here"].filter((p) => p !== "subjects" && mainText.toLowerCase().includes(p.toLowerCase())),
      eyebrowCount: await page.locator(".eyebrow").count(),
      primaryButtons: await page.locator("main .btn-primary").count(),
    });
  }
  // PYQs hub
  await page.goto(SITE + "/classes/12/papers", { waitUntil: "networkidle" });
  const pyqCards = page.locator("main a.card");
  const pyqCardInfo = [];
  for (let i = 0; i < await pyqCards.count(); i += 1) pyqCardInfo.push({ href: await pyqCards.nth(i).getAttribute("href"), text: norm(await pyqCards.nth(i).innerText()), svgCount: await pyqCards.nth(i).locator("svg, img").count() });
  const pyqMain = norm(await page.locator("main").innerText());
  result.copy.pyqs = {
    h1: norm(await page.locator("h1").first().innerText()),
    title: await page.title(),
    cards: pyqCardInfo,
    paragraphs: await page.locator("main p").count(),
    hasIndexCard: await page.locator("main article[data-file-id]").count(),
    strayText: ["Papers index", "Previous year papers", "Looking for notes", "question papers"].filter((p) => pyqMain.toLowerCase().includes(p.toLowerCase())),
    fileRows: await page.locator("main li.list-row").count(),
    class11Links: await page.locator('main a[href^="/classes/11"]').count(),
    eyebrowCount: await page.locator(".eyebrow").count(),
    primaryButtons: await page.locator("main .btn-primary").count(),
  };
  // Paper subject page
  await page.goto(SITE + "/classes/12/subjects/accountancy/papers", { waitUntil: "networkidle" });
  const paperMain = norm(await page.locator("main").innerText());
  const yearHeadings = await page.locator("section[aria-labelledby^='year-'] h2").allInnerTexts();
  const paperYears = [];
  for (const y of papersAcc.years) {
    const sec = page.locator(`section[aria-labelledby='year-${y.year}']`);
    const rows = sec.locator("li.list-row");
    const rowsInfo = [];
    for (let i = 0; i < await rows.count(); i += 1) {
      const r = rows.nth(i);
      const rb = await r.boundingBox();
      const db = await r.getByRole("link", { name: /^Download / }).boundingBox();
      rowsInfo.push({
        name: norm(await r.locator("a.file-name").innerText()),
        labelCount: await r.locator("div.min-w-0 > span").count(),
        label: await r.locator("div.min-w-0 > span").innerText().catch(() => ""),
        rowHeight: rb?.height ?? 0,
        btnHeight: db?.height ?? 0,
        downloadRightGap: rb && db ? rb.x + rb.width - (db.x + db.width) : null,
      });
    }
    paperYears.push({ year: y.year, rows: rowsInfo });
  }
  result.copy.paperSubject = {
    h1: norm(await page.locator("h1").first().innerText()),
    yearHeadings: yearHeadings.map(norm),
    hasIndexText: /papers index|\bindex\b/i.test(paperMain),
    indexCards: await page.locator("main article[data-file-id]").count(),
    years: paperYears,
    expectedYears: papersAcc.years.map((y) => y.year),
  };

  // Scan every page main text (or body for auth) for wording rules; count eyebrow + primary buttons.
  for (const path of PAGES) {
    await page.goto(SITE + path, { waitUntil: "networkidle" });
    const text = norm(await page.locator("main").innerText().catch(() => ""));
    const docText = norm(await page.locator("body").innerText());
    const lower = text.toLowerCase();
    const hits = [];
    for (const w of FORBIDDEN_MARKETING) if (lower.includes(w)) hits.push(`marketing:"${w}"`);
    for (const w of FORBIDDEN_BUILD) if (lower.includes(w)) hits.push(`build:"${w}"`);
    for (const w of FORBIDDEN_ALWAYS) if (lower.includes(w)) hits.push(`always:"${w}"`);
    if (docText.includes("\u2014")) hits.push("em-dash");
    if (docText.includes("!")) hits.push("exclamation");
    if (hits.length) result.copy.scan.push({ path, hits });
    result.copy.eyebrow.push({ path, count: await page.locator("main .eyebrow, main [class*='eyebrow']").count() });
    result.copy.primaryButtons.push({ path, count: await page.locator("main .btn-primary:visible").count() });
  }
}

/* ---------- 8. every library page lists exactly its chapters (15 libraries) ---------- */
for (const cls of ["11", "12"]) {
  for (const s of manifest.classes[cls].subjects) {
    const path = `/classes/${cls}/subjects/${s.slug}`;
    await dPage.goto(SITE + path, { waitUntil: "networkidle" });
    const rows = dPage.locator("main a.chapter-row");
    const count = await rows.count();
    const names = (await rows.locator("span.min-w-0").allInnerTexts()).map(norm);
    const rowIds = await rows.evaluateAll((els) => els.map((e) => e.getAttribute("href")));
    const mainHtml = await dPage.locator("main").innerHTML();
    const crumbLinks = await dPage.locator('main nav[aria-label="Breadcrumb"] a').count();
    const nonCrumbLinks = await dPage.locator('main a:not(nav[aria-label="Breadcrumb"] a)').count();
    result.libraries.push({
      cls, slug: s.slug, path,
      chapters: count,
      manifestChapters: s.chapters.length,
      namesMatch: JSON.stringify(names) === JSON.stringify(s.chapters.map((c) => c.name)),
      linksAreChapterRowsOnly: nonCrumbLinks === count,
      breadcrumbLinks: crumbLinks,
      paragraphs: await dPage.locator("main p").count(),
      hasIndexMention: /00\s*index|index\.pdf|papers index|open the index|index card/i.test(norm(await dPage.locator("main").innerText())),
      hasIndexHref: /00%20Index|index\.pdf/i.test(mainHtml),
      hasShortfallNote: /so far|not complete|missing/i.test(norm(await dPage.locator("main").innerText())),
      firstHref: rowIds[0] || null,
    });
  }
}

/* ---------- 9. search page + Ctrl+K palette ---------- */
{
  const s = dPage;
  await s.goto(SITE + "/search", { waitUntil: "networkidle" });
  const input = s.getByLabel("Search chapters, subjects and files");
  await s.getByRole("button", { name: "Class 11 (89)", exact: true }).waitFor({ state: "visible", timeout: 30_000 });
  const idle = {
    class11Chip: await s.getByRole("button", { name: "Class 11 (89)", exact: true }).isVisible(),
    class12Chip: await s.getByRole("button", { name: "Class 12 (91)", exact: true }).isVisible(),
    heading: await s.getByRole("heading", { level: 2, name: "Search by name" }).isVisible(),
    browse11: await s.getByRole("link", { name: "Browse Class 11" }).getAttribute("href"),
    browse12: await s.getByRole("link", { name: "Browse Class 12" }).getAttribute("href"),
  };
  await input.fill("brs");
  const brs = {
    noResultsHeading: await s.getByRole("heading", { level: 2, name: "No results" }).isVisible(),
    emptyCopy: await s.getByText('Nothing matches "brs".').isVisible(),
    brsChapterLinks: await s.getByRole("link", { name: "Bank Reconciliation Statement" }).count(),
  };
  await input.fill("bank reconciliation");
  await s.getByRole("heading", { level: 2, name: "Bank Reconciliation Statement" }).waitFor({ state: "visible", timeout: 15_000 });
  const bank = {
    class11: await s.getByRole("button", { name: "Class 11 (1)", exact: true }).isVisible(),
    class12: await s.getByRole("button", { name: "Class 12 (0)", exact: true }).isVisible(),
    accountancy: await s.getByRole("button", { name: "Accountancy (1)", exact: true }).count(),
    mcqs: await s.getByRole("button", { name: "MCQs (1)", exact: true }).isVisible(),
    chapterChip: await s.getByRole("button", { name: "Bank Reconciliation Statement (7)", exact: true }).isVisible(),
    headlineCount: await s.getByText("1 chapter, 7 files.").isVisible(),
    resultRow: await s.locator("article", { has: s.getByRole("heading", { name: "Bank Reconciliation Statement" }) }).innerText().then(norm),
    downloadNotes: await s.getByRole("link", { name: "Download Bank Reconciliation Statement - Notes.pdf", exact: true }).isVisible(),
  };
  await s.getByRole("button", { name: "Class 11 (1)", exact: true }).click();
  await s.getByRole("button", { name: "MCQs (1)", exact: true }).click();
  const filtered = {
    class11Pressed: await s.getByRole("button", { name: "Class 11 (1)", exact: true }).getAttribute("aria-pressed"),
    mcqsPressed: await s.getByRole("button", { name: "MCQs (1)", exact: true }).getAttribute("aria-pressed"),
    mcqDownloadVisible: await s.getByRole("link", { name: "Download Bank Reconciliation Statement - MCQs.pdf", exact: true }).isVisible(),
    notesDownloadGone: (await s.getByRole("link", { name: "Download Bank Reconciliation Statement - Notes.pdf", exact: true }).count()) === 0,
    chapterChipAfterFilter: await s.getByRole("button", { name: "Bank Reconciliation Statement (1)", exact: true }).isVisible(),
  };
  await s.getByRole("button", { name: "Clear filters" }).click();
  const cleared = {
    queryKept: await input.inputValue(),
    class11Unpressed: await s.getByRole("button", { name: "Class 11 (1)", exact: true }).getAttribute("aria-pressed"),
  };
  await input.fill("quick revision");
  const qr = {
    heading: await s.getByRole("heading", { level: 2, name: "Bank Reconciliation Statement" }).isVisible(),
    quickRevisionDownload: await s.getByRole("link", { name: "Download Bank Reconciliation Statement - Quick Revision.pdf", exact: true }).isVisible(),
  };
  await input.fill("money and banking");
  const mb = {
    heading: await s.getByRole("heading", { level: 2, name: "Money and Banking" }).waitFor({ state: "visible", timeout: 15_000 }).then(() => true).catch(() => false),
    chapterChip: await s.getByRole("button", { name: "Money and Banking (7)", exact: true }).isVisible().catch(() => false),
  };
  await input.fill("zzzznotarealchapter");
  const empty = {
    heading: await s.getByRole("heading", { level: 2, name: "No results" }).isVisible(),
    copy: await s.getByText('Nothing matches "zzzznotarealchapter".').isVisible(),
  };
  result.search = { idle, brs, bank, filtered, cleared, qr, mb, empty };

  // Ctrl+K palette from home
  await s.goto(SITE + "/", { waitUntil: "networkidle" });
  await s.keyboard.press("Control+k");
  const dialog = s.getByRole("dialog", { name: "Search", exact: true });
  const opened = await dialog.waitFor({ state: "visible", timeout: 15_000 }).then(() => true).catch(() => false);
  let found = false;
  let subjectFound = false;
  if (opened) {
    await dialog.getByRole("textbox", { name: "Search" }).fill("bank reconciliation");
    found = await dialog.getByRole("button", { name: /Bank Reconciliation Statement/ }).first().waitFor({ state: "visible", timeout: 15_000 }).then(() => true).catch(() => false);
    await dialog.getByRole("textbox", { name: "Search" }).fill("Accountancy");
    subjectFound = await dialog.getByRole("button", { name: /Accountancy/ }).first().waitFor({ state: "visible", timeout: 15_000 }).then(() => true).catch(() => false);
    await s.keyboard.press("Escape");
  }
  result.palette = { opened, foundChapter: found, foundSubject: subjectFound, closedWithEscape: opened ? (await dialog.count()) === 0 || !(await dialog.isVisible()) : null };
}

/* ---------- 10. keyboard-only download via Enter (deployed, desktop) ---------- */
{
  const kbCtx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  const kb = await kbCtx.newPage();
  await kb.goto(SITE + BRS_PATH, { waitUntil: "networkidle" });
  let focused = false;
  for (let i = 0; i < 60; i += 1) {
    await kb.keyboard.press("Tab");
    const info = await kb.evaluate(() => {
      const el = document.activeElement;
      if (!el) return null;
      const cs = getComputedStyle(el);
      return { href: el.getAttribute("href") || "", download: el.getAttribute("download"), text: (el.textContent || "").trim(), outlineStyle: cs.outlineStyle, outlineWidth: parseFloat(cs.outlineWidth) };
    });
    if (info && info.href === `/api/notes/${notesFile.id}` && info.download !== null) {
      focused = { ...info };
      break;
    }
  }
  let savedInfo = null;
  if (focused) {
    const [download] = await Promise.all([kb.waitForEvent("download", { timeout: 60_000 }), kb.keyboard.press("Enter")]);
    const saved = await download.path();
    const bytes = await readFile(saved);
    savedInfo = { suggested: download.suggestedFilename(), bytes: bytes.length, sha256: sha256(bytes) };
  }
  result.keyboard = {
    focusReachedByTab: focused,
    saved: savedInfo,
    expected: { filename: notesFile.filename, bytes: notesFile.bytes, sha256: notesFile.sha256 },
  };
  await kbCtx.close();
}

/* ---------- 11. new-tab checks in real Chrome: 3 phone + 3 desktop from chapter, search, PYQs ---------- */
{
  const chrome = await chromium.launch({ channel: "chrome", headless: true });
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  async function newTabCheck({ label, device, startPath, file, search }) {
    const ctx = await chrome.newContext({ ...device, acceptDownloads: true });
    const page = await ctx.newPage();
    const downloadsBefore = [];
    let isAfterSave = false;
    ctx.on("download", (d) => { if (!isAfterSave) downloadsBefore.push(d.suggestedFilename()); });
    await page.goto(SITE + startPath, { waitUntil: "networkidle", timeout: 60_000 });
    if (search) {
      await page.getByLabel("Search chapters, subjects and files").fill(search);
      await page.getByRole("link", { name: `Download ${file.filename}`, exact: true }).waitFor({ state: "visible", timeout: 20_000 });
    }
    const row = page.locator("main li.list-row", { has: page.getByRole("link", { name: `Download ${file.filename}`, exact: true }) }).first();
    const nameLink = row.locator("a.file-name");
    const linkInfo = { text: norm(await nameLink.innerText()), href: await nameLink.getAttribute("href"), target: await nameLink.getAttribute("target"), rel: await nameLink.getAttribute("rel") };
    const [popup] = await Promise.all([ctx.waitForEvent("page", { timeout: 25_000 }), nameLink.click()]);
    let inlineResp = null;
    popup.on("response", (r) => { if (r.url().includes("/api/notes/")) inlineResp = { status: r.status(), cd: r.headers()["content-disposition"], ct: r.headers()["content-type"] }; });
    await sleep(3000);
    const popupUrl = popup.url();
    // Fetch the same inline URL through the context to record headers and exact bytes.
    const direct = await ctx.request.get(popupUrl);
    const inlineBody = await direct.body();
    const directInfo = { status: direct.status(), cd: direct.headers()["content-disposition"], ct: direct.headers()["content-type"], bytes: inlineBody.length, sha256: sha256(inlineBody), params: await direct.headers()["x-frame-options"] };
    const ext = () => popup.frames().find((f) => f.url().startsWith("chrome-extension://"));
    let viewerFound = false;
    let saveClicked = null;
    for (let i = 0; i < 20 && !viewerFound; i += 1) {
      const fr = ext();
      if (fr) {
        try {
          const hasViewer = await fr.evaluate(() => !!document.querySelector("#viewer"));
          if (hasViewer) {
            viewerFound = true;
            saveClicked = await fr.evaluate(() => {
              const find = (root) => {
                for (const el of root.querySelectorAll("*")) {
                  const tag = el.tagName.toLowerCase();
                  const id = el.id || "";
                  const label = el.getAttribute("aria-label") || "";
                  if (tag === "cr-icon-button" && (id === "save" || label === "Download")) return el;
                  if (el.shadowRoot) { const r = find(el.shadowRoot); if (r) return r; }
                }
                return null;
              };
              const btn = find(document);
              if (!btn) return { clicked: false, reason: "Download button not found in viewer" };
              btn.click();
              return { clicked: true, tag: btn.tagName.toLowerCase(), id: btn.id || null, label: btn.getAttribute("aria-label") || null };
            });
          }
        } catch (e) { saveClicked = { clicked: false, error: String(e).slice(0, 140) }; }
      }
      if (!viewerFound) await sleep(500);
    }
    let viewerDownload = null;
    if (saveClicked && saveClicked.clicked) {
      isAfterSave = true;
      let dl = await ctx.waitForEvent("download", { timeout: 15000 }).catch(() => null);
      if (!dl) {
        // Some Chrome builds open a small "With your changes / Without your changes" menu first.
        try {
          const fr = ext();
          if (fr) {
            await fr.evaluate(() => {
              const b = [...document.querySelectorAll("button")].find((x) => /without your changes/i.test(x.textContent || ""));
              if (b) b.click();
            });
            dl = await ctx.waitForEvent("download", { timeout: 15000 }).catch(() => null);
          }
        } catch { /* ignore */ }
      }
      if (dl) {
        const p = await dl.path();
        const b = await readFile(p);
        viewerDownload = { suggested: dl.suggestedFilename(), bytes: b.length, sha256: sha256(b) };
      } else {
        viewerDownload = { error: "No download event after clicking the viewer Download button (headless Chrome viewer)" };
      }
    }
    const info = {
      label, device: device.label || "desktop",
      startPath, search: search || null,
      linkInfo,
      popupUrl,
      popupUrlOk: popupUrl === `${SITE}/api/notes/${file.id}?inline=1`,
      autoDownloads: downloadsBefore,
      inlineResp,
      direct: directInfo,
      viewerFound,
      saveClicked,
      viewerDownload,
      expected: { filename: file.filename, bytes: file.bytes, sha256: file.sha256 },
    };
    await ctx.close();
    return info;
  }
  const phone = { ...devices["Pixel 7"] };
  const desktop = { viewport: { width: 1440, height: 900 } };
  try {
    result.newTabs.push(await newTabCheck({ label: "phone chapter: Notes", device: phone, startPath: BRS_PATH, file: notesFile }));
    result.newTabs.push(await newTabCheck({ label: "phone search: MCQs", device: phone, startPath: "/search", file: brs.files.find((f) => f.type === "MCQs"), search: "bank reconciliation" }));
    result.newTabs.push(await newTabCheck({ label: "phone PYQs: Accountancy 2026 Question Paper", device: phone, startPath: "/classes/12/subjects/accountancy/papers", file: paperFile }));
    result.newTabs.push(await newTabCheck({ label: "desktop chapter: Notes", device: desktop, startPath: BRS_PATH, file: notesFile }));
    result.newTabs.push(await newTabCheck({ label: "desktop search: Quick Revision", device: desktop, startPath: "/search", file: brs.files.find((f) => f.type === "Quick Revision"), search: "quick revision" }));
    result.newTabs.push(await newTabCheck({ label: "desktop PYQs: Accountancy 2026 Worked Answers", device: desktop, startPath: "/classes/12/subjects/accountancy/papers", file: papersAcc.years[0].files.find((f) => f.type === "Worked Answers") }));
  } catch (e) {
    result.newTabsError = String(e && e.stack ? e.stack : e).slice(0, 600);
  }
  await chrome.close();
}

/* ---------- 12. signed-out access with a fresh 0-cookie client ---------- */
{
  const anon = await pwRequest.newContext();
  for (const path of [...PUBLIC_PAGES, ...AUTH_PAGES, "/api/notes/" + notesFile.id]) {
    const res = await anon.get(SITE + path, { maxRedirects: 0 });
    const final = res.status() === 307 || res.status() === 302 ? res.headers()["location"] : null;
    if (path.startsWith("/api/notes/")) {
      result.signedOutAccess.push({ path, status: res.status(), bytes: (await res.body()).length });
    } else {
      result.signedOutAccess.push({ path, status: res.status(), redirect: final });
    }
  }
  await anon.dispose();
}

await phoneCtx.close();
await desktopCtx.close();
await browser.close();

/* ---------- verdict + report ---------- */
const axeBad = result.axe.filter((r) => r.violations.length > 0);
const maxOverflow = Math.max(...result.overflow.map((o) => o.overflowPx));
const menuOk = result.menu.opened && result.menu.closed && result.menu.row.height >= 56 && result.menu.row.nameFont >= 18 && result.menu.download.height >= 48 && result.menu.download.sameRow && result.menu.download.rightEdge > result.menu.download.rowRightEdge - 24;
const cp = result.chapterPage;
const chapterOk = cp.pdfRequestsAtLoad.length === 0 && cp.iframeCount === 0 && cp.rows === cp.expectedRows && cp.tabs === 0 && cp.countRowText === 0 && cp.missingNote === 0 && cp.htmlBytes < 300 * 1024 && cp.firstRowHeight >= 56 && cp.firstBtn.height >= 48 && cp.paragraphs === 0 && cp.headerParagraphs === 0 && !cp.descriptionInMain && cp.metaDescription === cp.descriptionExpected && cp.breadcrumbLabels.join(" / ") === "Home / Class 11 / Accountancy / Bank Reconciliation Statement";
const econOk = result.redirects.economics.every((r) => r.status === 301 && r.location === "/classes/12");
const chRedirOk = result.redirects.chapters.length === 15 && result.redirects.chapters.every((r) => r.status === 301 && r.location === r.expected);
const legacyOk = result.redirects.legacy.every((r) => r.status === 307 && r.location === r.expected);
const notFoundBad = result.notFound.filter((r) => r.status !== 404);
const robotsOk = !result.robots.adminMentioned && result.robots.disallow.length > 0 && !result.robots.disallow.some((l) => /admin/i.test(l)) && !!result.robots.sitemapLine;
const sitemapOk = !result.sitemap.hasOldEconomics && result.sitemap.hasEconomicsPapers && result.sitemap.hasAdmin.length === 0 && result.sitemap.hasUnpublishedIp12 === false && result.sitemap.hasAuthPages.length === 0;
const home = result.copy.home;
const homeOk = home.h1 === "Notes for Class 11 and 12 commerce" && home.paragraphMatches && home.heroChildCount === 4 && home.heroLinkInfo.length === 2 && home.primaryButtonsInMain === 1 && home.cards.length === 2 && home.removedPhrases.length === 0 && !home.hasEmDash && !home.hasExclamation && home.badgeCount === 0 && home.startHereCount === 0 && home.headerCtrlK === 0;
const footer = result.copy.footer;
const footerOk = footer.images === 0 && footer.linkCount === 6 && footer.hasCopyright && footer.removedLinks.length === 0 && JSON.stringify(footer.libraryHrefs) === JSON.stringify(["/classes/11", "/classes/12", "/classes/12/papers"]) && JSON.stringify(footer.accountHrefs) === JSON.stringify(["/signup", "/login", "/dashboard"]);
const classOk = result.copy.classPages.every((c) => c.paragraphs === 0 && c.subjectCards === c.expectedSubjects && c.removedPhrases.length === 0 && c.eyebrowCount <= 1);
const pyqs = result.copy.pyqs;
const pyqsOk = pyqs.h1 === "PYQs" && pyqs.title.startsWith("PYQs |") && pyqs.cards.length === manifest.papers.subjects.length && pyqs.paragraphs === 0 && pyqs.hasIndexCard === 0 && pyqs.strayText.length === 0 && pyqs.fileRows === 0 && pyqs.class11Links === 0 && pyqs.eyebrowCount <= 1;
const ps = result.copy.paperSubject;
const paperOk = ps.yearHeadings.join(",") === ps.expectedYears.join(",") && !ps.hasIndexText && ps.indexCards === 0 && ps.years.every((y, i) => y.rows.length === papersAcc.years[i].files.length && y.rows.every((r) => r.rowHeight >= 56 && r.btnHeight >= 48 && r.downloadRightGap <= 24 && r.downloadRightGap >= 0));
const scanOk = result.copy.scan.length === 0;
const eyebrowOk = result.copy.eyebrow.every((e) => e.count <= 1);
const primaryOk = result.copy.primaryButtons.every((b) => b.count <= 1);
const libsOk = result.libraries.every((l) => l.chapters === l.manifestChapters && l.linksAreChapterRowsOnly && l.breadcrumbLinks >= 1 && l.paragraphs === 0 && !l.hasIndexMention && !l.hasIndexHref && !l.hasShortfallNote);
const searches = result.search;
const searchOk = searches.idle.class11Chip && searches.idle.class12Chip && searches.brs.noResultsHeading && searches.brs.emptyCopy && searches.brs.brsChapterLinks === 0 && searches.bank.class11 && searches.bank.class12 && searches.bank.mcqs && searches.bank.chapterChip && searches.bank.headlineCount && searches.bank.downloadNotes && searches.filtered.mcqDownloadVisible && searches.filtered.notesDownloadGone && searches.filtered.chapterChipAfterFilter && searches.cleared.queryKept === "bank reconciliation" && searches.qr.quickRevisionDownload && searches.mb.heading && searches.empty.heading && searches.empty.copy;
const paletteOk = result.palette.opened && result.palette.foundChapter && result.palette.foundSubject;
const kb = result.keyboard;
const kbOk = !!kb.focusReachedByTab && !!kb.saved && kb.saved.suggested === kb.expected.filename && kb.saved.bytes === kb.expected.bytes && kb.saved.sha256 === kb.expected.sha256;
const tabOk = (t) => t.popupUrlOk && t.autoDownloads.length === 0 && t.direct.status === 200 && /^inline;/.test(t.direct.cd || "") && t.direct.sha256 === t.expected.sha256 && t.inlineResp && t.inlineResp.status === 200 && t.viewerFound && t.viewerDownload && t.viewerDownload.suggested === t.expected.filename && t.viewerDownload.bytes === t.expected.bytes && t.viewerDownload.sha256 === t.expected.sha256;
const newTabsOk = result.newTabs.length === 6 && result.newTabs.every(tabOk);
const miss = result.missingFile;
const missingOk = miss.status === 404 && /text\/plain/.test(miss.contentType || "") && miss.body === "The file could not be found." && !miss.startsWithPdf;
const signedOutOk = result.signedOutAccess.every((r) => r.status === 200 || r.status === 206);
const allOk = axeBad.length === 0 && maxOverflow <= 0 && menuOk && chapterOk && econOk && chRedirOk && legacyOk && notFoundBad.length === 0 && robotsOk && sitemapOk && homeOk && footerOk && classOk && pyqsOk && paperOk && scanOk && eyebrowOk && primaryOk && libsOk && searchOk && paletteOk && kbOk && newTabsOk && missingOk && signedOutOk && !result.newTabsError;

result.summary = {
  allOk,
  axePagesScanned: result.axe.length, axePagesWithViolations: axeBad.length,
  maxOverflowPx: maxOverflow, menuOk, chapterOk, econOk, chRedirOk, legacyOk,
  notFoundAll404: notFoundBad.length === 0, robotsOk, sitemapOk, homeOk, footerOk, classOk, pyqsOk, paperOk, scanOk, eyebrowOk, primaryOk, libsOk, searchOk, paletteOk, kbOk, newTabsOk, missingOk, signedOutOk,
};

const yes = (b) => (b ? "PASS" : "FAIL");
const md = [
  "# Deployed site checks (non-download)",
  "",
  `Generated ${result.generatedAt} against ${SITE}. Output of \`scripts/notes/verify-live.mjs\`; do not edit by hand.`,
  "",
  `Overall: **${allOk ? "PASS" : "FAIL"}**`,
  "",
  "## Accessibility (axe, WCAG 2.0/2.1/2.2 A+AA)",
  "",
  `- Pages scanned: **${result.axe.length}** (${PAGES.length} pages x desktop 1440x900 and phone Pixel 7)`,
  `- Pages with violations: **${axeBad.length}**`,
  ...(axeBad.length ? axeBad.map((r) => `  - ${r.path} (${r.viewport}): ${r.violations.join(", ")}`) : []),
  `- One uppercase eyebrow at most per page: ${yes(eyebrowOk)} (${result.copy.eyebrow.map((e) => `${e.path}=${e.count}`).join(", ")})`,
  `- One blue primary action at most per page: ${yes(primaryOk)} (${result.copy.primaryButtons.map((e) => `${e.path}=${e.count}`).join(", ")})`,
  "",
  "## Mobile layout (phone context, widths 360 / 390 / 414 px)",
  "",
  `- Measurements: ${result.overflow.length}; largest sideways scroll: **${maxOverflow} px** (${yes(maxOverflow <= 0)})`,
  `- Mobile menu at 360 px: expanded before=${result.menu.expandedBefore}, open=${result.menu.expandedOpen} (visible ${result.menu.opened}), closed=${result.menu.expandedClosed} (removed ${result.menu.closed}); links: ${result.menu.links.map((l) => `${l.name}=${l.actual === l.href ? "ok" : "BAD(" + l.actual + ")"}`).join(", ")}`,
  `- Chapter row at 360 px: height **${Math.round(result.menu.row.height)} px**, name font **${result.menu.row.nameFont} px**; Download button **${Math.round(result.menu.download.width)} x ${Math.round(result.menu.download.height)} px**, same row as name: ${result.menu.download.sameRow}, right edge ${Math.round(result.menu.download.rightEdge)} vs row right edge ${Math.round(result.menu.download.rowRightEdge)} -> ${yes(menuOk)}`,
  "",
  "## Chapter page (BRS, desktop)",
  "",
  `- /api/notes or .pdf requests on load: **${cp.pdfRequestsAtLoad.length}**; iframes: ${cp.iframeCount}; HTML size: **${cp.htmlBytes.toLocaleString("en-US")} bytes**; inline critical CSS present: ${cp.htmlHasInlineStyle}; external stylesheet links: ${cp.htmlCssLinks}`,
  `- h1: "${cp.h1}"; rows: ${cp.rows} of ${cp.expectedRows}; paragraphs: ${cp.paragraphs}; tabs: ${cp.tabs}; count row text: ${cp.countRowText}; missing-files note: ${cp.missingNote}; eyebrow in header: ${cp.eyebrowInHeader}`,
  `- Description: paragraph under title removed (in main: ${cp.descriptionInMain}; header paragraphs: ${cp.headerParagraphs}); meta description equals chapter description: ${cp.metaDescription === cp.descriptionExpected}`,
  `- Breadcrumbs (desktop): ${cp.breadcrumbLabels.join(" / ")} -> ${yes(cp.breadcrumbLabels.join(" / ") === "Home / Class 11 / Accountancy / Bank Reconciliation Statement")}`,
  `- First row: ${Math.round(cp.firstRowHeight)} px tall; Download button ${Math.round(cp.firstBtn.width)} x ${Math.round(cp.firstBtn.height)} px, right edge ${Math.round(cp.firstBtn.rightEdge)} vs row right edge ${Math.round(cp.firstBtn.rowRightEdge)}`,
  `- Row shape: ${JSON.stringify(cp.rowShape)}`,
  "",
  "## Redirects (301 for the split Economics library, 307 for legacy app paths)",
  "",
  `- \`/classes/12/subjects/economics\`: ${result.redirects.economics.map((r) => `${r.status} -> ${r.location}`).join(", ")} ${yes(econOk)}`,
  ...result.redirects.chapters.map((r) => `- \`${r.path}\`: ${r.status} -> ${r.location}${r.location === r.expected ? "" : " (expected " + r.expected + ")"}`),
  `- Chapter redirects: ${result.redirects.chapters.filter((r) => r.status === 301 && r.location === r.expected).length}/15 permanent -> ${yes(chRedirOk)}`,
  ...result.redirects.legacy.map((r) => `- \`${r.path}\`: ${r.status} -> ${r.location} (expected ${r.expected})`),
  `- Legacy redirects: ${yes(legacyOk)}`,
  "",
  "## Real 404s",
  "",
  "| Path | Status |",
  "| --- | --- |",
  ...result.notFound.map((r) => `| \`${r.path}\` | ${r.status} |`),
  "",
  `All 404: **${yes(notFoundBad.length === 0)}**`,
  "",
  "## robots.txt and sitemap.xml",
  "",
  "- robots.txt:",
  "```",
  ...result.robots.body,
  "```",
  `- robots mentions admin: ${result.robots.adminMentioned}; Disallow lines: ${result.robots.disallow.join(", ")}`,
  `- sitemap entries: **${result.sitemap.entries}**; old \`/classes/12/subjects/economics\`: ${result.sitemap.hasOldEconomics ? "PRESENT (BAD)" : "absent"}; \`/classes/12/subjects/economics/papers\`: ${result.sitemap.hasEconomicsPapers ? "present" : "MISSING"}; admin entries: ${JSON.stringify(result.sitemap.hasAdmin)}; unpublished IP-12 chapter: ${result.sitemap.hasUnpublishedIp12 ? "PRESENT (BAD)" : "absent"}; auth/dashboard pages: ${JSON.stringify(result.sitemap.hasAuthPages)}`,
  `- New library sitemap URLs: ${result.sitemap.hasNewLibraries.map((x) => `${x.slug}=${x.count}`).join(", ")}`,
  `- New chapter URLs in sitemap: ${result.sitemap.hasNewChapters.map((x) => `${x.needle.split("/").slice(-3, -1).join("/")}=${x.count}`).join(", ")}`,
  "",
  "## Copy checks",
  "",
  `- Home: h1 "${home.h1}"; paragraph matches fixed copy: ${yes(home.paragraphMatches)}; hero elements (h1+p+links): ${home.heroChildCount}; hero links: ${home.heroLinkInfo.map((l) => `"${l.name}" -> ${l.href}`).join(", ")}; primary buttons in main: ${home.primaryButtonsInMain}; class cards: ${home.cards.map((c) => `${c.href} "${c.text}"`).join(" | ")}; removed phrases present: ${JSON.stringify(home.removedPhrases)}; em dash: ${home.hasEmDash}; exclamation: ${home.hasExclamation}; badges: ${home.badgeCount}; Start here: ${home.startHereCount}; header Ctrl K: ${home.headerCtrlK} -> ${yes(homeOk)}`,
  `- Footer: images ${footer.images}; links ${footer.linkCount}; Library ${JSON.stringify(footer.libraryLinks)} ${JSON.stringify(footer.libraryHrefs)}; Account ${JSON.stringify(footer.accountLinks)} ${JSON.stringify(footer.accountHrefs)}; copyright: ${footer.hasCopyright}; removed links: ${JSON.stringify(footer.removedLinks)} -> ${yes(footerOk)}`,
  ...result.copy.classPages.map((c) => `- Class ${c.cls}: h1 "${c.h1}", paragraphs ${c.paragraphs}, subject cards ${c.subjectCards}/${c.expectedSubjects}, removed phrases ${JSON.stringify(c.removedPhrases)}, eyebrow ${c.eyebrowCount} -> cards: ${c.names.map((n) => `${n.text}->${n.href}`).join(" | ")}`),
  `- Class pages: ${yes(classOk)}`,
  `- PYQs hub: h1 "${pyqs.h1}", title "${pyqs.title}", cards ${pyqs.cards.length} (${pyqs.cards.map((c) => `${c.text}->${c.href}`).join(" | ")}), paragraphs ${pyqs.paragraphs}, index cards ${pyqs.hasIndexCard}, stray text ${JSON.stringify(pyqs.strayText)}, rows ${pyqs.fileRows}, class 11 links ${pyqs.class11Links} -> ${yes(pyqsOk)}`,
  `- Paper subject: h1 "${ps.h1}", year headings ${JSON.stringify(ps.yearHeadings)} (expected ${JSON.stringify(ps.expectedYears)}), index text ${ps.hasIndexText}, index cards ${ps.indexCards}; per-year rows/order: ${ps.years.map((y) => `${y.year}: ${y.rows.map((r) => r.name + (r.labelCount ? ` [${r.label}]` : "") + ` (${Math.round(r.rowHeight)}/${Math.round(r.btnHeight)}/${r.downloadRightGap == null ? "-" : Math.round(r.downloadRightGap)}px)`).join("; ")}`).join(" || ")} -> ${yes(paperOk)}`,
  `- Forbidden wording / em dash / exclamation across ${PAGES.length} pages: ${scanOk ? "none found" : JSON.stringify(result.copy.scan)} -> ${yes(scanOk)}`,
  "",
  "## Libraries: every chapter listed, chapter names only",
  "",
  "| Class | Subject | Chapters | Manifest | Names match | Only chapter links | Breadcrumb links | Paragraphs | Index mention | Index href | Shortfall note |",
  "| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |",
  ...result.libraries.map((l) => `| ${l.cls} | ${l.slug} | ${l.chapters} | ${l.manifestChapters} | ${l.namesMatch} | ${l.linksAreChapterRowsOnly} | ${l.breadcrumbLinks} | ${l.paragraphs} | ${l.hasIndexMention} | ${l.hasIndexHref} | ${l.hasShortfallNote} |`),
  "",
  `All libraries ok: **${yes(libsOk)}**`,
  "",
  "## Search and Ctrl+K palette",
  "",
  `- Idle: Class 11 (89) ${searches.idle.class11Chip}, Class 12 (91) ${searches.idle.class12Chip}, heading "Search by name" ${searches.idle.heading}, browse links ${searches.idle.browse11} / ${searches.idle.browse12}`,
  `- "brs": No results ${searches.brs.noResultsHeading}, plain copy ${searches.brs.emptyCopy}, chapter links ${searches.brs.brsChapterLinks}`,
  `- "bank reconciliation": Class 11 (1) ${searches.bank.class11}, Class 12 (0) ${searches.bank.class12}, Accountancy (1) count ${searches.bank.accountancy}, MCQs (1) ${searches.bank.mcqs}, chapter chip (7) ${searches.bank.chapterChip}, "1 chapter, 7 files." ${searches.bank.headlineCount}, Notes download ${searches.bank.downloadNotes}`,
  `  - result row text: ${searches.bank.resultRow}`,
  `- Filter Class 11 + MCQs: pressed ${searches.filtered.class11Pressed}/${searches.filtered.mcqsPressed}, MCQs download visible ${searches.filtered.mcqDownloadVisible}, Notes download gone ${searches.filtered.notesDownloadGone}, chapter chip (1) ${searches.filtered.chapterChipAfterFilter}`,
  `- Clear filters: query kept "${searches.cleared.queryKept}", Class 11 unpressed ${searches.cleared.class11Unpressed}`,
  `- "quick revision": chapter heading ${searches.qr.heading}, Quick Revision download ${searches.qr.quickRevisionDownload}`,
  `- "money and banking": chapter heading ${searches.mb.heading}, chip (7) ${searches.mb.chapterChip}`,
  `- Empty state "zzzznotarealchapter": heading ${searches.empty.heading}, copy ${searches.empty.copy}`,
  `-> ${yes(searchOk)}`,
  `- Ctrl+K palette: opened ${result.palette.opened}, found chapter ${result.palette.foundChapter}, found subject "Accountancy" ${result.palette.foundSubject}, closed with Escape ${result.palette.closedWithEscape} -> ${yes(paletteOk)}`,
  "",
  "## Keyboard-only download (deployed, desktop)",
  "",
  `- Tab reached the Download link (focus ring ${result.keyboard.focusReachedByTab ? `${result.keyboard.focusReachedByTab.outlineStyle} ${result.keyboard.focusReachedByTab.outlineWidth}px` : "NOT REACHED"}); Enter saved \`${kb.saved?.suggested}\`, ${kb.saved?.bytes?.toLocaleString("en-US")} bytes, SHA-256 \`${kb.saved?.sha256}\` vs manifest \`${kb.expected.sha256}\` -> ${yes(kbOk)}`,
  "",
  "## New-tab checks (real Chrome, 3 phone + 3 desktop)",
  "",
  ...(result.newTabsError ? [`- Error: \`${result.newTabsError.split("\n")[0]}\``] : []),
  ...result.newTabs.map((t) => `- **${t.label}** (${t.device}): link "${t.linkInfo.text}" target=${t.linkInfo.target} rel=${t.linkInfo.rel} -> new tab \`${t.popupUrl.replace(SITE, "")}\` (exact inline URL: ${t.popupUrlOk}); automatic downloads: ${JSON.stringify(t.autoDownloads)}; inline response: ${JSON.stringify(t.direct.cd)} ${t.direct.status}, ${t.direct.bytes.toLocaleString("en-US")} bytes, SHA-256 ${t.direct.sha256 === t.expected.sha256 ? "matches manifest" : "MISMATCH"}; Chrome viewer found: ${t.viewerFound}; viewer Download button clicked: ${t.saveClicked?.clicked ? `${t.saveClicked.tag} ${t.saveClicked.label || t.saveClicked.id || ""}`.trim() : JSON.stringify(t.saveClicked)}; saved by viewer: ${t.viewerDownload ? (t.viewerDownload.error ? t.viewerDownload.error : `\`${t.viewerDownload.suggested}\`, ${t.viewerDownload.bytes.toLocaleString("en-US")} bytes, SHA-256 ${t.viewerDownload.sha256 === t.expected.sha256 ? "matches manifest" : "MISMATCH"} vs \`${t.expected.filename}\``) : "not attempted"} -> ${yes(tabOk(t))}`),
  `- All 6 new-tab checks: **${yes(newTabsOk)}**`,
  "",
  "## Missing-file message and signed-out access",
  "",
  `- \`/api/notes/no-such-file-id\`: HTTP ${miss.status}, \`${miss.contentType}\`, body "${miss.body}", starts with %PDF: ${miss.startsWithPdf} -> ${yes(missingOk)}`,
  `- Fresh 0-cookie client: ${result.signedOutAccess.filter((r) => r.status === 200).length}/${result.signedOutAccess.length} URLs returned 200 with no redirect (public pages, auth pages and one direct file download); non-200: ${JSON.stringify(result.signedOutAccess.filter((r) => r.status !== 200))}`,
  "",
  "## Checks",
  "",
  ...Object.entries(result.summary).filter(([k]) => k !== "allOk").map(([k, v]) => `- ${typeof v === "boolean" ? (v ? "PASS" : "FAIL") : k + "=" + v} ${typeof v === "boolean" ? k : ""}`.trim()),
  "",
].join("\n");

await writeFile(`${DATA_DIR}/notes-site-checks.md`, md, "utf8");
await writeFile(`${DATA_DIR}/notes-site-checks.json`, JSON.stringify(result, null, 2) + "\n", "utf8");
console.log(`live checks: ${allOk ? "PASS" : "FAIL"} — axe ${result.axe.length}/${axeBad.length} bad, overflow ${maxOverflow}px, menu ${yes(menuOk)}, chapter ${yes(chapterOk)}, econ ${yes(econOk && chRedirOk && legacyOk)}, 404s ${yes(notFoundBad.length === 0)}, robots ${yes(robotsOk)}, sitemap ${yes(sitemapOk)}, home ${yes(homeOk)}, footer ${yes(footerOk)}, class ${yes(classOk)}, pyqs ${yes(pyqsOk)}, paper ${yes(paperOk)}, scan ${yes(scanOk)}, eyebrow ${yes(eyebrowOk)}, primary ${yes(primaryOk)}, libs ${yes(libsOk)}, search ${yes(searchOk)}, palette ${yes(paletteOk)}, kb ${yes(kbOk)}, newTabs ${yes(newTabsOk)} (${result.newTabs.length}), missing ${yes(missingOk)}, signedOut ${yes(signedOutOk)}`);
if (!allOk) process.exitCode = 1;
