# Deployed site proof

Generated Sun, 20 Dec 2026 09:05:43 GMT against https://cs-commerce-students.vercel.app from a fresh, signed-out Pixel 7 phone context (Chromium).

## Signed-out check

- Cookies in the fresh phone context before any download: **0**
- `GET /dashboard` without signing in: HTTP **307** → `/login?next=%2Fdashboard`
- No login was performed; every download below was a tap on the public Download button.

## One real download per class–subject library (12)

| # | Class | Subject | File downloaded (saved name) | Bytes | SHA-256 (downloaded = source = manifest) | Pages | Cover | Last page | Result |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 11 | Accountancy | Introduction to Accounting - Notes.pdf | 8,161,277 | `fb363398d4d7551c8d8b4883311e7065a78dff2e588e106f458ed817a7ec8cf4` | 27 / 27 | match | match | PASS |
| 2 | 11 | Business Studies | Business, Trade and Commerce - Notes.pdf | 924,647 | `c696b1d77c84b28c0d45d30fd67787bd8512b33d0210a4f8df2d4d5baf3dfacf` | 21 / 21 | match | match | PASS |
| 3 | 11 | Economics | Introduction - Notes.pdf | 2,315,335 | `b8afa3326fde2197da115674f7e68981767e214f77fa436eefac27d7c4b0607a` | 26 / 26 | match | match | PASS |
| 4 | 11 | English Core | The Portrait of a Lady - Notes.pdf | 1,941,083 | `5e2e4b94fafdfa046ced9c8698dcc5f6f118e11ad537660d58f7503373e36ae4` | 22 / 22 | match | match | PASS |
| 5 | 11 | Entrepreneurship | Entrepreneurship_ Concept and Functions - Notes.pdf | 1,408,484 | `3fd20db7e2435ca2c553ddc38e36d4cd20b7659707c25e70df53c5dfd2cbe99f` | 16 / 16 | match | match | PASS |
| 6 | 11 | Informatics Practices | Computer Systems and Their Components - Notes.pdf | 1,746,702 | `cf26dd5452d44ee6a4bcf4b64fc1e3eedd4bd81b06fd46307947f1d0677da123` | 13 / 13 | match | match | PASS |
| 7 | 11 | Information Technology | Computer Organization and Operating System - Notes.pdf | 303,739 | `289884d1ba95ba79078e49a238f0caed7af6283be1bcc0e349cb68e77c5e2564` | 36 / 36 | match | match | PASS |
| 8 | 12 | Accountancy | Partnership Basic Concepts - Notes.pdf | 1,067,570 | `8ca87e49ae04bc8691f77bd65fef96a21ee1e24f545e665293efcf200ca4ace1` | 26 / 26 | match | match | PASS |
| 9 | 12 | Business Studies | Nature and Significance of Management - Notes.pdf | 643,887 | `17a835ce734c69c6c875c780b6fd7adc8f2634d7e276fb05ed30c41814cb2450` | 15 / 15 | match | match | PASS |
| 10 | 12 | Economics | Introduction to Macroeconomics - Notes.pdf | 759,761 | `6ccafb7ab46ee7dd4587531a080227624236474bf798f29c712d632ef26c68d6` | 18 / 18 | match | match | PASS |
| 11 | 12 | English Core | The Last Lesson - Notes.pdf | 683,898 | `9eaad1a6bb17184da54d340139465dd38af559eadb3541909d21d88797ce06dc` | 16 / 16 | match | match | PASS |
| 12 | 12 | Information Technology | Database Management and SQL - Notes.pdf | 835,460 | `afd521bbb40b120b478055c5c008a68df162a75839738986ec5515753b11555e` | 20 / 20 | match | match | PASS |

Notes: SHA-256 is of the file the browser saved (real filename kept). `sourceSha256` and the cover/last-page render hashes are compared against the untouched source PDF on disk; the per-row render hashes are in `data/notes-site-proof.json`.

## Slow 3G numbers (chapter page, phone, signed out)

- URL: https://cs-commerce-students.vercel.app/classes/11/subjects/information-technology/chapters/computer-organization-and-operating-system
- Profile: 400 kbps down / 400 kbps up / 2000 ms RTT
- First load to `load` event: **13.0 s** (heading visible at 13.1 s; DOMContentLoaded 4.5 s)
- Requests: 20; transferred: 211,225 bytes (HTML document 10,362 bytes)
- Tap to download complete (real browser download, unthrottled by Chrome's download manager): **0.2 s** for Computer Organization and Operating System - Notes.pdf (303,739 bytes)
- Same download URL fetched inside the throttled page (true slow-3G transfer to the last byte): **8.0 s** for 303,739 bytes (HTTP 200)
- Tap-to-download copy byte size: 303,739 bytes (expected 303,739)

Result: **12 / 12 downloads PASS**; slow-3G measurement completed.
