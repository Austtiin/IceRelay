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
| `GET /reports` | `limit` 1-100 (default 6), `before` cursor | `Report[]`, newest first | 400 |
| `GET /reports/bounds` | `north`, `south`, `east`, `west` | `Report[]`, at most 100 | 400 |
| `GET /reports/insights` | the same bounds, optional `lake` | `Insights`, cached 60 s | 400 |
| `GET /reports/lake/{lakeName}` | exact lake name | `Report[]`, at most 100 | 400 |
| `GET /reports/search-lakes` | `q`, 2-100 characters | `LakeSuggestion[]`, cached 60 s | 400 |
| `POST /reports/nearby` | `latitude`, `longitude`, `radiusKm` up to 500 | `Report[]`, nearest first | 400 |
| `POST /reports/detect-lake` | `latitude`, `longitude` | `LakeSuggestion` | 400, 404 |
| `POST /reports` | see below | 201 `Report`; 200 for a repeat of the same report | 400, 409, 429 |
| `POST /reports/{id}/flags` | `{ "reason": "spam" }` | 202, text | 400, 404, 429, 503 |
| `GET /weather` | `latitude`, `longitude` | forecast, cached 15 min | 400, 404, 502 |
| `GET /health` | `deep=true` also checks SQL | status | 503 |

### Paging

When more reports exist, `GET /reports` returns an `X-Next-Cursor` header. Pass it unchanged as `before`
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
- Sending the same report again within 5 minutes returns the stored one, so a retry after a timeout is safe.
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
  "MeasuredLast7Days": { "Reports": 2, "MinThickness": 8, "MedianThickness": 10, "MaxThickness": 12 },
  "ThinnestLast7Days": { "Id": "...", "LakeName": "Mille Lacs", "Thickness": 3, "IsMeasured": false, "CreatedAt": "..." },
  "DifferingReports": [{ "First": {}, "Second": {}, "DifferenceInches": 9, "DistanceKm": 0 }],
  "Seasons": [{ "Season": "2026-2027", "MeasuredReports": 2, "MinThickness": 8, "AverageThickness": 10, "MaxThickness": 12 }],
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

## Changes for the frontend

Existing calls keep working. New behavior to know about:

1. A retried submission returns 200 with the original report instead of 409.
2. Notes keep measurements intact: `1/2` stays `1/2`, `<4` becomes `less than 4`, and removed characters become spaces.
3. `GET /reports` accepts `limit`; the default is still 6.

### Requested frontend work

In priority order. These files belong to the frontend, so the backend branch does not change them.

1. **Notes are still corrupted in the browser.** `sanitizeText` (in `SubmitReportForm.tsx`, or `lib/sanitize.ts` on
   `ui-seo-refresh`) deletes characters before sending, so `1/2 inch` becomes `12 inch` and `< 1 inch` becomes `1 inch`.
   Send the visitor's original text and let the API clean it. If the form must check text first, it should only reject,
   never rewrite. The [API tests](../tests/IceRelay.Api.Tests/ContentValidatorTests.cs) list the expected results.
2. **Change the default in `lib/site.ts` to `https://www.icerelay.net`.** The deployment workflow already sets it.
3. **Keep the dependency updates when merging.** The backend branch moves `next` and `eslint-config-next` to 16.4.6 and
   refreshes the lockfile, which clears every `npm audit` finding. Resolve the lockfile conflict by running
   `npm install`, then `npm audit`.
4. Check that React hydration error #418, seen on the live home and near-me pages, is gone in the new UI.
5. Use the WebP hero image, remove `pin-board-4301129_1920.png` (6.5 MB) if unused, and shrink the favicon and logo.
6. On `/map`, show page text before Mapbox loads, and fix the contrast failure.
7. Add a hidden `website` field to the report form, kept out of the tab order and autofill.
8. Add flagging, insights, weather and paging from this contract.
9. Do not send raw search text to analytics; it can contain addresses or coordinates. Send the matched lake name or the
   result count.
10. Add `lastModified` to the sitemap only from real content dates, never from the build time.
