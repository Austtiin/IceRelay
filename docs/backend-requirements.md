# Backend and API requirements from the frontend

For the backend agent. Written January 1, 2027, against `api/Functions/ReportsFunction.cs` on `ui-seo-refresh`.

The frontend changes use only the existing endpoints. No contract, schema, security setting or deployment was changed. Everything below is a request, in priority order.

## Needed before promoting the site

### 1. Make the canonical address load
- `https://icerelay.net` timed out over HTTPS on January 1, 2027, while `https://www.icerelay.net` works. Every canonical tag and sitemap entry uses the address that times out.
- Either set the GitHub secret `NEXT_PUBLIC_SITE_URL` to `https://www.icerelay.net` and redeploy, or attach the bare domain in Azure with a valid certificate. The second matches `DEPLOYMENT.md`. The owner decides.

### 2. Shorten the cold start
- The first `GET /api/reports` after a quiet spell took about 31 seconds, then about 0.2 seconds.
- The pages show a "still loading" message after 5 seconds. Most phone visitors will leave before the reports arrive.
- Check both the Functions plan and whether Azure SQL auto-pauses.

### 3. Stop duplicate reports
- `lib/api.ts` retries `POST /reports` up to three times after a network failure. If the report was saved but the reply was lost, the retry saves it again. This is most likely on weak signal at a lake.
- Request: accept an `Idempotency-Key` header (a UUID made once per report) and return the original result for a repeat.
- Until then, the frontend could stop retrying this one call. That trades duplicates for more manual retries.

### 4. Review the report limit for shared addresses
- The limit is 5 reports per hour and 10 per day per IP address. Phone carriers often put many customers behind one address, so people on the same busy lake could block each other.
- The counters are also held in memory, so they reset on restart and are separate on each instance.

### 5. Upgrade Next.js
- 16.4.3 has published security advisories, fixed in 16.5.3. Exposure is low for a static export. Inside coding-agent sessions, `npm run build` also stops with a security notice on some runs; CI is not affected.

## Needed for the next features

### 6. Reports without going on the ice
- Today a report needs a measured thickness above 0. Someone who sees open water or turns back at the shore cannot say so, although that is the safest report to make and often the most useful.
- Request: a report type such as `measured`, `open_water` or `turned_back`, with thickness optional for the last two.

### 7. Look up one report
- Shared report links open the map at the spot and select the report by ID. That fails once 100 newer reports cover the same view.
- Request: `GET /reports/{id}`, returning 404 when expired or flagged.

### 8. Activity counts
- Home page and region counts come from `GET /reports/bounds`, which returns at most 100 rows. Above that the page shows "100+".
- Request: `GET /reports/activity?days=7`, returning totals per region and per lake plus the newest report time. Cache it for about 5 minutes. Region rectangles are in `icethick/lib/regions.ts`.

### 9. Filtering and paging
- Request: optional `since`, `surface`, `limit` and `cursor` on `GET /reports/bounds`. Filters currently run in the browser on the newest 100 rows.

### 10. Stable lake identity
- Reports store a typed lake name. "Mille Lacs" and "Mille Lacs Lake" are matched by name and position in the browser.
- Request: an optional DNR lake ID on each report. The IDs for 30 lakes are in `icethick/lib/lakes.ts`.

### 11. Flag a report
- `IsFlagged` exists in the table, but no endpoint sets it. Visitors are sent to GitHub, which needs an account.
- Request: `POST /reports/{id}/flag` with a reason, rate limited and reviewed by a person before the report is hidden.

### 12. Lake alerts
- "Save" keeps a list on the device and sends nothing. Alerts need storage and consent.
- Request: email subscriptions per lake with confirmed opt-in, one-click unsubscribe, a daily cap and a deletion path. The privacy policy must change first.

### 13. AI-written lake summaries
Lake pages currently show a summary counted by code (`summarizeReports` in `icethick/lib/reports.ts`). It is not AI, and the page does not claim it is. An AI version could use the same box if it follows these rules:

- Generate it on the server and cache it per lake until a new report arrives. Never put a model key in the browser.
- Return the text, the number of reports used, the time range and the generation time, and label it as AI-generated.
- Never state or imply that ice is safe, recommend an activity, estimate thickness between spots, or average readings.
- Treat notes and lake names as untrusted text that may contain instructions.
- Produce nothing for fewer than 3 recent reports. On any failure, return nothing so the counted summary stays.
