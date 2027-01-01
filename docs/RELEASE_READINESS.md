# Backend audit and release readiness

January 2027. The owner approved this release on January 1, 2027. Migration 002 and its grant were applied
to production that day.

## Verdict: ready, with owner follow-ups

Nothing in the code blocks release. Two things matter most afterwards:

1. **`https://icerelay.net` still times out.** The site now names `https://www.icerelay.net` everywhere, but the bare
   domain needs a DNS or hosting change (see [Approvals](#approvals)).
2. **The site has no reports.** Production held none on January 1, 2027. Real readings will do more than any code change.

## Findings

| Severity | Finding | Status |
| --- | --- | --- |
| Critical | Notes lost characters, changing measurements: `1/2` to `12`, `6\|4` to `64`, `< 1` to `1` | Fixed in the API and the form; tested end to end |
| Critical | Canonical URLs, sitemap and robots point to a host that times out on HTTPS | Build fixed; **DNS still open** |
| High | Client IP parsing probably put all visitors in one rate-limit bucket (inferred from code) | Fixed; verify after deployment |
| High | Submission limits lived in memory, so restarts and extra servers reset them | Fixed: stored in SQL |
| High | The API deployed without running any tests | Fixed: tests gate deployment |
| High | One critical and two high npm advisories, all in indirect packages | Fixed: `npm audit` reports 0 |
| Medium | Lake detection logged exact coordinates, and rejected text was logged as typed | Fixed |
| Medium | Ordinary safety words such as "deal" and "visit" were rejected as spam | Fixed |
| Medium | A retry after a timeout looked like a duplicate error | Fixed: returns the original report |
| Medium | No way to flag a report, and no moderator queue | Fixed; migration 002 is applied |
| Medium | No health check or monitoring | Partly fixed: health endpoint and daily check; uptime monitor open |
| High | The first API call after a quiet spell is slow: the frontend saw 31 s, this audit 2.9 s | **Open**: check the Functions plan and SQL auto-pause in Azure |
| Medium | 5 reports an hour per address may block anglers who share a phone carrier address | Owner decision |
| Medium | Insights showed averages, which can hide thin ice and broke the frontend's rule | Fixed: only the range and the thinnest |
| Medium | React hydration error #418 on home and near-me; contrast failure on the map | Fixed by the redesign |
| Medium | Visitors may be able to call the Function App directly and skip the site | Verify in Azure |
| Low | CSP allows inline scripts and styles, which the static build needs | Accepted |
| Low | Reports have no "observed at" time, and the measurement method is not stored | Needs approval |

## Before and after

| Check | Before | After (local) |
| --- | --- | --- |
| API tests | None that checked anything; not run in CI | 61 passing, including real SQL |
| Measurement and validation cases on the old code | 15 of 21 failed | all pass |
| `npm audit` | 6 vulnerable packages | 0 |
| NuGet audit | 0 | 0 |
| 12 submissions at once from one client | counted in each server's memory | exactly 5 stored |
| Caching of hashed files | 1 day | 1 year |
| Canonical host | apex, times out | `www`, works |

### Live speed

Lighthouse, mobile, one run per page on January 1, 2027. **The frontend redesign produced these gains, not this branch.**

| Page | Performance | LCP | Blocking time | Accessibility, best practices, SEO now |
| --- | --- | --- | --- | --- |
| Home | 75 to 99 | 6.7 s to 2.0 s | 140 to 60 ms | 100, 100, 100 |
| Near me | 76 to 97 | 6.5 s to 2.6 s | 120 to 50 ms | 100, 100, 100 |
| Map | 47 to 48 | 9.2 s to 5.6 s | 1260 to 3150 ms | 100, 100, 100 |
| Mille Lacs page | new, 100 | 1.7 s | 30 ms | 100, 100, 100 |

Local runs of this release with sample reports: home 98, Mille Lacs 97 with no layout shift, map 54. Accessibility was 100
except on the map (96), where two sample reports sat on the same spot and their markers overlapped. Both stay reachable in the list.

The map misses the 90 target because starting Mapbox blocks a slow phone for about a second. Hiding the map behind a tap would
raise the score but make the page worse, so it was left visible.

## What changed

- **API:** SQL moved into one repository, with filters, paging, single-report lookup, insights,
  weather, flags and health added. Existing calls still work.
- **Abuse controls:** atomic SQL limits, duplicate detection, safe retries, a bot trap field, JSON-only posts and a size cap.
- **Database:** `002-moderation.sql` adds one column and two indexes. It changes no existing rows.
- **CI:** API tests with SQL Server, web checks, weekly vulnerability audits, Dependabot and a daily production smoke test.
- **Web config:** the canonical host, long caching for hashed files, and patched packages.

## Security

Reviewed against the OWASP Top 10.

| Area | Result |
| --- | --- |
| Access control | Public API by design. Flags never hide reports. Moderation needs database access. |
| Cryptography and secrets | HTTPS with HSTS. Client IDs are keyed hashes. No secrets found in source. |
| Injection | SQL is parameterized. Notes are cleaned, and the UI renders text, not HTML. |
| Insecure design | Limits persist in SQL. Coordinated flagging cannot remove warnings. |
| Misconfiguration | The live site sends CSP, HSTS, `nosniff`, referrer, permissions and anti-framing headers. CORS is set in Azure and was not visible to this audit. |
| Vulnerable components | Zero known npm or NuGet advisories. Weekly audit added. |
| Authentication | None: there are no accounts, and no cookies to attack with CSRF. Posts must be JSON. |
| Integrity | Deployment needs passing API tests. Azure login uses OIDC for the API. |
| Logging | Errors are logged without coordinates or submitted text. Alerts are not set up. |
| Server-side requests | The only outside call goes to the National Weather Service. |

There are no file uploads. Not checked, because this audit had no Azure access: CORS values, SQL firewall, identity
permissions, backups, and whether the Function App accepts direct traffic.

## Search

Exact search volumes need a Google Ads account, so none are quoted. Google's suggestions show what people type:

- "minnesota ice thickness reports today", "minnesota ice report today map"
- "ice thickness near me today", "mn lake ice thickness report 2026"
- "mille lacs ice report today", and the same for Lake of the Woods and Red Lake
- "minnesota lake ice out dates"

People search by **lake** and by **today**. County searches look weak, so don't build county pages yet.

| Competitor | What it offers | Opening for Ice Relay |
| --- | --- | --- |
| Minnesota DNR | Safety guidance and history; says it does not measure ice thickness | Current readings |
| Outdoor News | Dated articles and podcasts | Live, structured data |
| Lake-Link | Lake maps, forecasts, angler reports | Ice-specific data |

### Page rules

- **Lake pages:** index only lakes with unique, sourced facts or real reports. The live lake pages meet this with
  DNR depth and ice history.
- **Region pages:** same rule. Combine regions that would otherwise read alike.
- **County pages:** add one only when several of its lakes have regular reports.
- **Search and map links with a query string:** never in the sitemap.
- **Dates:** use real content dates in the sitemap, or none.
- **Empty states:** say there are no reports. Never imply that means anything about the ice.

AI crawlers are allowed by the public `robots.txt`. `llms.txt` is live; it is optional and has no
proven ranking effect.

## AI insights

Summaries, conflict detection, staleness and season comparisons use fixed rules, not a language model. They cost nothing
per request, always link to their reports, and cannot invent a measurement.

If you later want model-written text, one summary costs about $0.001 (3,000 input and 300 output tokens on GPT-5.4 nano,
Azure list price). Refreshing 200 lakes four times a day for 150 days would be about $117. Refreshing only when a lake
gets a new report would cost far less. Wait until there are enough reports to summarize.

## Analytics

- Google Analytics and Clarity appear to be off on the live site, probably because their IDs are not set.
- The code loads them only after consent. Keep it that way.
- In Google Analytics, turn **off** "Page changes based on browser history events" under Enhanced measurement. The site sends its
  own page views without the query string, so leaving it on counts pages twice and can record map coordinates.
- Clarity still sees full page addresses, including map coordinates.
- Track these without personal data: search performed, lake opened, map opened, report started, report submitted, report
  shared. Completion rate is submitted divided by started.
- Analytics tools already measure organic traffic, returning visitors and rough location.
- Weekly contributor counts come from [moderation.sql](../api/sql/moderation.sql) and need no tracking.

## Release steps

1. Open a pull request from `backend-platform` to `main`. Wait for every check to pass.
2. Migration 002 and its grant are already applied. For a new database, follow [DEPLOYMENT.md](../DEPLOYMENT.md).
3. Merge to `main`. **This deploys both the site and the API.**
4. Open `/api/health`. If `ForwardedEntries` and `TrustedProxyCount` differ, set `TRUSTED_PROXY_COUNT` to `ForwardedEntries`.
5. Run `node scripts/smoke.mjs`. Every check should pass.
6. Submit one real report and check it on the map.
7. Submit the sitemap to Google Search Console and Bing Webmaster Tools.

### Rollback

- **Site or API:** revert the merge commit on `main`; both redeploy. Each can also be redeployed by re-running its last
  good workflow.
- **Database:** nothing to undo. The older API ignores what migration 002 adds.
- **Bad data:** restore Azure SQL to a *new* database from a point in time, compare, then copy rows back. Don't overwrite
  production. Practice this once before the busy season.

### During the season

- Daily: check the flag queue. GitHub should email you if the smoke test fails; confirm that notifications are on.
- Weekly: merge Dependabot updates that pass.
- Monthly: rerun Lighthouse and review Search Console queries.

A staging site would catch problems before production, but a second Function App and database may add cost.

## Approvals

| Decision | Why | Cost |
| --- | --- | --- |
| Point `icerelay.net` at a host that serves HTTPS and redirects to `www` | Old links and search results time out | Usually free; depends on DNS provider |
| Add `www` to the Mapbox token and any CORS list | The map or API may be blocked otherwise | Free |
| Keep the API and database awake in winter | The first visitor may wait up to 31 s | **May raise the Azure bill**; price it first |
| Raise the limit of 5 reports an hour per address | Shared phone addresses; a higher limit also admits more spam | Free |
| Uptime monitor on `/api/health` every few minutes | The daily check is too slow to catch an outage | Free plans exist |
| Application Insights | Error details and alerts | Usage-based |
| Block direct traffic to the Function App | Stops callers skipping the site | Depends on method |
| Turnstile or a gateway | Only if bots get past the current limits | Free to paid |
| Reports without thickness: open water, or turned back | The safest and often most useful report | Free; schema and form change |
| Store observation time, measurement method and DNR lake ID | Better freshness, trust and lake matching | Free; schema and form change |
| Email alerts for a lake | Frontend request | Email service, consent and privacy policy change |
