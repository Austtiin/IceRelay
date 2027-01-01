# Ice Relay frontend audit, winter 2026–2027

January 1, 2027. Compares the live site with the `ui-seo-refresh` branch. Nothing here is deployed.

## Results

| Check | Live site | This branch |
| --- | --- | --- |
| Page views with no automated accessibility issue | 0 of 44 | 100 of 100 |
| First home page visit on a phone | 1,466 KB | 323 KB |
| Steps to send a report | 5 | 3 |
| Public pages | 15 | 56 |

Accessibility was checked with axe (WCAG 2.2 A and AA rules plus best practices) at 360, 820, 1,100 and 1,440 pixels wide. The live run covered its 11 main pages. The new run covered every page type, with the menu, prompt and each form step scanned separately. Page weight is an estimate: text files are counted gzipped, and the two sites returned different report data.

## Problems found, by priority

| Priority | Problem | Status |
| --- | --- | --- |
| High | The address given to Google does not load over HTTPS | Needs the owner, see [backend requirements](backend-requirements.md) |
| High | The live site has no reports to show | Needs the owner |
| High | First report request can take about 30 seconds | Loading message added; needs the backend |
| High | Every live page with a footer throws a React error since New Year, caused by the copyright year | Fixed |
| High | The form started with a 6 inch thickness already filled in | Fixed, starts empty |
| High | "Report an Issue" on Contact was white text with no background | Fixed |
| High | Opening the home page also downloaded the map library and a 306 KB tab icon | Fixed |
| Medium | Low contrast on the map banner, Safety, About, Contact and Disclaimer | Fixed |
| Medium | Reports on the map waited for the map tiles | Fixed, the list loads on its own |
| Medium | Safety guide put falling through the ice near the bottom | Fixed, now first |
| Medium | Several menu links and buttons under 44 pixels tall | Fixed |
| Low | Policy pages use an older, text-heavy layout | Left as is; wording needs the owner |

## What changed

**Home.** Lake search, report button and latest reports come first. Below are counts from real reports, activity by region and popular lakes. Saved lakes appear at the top once someone saves one.

**Lake and region pages.** 30 lake pages and 5 region pages. Lake pages add a counted summary with cautions first, filters for age and surface, reading history with links to each spot, and Save and Share buttons.

**Map.** Filters, a jump-to-area menu, a color key for report age, and links that open on one report.

**Reporting.** The form opens on any page, keeps an unsent report for 2 hours, and loads early in case signal drops. The confirmation screen offers sharing, the lake page, saving the lake and adding another spot.

**Contribution prompt.** One small card after 40 seconds. It never takes focus or covers the form, and stays off the map and reporting pages. Closing it or sending a report hides it for 30 days.

**Information pages.** Safety, About and Contact are shorter and match the rest of the site. Safety has a diagram of where ice is weak.

## Choices made for safety

- Marker and label colors show age only. There is no green, red or "safe" label.
- There is no thickness filter, because sorting lakes by "thick enough" would read as a safety rating.
- Summaries count readings. They do not average them or describe a whole lake.
- Opinions such as "Great ice" are never repeated in a summary.
- There are no points, badges or leaderboards, which could reward going out on bad ice.

## Screenshots

"After" images use sample data, because the live site has no reports.

![Home before and after](screenshots/before-after-home.webp)
![Map before and after](screenshots/before-after-map.webp)
![Safety guide before and after](screenshots/before-after-safety-guide.webp)
![Find reports before and after](screenshots/before-after-find-reports.webp)
![About before and after](screenshots/before-after-about.webp)
![New lake and region pages](screenshots/new-lake-and-region-pages.webp)

## Getting people to use it

1. **Seed real readings first.** Ask 10 to 20 people who already fish to send the readings they take anyway. An empty site gives visitors no reason to return.
2. **Start with two or three lakes.** Steady reports on a few lakes are more useful than one report each on thirty.
3. **Give bait shops and resorts their lake's link,** such as `/lakes/mille-lacs-lake/`. A QR code at the counter or landing suits people already at the lake.
4. **Share lake pages in fishing groups,** with the moderator's permission.
5. **Watch the form in Google Analytics.** The `report_step` events show where people stop, `contribute_prompt` shows whether the prompt helps, and `share` and `save_lake` show return interest.
6. **Never run contests based on thickness or number of reports.**

## Not tested

- Real phones, gloves, sunlight or weak signal. Testing used Chrome at phone, tablet and desktop sizes.
- Screen readers. Automated checks find only some accessibility problems.
- Sending a report to the live service. Tests used a local stand-in.
- Overlapping map markers can be hard to tap when zoomed out. The report list shows the same reports.
