# Round 3 proof: dark theme, download button, chapter description and breadcrumbs

Generated Tue, 22 Dec 2026 13:07:32 GMT against https://cs-commerce-students.vercel.app in real Chromium at **390 x 844** (touch, DSF 2) and **1440 x 900**.

## What changed

- Dark theme applied once at the `:root` token layer: `color-scheme: dark`, `--bg #0e0e10`, `--surface #1c1c1e`, `--surface-2/3 #242426`, `--fill #2c2c2f`, `--fill-strong #3a3a3d`, `--fg #f5f5f7`, `--muted #a8a8ae`, `--line #2e2e32`, `--line-strong #5a5a63`. Accent stays `#0066cc`, used for fills, borders and focus rings only; on dark surfaces it is never used as text.
- Hardcoded light surfaces removed: navbar, mobile menu, footer, command palette panel, skip link focus, `theme-color` viewport and the global error page now use the dark tokens.
- `.btn-download`: background `#0066cc`, 1px border `#0066cc`, white text; hover background and border `#0055ad`.
- Chapter page: the description paragraph under the title is removed; the same text stays in the page's meta description and in `data/notes-descriptions.json`.
- Breadcrumbs added to class, subject and chapter pages: Home / Class / Subject / Chapter. Every crumb except the current page is a link, the current page is plain text with `aria-current="page"`, each crumb is at least 44 px tall, and phones show only the parent crumb.

## Summary

| Check | 1440 px | 390 px |
| --- | --- | --- |
| Page/viewport theme runs (public, auth, 180 chapters, dashboard) | 214 | 214 |
| Theme failures | 0 | 0 |
| Visible light panels found | 0 | 0 |
| Text elements measured / below WCAG AA | 8444 / 0 | 6444 / 0 |
| Lowest normal-text contrast | 5.57:1 | 5.57:1 |
| Lowest contrast of any measured text (large text needs 3:1) | 5.57:1 | 5.57:1 |
| Smallest visible text | 15 px | 15 px |
| Largest horizontal overflow | 0 px | 0 px |
| Axe runs / violations | 13 / 0 | 13 / 0 |
| Breadcrumb trails checked / failed | 197 / 0 | 197 / 0 |
| Chapter descriptions checked / failed | 180 / 0 | 180 / 0 |
| Overlays checked (mobile menu / palette) / failed | 1 / 0 | 1 / 0 |

## Dark theme

Every page is rendered with `color-scheme: dark`, `--bg #0e0e10`, `--surface #1c1c1e`, `--accent #0066cc`, a `rgb(14, 14, 16)` body background, 18 px body text and the `#0e0e10` theme-color meta tag. The scan checks every visible element for a painted background lighter than 50% luminance and every visible text element (own text) against its effective painted background, walking up through translucent layers.

Page coverage per viewport: 9 static/auth/404 pages, search results state, 2 class pages, 15 subject pages, 180 chapter pages, 7 signed-in dashboard pages, plus the open mobile menu and command palette. **Total theme runs: 428.**

- desktop-1440: 214 runs, 0 failed; 8444 text elements, 0 below AA, lowest normal 5.57:1, lowest any 5.57:1; 0 light panels; 0 text under 15 px; max overflow 0 px; axe 13 runs / 0 violations.
- phone-390: 214 runs, 0 failed; 6444 text elements, 0 below AA, lowest normal 5.57:1, lowest any 5.57:1; 0 light panels; 0 text under 15 px; max overflow 0 px; axe 13 runs / 0 violations.

### Token contrast (computed)

| Pair | Ratio |
| --- | --- |
| `--fg #f5f5f7` on `--bg #0e0e10` | 17.71:1 |
| `--fg #f5f5f7` on `--surface #1c1c1e` | 15.63:1 |
| `--fg #f5f5f7` on `--fill #2c2c2f` | 13.14:1 |
| `--muted #a8a8ae` on `--bg #0e0e10` | 8.15:1 |
| `--muted #a8a8ae` on `--surface #1c1c1e` | 7.19:1 |
| `--muted #a8a8ae` on `--fill #2c2c2f` | 6.05:1 |
| `--accent-fg #ffffff` on `--accent #0066cc` | 5.57:1 |
| `--accent-fg #ffffff` on `--accent-hover #0055ad` | 7.23:1 |

## `.btn-download`

| Viewport | Page | Buttons | Background | Border | Text | Height | Hover background / border | Hover text | OK |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| desktop-1440 | paper subject | 9 | rgb(0, 102, 204) | rgb(0, 102, 204) / rgb(0, 102, 204) / rgb(0, 102, 204) / rgb(0, 102, 204) (1px) | rgb(255, 255, 255) | 48 px | rgb(0, 85, 173) / rgb(0, 85, 173) | rgb(255, 255, 255) | PASS |
| desktop-1440 | search results | 7 | rgb(0, 102, 204) | rgb(0, 102, 204) / rgb(0, 102, 204) / rgb(0, 102, 204) / rgb(0, 102, 204) (1px) | rgb(255, 255, 255) | 48 px | rgb(0, 85, 173) / rgb(0, 85, 173) | rgb(255, 255, 255) | PASS |
| desktop-1440 | chapter BRS | 7 | rgb(0, 102, 204) | rgb(0, 102, 204) / rgb(0, 102, 204) / rgb(0, 102, 204) / rgb(0, 102, 204) (1px) | rgb(255, 255, 255) | 48 px | rgb(0, 85, 173) / rgb(0, 85, 173) | rgb(255, 255, 255) | PASS |
| phone-390 | paper subject | 9 | rgb(0, 102, 204) | rgb(0, 102, 204) / rgb(0, 102, 204) / rgb(0, 102, 204) / rgb(0, 102, 204) (1px) | rgb(255, 255, 255) | 48 px | n/a (touch) | n/a | PASS |
| phone-390 | search results | 7 | rgb(0, 102, 204) | rgb(0, 102, 204) / rgb(0, 102, 204) / rgb(0, 102, 204) / rgb(0, 102, 204) (1px) | rgb(255, 255, 255) | 48 px | n/a (touch) | n/a | PASS |
| phone-390 | chapter BRS | 7 | rgb(0, 102, 204) | rgb(0, 102, 204) / rgb(0, 102, 204) / rgb(0, 102, 204) / rgb(0, 102, 204) (1px) | rgb(255, 255, 255) | 48 px | n/a (touch) | n/a | PASS |

Expected: background and border `#0066cc` = rgb(0, 102, 204), text white, hover background and border `#0055ad` = rgb(0, 85, 173). In addition, the first Download button on every one of the 180 chapter pages was checked in the theme run (all chapters use the same class). All button runs passed: **PASS**.

## Chapter description removed, meta description kept

Checked all **180 chapters at both widths (360 page checks)** against `data/notes-descriptions.json`: the meta description equals the chapter's description (360/360), the description text does not appear anywhere in `main` (0 found), and no chapter has header paragraphs other than the existing missing-files note (chapters without missing files must have 0 `<p>` in header and main).

- Meta description matches: **360/360**
- Description visible in main: **0**
- Chapters without missing files with 0 header paragraphs: **360/360** (0 chapter checks have the separate missing-files note)
- Failures: **0**

## Breadcrumbs

Checked 2 class + 15 subject + 180 chapter = **197 pages at both widths (394 runs)**. On desktop the full trail is visible with separators between crumbs, `aria-current="page"` on the last crumb and no link on the current page. On a 390 px phone only the parent crumb is visible, with no separators and no current-page crumb. Every visible crumb is at least 44 px tall. Home, PYQs, paper pages, search, auth and 404 pages have no breadcrumb nav.

| Viewport | Pages | OK | Failures |
| --- | --- | --- | --- |
| desktop-1440 | 197 | 197 | 0 |
| phone-390 | 197 | 197 | 0 |

### Samples

| Page | 1440 px trail | 390 px trail |
| --- | --- | --- |
| /classes/11 | Home -> / / Class 11 (current) | Home -> / |
| /classes/11/subjects/accountancy | Home -> / / Class 11 -> /classes/11 / Accountancy (current) | Class 11 -> /classes/11 |
| /classes/11/subjects/accountancy/chapters/bank-reconciliation-statement | Home -> / / Class 11 -> /classes/11 / Accountancy -> /classes/11/subjects/accountancy / Bank Reconciliation Statement (current) | Accountancy -> /classes/11/subjects/accountancy |

Minimum crumb height seen: 44 px. Current page rendered as a link: 0.

## Overlays and signed-in pages

- desktop-1440 command palette: background rgb(28, 28, 30), 49 text elements, 0 below AA, lowest normal 5.57:1, 0 light panels -> PASS
- phone-390 mobile menu: background rgb(28, 28, 30), 30 text elements, 0 below AA, lowest normal 5.57:1, 0 light panels -> PASS
- Dashboard login (test account A from .env.test.local): **ok**. Signed-in pages checked: /dashboard, /dashboard/bookmarks, /dashboard/notes, /dashboard/notifications, /dashboard/planner, /dashboard/settings, /onboarding.
  - /dashboard: 1440 -> 200 /dashboard PASS; 390 -> 200 /dashboard PASS
  - /dashboard/bookmarks: 1440 -> 200 /dashboard/bookmarks PASS; 390 -> 200 /dashboard/bookmarks PASS
  - /dashboard/notes: 1440 -> 200 /dashboard/notes PASS; 390 -> 200 /dashboard/notes PASS
  - /dashboard/notifications: 1440 -> 200 /dashboard/notifications PASS; 390 -> 200 /dashboard/notifications PASS
  - /dashboard/planner: 1440 -> 200 /dashboard/planner PASS; 390 -> 200 /dashboard/planner PASS
  - /dashboard/settings: 1440 -> 200 /dashboard/settings PASS; 390 -> 200 /dashboard/settings PASS
  - /onboarding: 1440 -> 200 /onboarding PASS; 390 -> 200 /onboarding PASS

## Screenshots

- `data/screens/round3/home-1440.png`
- `data/screens/round3/pyqs-1440.png`
- `data/screens/round3/paper-subject-1440.png`
- `data/screens/round3/login-1440.png`
- `data/screens/round3/not-found-1440.png`
- `data/screens/round3/search-results-1440.png`
- `data/screens/round3/class-11-1440.png`
- `data/screens/round3/subject-accountancy-1440.png`
- `data/screens/round3/chapter-brs-1440.png`
- `data/screens/round3/dashboard-1440.png`
- `data/screens/round3/command-palette-1440.png`
- `data/screens/round3/home-390.png`
- `data/screens/round3/pyqs-390.png`
- `data/screens/round3/paper-subject-390.png`
- `data/screens/round3/login-390.png`
- `data/screens/round3/not-found-390.png`
- `data/screens/round3/search-results-390.png`
- `data/screens/round3/class-11-390.png`
- `data/screens/round3/subject-accountancy-390.png`
- `data/screens/round3/chapter-brs-390.png`
- `data/screens/round3/dashboard-390.png`
- `data/screens/round3/mobile-menu-390.png`

## Failures

None.

**Verdict: PASS**
