'use client';

import Link from 'next/link';
import { describeAge, findLake, isWithinDays, type DisplayReport } from '../../lib/reports';
import { coverageBounds, regionAt, regionPath, regions, type Region } from '../../lib/regions';
import { REPORT_CAP, useReports } from '../../lib/use-reports';

/** "100+" when the API's limit means the real count could be higher. */
const count = (reports: DisplayReport[], capped: boolean) => `${reports.length}${capped ? '+' : ''}`;

/** Counts from real reports only. Shows nothing while loading, on an error, or when there are none. */
export function CommunityStats() {
  const state = useReports(coverageBounds);
  if (state.status !== 'ready' || state.reports.length === 0) return null;
  const week = state.reports.filter((report) => isWithinDays(report, 7));
  const capped = week.length >= REPORT_CAP;
  // "Mille Lacs" and "Mille Lacs Lake" are one lake.
  const lakes = new Set(week.map((report) =>
    findLake(report.lakeName, report.latitude, report.longitude)?.slug ?? report.lakeName.toLowerCase()));

  return (
    <dl className="ui-stats">
      <div><dt>Reports this past week</dt><dd>{count(week, capped)}</dd></div>
      <div><dt>Lakes reported this past week</dt><dd>{lakes.size}{capped ? '+' : ''}</dd></div>
      <div><dt>Newest report</dt><dd>{describeAge(state.reports[0].createdAt).label}</dd></div>
    </dl>
  );
}

export function RegionList({ current }: { current?: string }) {
  const state = useReports(coverageBounds);

  const activity = (region: Region) => {
    if (state.status !== 'ready') return 'See reports';
    const here = state.reports.filter((report) =>
      report.latitude !== null && report.longitude !== null && regionAt(report.latitude, report.longitude) === region);
    const week = here.filter((report) => isWithinDays(report, 7));
    const capped = state.reports.length >= REPORT_CAP;
    if (week.length > 0) return `${count(week, capped)} report${week.length === 1 && !capped ? '' : 's'} this past week`;
    if (here.length > 0) return `Newest report ${describeAge(here[0].createdAt).label.toLowerCase()}`;
    return capped ? 'See reports' : 'No reports yet';
  };

  return (
    <ul className="ui-lake-grid">
      {regions.filter((region) => region.slug !== current).map((region) => (
        <li key={region.slug}><Link href={regionPath(region)}><strong>{region.shortName}</strong><span>{activity(region)}</span></Link></li>
      ))}
    </ul>
  );
}
