# Speed before and after (slow 3G + 4x CPU, phone)

Generated Tue, 22 Dec 2026 09:55:28 GMT. Profile: Slow 3G 400 kbps / 2000 ms RTT + 4x CPU throttle, cold cache, Pixel 7 viewport.
After: https://cs-commerce-students.vercel.app (round 2, inline critical CSS). Before: chapter page from the round-1 run recorded in data/notes-site-proof.md at commit 7b1d123; the round-1 deployment now sits behind Vercel login, and the other routes were not measured in round 1.

| Route | Before: LCP | Before: load | Before: DCL | Before: requests / bytes / JS | After: LCP | After: load | After: DCL | After: requests / bytes / JS |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Home (`/`) | not recorded | not recorded | not recorded | not recorded | 2.6 s | 6.9 s | 2.6 s | 9 / 128,727 / 114,849 |
| Class page (`/classes/11`) | not recorded | not recorded | not recorded | not recorded | 2.5 s | 6.9 s | 2.6 s | 9 / 128,721 / 114,849 |
| Subject page (`/classes/11/subjects/accountancy`) | not recorded | not recorded | not recorded | not recorded | 2.6 s | 6.9 s | 2.6 s | 9 / 129,171 / 114,849 |
| Chapter page (`/classes/11/subjects/accountancy/chapters/bank-reconciliation-statement`) [before source: round 1 commit 7b1d123, data/notes-site-proof.md] | not recorded | 13.0 s | 4.5 s | 20 / 211,225 / not recorded | 2.6 s | 6.8 s | 2.6 s | 9 / 129,233 / 114,849 |
| PYQs (`/classes/12/papers`) | not recorded | not recorded | not recorded | not recorded | 2.7 s | 7.0 s | 2.7 s | 9 / 128,637 / 114,849 |
| Search (`/search?q=business`) | not recorded | not recorded | not recorded | not recorded | 2.6 s | 7.0 s | 2.6 s | 10 / 131,996 / 118,559 |

Load = browser load event, LCP = largest contentful paint, DCL = DOMContentLoaded. Requests include the HTML document. Bytes are all transferred bytes (HTML + subresources) from the Performance API; JS is the transferred bytes of script resources.

Chapter targets (brief 2.2): LCP under 2.5 s, load under 5 s, DOMContentLoaded under 2 s, under 150 KB transferred, under 120 KB JS gzipped. The after chapter row: LCP 2.6 s (missed), load 6.8 s (missed), DCL 2.6 s (missed), transferred 129,233 bytes (met), JS 114,849 bytes (met).
