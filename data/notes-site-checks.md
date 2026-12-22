# Deployed site checks (non-download)

Generated Tue, 22 Dec 2026 12:56:39 GMT against https://cs-commerce-students.vercel.app. Output of `scripts/notes/verify-live.mjs`; do not edit by hand.

Overall: **PASS**

## Accessibility (axe, WCAG 2.0/2.1/2.2 A+AA)

- Pages scanned: **44** (22 pages x desktop 1440x900 and phone Pixel 7)
- Pages with violations: **0**
- One uppercase eyebrow at most per page: PASS (/=0, /classes/11=0, /classes/12=0, /classes/11/subjects/accountancy=0, /classes/11/subjects/economics=0, /classes/11/subjects/entrepreneurship=0, /classes/11/subjects/informatics-practices=0, /classes/11/subjects/information-technology=0, /classes/12/subjects/accountancy=0, /classes/12/subjects/entrepreneurship=0, /classes/12/subjects/informatics-practices=0, /classes/12/subjects/introductory-macroeconomics=0, /classes/12/subjects/indian-economic-development=0, /classes/11/subjects/accountancy/chapters/bank-reconciliation-statement=0, /classes/11/subjects/entrepreneurship/chapters/entrepreneurship-concept-and-functions=0, /classes/12/papers=0, /classes/12/subjects/accountancy/papers=0, /search=0, /login=0, /signup=0, /forgot-password=0, /reset-password=0)
- One blue primary action at most per page: PASS (/=1, /classes/11=0, /classes/12=0, /classes/11/subjects/accountancy=0, /classes/11/subjects/economics=0, /classes/11/subjects/entrepreneurship=0, /classes/11/subjects/informatics-practices=0, /classes/11/subjects/information-technology=0, /classes/12/subjects/accountancy=0, /classes/12/subjects/entrepreneurship=0, /classes/12/subjects/informatics-practices=0, /classes/12/subjects/introductory-macroeconomics=0, /classes/12/subjects/indian-economic-development=0, /classes/11/subjects/accountancy/chapters/bank-reconciliation-statement=0, /classes/11/subjects/entrepreneurship/chapters/entrepreneurship-concept-and-functions=0, /classes/12/papers=0, /classes/12/subjects/accountancy/papers=0, /search=0, /login=1, /signup=1, /forgot-password=1, /reset-password=1)

## Mobile layout (phone context, widths 360 / 390 / 414 px)

- Measurements: 66; largest sideways scroll: **0 px** (PASS)
- Mobile menu at 360 px: expanded before=false, open=true (visible true), closed=false (removed true); links: Class 11=ok, Class 12=ok, PYQs=ok, Search=ok, Dashboard=ok
- Chapter row at 360 px: height **106 px**, name font **18 px**; Download button **110 x 48 px**, same row as name: true, right edge 327 vs row right edge 343 -> PASS

## Chapter page (BRS, desktop)

- /api/notes or .pdf requests on load: **0**; iframes: 0; HTML size: **98,742 bytes**; inline critical CSS present: true; external stylesheet links: 0
- h1: "Bank Reconciliation Statement"; rows: 7 of 7; paragraphs: 0; tabs: 0; count row text: 0; missing-files note: 0; eyebrow in header: 0
- Description: paragraph under title removed (in main: false; header paragraphs: 0); meta description equals chapter description: true
- Breadcrumbs (desktop): Home / Class 11 / Accountancy / Bank Reconciliation Statement -> PASS
- First row: 74 px tall; Download button 110 x 48 px, right edge 1123 vs row right edge 1143
- Row shape: [{"name":"Bank Reconciliation Statement - Notes.pdf","nameHref":"/api/notes/c11-accountancy-bank-reconciliation-statement-notes?inline=1","nameTarget":"_blank","nameRel":"noopener noreferrer","downloadText":"Download","downloadHref":"/api/notes/c11-accountancy-bank-reconciliation-statement-notes","extraLabelCount":0},{"name":"Bank Reconciliation Statement - Quick Revision.pdf","nameHref":"/api/notes/c11-accountancy-bank-reconciliation-statement-quick-revision?inline=1","nameTarget":"_blank","nameRel":"noopener noreferrer","downloadText":"Download","downloadHref":"/api/notes/c11-accountancy-bank-reconciliation-statement-quick-revision","extraLabelCount":0}]

## Redirects (301 for the split Economics library, 307 for legacy app paths)

- `/classes/12/subjects/economics`: 301 -> /classes/12 PASS
- `/classes/12/subjects/economics/chapters/introduction-to-macroeconomics`: 301 -> /classes/12/subjects/introductory-macroeconomics/chapters/introduction-to-macroeconomics
- `/classes/12/subjects/economics/chapters/national-income-accounting`: 301 -> /classes/12/subjects/introductory-macroeconomics/chapters/national-income-accounting
- `/classes/12/subjects/economics/chapters/money-and-banking`: 301 -> /classes/12/subjects/introductory-macroeconomics/chapters/money-and-banking
- `/classes/12/subjects/economics/chapters/determination-of-income-and-employment`: 301 -> /classes/12/subjects/introductory-macroeconomics/chapters/determination-of-income-and-employment
- `/classes/12/subjects/economics/chapters/government-budget-and-the-economy`: 301 -> /classes/12/subjects/introductory-macroeconomics/chapters/government-budget-and-the-economy
- `/classes/12/subjects/economics/chapters/open-economy-macroeconomics`: 301 -> /classes/12/subjects/introductory-macroeconomics/chapters/open-economy-macroeconomics
- `/classes/12/subjects/economics/chapters/indian-economy-on-the-eve-of-independence`: 301 -> /classes/12/subjects/indian-economic-development/chapters/indian-economy-on-the-eve-of-independence
- `/classes/12/subjects/economics/chapters/indian-economy-1950-to-1990`: 301 -> /classes/12/subjects/indian-economic-development/chapters/indian-economy-1950-to-1990
- `/classes/12/subjects/economics/chapters/liberalisation-privatisation-and-globalisation-an-appraisal`: 301 -> /classes/12/subjects/indian-economic-development/chapters/liberalisation-privatisation-and-globalisation-an-appraisal
- `/classes/12/subjects/economics/chapters/poverty-as-a-challenge`: 301 -> /classes/12/subjects/indian-economic-development/chapters/poverty-as-a-challenge
- `/classes/12/subjects/economics/chapters/human-capital-formation-in-india`: 301 -> /classes/12/subjects/indian-economic-development/chapters/human-capital-formation-in-india
- `/classes/12/subjects/economics/chapters/rural-development`: 301 -> /classes/12/subjects/indian-economic-development/chapters/rural-development
- `/classes/12/subjects/economics/chapters/employment-growth-informalisation-and-other-issues`: 301 -> /classes/12/subjects/indian-economic-development/chapters/employment-growth-informalisation-and-other-issues
- `/classes/12/subjects/economics/chapters/environment-and-sustainable-development`: 301 -> /classes/12/subjects/indian-economic-development/chapters/environment-and-sustainable-development
- `/classes/12/subjects/economics/chapters/comparative-development-experiences-of-india-and-its-neighbours`: 301 -> /classes/12/subjects/indian-economic-development/chapters/comparative-development-experiences-of-india-and-its-neighbours
- Chapter redirects: 15/15 permanent -> PASS
- `/settings`: 307 -> /dashboard/settings (expected /dashboard/settings)
- `/profile`: 307 -> /dashboard/settings (expected /dashboard/settings)
- `/planner`: 307 -> /dashboard/planner (expected /dashboard/planner)
- `/notes`: 307 -> /dashboard/notes (expected /dashboard/notes)
- `/bookmarks`: 307 -> /dashboard/bookmarks (expected /dashboard/bookmarks)
- `/notifications`: 307 -> /dashboard/notifications (expected /dashboard/notifications)
- Legacy redirects: PASS

## Real 404s

| Path | Status |
| --- | --- |
| `/classes/13` | 404 |
| `/classes/11/subjects/not-a-subject` | 404 |
| `/classes/11/subjects/accountancy/chapters/not-a-chapter` | 404 |
| `/classes/12/subjects/accountancy/papers/no-such-year` | 404 |
| `/classes/11/papers` | 404 |
| `/classes/11/subjects/accountancy/papers` | 404 |
| `/classes/12/subjects/not-a-subject/papers` | 404 |
| `/classes/12/subjects/informatics-practices/chapters/e-waste-and-health-concerns` | 404 |
| `/admin` | 404 |
| `/admin/login` | 404 |
| `/admin/users` | 404 |
| `/admin/notes` | 404 |
| `/admin/upload` | 404 |
| `/admin/dashboard` | 404 |

All 404: **PASS**

## robots.txt and sitemap.xml

- robots.txt:
```
User-Agent: *
Allow: /
Disallow: /dashboard
Disallow: /auth/
Disallow: /login
Disallow: /signup
Disallow: /forgot-password
Disallow: /reset-password

Host: https://cs-commerce-students.vercel.app
Sitemap: https://cs-commerce-students.vercel.app/sitemap.xml
```
- robots mentions admin: false; Disallow lines: Disallow: /dashboard, Disallow: /auth/, Disallow: /login, Disallow: /signup, Disallow: /forgot-password, Disallow: /reset-password
- sitemap entries: **205**; old `/classes/12/subjects/economics`: absent; `/classes/12/subjects/economics/papers`: present; admin entries: []; unpublished IP-12 chapter: absent; auth/dashboard pages: []
- New library sitemap URLs: entrepreneurship=15, informatics-practices=31, introductory-macroeconomics=7, indian-economic-development=10
- New chapter URLs in sitemap: informatics-practices/chapters=15, entrepreneurship/chapters=6, introductory-macroeconomics/chapters=6, indian-economic-development/chapters=9

## Copy checks

- Home: h1 "Notes for Class 11 and 12 commerce"; paragraph matches fixed copy: PASS; hero elements (h1+p+links): 4; hero links: "Browse Class 11 notes" -> /classes/11, "Browse Class 12 notes" -> /classes/12; primary buttons in main: 1; class cards: /classes/11 "Class 11 Open →" | /classes/12 "Class 12 Open →"; removed phrases present: []; em dash: false; exclamation: false; badges: 0; Start here: 0; header Ctrl K: 0 -> PASS
- Footer: images 0; links 6; Library ["Class 11","Class 12","PYQs"] ["/classes/11","/classes/12","/classes/12/papers"]; Account ["Sign up","Log in","Dashboard"] ["/signup","/login","/dashboard"]; copyright: true; removed links: [] -> PASS
- Class 11: h1 "Class 11", paragraphs 0, subject cards 7/7, removed phrases [], eyebrow 0 -> cards: Accountancy →->/classes/11/subjects/accountancy | Business Studies →->/classes/11/subjects/business-studies | Economics →->/classes/11/subjects/economics | English Core →->/classes/11/subjects/english-core | Entrepreneurship →->/classes/11/subjects/entrepreneurship | Informatics Practices →->/classes/11/subjects/informatics-practices | Information Technology →->/classes/11/subjects/information-technology
- Class 12: h1 "Class 12", paragraphs 0, subject cards 8/8, removed phrases [], eyebrow 0 -> cards: Accountancy →->/classes/12/subjects/accountancy | Business Studies →->/classes/12/subjects/business-studies | Introductory Macroeconomics →->/classes/12/subjects/introductory-macroeconomics | Indian Economic Development →->/classes/12/subjects/indian-economic-development | English Core →->/classes/12/subjects/english-core | Entrepreneurship →->/classes/12/subjects/entrepreneurship | Informatics Practices →->/classes/12/subjects/informatics-practices | Information Technology →->/classes/12/subjects/information-technology
- Class pages: PASS
- PYQs hub: h1 "PYQs", title "PYQs | Class 12 question papers with worked answers | CS", cards 5 (Accountancy →->/classes/12/subjects/accountancy/papers | Business Studies →->/classes/12/subjects/business-studies/papers | Economics →->/classes/12/subjects/economics/papers | English Core →->/classes/12/subjects/english-core/papers | Information Technology →->/classes/12/subjects/information-technology/papers), paragraphs 0, index cards 0, stray text [], rows 0, class 11 links 0 -> PASS
- Paper subject: h1 "Accountancy PYQs", year headings ["2026","2025","2024","2023"] (expected ["2026","2025","2024","2023"]), index text false, index cards 0; per-year rows/order: 2026: Accountancy 2026 - Question Paper.pdf (74/48/20px); Accountancy 2026 - Worked Answers.pdf (75/48/20px) || 2025: Accountancy 2025 - Question Paper.pdf (74/48/20px); Accountancy 2025 Compartment - Question Paper.pdf (75/48/20px); Accountancy 2025 - Answers.pdf [Worked Answers] (83/48/20px) || 2024: Accountancy 2024 - Question Paper.pdf (74/48/20px); Accountancy 2024 - Worked Answers.pdf (75/48/20px) || 2023: Accountancy 2023 - Question Paper.pdf (74/48/20px); Accountancy 2023 - Worked Answers.pdf (75/48/20px) -> PASS
- Forbidden wording / em dash / exclamation across 22 pages: none found -> PASS

## Libraries: every chapter listed, chapter names only

| Class | Subject | Chapters | Manifest | Names match | Only chapter links | Breadcrumb links | Paragraphs | Index mention | Index href | Shortfall note |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 11 | accountancy | 15 | 15 | true | true | 2 | 0 | false | false | false |
| 11 | business-studies | 11 | 11 | true | true | 2 | 0 | false | false | false |
| 11 | economics | 13 | 13 | true | true | 2 | 0 | false | false | false |
| 11 | english-core | 16 | 16 | true | true | 2 | 0 | false | false | false |
| 11 | entrepreneurship | 7 | 7 | true | true | 2 | 0 | false | false | false |
| 11 | informatics-practices | 15 | 15 | true | true | 2 | 0 | false | false | false |
| 11 | information-technology | 12 | 12 | true | true | 2 | 0 | false | false | false |
| 12 | accountancy | 14 | 14 | true | true | 2 | 0 | false | false | false |
| 12 | business-studies | 12 | 12 | true | true | 2 | 0 | false | false | false |
| 12 | introductory-macroeconomics | 6 | 6 | true | true | 2 | 0 | false | false | false |
| 12 | indian-economic-development | 9 | 9 | true | true | 2 | 0 | false | false | false |
| 12 | english-core | 22 | 22 | true | true | 2 | 0 | false | false | false |
| 12 | entrepreneurship | 6 | 6 | true | true | 2 | 0 | false | false | false |
| 12 | informatics-practices | 14 | 14 | true | true | 2 | 0 | false | false | false |
| 12 | information-technology | 8 | 8 | true | true | 2 | 0 | false | false | false |

All libraries ok: **PASS**

## Search and Ctrl+K palette

- Idle: Class 11 (89) true, Class 12 (91) true, heading "Search by name" true, browse links /classes/11 / /classes/12
- "brs": No results true, plain copy true, chapter links 0
- "bank reconciliation": Class 11 (1) true, Class 12 (0) true, Accountancy (1) count 2, MCQs (1) true, chapter chip (7) true, "1 chapter, 7 files." true, Notes download true
  - result row text: Class 11 | Accountancy Bank Reconciliation Statement Bank Reconciliation Statement - Notes.pdf Download Bank Reconciliation Statement - Quick Revision.pdf Download Bank Reconciliation Statement - Definitions.pdf Download Bank Reconciliation Statement - MCQs.pdf Download Bank Reconciliation Statement - Short Answers.pdf Download Bank Reconciliation Statement - Long Answers.pdf Download Bank Reconciliation Statement - Practice Test.pdf Download
- Filter Class 11 + MCQs: pressed true/true, MCQs download visible true, Notes download gone true, chapter chip (1) true
- Clear filters: query kept "bank reconciliation", Class 11 unpressed false
- "quick revision": chapter heading true, Quick Revision download true
- "money and banking": chapter heading true, chip (7) false
- Empty state "zzzznotarealchapter": heading true, copy true
-> PASS
- Ctrl+K palette: opened true, found chapter true, found subject "Accountancy" true, closed with Escape true -> PASS

## Keyboard-only download (deployed, desktop)

- Tab reached the Download link (focus ring solid 3px); Enter saved `Bank Reconciliation Statement - Notes.pdf`, 494,694 bytes, SHA-256 `967d875bb717210c04944d97d584ea208ae716e4066695b6ee2fbb2db71e5fd2` vs manifest `967d875bb717210c04944d97d584ea208ae716e4066695b6ee2fbb2db71e5fd2` -> PASS

## New-tab checks (real Chrome, 3 phone + 3 desktop)

- **phone chapter: Notes** (desktop): link "Bank Reconciliation Statement - Notes.pdf" target=_blank rel=noopener noreferrer -> new tab `/api/notes/c11-accountancy-bank-reconciliation-statement-notes?inline=1` (exact inline URL: true); automatic downloads: []; inline response: "inline; filename=\"Bank Reconciliation Statement - Notes.pdf\"; filename*=UTF-8''Bank%20Reconciliation%20Statement%20-%20Notes.pdf" 200, 494,694 bytes, SHA-256 matches manifest; Chrome viewer found: true; viewer Download button clicked: cr-icon-button Download; saved by viewer: `Bank Reconciliation Statement - Notes.pdf`, 494,694 bytes, SHA-256 matches manifest vs `Bank Reconciliation Statement - Notes.pdf` -> PASS
- **phone search: MCQs** (desktop): link "Bank Reconciliation Statement - MCQs.pdf" target=_blank rel=noopener noreferrer -> new tab `/api/notes/c11-accountancy-bank-reconciliation-statement-mcqs?inline=1` (exact inline URL: true); automatic downloads: []; inline response: "inline; filename=\"Bank Reconciliation Statement - MCQs.pdf\"; filename*=UTF-8''Bank%20Reconciliation%20Statement%20-%20MCQs.pdf" 200, 1,106,881 bytes, SHA-256 matches manifest; Chrome viewer found: true; viewer Download button clicked: cr-icon-button Download; saved by viewer: `Bank Reconciliation Statement - MCQs.pdf`, 1,106,881 bytes, SHA-256 matches manifest vs `Bank Reconciliation Statement - MCQs.pdf` -> PASS
- **phone PYQs: Accountancy 2026 Question Paper** (desktop): link "Accountancy 2026 - Question Paper.pdf" target=_blank rel=noopener noreferrer -> new tab `/api/notes/c12-papers-accountancy-2026-question-paper?inline=1` (exact inline URL: true); automatic downloads: []; inline response: "inline; filename=\"Accountancy 2026 - Question Paper.pdf\"; filename*=UTF-8''Accountancy%202026%20-%20Question%20Paper.pdf" 200, 99,684 bytes, SHA-256 matches manifest; Chrome viewer found: true; viewer Download button clicked: cr-icon-button Download; saved by viewer: `Accountancy 2026 - Question Paper.pdf`, 99,684 bytes, SHA-256 matches manifest vs `Accountancy 2026 - Question Paper.pdf` -> PASS
- **desktop chapter: Notes** (desktop): link "Bank Reconciliation Statement - Notes.pdf" target=_blank rel=noopener noreferrer -> new tab `/api/notes/c11-accountancy-bank-reconciliation-statement-notes?inline=1` (exact inline URL: true); automatic downloads: []; inline response: "inline; filename=\"Bank Reconciliation Statement - Notes.pdf\"; filename*=UTF-8''Bank%20Reconciliation%20Statement%20-%20Notes.pdf" 200, 494,694 bytes, SHA-256 matches manifest; Chrome viewer found: true; viewer Download button clicked: cr-icon-button Download; saved by viewer: `Bank Reconciliation Statement - Notes.pdf`, 494,694 bytes, SHA-256 matches manifest vs `Bank Reconciliation Statement - Notes.pdf` -> PASS
- **desktop search: Quick Revision** (desktop): link "Bank Reconciliation Statement - Quick Revision.pdf" target=_blank rel=noopener noreferrer -> new tab `/api/notes/c11-accountancy-bank-reconciliation-statement-quick-revision?inline=1` (exact inline URL: true); automatic downloads: []; inline response: "inline; filename=\"Bank Reconciliation Statement - Quick Revision.pdf\"; filename*=UTF-8''Bank%20Reconciliation%20Statement%20-%20Quick%20Revision.pdf" 200, 307,017 bytes, SHA-256 matches manifest; Chrome viewer found: true; viewer Download button clicked: cr-icon-button Download; saved by viewer: `Bank Reconciliation Statement - Quick Revision.pdf`, 307,017 bytes, SHA-256 matches manifest vs `Bank Reconciliation Statement - Quick Revision.pdf` -> PASS
- **desktop PYQs: Accountancy 2026 Worked Answers** (desktop): link "Accountancy 2026 - Worked Answers.pdf" target=_blank rel=noopener noreferrer -> new tab `/api/notes/c12-papers-accountancy-2026-worked-answers?inline=1` (exact inline URL: true); automatic downloads: []; inline response: "inline; filename=\"Accountancy 2026 - Worked Answers.pdf\"; filename*=UTF-8''Accountancy%202026%20-%20Worked%20Answers.pdf" 200, 145,914 bytes, SHA-256 matches manifest; Chrome viewer found: true; viewer Download button clicked: cr-icon-button Download; saved by viewer: `Accountancy 2026 - Worked Answers.pdf`, 145,914 bytes, SHA-256 matches manifest vs `Accountancy 2026 - Worked Answers.pdf` -> PASS
- All 6 new-tab checks: **PASS**

## Missing-file message and signed-out access

- `/api/notes/no-such-file-id`: HTTP 404, `text/plain; charset=utf-8`, body "The file could not be found.", starts with %PDF: false -> PASS
- Fresh 0-cookie client: 23/23 URLs returned 200 with no redirect (public pages, auth pages and one direct file download); non-200: []

## Checks

- axePagesScanned=44
- axePagesWithViolations=0
- maxOverflowPx=0
- PASS menuOk
- PASS chapterOk
- PASS econOk
- PASS chRedirOk
- PASS legacyOk
- PASS notFoundAll404
- PASS robotsOk
- PASS sitemapOk
- PASS homeOk
- PASS footerOk
- PASS classOk
- PASS pyqsOk
- PASS paperOk
- PASS scanOk
- PASS eyebrowOk
- PASS primaryOk
- PASS libsOk
- PASS searchOk
- PASS paletteOk
- PASS kbOk
- PASS newTabsOk
- PASS missingOk
- PASS signedOutOk
