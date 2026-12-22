# Speed before and after (slow 3G + 4x CPU, phone)

Generated Tue, 22 Dec 2026 09:03:22 GMT. Profile: Slow 3G 400 kbps / 2000 ms RTT + 4x CPU throttle, Pixel 7 viewport.
Before: https://cs-commerce-students-9guypyt47-lucki-linesh.vercel.app (round 1, commit 7b1d123). After: https://cs-commerce-students.vercel.app (round 2).

| Route | Before: load | Before: heading | Before: DCL | Before: requests / bytes / HTML | After: load | After: heading | After: DCL | After: requests / bytes / HTML |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Home (`/`) | 65.1 s | 65.2 s | 21.5 s | 84 / 1,464,389 / 38,933 | 12.6 s | 12.7 s | 11.0 s | 9 / 122,619 / 4,876 |
| Class page (`/classes/11`) | 64.0 s | 64.1 s | 27.1 s | 84 / 1,464,389 / 38,795 | 7.4 s | 7.5 s | 5.8 s | 9 / 122,619 / 4,881 |
| Subject page (`/classes/11/subjects/accountancy`) | 74.4 s | 74.5 s | 23.4 s | 84 / 1,464,389 / 38,880 | 9.1 s | 9.2 s | 7.5 s | 9 / 122,619 / 5,333 |
| Chapter page (`/classes/11/subjects/accountancy/chapters/bank-reconciliation-statement`) | 56.9 s | 57.0 s | 21.1 s | 84 / 1,464,403 / 38,271 | 9.5 s | 9.6 s | 7.7 s | 9 / 122,619 / 5,342 |
| PYQs (`/classes/12/papers`) | 50.4 s | 50.5 s | 24.9 s | 84 / 1,464,389 / 38,772 | 9.2 s | 9.3 s | 7.0 s | 9 / 122,619 / 4,850 |
| Search (`/search`) | 54.1 s | 54.2 s | 28.7 s | 84 / 1,464,389 / 38,309 | 7.9 s | 8.1 s | 6.5 s | 10 / 126,329 / 4,533 |

Load = browser load event, heading = first h1 visible, DCL = DOMContentLoaded. Bytes are transferred resource bytes from the Performance API.
