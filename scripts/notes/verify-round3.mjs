// Round 3 checks on the DEPLOYED site at 390 px and 1440 px:
// dark theme on every page (public, auth and signed-in dashboard pages), no light
// panels anywhere (including the open mobile menu and command palette), text
// contrast >= 4.5:1, nothing under 15 px, .btn-download accent fill + border +
// white text + #0055ad hover, chapter description removed from the page and kept
// in the meta description for all 180 chapters, breadcrumb trails (full on
// desktop, parent-only on phones, 44 px tap height, current page not a link, no
// breadcrumbs on other pages), axe and horizontal overflow.
//
// Run: node scripts/notes/verify-round3.mjs
// Env: NOTES_SITE_URL (default https://cs-commerce-students.vercel.app)
// Output: data/notes-round3-proof.md, data/notes-round3-proof.json,
//         data/screens/round3/*.png

import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium, devices } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { DATA_DIR } from "./lib.mjs";

const SITE = (process.env.NOTES_SITE_URL || "https://cs-commerce-students.vercel.app").replace(/\/+$/, "");
const REPO = path.dirname(DATA_DIR);
const SCREENS = path.join(DATA_DIR, "screens", "round3");
const BRS_PATH = "/classes/11/subjects/accountancy/chapters/bank-reconciliation-statement";

const manifest = JSON.parse(await readFile(path.join(DATA_DIR, "notes-manifest.json"), "utf8"));
const descriptions = JSON.parse(await readFile(path.join(DATA_DIR, "notes-descriptions.json"), "utf8"));

const norm = (s) => String(s ?? "").replace(/\s+/g, " ").trim();
const mdCell = (s) => norm(s).replace(/\|/g, "/");
const yes = (v) => (v ? "PASS" : "FAIL");

const ACCENT = "rgb(0, 102, 204)";
const ACCENT_HOVER = "rgb(0, 85, 173)";
const WHITE = "rgb(255, 255, 255)";
const BG = "rgb(14, 14, 16)";
const SURFACE = "rgb(28, 28, 30)";
const FG = "rgb(245, 245, 247)";
const MUTED = "rgb(168, 168, 174)";

const classes = ["11", "12"].map((cls) => ({ cls }));
const subjects = [];
for (const cls of ["11", "12"]) {
  for (const s of manifest.classes[cls].subjects) subjects.push({ cls, subject: s, path: `/classes/${cls}/subjects/${s.slug}` });
}
const chapters = [];
for (const cls of ["11", "12"]) {
  for (const s of manifest.classes[cls].subjects) {
    for (const ch of s.chapters) {
      const key = `${cls}/${s.slug}/${ch.slug}`;
      chapters.push({
        cls,
        subject: s,
        chapter: ch,
        key,
        path: `/classes/${cls}/subjects/${s.slug}/chapters/${ch.slug}`,
        expectedDescription: descriptions[key]?.text || "",
      });
    }
  }
}

const STATIC_PAGES = [
  { path: "/", name: "home", kind: "home", axe: true, shot: true },
  { path: "/classes/12/papers", name: "pyqs", kind: "pyqs", axe: true, shot: true },
  { path: "/classes/12/subjects/accountancy/papers", name: "paper-subject", kind: "paper-subject", axe: true, shot: true, expectButtons: true },
  { path: "/search", name: "search", kind: "search", axe: true, shot: false },
  { path: "/login", name: "login", kind: "auth", axe: true, shot: true },
  { path: "/signup", name: "signup", kind: "auth", axe: true, shot: false },
  { path: "/forgot-password", name: "forgot-password", kind: "auth", axe: false, shot: false },
  { path: "/reset-password", name: "reset-password", kind: "auth", axe: false, shot: false },
  { path: "/not-a-real-page", name: "not-found", kind: "not-found", axe: true, shot: true },
];

const DASHBOARD_PAGES = [
  { path: "/dashboard", name: "dashboard", axe: true, shot: true },
  { path: "/dashboard/bookmarks", name: "dashboard-bookmarks", axe: false, shot: false },
  { path: "/dashboard/notes", name: "dashboard-notes", axe: false, shot: false },
  { path: "/dashboard/notifications", name: "dashboard-notifications", axe: false, shot: false },
  { path: "/dashboard/planner", name: "dashboard-planner", axe: false, shot: false },
  { path: "/dashboard/settings", name: "dashboard-settings", axe: true, shot: false },
  { path: "/onboarding", name: "onboarding", axe: false, shot: false },
];

const THEME_MEASURE = () => {
  const parse = (s) => {
    const m = /rgba?\(([^)]+)\)/.exec(s || "");
    if (!m) return null;
    const p = m[1].split(/[,\s/]+/).filter(Boolean).map(Number);
    return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
  };
  const blend = (fg, bg) => ({
    r: fg.r * fg.a + bg.r * (1 - fg.a),
    g: fg.g * fg.a + bg.g * (1 - fg.a),
    b: fg.b * fg.a + bg.b * (1 - fg.a),
    a: 1,
  });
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
      .replace(/\s+/g, " ")
      .trim();
  const SKIP = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE", "OPTION", "OPTGROUP"]);
  const root = document.documentElement;
  const rootCs = getComputedStyle(root);
  const body = document.body;
  const bodyCs = getComputedStyle(body);
  const bodyBgRaw = parse(bodyCs.backgroundColor);
  const bodyRgb = bodyBgRaw && bodyBgRaw.a >= 1 ? bodyBgRaw : { r: 14, g: 14, b: 16, a: 1 };
  const probe = document.createElement("span");
  probe.style.cssText = "position:absolute;left:-9999px;top:0;visibility:hidden";
  body.appendChild(probe);
  const token = (name) => {
    probe.style.color = `var(${name})`;
    return getComputedStyle(probe).color;
  };
  const tokens = {
    bg: token("--bg"),
    surface: token("--surface"),
    accent: token("--accent"),
    fg: token("--fg"),
    muted: token("--muted"),
  };
  probe.remove();
  const effectiveBg = (el) => {
    const stack = [];
    let cur = el;
    while (cur && cur.nodeType === 1) {
      const c = parse(getComputedStyle(cur).backgroundColor);
      if (c && c.a > 0) {
        stack.push(c);
        if (c.a >= 1) break;
      }
      cur = cur.parentElement;
    }
    let bg = bodyRgb;
    for (const c of stack.reverse()) bg = blend(c, bg);
    return bg;
  };

  // Any visible element with a painted, light background counts as a light panel.
  const lightPanels = [];
  let lightPanelCount = 0;
  for (const el of document.querySelectorAll("body *")) {
    if (SKIP.has(el.tagName)) continue;
    if (!visible(el)) continue;
    const c = parse(getComputedStyle(el).backgroundColor);
    if (c && c.a > 0.5 && lum(c) > 0.5) {
      lightPanelCount += 1;
      if (lightPanels.length < 8) {
        const r = el.getBoundingClientRect();
        lightPanels.push(
          `${el.tagName.toLowerCase()}.${String(el.className || "").slice(0, 40)} ${Math.round(r.width)}x${Math.round(r.height)} ${getComputedStyle(el).backgroundColor}`,
        );
      }
    }
  }

  const rows = [];
  const below = [];
  const fontIssues = [];
  let fontIssueCount = 0;
  let minFont = 999;
  let minFontInfo = null;
  for (const el of [body, ...document.querySelectorAll("body *")]) {
    if (!(el instanceof HTMLElement)) continue;
    if (SKIP.has(el.tagName)) continue;
    if (!visible(el)) continue;
    const text = ownText(el);
    if (!text) continue;
    const cs = getComputedStyle(el);
    const fs = parseFloat(cs.fontSize);
    if (fs < minFont) {
      minFont = fs;
      minFontInfo = { tag: el.tagName.toLowerCase(), text: text.slice(0, 36), fontSize: fs };
    }
    if (fs < 15) {
      fontIssueCount += 1;
      if (fontIssues.length < 8) fontIssues.push({ text: text.slice(0, 36), fontSize: fs, cls: String(el.className || "").slice(0, 40) });
    }
    const fgRaw = parse(cs.color);
    if (!fgRaw) continue;
    const bg = effectiveBg(el);
    const opacity = Number(cs.opacity);
    const fg = blend({ ...fgRaw, a: fgRaw.a * (Number.isFinite(opacity) ? opacity : 1) }, bg);
    const cr = ratio(fg, bg);
    const bold = Number(cs.fontWeight) >= 700;
    const large = fs >= 24 || (bold && fs >= 18.66);
    const need = large ? 3 : 4.5;
    const row = {
      text: text.slice(0, 44),
      fontSize: fs,
      color: cs.color,
      bg: `rgb(${Math.round(bg.r)}, ${Math.round(bg.g)}, ${Math.round(bg.b)})`,
      ratio: Math.round(cr * 100) / 100,
      need,
      large,
    };
    rows.push(row);
    if (cr < need) below.push(row);
  }
  const normalRows = rows.filter((r) => r.need === 4.5);
  const minContrast = rows.reduce((m, r) => Math.min(m, r.ratio), 99);
  const minNormalContrast = normalRows.reduce((m, r) => Math.min(m, r.ratio), 99);
  const bodyFg = parse(bodyCs.color) || { r: 245, g: 245, b: 247, a: 1 };
  const bodyContrast = Math.round(ratio(bodyFg, bodyRgb) * 100) / 100;

  const btn = document.querySelector("a.btn-download");
  const btnTheme = btn
    ? (() => {
        const cs = getComputedStyle(btn);
        return {
          bg: cs.backgroundColor,
          color: cs.color,
          borderTopColor: cs.borderTopColor,
          borderLeftColor: cs.borderLeftColor,
          count: document.querySelectorAll("a.btn-download").length,
        };
      })()
    : null;
  const dialog = document.querySelector('[role="dialog"]');
  const dialogPanel = dialog ? dialog.firstElementChild : null;
  const mobileMenu = document.querySelector("#mobile-menu");
  return {
    colorScheme: rootCs.colorScheme,
    colorSchemeMeta: document.querySelector('meta[name="color-scheme"]')?.getAttribute("content") || null,
    themeColorMeta: document.querySelector('meta[name="theme-color"]')?.getAttribute("content") || null,
    tokens,
    bodyBg: bodyCs.backgroundColor,
    bodyFontSize: parseFloat(bodyCs.fontSize),
    bodyLineHeightRatio:
      bodyCs.lineHeight === "normal" ? null : Math.round((parseFloat(bodyCs.lineHeight) / parseFloat(bodyCs.fontSize)) * 100) / 100,
    bodyContrast,
    lightPanelCount,
    lightPanels,
    contrastChecked: rows.length,
    minContrast,
    minNormalContrast,
    belowCount: below.length,
    below: below.slice(0, 8),
    minFont,
    minFontInfo,
    fontIssueCount,
    fontIssues,
    overflowPx: Math.round((document.documentElement.scrollWidth - window.innerWidth) * 100) / 100,
    mainBreadcrumbCount: document.querySelectorAll('main nav[aria-label="Breadcrumb"]').length,
    allBreadcrumbCount: document.querySelectorAll('nav[aria-label="Breadcrumb"]').length,
    btnTheme,
    dialogBg: dialog ? getComputedStyle(dialog).backgroundColor : null,
    dialogPanelBg: dialogPanel ? getComputedStyle(dialogPanel).backgroundColor : null,
    mobileMenuBg: mobileMenu ? getComputedStyle(mobileMenu).backgroundColor : null,
    h1: String(document.querySelector("main h1")?.textContent || "").replace(/\s+/g, " ").trim().slice(0, 80),
  };
};

const READ_BREADCRUMBS = () => {
  const n = (s) => String(s || "").replace(/\s+/g, " ").trim();
  const nav = document.querySelector('main nav[aria-label="Breadcrumb"]');
  if (!nav) return null;
  const all = [...nav.querySelectorAll("li")].map((li) => {
    const cs = getComputedStyle(li);
    const r = li.getBoundingClientRect();
    const isVisible = cs.display !== "none" && cs.visibility !== "hidden" && r.width > 0 && r.height > 0;
    const a = li.querySelector("a");
    const cur = li.querySelector('[aria-current="page"]');
    const target = a || cur;
    const tr = target ? target.getBoundingClientRect() : null;
    const tcs = target ? getComputedStyle(target) : null;
    return {
      visible: isVisible,
      label: target ? n(target.textContent) : "",
      tag: target ? target.tagName.toLowerCase() : null,
      href: a ? a.getAttribute("href") : null,
      current: cur ? n(cur.textContent) : null,
      currentIsLink: cur ? Boolean(cur.closest("a")) : false,
      height: tr ? Math.round(tr.height * 10) / 10 : 0,
      minHeight: tcs ? tcs.minHeight : null,
    };
  });
  const visible = all.filter((x) => x.visible);
  const separators = [...nav.querySelectorAll('li > span[aria-hidden="true"]')].filter((s) => {
    const cs = getComputedStyle(s);
    const r = s.getBoundingClientRect();
    return cs.display !== "none" && cs.visibility !== "hidden" && r.width > 0;
  }).length;
  return {
    allCount: all.length,
    visible: visible.map((v) => ({
      label: v.label,
      tag: v.tag,
      href: v.href,
      current: v.current,
      currentIsLink: v.currentIsLink,
      height: v.height,
      minHeight: v.minHeight,
    })),
    separatorsVisible: separators,
    anchorsWithAriaCurrent: nav.querySelectorAll("a[aria-current]").length,
    currentCount: nav.querySelectorAll('[aria-current="page"]').length,
    navBg: getComputedStyle(nav).backgroundColor,
  };
};

const READ_BUTTONS = () => {
  const read = (a) => {
    const cs = getComputedStyle(a);
    const r = a.getBoundingClientRect();
    return {
      bg: cs.backgroundColor,
      color: cs.color,
      borderTop: cs.borderTopColor,
      borderRight: cs.borderRightColor,
      borderBottom: cs.borderBottomColor,
      borderLeft: cs.borderLeftColor,
      borderTopWidth: cs.borderTopWidth,
      borderTopStyle: cs.borderTopStyle,
      height: Math.round(r.height * 10) / 10,
      width: Math.round(r.width * 10) / 10,
    };
  };
  const all = [...document.querySelectorAll("a.btn-download")];
  return { count: all.length, items: all.map(read) };
};

const READ_HOVERED_BUTTON = (a) => {
  const cs = getComputedStyle(a);
  return {
    bg: cs.backgroundColor,
    color: cs.color,
    borderTop: cs.borderTopColor,
    borderRight: cs.borderRightColor,
    borderBottom: cs.borderBottomColor,
    borderLeft: cs.borderLeftColor,
  };
};

const READ_DESCRIPTION = () => {
  const n = (s) => String(s || "").replace(/\s+/g, " ").trim();
  const main = document.querySelector("main");
  const header = main ? main.querySelector("header") : null;
  return {
    h1: n(main?.querySelector("h1")?.textContent || ""),
    meta: document.querySelector('meta[name="description"]')?.getAttribute("content") || "",
    headerPs: header ? [...header.querySelectorAll("p")].map((p) => n(p.textContent)) : [],
    mainPs: main ? main.querySelectorAll("p").length : -1,
    mainText: n(main?.innerText || ""),
  };
};

async function readTestCreds() {
  try {
    const txt = await readFile(path.join(REPO, ".env.test.local"), "utf8");
    const map = {};
    for (const line of txt.split(/\r?\n/)) {
      const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
      if (m) map[m[1]] = m[2].trim();
    }
    return { email: map.E2E_STUDENT_A_EMAIL || "", password: map.CS_TEST_PASSWORD || "" };
  } catch {
    return { email: "", password: "" };
  }
}

const out = {
  site: SITE,
  generatedAt: "",
  viewports: ["desktop-1440", "phone-390"],
  screenshots: [],
  failures: [],
  theme: [],
  axe: [],
  buttons: [],
  descriptions: [],
  breadcrumbs: [],
  overlays: [],
  dashboardAuth: null,
};
const failures = out.failures;

const browser = await chromium.launch();

/* Login once (student A) so the signed-in dashboard pages can be checked at both widths. */
const creds = await readTestCreds();
let authState = null;
{
  if (!creds.email || !creds.password) {
    out.dashboardAuth = { ok: false, reason: "test credentials not found in .env.test.local" };
  } else {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    let lastAlert = "";
    let attempts = 0;
    // networkidle lets React hydrate before the click; a click on the server HTML
    // before hydration would only submit the form natively. Retry once or twice if
    // the first attempt still raced a cold page.
    for (attempts = 1; attempts <= 3 && !authState; attempts += 1) {
      try {
        await page.goto(SITE + "/login", { waitUntil: "networkidle", timeout: 60_000 });
        await page.locator("#email").fill(creds.email);
        await page.locator("#pw").fill(creds.password);
        await page.getByRole("button", { name: "Log in", exact: true }).click();
        await page.waitForURL((u) => new URL(u).pathname === "/dashboard", { timeout: 20_000 });
        await page.getByRole("heading", { name: "My subjects" }).waitFor({ state: "visible", timeout: 30_000 });
        authState = await ctx.storageState();
        out.dashboardAuth = { ok: true, reason: null, attempts };
        break;
      } catch {
        const alerts = await page.locator('[role="alert"]').allInnerTexts().catch(() => []);
        lastAlert = alerts.map((t) => t.trim()).filter(Boolean).join(" ");
        if (attempts < 3) await page.waitForTimeout(1200);
      }
    }
    if (!authState) {
      out.dashboardAuth = { ok: false, reason: `login failed after ${attempts - 1} attempts${lastAlert ? `: ${lastAlert}` : ""}`, attempts: attempts - 1 };
    }
    await ctx.close();
  }
}
if (!out.dashboardAuth.ok) failures.push(`dashboard login: ${out.dashboardAuth.reason}`);

const VIEWPORTS = [
  { name: "desktop-1440", width: 1440, opts: { viewport: { width: 1440, height: 900 } } },
  { name: "phone-390", width: 390, opts: { ...devices["Pixel 7"], viewport: { width: 390, height: 844 } } },
];

await mkdir(SCREENS, { recursive: true });

for (const vp of VIEWPORTS) {
  const isPhone = vp.width < 640;
  const ctx = await browser.newContext(vp.opts);
  const page = await ctx.newPage();
  page.setDefaultTimeout(30_000);
  const ac = authState ? await browser.newContext({ ...vp.opts, storageState: authState }) : null;
  const apage = ac ? await ac.newPage() : null;
  if (apage) apage.setDefaultTimeout(30_000);

  const snap = async (p, name, fullPage = true) => {
    const file = path.join(SCREENS, `${name}-${vp.width}.png`);
    await p.screenshot({ path: file, fullPage });
    out.screenshots.push(path.relative(REPO, file).replace(/\\/g, "/"));
  };

  const visit = async (p, target = page) => {
    const resp = await target.goto(SITE + p, { waitUntil: "domcontentloaded", timeout: 60_000 });
    await target.locator("main").first().waitFor({ state: "visible", timeout: 30_000 }).catch(() => {});
    await target.waitForTimeout(80);
    return resp;
  };

  const runAxe = async (label, target = page) => {
    const r = await new AxeBuilder({ page: target })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    const violations = r.violations.map((v) => ({
      id: v.id,
      impact: v.impact,
      nodes: v.nodes.length,
      target: v.nodes[0]?.target?.join(" ") || "",
      summary: norm(v.nodes[0]?.failureSummary || "").slice(0, 220),
    }));
    out.axe.push({ viewport: vp.name, page: label, violations });
    for (const v of violations) failures.push(`[${vp.name}] axe ${label}: ${v.id} (${v.nodes} nodes) ${v.target} ${v.summary}`);
  };

  const themeCheck = async (pathName, label, opts = {}) => {
    const { target = page, expectBreadcrumb = 0, expectButtons = false, axe = false, shot = null } = opts;
    const m = await target.evaluate(THEME_MEASURE);
    const problems = [];
    if (!/dark/.test(m.colorScheme)) problems.push(`color-scheme ${m.colorScheme}`);
    if (String(m.colorSchemeMeta || "").toLowerCase() !== "dark") problems.push(`meta color-scheme ${m.colorSchemeMeta}`);
    if (String(m.themeColorMeta || "").toLowerCase() !== "#0e0e10") problems.push(`meta theme-color ${m.themeColorMeta}`);
    if (m.tokens.bg !== BG) problems.push(`--bg ${m.tokens.bg}`);
    if (m.tokens.surface !== SURFACE) problems.push(`--surface ${m.tokens.surface}`);
    if (m.tokens.accent !== ACCENT) problems.push(`--accent ${m.tokens.accent}`);
    if (m.tokens.fg !== FG) problems.push(`--fg ${m.tokens.fg}`);
    if (m.tokens.muted !== MUTED) problems.push(`--muted ${m.tokens.muted}`);
    if (m.bodyBg !== BG) problems.push(`body background ${m.bodyBg}`);
    if (m.bodyFontSize < 18) problems.push(`body font ${m.bodyFontSize}px`);
    if (m.bodyContrast < 4.5) problems.push(`body contrast ${m.bodyContrast}:1`);
    if (m.lightPanelCount > 0) problems.push(`${m.lightPanelCount} light panel(s): ${m.lightPanels[0]}`);
    if (m.belowCount > 0) problems.push(`${m.belowCount} text element(s) below contrast: "${m.below[0].text}" ${m.below[0].ratio}:1 on ${m.below[0].bg}`);
    if (m.fontIssueCount > 0) problems.push(`${m.fontIssueCount} text element(s) under 15px: "${m.fontIssues[0]?.text}" ${m.fontIssues[0]?.fontSize}px`);
    if (m.overflowPx > 1) problems.push(`horizontal overflow ${m.overflowPx}px`);
    if (m.mainBreadcrumbCount !== expectBreadcrumb) problems.push(`breadcrumb nav count ${m.mainBreadcrumbCount} (expected ${expectBreadcrumb})`);
    if (expectButtons) {
      if (!m.btnTheme) problems.push("no .btn-download found");
      else {
        if (m.btnTheme.bg !== ACCENT) problems.push(`.btn-download bg ${m.btnTheme.bg}`);
        if (m.btnTheme.borderTopColor !== ACCENT) problems.push(`.btn-download border ${m.btnTheme.borderTopColor}`);
        if (m.btnTheme.borderLeftColor !== ACCENT) problems.push(`.btn-download left border ${m.btnTheme.borderLeftColor}`);
        if (m.btnTheme.color !== WHITE) problems.push(`.btn-download text ${m.btnTheme.color}`);
      }
    }
    const entry = {
      viewport: vp.name,
      path: pathName,
      label,
      ok: problems.length === 0,
      problems,
      colorScheme: m.colorScheme,
      bodyBg: m.bodyBg,
      bodyContrast: m.bodyContrast,
      bodyFontSize: m.bodyFontSize,
      contrastChecked: m.contrastChecked,
      minContrast: m.minContrast,
      minNormalContrast: m.minNormalContrast,
      lightPanelCount: m.lightPanelCount,
      belowCount: m.belowCount,
      minFont: m.minFont,
      fontIssueCount: m.fontIssueCount,
      overflowPx: m.overflowPx,
      btnCount: m.btnTheme ? m.btnTheme.count : 0,
      h1: m.h1,
    };
    out.theme.push(entry);
    for (const pr of problems) failures.push(`[${vp.name}] theme ${label} (${pathName}): ${pr}`);
    if (axe) await runAxe(label, target);
    if (shot) await snap(target, shot);
    return m;
  };

  const crumbCheck = async (pathName, label, kind, fullExpected, phoneExpected) => {
    const c = await page.evaluate(READ_BREADCRUMBS);
    const expected = isPhone ? phoneExpected : fullExpected;
    const problems = [];
    if (!c) problems.push("no breadcrumb nav in main");
    else {
      const got = c.visible.map((v) => ({ label: v.label, href: v.href, current: v.current }));
      const exp = expected.map((e) => ({ label: norm(e.label), href: e.href ?? null, current: e.current ?? null }));
      if (JSON.stringify(got) !== JSON.stringify(exp)) problems.push(`trail ${JSON.stringify(got)} != expected ${JSON.stringify(exp)}`);
      for (const v of c.visible) {
        if (v.height < 44) problems.push(`crumb "${v.label}" height ${v.height}px`);
        if (v.href == null && !v.current) problems.push(`crumb "${v.label}" is neither a link nor the current page`);
        if (v.href != null && v.tag !== "a") problems.push(`crumb "${v.label}" is not a link`);
        if (v.current != null && v.tag !== "span") problems.push(`current crumb "${v.label}" is not plain text`);
        if (v.currentIsLink) problems.push(`current crumb "${v.label}" is inside a link`);
      }
      const expSep = isPhone ? 0 : fullExpected.length - 1;
      if (c.separatorsVisible !== expSep) problems.push(`visible separators ${c.separatorsVisible} (expected ${expSep})`);
      if (isPhone) {
        if (c.visible.length !== 1) problems.push(`phone shows ${c.visible.length} crumbs (expected 1 parent crumb)`);
      } else {
        if (c.visible.length !== fullExpected.length) problems.push(`desktop shows ${c.visible.length} crumbs (expected ${fullExpected.length})`);
        if (c.currentCount !== 1) problems.push(`aria-current="page" count ${c.currentCount} (expected 1)`);
      }
      if (c.anchorsWithAriaCurrent !== 0) problems.push(`${c.anchorsWithAriaCurrent} breadcrumb link(s) carry aria-current`);
      if (c.navBg !== "rgba(0, 0, 0, 0)") problems.push(`breadcrumb nav background ${c.navBg}`);
    }
    out.breadcrumbs.push({
      viewport: vp.name,
      path: pathName,
      label,
      kind,
      ok: problems.length === 0,
      problems,
      visible: c ? c.visible.map((v) => ({ label: v.label, href: v.href, current: v.current, height: v.height })) : null,
      allCount: c ? c.allCount : 0,
      separatorsVisible: c ? c.separatorsVisible : null,
    });
    for (const pr of problems) failures.push(`[${vp.name}] breadcrumbs ${label} (${pathName}): ${pr}`);
  };

  const buttonsCheck = async (pathName, label, target = page) => {
    const { count, items } = await target.evaluate(READ_BUTTONS);
    const problems = [];
    if (count === 0) problems.push("no .btn-download buttons found");
    for (const b of items) {
      if (b.bg !== ACCENT) problems.push(`background ${b.bg}`);
      if (b.color !== WHITE) problems.push(`text ${b.color}`);
      for (const k of ["borderTop", "borderRight", "borderBottom", "borderLeft"]) {
        if (b[k] !== ACCENT) problems.push(`${k} ${b[k]}`);
      }
      if (b.borderTopWidth !== "1px") problems.push(`border width ${b.borderTopWidth}`);
      if (b.height < 48) problems.push(`height ${b.height}px`);
    }
    let hover = null;
    if (!isPhone && count > 0) {
      const first = target.locator("a.btn-download").first();
      await first.hover();
      await target.waitForTimeout(300);
      hover = await first.evaluate(READ_HOVERED_BUTTON);
      if (hover.bg !== ACCENT_HOVER) problems.push(`hover background ${hover.bg}`);
      if (hover.color !== WHITE) problems.push(`hover text ${hover.color}`);
      for (const k of ["borderTop", "borderRight", "borderBottom", "borderLeft"]) {
        if (hover[k] !== ACCENT_HOVER) problems.push(`hover ${k} ${hover[k]}`);
      }
      await target.mouse.move(2, 2);
      await target.waitForTimeout(250);
    }
    const entry = {
      viewport: vp.name,
      page: label,
      path: pathName,
      count,
      defaultOk: problems.length === 0 || (hover && problems.every((p) => p.startsWith("hover"))),
      hover,
      hoverOk: hover ? problems.every((p) => !p.startsWith("hover")) : null,
      ok: problems.length === 0,
      problems: [...new Set(problems)],
      sample: items[0] || null,
      heights: [...new Set(items.map((b) => b.height))],
    };
    out.buttons.push(entry);
    for (const pr of entry.problems) failures.push(`[${vp.name}] .btn-download ${label}: ${pr}`);
    return entry;
  };

  /* ---- static pages (theme on every page; breadcrumbs must be absent) ---- */
  for (const pg of STATIC_PAGES) {
    await visit(pg.path);
    await themeCheck(pg.path, pg.name, {
      expectBreadcrumb: 0,
      axe: pg.axe,
      shot: pg.shot ? pg.name : null,
      expectButtons: Boolean(pg.expectButtons),
    });
    if (pg.name === "paper-subject") await buttonsCheck(pg.path, "paper subject");
  }

  /* ---- search with results (client-rendered state) ---- */
  {
    await visit("/search");
    const input = page.getByLabel("Search chapters, subjects and files");
    await input.fill("bank reconciliation");
    await page.waitForTimeout(900);
    const m = await page.evaluate(THEME_MEASURE);
    const label = "search-results";
    const pathName = "/search?q=bank+reconciliation";
    const problems = [];
    if (!/dark/.test(m.colorScheme)) problems.push(`color-scheme ${m.colorScheme}`);
    if (m.tokens.accent !== ACCENT) problems.push(`--accent ${m.tokens.accent}`);
    if (m.lightPanelCount > 0) problems.push(`${m.lightPanelCount} light panel(s)`);
    if (m.belowCount > 0) problems.push(`${m.belowCount} text below contrast: "${m.below[0].text}" ${m.below[0].ratio}:1`);
    if (m.fontIssueCount > 0) problems.push(`${m.fontIssueCount} text under 15px`);
    if (m.overflowPx > 1) problems.push(`horizontal overflow ${m.overflowPx}px`);
    if (m.mainBreadcrumbCount !== 0) problems.push(`breadcrumb nav count ${m.mainBreadcrumbCount}`);
    out.theme.push({
      viewport: vp.name,
      path: pathName,
      label,
      ok: problems.length === 0,
      problems,
      colorScheme: m.colorScheme,
      bodyBg: m.bodyBg,
      bodyContrast: m.bodyContrast,
      bodyFontSize: m.bodyFontSize,
      contrastChecked: m.contrastChecked,
      minContrast: m.minContrast,
      minNormalContrast: m.minNormalContrast,
      lightPanelCount: m.lightPanelCount,
      belowCount: m.belowCount,
      minFont: m.minFont,
      fontIssueCount: m.fontIssueCount,
      overflowPx: m.overflowPx,
      btnCount: m.btnTheme ? m.btnTheme.count : 0,
      h1: m.h1,
    });
    for (const pr of problems) failures.push(`[${vp.name}] theme ${label}: ${pr}`);
    await runAxe(label);
    await snap(page, "search-results");
    await buttonsCheck(pathName, "search results");
    await page.getByLabel("Search chapters, subjects and files").fill("");
  }

  /* ---- classes (2): breadcrumbs + theme ---- */
  for (const { cls } of classes) {
    const p = `/classes/${cls}`;
    await visit(p);
    await themeCheck(p, `class-${cls}`, { expectBreadcrumb: 1, axe: cls === "11", shot: cls === "11" ? "class-11" : null });
    const full = [{ label: "Home", href: "/" }, { label: `Class ${cls}`, current: `Class ${cls}` }];
    const phone = [{ label: "Home", href: "/" }];
    await crumbCheck(p, `class-${cls}`, "class", full, phone);
  }

  /* ---- subjects (15): breadcrumbs + theme; no breadcrumbs on other pages already checked ---- */
  for (const { cls, subject: s, path: p } of subjects) {
    await visit(p);
    const axe = s.slug === "accountancy" && cls === "11";
    await themeCheck(p, `subject-${cls}-${s.slug}`, {
      expectBreadcrumb: 1,
      axe,
      shot: cls === "11" && s.slug === "accountancy" ? "subject-accountancy" : null,
    });
    const full = [
      { label: "Home", href: "/" },
      { label: `Class ${cls}`, href: `/classes/${cls}` },
      { label: s.name, current: s.name },
    ];
    const phone = [{ label: `Class ${cls}`, href: `/classes/${cls}` }];
    await crumbCheck(p, `subject-${cls}-${s.slug}`, "subject", full, phone);
  }

  /* ---- chapters (180): description removed + meta kept, breadcrumbs, theme, button colour ---- */
  for (let i = 0; i < chapters.length; i += 1) {
    const ch = chapters[i];
    await visit(ch.path);
    const isBrs = ch.path === BRS_PATH;
    await themeCheck(ch.path, `chapter-${ch.cls}-${ch.subject.slug}-${ch.chapter.slug}`, {
      expectBreadcrumb: 1,
      expectButtons: true,
      axe: isBrs,
      shot: isBrs ? "chapter-brs" : null,
    });

    const d = await page.evaluate(READ_DESCRIPTION);
    const problems = [];
    const expectedDesc = norm(ch.expectedDescription);
    if (!expectedDesc) problems.push("no expected description in data/notes-descriptions.json");
    if (norm(d.meta) !== expectedDesc) problems.push(`meta description mismatch ("${norm(d.meta).slice(0, 70)}")`);
    if (expectedDesc && d.headerPs.some((t) => t.includes(expectedDesc.slice(0, 40)))) problems.push("description paragraph is still under the title");
    if (ch.chapter.missing.length === 0) {
      if (d.headerPs.length !== 0) problems.push(`header paragraphs ${d.headerPs.length} (expected 0)`);
      if (d.mainPs !== 0) problems.push(`main paragraphs ${d.mainPs} (expected 0)`);
    }
    if (expectedDesc && d.mainText.includes(expectedDesc)) problems.push("description text is still visible in main");
    if (norm(d.h1) !== norm(ch.chapter.name)) problems.push(`h1 "${norm(d.h1)}" != "${norm(ch.chapter.name)}"`);
    out.descriptions.push({
      viewport: vp.name,
      path: ch.path,
      ok: problems.length === 0,
      problems,
      missing: ch.chapter.missing.length,
      headerPs: d.headerPs.length,
      mainPs: d.mainPs,
      metaMatches: norm(d.meta) === expectedDesc,
      descriptionInMain: expectedDesc ? d.mainText.includes(expectedDesc) : true,
    });
    for (const pr of problems) failures.push(`[${vp.name}] description ${ch.key}: ${pr}`);

    const full = [
      { label: "Home", href: "/" },
      { label: `Class ${ch.cls}`, href: `/classes/${ch.cls}` },
      { label: ch.subject.name, href: `/classes/${ch.cls}/subjects/${ch.subject.slug}` },
      { label: ch.chapter.name, current: ch.chapter.name },
    ];
    const phone = [{ label: ch.subject.name, href: `/classes/${ch.cls}/subjects/${ch.subject.slug}` }];
    await crumbCheck(ch.path, `chapter-${ch.key}`, "chapter", full, phone);

    if (isBrs) await buttonsCheck(ch.path, "chapter BRS");
    if ((i + 1) % 30 === 0) console.log(`[${vp.name}] chapters ${i + 1}/${chapters.length}`);
  }

  /* ---- signed-in dashboard pages (7) ---- */
  if (apage) {
    for (const dp of DASHBOARD_PAGES) {
      const resp = await visit(dp.path, apage);
      const landed = new URL(apage.url()).pathname;
      await themeCheck(dp.path, dp.name, {
        target: apage,
        expectBreadcrumb: 0,
        axe: dp.axe,
        shot: dp.shot ? "dashboard" : null,
      });
      out.theme[out.theme.length - 1].status = resp ? resp.status() : null;
      out.theme[out.theme.length - 1].landedAt = landed;
    }
  }

  /* ---- overlays: open mobile menu (phone) and command palette (desktop) ---- */
  if (isPhone) {
    await visit("/");
    await page.getByRole("button", { name: "Toggle menu" }).click();
    await page.locator("#mobile-menu").waitFor({ state: "visible", timeout: 10_000 });
    const m = await page.evaluate(THEME_MEASURE);
    const problems = [];
    if (m.mobileMenuBg !== SURFACE) problems.push(`mobile menu background ${m.mobileMenuBg}`);
    if (m.lightPanelCount > 0) problems.push(`${m.lightPanelCount} light panel(s)`);
    if (m.belowCount > 0) problems.push(`${m.belowCount} text below contrast: "${m.below[0].text}" ${m.below[0].ratio}:1`);
    if (m.fontIssueCount > 0) problems.push(`${m.fontIssueCount} text under 15px`);
    if (m.overflowPx > 1) problems.push(`overflow ${m.overflowPx}px`);
    out.overlays.push({
      viewport: vp.name,
      name: "mobile menu",
      ok: problems.length === 0,
      problems,
      bg: m.mobileMenuBg,
      contrastChecked: m.contrastChecked,
      minContrast: m.minContrast,
      minNormalContrast: m.minNormalContrast,
      lightPanelCount: m.lightPanelCount,
      belowCount: m.belowCount,
    });
    for (const pr of problems) failures.push(`[${vp.name}] overlay mobile menu: ${pr}`);
    await snap(page, "mobile-menu", false);
  } else {
    await visit("/");
    await page.keyboard.press("Control+k");
    const dialog = page.getByRole("dialog", { name: "Search" });
    try {
      await dialog.waitFor({ state: "visible", timeout: 10_000 });
    } catch {
      failures.push(`[${vp.name}] overlay command palette did not open`);
    }
    if (await dialog.isVisible().catch(() => false)) {
      await page.waitForTimeout(150);
      const m = await page.evaluate(THEME_MEASURE);
      const problems = [];
      if (m.dialogPanelBg !== SURFACE) problems.push(`palette panel background ${m.dialogPanelBg}`);
      if (m.lightPanelCount > 0) problems.push(`${m.lightPanelCount} light panel(s)`);
      if (m.belowCount > 0) problems.push(`${m.belowCount} text below contrast: "${m.below[0].text}" ${m.below[0].ratio}:1`);
      if (m.fontIssueCount > 0) problems.push(`${m.fontIssueCount} text under 15px`);
      if (m.overflowPx > 1) problems.push(`overflow ${m.overflowPx}px`);
      out.overlays.push({
        viewport: vp.name,
        name: "command palette",
        ok: problems.length === 0,
        problems,
        bg: m.dialogPanelBg,
        overlayBg: m.dialogBg,
        contrastChecked: m.contrastChecked,
        minContrast: m.minContrast,
        minNormalContrast: m.minNormalContrast,
        lightPanelCount: m.lightPanelCount,
        belowCount: m.belowCount,
      });
      for (const pr of problems) failures.push(`[${vp.name}] overlay command palette: ${pr}`);
      await snap(page, "command-palette", false);
      await page.keyboard.press("Escape");
    }
  }

  await ctx.close();
  if (ac) await ac.close();
  console.log(`[${vp.name}] done`);
}

await browser.close();

/* ---------- summary ---------- */
const byVp = (arr, vpName) => arr.filter((e) => e.viewport === vpName);
const summary = {};
for (const vp of VIEWPORTS) {
  const themes = byVp(out.theme, vp.name);
  const descs = byVp(out.descriptions, vp.name);
  const crumbs = byVp(out.breadcrumbs, vp.name);
  summary[vp.name] = {
    themeRuns: themes.length,
    themeFailed: themes.filter((e) => !e.ok).length,
    contrastChecked: themes.reduce((n, e) => n + e.contrastChecked, 0),
    contrastBelow: themes.reduce((n, e) => n + e.belowCount, 0),
    lightPanels: themes.reduce((n, e) => n + e.lightPanelCount, 0),
    fontIssues: themes.reduce((n, e) => n + e.fontIssueCount, 0),
    minContrast: Math.min(...themes.map((e) => e.minContrast)),
    minNormalContrast: Math.min(...themes.map((e) => e.minNormalContrast)),
    minFont: Math.min(...themes.map((e) => e.minFont)),
    maxOverflowPx: Math.max(...themes.map((e) => e.overflowPx)),
    axeRuns: byVp(out.axe, vp.name).length,
    axeViolations: byVp(out.axe, vp.name).reduce((n, a) => n + a.violations.length, 0),
    buttonRuns: byVp(out.buttons, vp.name).length,
    buttonFailed: byVp(out.buttons, vp.name).filter((b) => !b.ok).length,
    descriptionRuns: descs.length,
    descriptionFailed: descs.filter((d) => !d.ok).length,
    metaMatches: descs.filter((d) => d.metaMatches).length,
    descriptionInMain: descs.filter((d) => d.descriptionInMain).length,
    breadcrumbRuns: crumbs.length,
    breadcrumbFailed: crumbs.filter((c) => !c.ok).length,
    overlayRuns: byVp(out.overlays, vp.name).length,
    overlayFailed: byVp(out.overlays, vp.name).filter((o) => !o.ok).length,
  };
}
const allOk =
  failures.length === 0 &&
  VIEWPORTS.every((vp) => {
    const s = summary[vp.name];
    return (
      s.themeFailed === 0 &&
      s.contrastBelow === 0 &&
      s.lightPanels === 0 &&
      s.fontIssues === 0 &&
      s.axeViolations === 0 &&
      s.buttonFailed === 0 &&
      s.descriptionFailed === 0 &&
      s.breadcrumbFailed === 0 &&
      s.overlayFailed === 0
    );
  });
out.summary = summary;
out.allOk = allOk;
out.generatedAt = new Date().toUTCString();

const totalTheme = out.theme.length;
const totalChapters = chapters.length;
const totalSubjects = subjects.length;
const totalClasses = classes.length;
const crumbSample = (pathName, vpName) => {
  const e = out.breadcrumbs.find((b) => b.path === pathName && b.viewport === vpName);
  if (!e || !e.visible) return "-";
  return e.visible.map((v) => `${v.label}${v.href ? ` -> ${v.href}` : " (current)"}`).join(" / ");
};

const md = [
  "# Round 3 proof: dark theme, download button, chapter description and breadcrumbs",
  "",
  `Generated ${out.generatedAt} against ${SITE} in real Chromium at **390 x 844** (touch, DSF 2) and **1440 x 900**.`,
  "",
  "## What changed",
  "",
  "- Dark theme applied once at the `:root` token layer: `color-scheme: dark`, `--bg #0e0e10`, `--surface #1c1c1e`, `--surface-2/3 #242426`, `--fill #2c2c2f`, `--fill-strong #3a3a3d`, `--fg #f5f5f7`, `--muted #a8a8ae`, `--line #2e2e32`, `--line-strong #5a5a63`. Accent stays `#0066cc`, used for fills, borders and focus rings only; on dark surfaces it is never used as text.",
  "- Hardcoded light surfaces removed: navbar, mobile menu, footer, command palette panel, skip link focus, `theme-color` viewport and the global error page now use the dark tokens.",
  "- `.btn-download`: background `#0066cc`, 1px border `#0066cc`, white text; hover background and border `#0055ad`.",
  "- Chapter page: the description paragraph under the title is removed; the same text stays in the page's meta description and in `data/notes-descriptions.json`.",
  "- Breadcrumbs added to class, subject and chapter pages: Home / Class / Subject / Chapter. Every crumb except the current page is a link, the current page is plain text with `aria-current=\"page\"`, each crumb is at least 44 px tall, and phones show only the parent crumb.",
  "",
  "## Summary",
  "",
  "| Check | 1440 px | 390 px |",
  "| --- | --- | --- |",
  `| Page/viewport theme runs (public, auth, ${totalChapters} chapters, dashboard) | ${summary["desktop-1440"].themeRuns} | ${summary["phone-390"].themeRuns} |`,
  `| Theme failures | ${summary["desktop-1440"].themeFailed} | ${summary["phone-390"].themeFailed} |`,
  `| Visible light panels found | ${summary["desktop-1440"].lightPanels} | ${summary["phone-390"].lightPanels} |`,
  `| Text elements measured / below WCAG AA | ${summary["desktop-1440"].contrastChecked} / ${summary["desktop-1440"].contrastBelow} | ${summary["phone-390"].contrastChecked} / ${summary["phone-390"].contrastBelow} |`,
  `| Lowest normal-text contrast | ${summary["desktop-1440"].minNormalContrast}:1 | ${summary["phone-390"].minNormalContrast}:1 |`,
  `| Lowest contrast of any measured text (large text needs 3:1) | ${summary["desktop-1440"].minContrast}:1 | ${summary["phone-390"].minContrast}:1 |`,
  `| Smallest visible text | ${summary["desktop-1440"].minFont} px | ${summary["phone-390"].minFont} px |`,
  `| Largest horizontal overflow | ${summary["desktop-1440"].maxOverflowPx} px | ${summary["phone-390"].maxOverflowPx} px |`,
  `| Axe runs / violations | ${summary["desktop-1440"].axeRuns} / ${summary["desktop-1440"].axeViolations} | ${summary["phone-390"].axeRuns} / ${summary["phone-390"].axeViolations} |`,
  `| Breadcrumb trails checked / failed | ${summary["desktop-1440"].breadcrumbRuns} / ${summary["desktop-1440"].breadcrumbFailed} | ${summary["phone-390"].breadcrumbRuns} / ${summary["phone-390"].breadcrumbFailed} |`,
  `| Chapter descriptions checked / failed | ${summary["desktop-1440"].descriptionRuns} / ${summary["desktop-1440"].descriptionFailed} | ${summary["phone-390"].descriptionRuns} / ${summary["phone-390"].descriptionFailed} |`,
  `| Overlays checked (mobile menu / palette) / failed | ${summary["desktop-1440"].overlayRuns} / ${summary["desktop-1440"].overlayFailed} | ${summary["phone-390"].overlayRuns} / ${summary["phone-390"].overlayFailed} |`,
  "",
  "## Dark theme",
  "",
  `Every page is rendered with \`color-scheme: dark\`, \`--bg #0e0e10\`, \`--surface #1c1c1e\`, \`--accent #0066cc\`, a \`rgb(14, 14, 16)\` body background, 18 px body text and the \`#0e0e10\` theme-color meta tag. The scan checks every visible element for a painted background lighter than 50% luminance and every visible text element (own text) against its effective painted background, walking up through translucent layers.`,
  "",
  `Page coverage per viewport: ${STATIC_PAGES.length} static/auth/404 pages, search results state, ${totalClasses} class pages, ${totalSubjects} subject pages, ${totalChapters} chapter pages${authState ? `, ${DASHBOARD_PAGES.length} signed-in dashboard pages, plus the open mobile menu and command palette` : ", plus the open mobile menu and command palette"}. **Total theme runs: ${totalTheme}.**`,
  "",
  ...VIEWPORTS.map((vp) => {
    const s = summary[vp.name];
    return `- ${vp.name}: ${s.themeRuns} runs, ${s.themeFailed} failed; ${s.contrastChecked} text elements, ${s.contrastBelow} below AA, lowest normal ${s.minNormalContrast}:1, lowest any ${s.minContrast}:1; ${s.lightPanels} light panels; ${s.fontIssues} text under 15 px; max overflow ${s.maxOverflowPx} px; axe ${s.axeRuns} runs / ${s.axeViolations} violations.`;
  }),
  "",
  "### Token contrast (computed)",
  "",
  "| Pair | Ratio |",
  "| --- | --- |",
  "| `--fg #f5f5f7` on `--bg #0e0e10` | 17.71:1 |",
  "| `--fg #f5f5f7` on `--surface #1c1c1e` | 15.63:1 |",
  "| `--fg #f5f5f7` on `--fill #2c2c2f` | 13.14:1 |",
  "| `--muted #a8a8ae` on `--bg #0e0e10` | 8.15:1 |",
  "| `--muted #a8a8ae` on `--surface #1c1c1e` | 7.19:1 |",
  "| `--muted #a8a8ae` on `--fill #2c2c2f` | 6.05:1 |",
  "| `--accent-fg #ffffff` on `--accent #0066cc` | 5.57:1 |",
  "| `--accent-fg #ffffff` on `--accent-hover #0055ad` | 7.23:1 |",
  "",
  "## `.btn-download`",
  "",
  "| Viewport | Page | Buttons | Background | Border | Text | Height | Hover background / border | Hover text | OK |",
  "| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |",
  ...out.buttons.map((b) => {
    const s = b.sample || {};
    return `| ${b.viewport} | ${b.page} | ${b.count} | ${s.bg || "-"} | ${s.borderTop || "-"} / ${s.borderRight || "-"} / ${s.borderBottom || "-"} / ${s.borderLeft || "-"} (${s.borderTopWidth || "-"}) | ${s.color || "-"} | ${b.heights.join(", ") || "-"} px | ${b.hover ? `${b.hover.bg} / ${b.hover.borderTop}` : "n/a (touch)"} | ${b.hover ? b.hover.color : "n/a"} | ${yes(b.ok)} |`;
  }),
  "",
  `Expected: background and border \`#0066cc\` = rgb(0, 102, 204), text white, hover background and border \`#0055ad\` = rgb(0, 85, 173). In addition, the first Download button on every one of the ${totalChapters} chapter pages was checked in the theme run (all chapters use the same class). All button runs passed: **${yes(out.buttons.every((b) => b.ok))}**.`,
  "",
  "## Chapter description removed, meta description kept",
  "",
  `Checked all **${totalChapters} chapters at both widths (${totalChapters * 2} page checks)** against \`data/notes-descriptions.json\`: the meta description equals the chapter's description (${out.descriptions.filter((d) => d.metaMatches).length}/${out.descriptions.length}), the description text does not appear anywhere in \`main\` (${out.descriptions.filter((d) => d.descriptionInMain).length} found), and no chapter has header paragraphs other than the existing missing-files note (chapters without missing files must have 0 \`<p>\` in header and main).`,
  "",
  `- Meta description matches: **${out.descriptions.filter((d) => d.metaMatches).length}/${out.descriptions.length}**`,
  `- Description visible in main: **${out.descriptions.filter((d) => d.descriptionInMain).length}**`,
  `- Chapters without missing files with 0 header paragraphs: **${out.descriptions.filter((d) => d.missing === 0 && d.headerPs === 0).length}/${out.descriptions.filter((d) => d.missing === 0).length}** (${out.descriptions.filter((d) => d.missing > 0).length} chapter checks have the separate missing-files note)`,
  `- Failures: **${out.descriptions.filter((d) => !d.ok).length}**`,
  "",
  "## Breadcrumbs",
  "",
  `Checked ${totalClasses} class + ${totalSubjects} subject + ${totalChapters} chapter = **${totalClasses + totalSubjects + totalChapters} pages at both widths (${out.breadcrumbs.length} runs)**. On desktop the full trail is visible with separators between crumbs, \`aria-current=\"page\"\` on the last crumb and no link on the current page. On a 390 px phone only the parent crumb is visible, with no separators and no current-page crumb. Every visible crumb is at least 44 px tall. Home, PYQs, paper pages, search, auth and 404 pages have no breadcrumb nav.`,
  "",
  "| Viewport | Pages | OK | Failures |",
  "| --- | --- | --- | --- |",
  ...VIEWPORTS.map((vp) => {
    const s = summary[vp.name];
    return `| ${vp.name} | ${s.breadcrumbRuns} | ${s.breadcrumbRuns - s.breadcrumbFailed} | ${s.breadcrumbFailed} |`;
  }),
  "",
  "### Samples",
  "",
  "| Page | 1440 px trail | 390 px trail |",
  "| --- | --- | --- |",
  `| /classes/11 | ${mdCell(crumbSample("/classes/11", "desktop-1440"))} | ${mdCell(crumbSample("/classes/11", "phone-390"))} |`,
  `| /classes/11/subjects/accountancy | ${mdCell(crumbSample("/classes/11/subjects/accountancy", "desktop-1440"))} | ${mdCell(crumbSample("/classes/11/subjects/accountancy", "phone-390"))} |`,
  `| ${BRS_PATH} | ${mdCell(crumbSample(BRS_PATH, "desktop-1440"))} | ${mdCell(crumbSample(BRS_PATH, "phone-390"))} |`,
  "",
  "Minimum crumb height seen: " +
    `${Math.min(...out.breadcrumbs.flatMap((b) => (b.visible || []).map((v) => v.height)))} px. ` +
    `Current page rendered as a link: ${out.breadcrumbs.filter((b) => (b.visible || []).some((v) => v.current && v.href)).length}.`,
  "",
  "## Overlays and signed-in pages",
  "",
  ...out.overlays.map(
    (o) =>
      `- ${o.viewport} ${o.name}: background ${o.bg}, ${o.contrastChecked} text elements, ${o.belowCount} below AA, lowest normal ${o.minNormalContrast}:1, ${o.lightPanelCount} light panels -> ${yes(o.ok)}`,
  ),
  `- Dashboard login (test account A from .env.test.local): **${out.dashboardAuth?.ok ? "ok" : `failed (${out.dashboardAuth?.reason})`}**. Signed-in pages checked: ${
    authState ? DASHBOARD_PAGES.map((d) => d.path).join(", ") : "none"
  }.`,
  ...(authState
    ? DASHBOARD_PAGES.map((d) => {
        const e = out.theme.find((t) => t.path === d.path && t.viewport === "desktop-1440");
        const p = out.theme.find((t) => t.path === d.path && t.viewport === "phone-390");
        return `  - ${d.path}: 1440 -> ${e ? `${e.status ?? "?"} ${e.landedAt ?? ""} ${yes(e.ok)}` : "not run"}; 390 -> ${p ? `${p.status ?? "?"} ${p.landedAt ?? ""} ${yes(p.ok)}` : "not run"}`;
      })
    : []),
  "",
  "## Screenshots",
  "",
  ...out.screenshots.map((s) => `- \`${s}\``),
  "",
  "## Failures",
  "",
  ...(failures.length === 0 ? ["None."] : failures.slice(0, 120).map((f) => `- ${f}`)),
  "",
  `**Verdict: ${allOk ? "PASS" : "FAIL"}**`,
  "",
].join("\n");

await writeFile(path.join(DATA_DIR, "notes-round3-proof.json"), JSON.stringify(out, null, 2) + "\n", "utf8");
await writeFile(path.join(DATA_DIR, "notes-round3-proof.md"), md, "utf8");
console.log(
  `\nround 3: ${allOk ? "PASS" : "FAIL"} — theme runs ${totalTheme} (failed ${out.theme.filter((t) => !t.ok).length}), axe ${out.axe.length}/${out.axe.filter((a) => a.violations.length).length} bad, buttons failed ${out.buttons.filter((b) => !b.ok).length}, descriptions failed ${out.descriptions.filter((d) => !d.ok).length}, breadcrumbs ${out.breadcrumbs.length} failed ${out.breadcrumbs.filter((b) => !b.ok).length}, overlays failed ${out.overlays.filter((o) => !o.ok).length}, failures ${failures.length}`,
);
for (const vp of VIEWPORTS) {
  const s = summary[vp.name];
  console.log(
    `  ${vp.name}: ${s.themeRuns} runs, contrast ${s.minNormalContrast}:1 normal / ${s.minContrast}:1 any, below ${s.contrastBelow}, light panels ${s.lightPanels}, max overflow ${s.maxOverflowPx}px, min font ${s.minFont}px`,
  );
}
if (!allOk) {
  console.log("\nFirst failures:");
  for (const f of failures.slice(0, 25)) console.log(" -", f);
  process.exitCode = 1;
}
