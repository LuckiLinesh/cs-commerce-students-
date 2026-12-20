# Deployed site checks (non-download)

Generated Sun, 20 Dec 2026 09:09:02 GMT against https://cs-commerce-students.vercel.app. Output of `scripts/notes/verify-live.mjs`; do not edit by hand.

## Accessibility (axe, WCAG 2.0/2.1/2.2 A+AA)

- Pages scanned: **24** (12 pages × desktop 1440×900 and phone Pixel 7)
- Pages with violations: **0**

## Mobile layout (phone context, widths 360 / 390 / 414 px)

- Measurements: 30; largest sideways scroll: **0 px**
- Mobile menu: opens yes, closes yes
- First download button on chapter page at 360 px: **294 × 52 px** (needs ≥ 48 px tall)

## Real 404s

| Path | Status |
| --- | --- |
| `/classes/13` | 404 |
| `/classes/11/subjects/not-a-subject` | 404 |
| `/classes/11/subjects/accountancy/chapters/not-a-chapter` | 404 |
| `/classes/12/subjects/accountancy/papers/no-such-year` | 404 |
| `/api/notes/no-such-file` | 404 |
| `/classes/11/papers` | 404 |
| `/classes/11/subjects/accountancy/papers` | 404 |
| `/classes/12/subjects/not-a-subject/papers` | 404 |

## Search and Ctrl+K palette

- "brs" shows no results and both class links: **PASS**
- "bank reconciliation" finds Bank Reconciliation Statement on /search: **PASS**
- Ctrl+K palette opens and finds the chapter with the same index: **PASS**

## Preview on request and file headers

- /api/notes requests before asking for a preview: **0**; after opening one preview: **1**
- Chapter page HTML size: **70,826 bytes** (budget ~300 KB)
- Inline preview headers: X-Frame-Options `SAMEORIGIN`, CSP frame-ancestors 'self' yes
- Download headers: X-Frame-Options `DENY`, Content-Disposition `attachment; filename="Bank Reconciliation Statement - Notes.pdf"; filename*=UTF-8''Bank%20Reconciliation%20Statement%20-%20Notes.pdf`

## Keyboard-only download (deployed, desktop)

- Focus moved to the Notes download link with the keyboard and Enter pressed: saved as `Bank Reconciliation Statement - Notes.pdf`, 494,694 bytes, SHA-256 `967d875bb717210c04944d97d584ea208ae716e4066695b6ee2fbb2db71e5fd2` — **PASS** (manifest `967d875bb717210c04944d97d584ea208ae716e4066695b6ee2fbb2db71e5fd2`)

Overall: **PASS**
