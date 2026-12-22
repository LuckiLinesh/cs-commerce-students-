# Notes storage options

Checked 22 December 2026. Nothing was bought, no card was added and the storage plan was not changed.

## The library as it stands

| Item | Value |
| --- | --- |
| Served files | 1,289 PDFs (notes, PYQs and worked answers) |
| Total size | 1,115,037,940 bytes (1,115.0 MB / 1.12 GB) |
| Average file size | 865,041 bytes (865 KB) |
| Chapter downloads covered by 5 GB | 5,780 (5 GB = 5,000,000,000 bytes); 6,206 if a host counts 5 GiB |
| Full copies of the library in 5 GB | 4.48 |
| Largest single file | `Introduction to Accounting - Notes.pdf`, 8,161,277 bytes |

How downloads work today: every download link points at `/api/notes/<fileId>` (see
`src/app/api/notes/[fileId]/route.ts`). That route streams from the storage base URL in
one config file, `src/lib/notes-config.ts`, and sets `Content-Disposition` with the real
filename on any host. The browser never sees a storage URL. Most popular files are served
from Vercel's edge cache (`s-maxage=86400`), so they do not spend storage egress each time.

## What a student sees when the file host stops serving

When the host returns an error (for example 402 or 403 after a monthly limit is reached)
or times out, the route answers HTTP 503 with `Retry-After: 300` and this exact plain-text
message:

> This download is temporarily unavailable. The file host did not return the file just now. Please try again later.

A wrong file ID returns HTTP 404 with:

> The file could not be found.

No broken, empty or partial PDF is ever sent.

## Three options

Prices are the published list prices on the day checked.

| | Stay on Supabase Free | Supabase Pro | Cloudflare R2 |
| --- | --- | --- | --- |
| Monthly cost at this library's size | $0 | $25/month | $0 |
| Included traffic | 5 GB egress + 5 GB cached egress per month | 250 GB included; then $0.09/GB uncached, $0.03/GB cached | No egress fee at all |
| Storage included | 1 GB file storage | 8 GB disk per project | 10 GB-month free, then $0.015/GB-month ($0.0185 from 1 Jan 2027 for new subscriptions) |
| Other limits | 2 active projects, 500 MB database | 100,000 monthly active users | 1M Class A + 10M Class B operations free/month, then $4.50 and $0.36 per million |
| What breaks first | 5 GB egress, after about 5,780 chapter downloads in a month; the library itself (1.12 GB) is also above the listed 1 GB Free storage figure | 250 GB egress, after about 289,000 chapter downloads; then metered at $0.09/GB | 10M Class B reads in a month (about 10M downloads); extra reads cost $0.36 per million |
| Work to switch | None, it is the current setup | None in code: upgrade the same Supabase project in billing; no re-upload, no config change | Medium: create a bucket, upload the 1,289 objects under the same `notes/...` keys, set a public domain, change `NEXT_PUBLIC_NOTES_STORAGE_BASE_URL` in Vercel, redeploy. The download route and filenames stay the same. |

Notes:
- The Free plan is serving the whole library today. The project reports no upload failures
  and every file downloads, but the library is 1.12 GB against a listed 1 GB Free storage
  allowance, so that is the first thing to check in the Supabase dashboard.
- Vercel edge caching lowers real storage egress for the popular chapters, so the Free
  5 GB figure is a floor, not a hard prediction.
- Switching hosts is one config value plus the upload. Nothing else in the app changes,
  and the 404 / 503 messages and filename headers are produced by our route, not the host.

## Recommendation

Stay on Supabase Free at $0/month for now; if the 5 GB egress or the 1 GB storage figure starts blocking downloads, upgrade the same project to Supabase Pro at $25/month, the only option with no migration. If a card can be added later and cost matters at scale, Cloudflare R2 would cost $0/month at this size with no egress fee.
