'use client';

import Link from 'next/link';
import type { Lake } from '../../lib/lakes';
import { describeAge, findLake, reportHref, summarizeReports, type DisplayReport } from '../../lib/reports';
import { useReports } from '../../lib/use-reports';
import ReportList from './ReportList';

const HISTORY_ROWS = 20;
const shortDate = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });

/** Only reports named for this lake, since its rectangle can include neighboring water. */
const onLake = (reports: DisplayReport[], lake: Lake) =>
  reports.filter((report) => findLake(report.lakeName, report.latitude, report.longitude)?.slug === lake.slug);

/** The list draws the summary so both appear at once and nothing moves. */
export function LakeReportList({ lake, name }: { lake: Lake; name: string }) {
  return (
    <ReportList
      bounds={lake.bounds}
      limit={6}
      browsable
      lakeName={name}
      emptyTitle={`No recent reports for ${name}`}
      intro={(reports) => <LakeSummary reports={onLake(reports, lake)} />}
    />
  );
}

function LakeSummary({ reports }: { reports: DisplayReport[] }) {
  const summary = summarizeReports(reports);
  if (!summary) return null;
  return (
    <div className="ui-summary">
      <h3>{summary.headline}</h3>
      <ul>{summary.details.map((detail) => <li key={detail}>{detail}</li>)}</ul>
      <p>Counted automatically from community reports. It does not describe the whole lake or say whether the ice is safe.</p>
    </div>
  );
}

export function LakeHistory({ lake, name }: { lake: Lake; name: string }) {
  const state = useReports(lake.bounds);
  const reports = state.status === 'ready' ? onLake(state.reports, lake) : [];
  if (reports.length < 2) return null;
  return (
    <section aria-labelledby="lake-history">
      <h2 id="lake-history">Reading history</h2>
      <div className="ui-table">
        <table>
          <caption>Newest {Math.min(reports.length, HISTORY_ROWS)} readings reported on {name} in the past 6 months</caption>
          <thead><tr><th scope="col">When</th><th scope="col">Reading</th><th scope="col">Surface</th><th scope="col">Where</th></tr></thead>
          <tbody>
            {reports.slice(0, HISTORY_ROWS).map((report) => (
              <tr key={report.id}>
                <th scope="row">
                  {report.createdAt ? shortDate.format(new Date(report.createdAt)) : 'Unknown'}
                  <small>{describeAge(report.createdAt).label}</small>
                </th>
                <td>{report.thickness}&quot;</td>
                <td>{report.surface}</td>
                <td><Link href={reportHref(report)}>{report.location || 'On the map'}</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="ui-note">Rows come from different spots, so a change from one to the next does not mean the ice grew or shrank.</p>
    </section>
  );
}
