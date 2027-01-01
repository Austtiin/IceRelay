# Ice Relay API contract

Base path: `/api` on the site, `http://localhost:7071/api` locally.

- Responses are JSON with PascalCase names. Lists are plain arrays.
- Errors are plain text that can be shown to the visitor as is.
- `POST` bodies must be `application/json` (otherwise 415) and at most 16 KiB (otherwise 413).
- Any endpoint can return 429 after 60 requests in a minute from one client. `Retry-After` gives the wait in seconds.
- Times are UTC. Thickness is in inches.
- Public results leave out hidden and expired reports and anything older than 180 days. `Seasons` in insights is the
  exception: it summarizes older measured reports that were not hidden.

## Endpoints

| Endpoint | Input | Success | Errors |
| --- | --- | --- | --- |
| `GET /reports` | optional `limit` 1-100 (default 6), `before`, `since`, `surface` | `Report[]`, newest first | 400 |
| `GET /reports/bounds` | `north`, `south`, `east`, `west`; same options, `limit` defaults to 100 | `Report[]`, newest first | 400 |
| `GET /reports/{id}` | report ID | `Report` | 404 if unknown, hidden or expired |
| `GET /reports/insights` | the same bounds, optional `lake` | `Insights`, cached 60 s | 400 |
| `GET /reports/lake/{lakeName}` | exact lake name | `Report[]`, at most 100 | 400 |
| `GET /reports/search-lakes` | `q`, 2-100 characters | `LakeSuggestion[]`, cached 60 s | 400 |
| `POST /reports/nearby` | `latitude`, `longitude`, `radiusKm` up to 500 | `Report[]`, nearest first | 400 |
| `POST /reports/detect-lake` | `latitude`, `longitude` | `LakeSuggestion` | 400, 404 |
| `POST /reports` | see below | 201 `Report`; 200 for a repeat of the same report | 400, 409, 429 |
| `POST /reports/{id}/flags` | `{ "reason": "spam" }` | 202, text | 400, 404, 429, 503 |
| `GET /weather` | `latitude`, `longitude` | forecast, cached 15 min | 400, 404, 502 |
| `GET /health` | `deep=true` also checks SQL | status | 503 |

### Filters

`since` is a UTC time such as `2027-01-10T12:00:00Z`; older reports are left out. `surface` is `clear`, `snow`, `slush` or
`refrozen`. When a filter is on, say so, because hidden reports may include thinner ice.

### Paging

When more reports exist, `GET /reports` and `GET /reports/bounds` return an `X-Next-Cursor` header. Pass it unchanged as `before`
to get the next page. No header means this is the last page.

### Creating a report

```json
{
  "lake": "Mille Lacs",
  "latitude": 46.2,
  "longitude": -93.6,
  "thickness": 8,
  "surfaceType": "clear",
  "isMeasured": true,
  "location": "North access",
  "iceQuality": ["Cracks"],
  "notes": "1/2 inch of slush on top"
}
```

- Required: `lake` (100 characters), `latitude`, `longitude`, `thickness` (0-50) and `surfaceType`
  (`clear`, `snow`, `slush`, `refrozen`).
- Optional: `isMeasured`, `location` (200 characters), `iceQuality` (10 labels of 50 characters) and `notes` (500 characters).
- `website` is a trap for bots. Any value is rejected.
- `method` is accepted and returned in this response, but it is not stored.
- Sending exactly the same report again within 2 hours (the life of a form draft) returns the stored one, so a late retry is
  safe. No `Idempotency-Key` is needed. Two limits: a retry from a different network counts as a new report, and an
  unchanged second reading at the same spot within 2 hours is not stored.
- Limits per client: one report within 100 m in 5 minutes (409), 5 per hour and 10 per day (429).

### Flagging a report

`reason` is one of `offensive`, `other`, `outdated`, `spam`, `wrong-location` or `wrong-thickness`.

A flag adds the report to the moderator queue. **It does not hide the report**, because a few coordinated flags
could otherwise remove a thin-ice warning. Flagging the same report twice counts once. The limit is 20 flags a day
per client. The endpoint returns 503 until `api/sql/002-moderation.sql` and its grant are applied.

### Insights

```json
{
  "GeneratedAt": "2027-01-10T12:00:00Z",
  "LakeName": "Mille Lacs",
  "Summary": "...",
  "Freshness": "recent",
  "LatestReportAt": "2027-01-10T10:00:00Z",
  "ReportsLast24Hours": 1,
  "ReportsLast7Days": 3,
  "ReportsLast180Days": 4,
  "MeasuredLast7Days": { "Reports": 2, "MinThickness": 8, "MaxThickness": 12 },
  "ThinnestLast7Days": { "Id": "...", "LakeName": "Mille Lacs", "Thickness": 3, "IsMeasured": false, "CreatedAt": "..." },
  "DifferingReports": [{ "First": {}, "Second": {}, "DifferenceInches": 9, "DistanceKm": 0 }],
  "Seasons": [{ "Season": "2026-2027", "MeasuredReports": 2, "MinThickness": 8, "MaxThickness": 12 }],
  "Sources": [],
  "IsPartial": false,
  "Limitations": ["..."]
}
```

The values above are an example. Fixed rules produce every value; no language model is involved.

- `Freshness`: `recent` under 24 hours, `aging` under 4 days, otherwise `stale`; `none` without reports.
- `DifferingReports`: pairs of reports that are close in place and time but far apart in thickness. The thresholds are in
  [InsightsBuilder.cs](../api/Services/InsightsBuilder.cs).
- `Seasons`: measured reports only.
- There is no average or median, because a middle value can hide thin ice. Do not calculate one.
- `Sources`: the reports behind the summary. `First`, `Second` and `ThinnestLast7Days` have the same shape.
- `IsPartial`: the area holds more reports than one request reads, so counts are minimums.

Show `Limitations` and the report times wherever `Summary` appears. Do not turn these values into a safety rating, or
a color that suggests one.

### Weather

National Weather Service forecast for the location. Show the source and update time with it. It is weather context, not
an ice forecast. 404 means the location is outside NWS coverage; 502 means NWS did not answer.

### Health

`ForwardedEntries` is the number of proxy addresses the API received, and `TrustedProxyCount` is how many it trusts.
They must match in production. See `TRUSTED_PROXY_COUNT` in [DEPLOYMENT.md](../DEPLOYMENT.md).

## Answers to the frontend's requests

Replies to each item in [backend-requirements.md](backend-requirements.md). "Ready" means built on this branch, not deployed.

| # | Request | Answer |
| --- | --- | --- |
| 1 | Canonical address | Ready: builds use `www`. The bare domain still needs DNS work by the owner |
| 2 | Cold start | Partly: the API retries while SQL wakes up. The plan and auto-pause settings need the owner |
| 3 | Duplicate reports | Ready: matching retries return the original. Keep the frontend's retry |
| 4 | Limits for shared addresses | Partly: limits now survive restarts and cover all servers, but still count by address. The owner decides whether to raise them |
| 5 | Upgrade Next.js | Ready: 16.4.6, and `npm audit` finds nothing. Dependabot will propose 16.5 |
| 6 | Open water and turned-back reports | Not built: needs a schema change and approval. Recommended next |
| 7 | Look up one report | Ready: `GET /reports/{id}` |
| 8 | Activity counts | Use `GET /reports/insights` with region bounds: exact up to 1,000 reports, then `IsPartial` is true. No single call covers every region or lake |
| 9 | Filtering and paging | Ready: `limit`, `since`, `surface` and `before` (your `cursor`) on `/reports` and `/reports/bounds` |
| 10 | DNR lake ID | Not built: needs a schema change and approval |
| 11 | Flag a report | Ready after migration 002. The path is `/reports/{id}/flags`, plural |
| 12 | Lake alerts | Not built: needs an email service, consent storage and a privacy policy change |
| 13 | AI-written summaries | Not built, by choice: fixed rules give the same facts without risk or cost. Your rules apply if this changes |

## Changes for the frontend

Existing calls keep working. New behavior to know about:

1. A retried submission returns 200 with the original report instead of 409.
2. Notes keep measurements intact: `1/2` stays `1/2`, `<4` becomes `less than 4`, and removed characters become spaces.
3. `GET /reports` accepts `limit`; the default is still 6.
4. Insights contain no averages or medians, to match your rule.

### Requested frontend work

In priority order. These files belong to the frontend, so the backend branch does not change them.

1. **Notes are still corrupted in the browser.** `sanitizeText` in `icethick/lib/sanitize.ts` deletes characters before sending, so `1/2 inch` becomes `12 inch` and `< 1 inch` becomes `1 inch`.
   Send the visitor's original text and let the API clean it. If the form must check text first, it should only reject,
   never rewrite. The [API tests](../tests/IceRelay.Api.Tests/ContentValidatorTests.cs) list the expected results.
2. **Change the default in `lib/site.ts` to `https://www.icerelay.net`.** The deployment workflow already sets it.
3. **Start new work from the merged branch.** `main` is already merged into `backend-platform`, with Next.js 16.4.6.
4. Delete `pin-board-4301129_1920.png` (6.4 MB) and `IceRelay.png`, which nothing uses.
5. Speed up `/map`. It scores 48, and Mapbox blocks the page for about 3 seconds. Load it after the report list, or on a tap.
6. Add a hidden `website` field to the report form, kept out of the tab order and autofill.
7. Add flagging, insights, weather and paging from this contract.
8. Do not send raw search text to analytics; it can contain addresses or coordinates. Send the matched lake name or the
   result count.
9. Add `lastModified` to the sitemap only from real content dates, never from the build time.
