import Link from 'next/link';
import { describeAge, findLake, reportHref, type DisplayReport } from '../../lib/reports';
import ShareButton from './ShareButton';

export default function ReportCard({ report, showMapLink = true }: { report: DisplayReport; showMapLink?: boolean }) {
  const age = describeAge(report.createdAt);
  const lake = findLake(report.lakeName, report.latitude, report.longitude);
  const reportedAt = report.createdAt ? new Date(report.createdAt) : null;

  return (
    <article className="ui-report">
      <header>
        <h3>{lake ? <Link href={`/lakes/${lake.slug}/`}>{report.lakeName}</Link> : report.lakeName}</h3>
        <time
          className={`ui-age is-${age.freshness}`}
          dateTime={report.createdAt ?? undefined}
          title={reportedAt && !Number.isNaN(reportedAt.getTime()) ? reportedAt.toLocaleString() : undefined}
        >
          {age.label}
        </time>
      </header>
      <p className="ui-reading"><strong>{report.thickness}&quot;</strong> {report.isMeasured ? 'measured' : 'estimated, not measured'}</p>
      <p className="ui-report-meta">{[report.surface, report.location].filter(Boolean).join(' · ')}</p>
      {report.conditions.length > 0 && (
        <ul className="ui-tags" aria-label="Reported conditions">
          {report.conditions.map((condition) => <li key={condition}>{condition}</li>)}
        </ul>
      )}
      {report.notes && <p className="ui-report-notes">{report.notes}</p>}
      <footer>
        <span>{age.freshness === 'old' ? 'Old report. Expect changes.' : 'One spot, unverified'}</span>
        {report.latitude !== null && report.longitude !== null && (
          <div>
            <ShareButton
              kind="report"
              className="ui-link-button"
              path={reportHref(report)}
              text={`${report.lakeName}: ${report.thickness}" reported ${age.label.toLowerCase()}. One unverified spot, so always check the ice yourself.`}
            >
              Share<span className="sr-only"> the {report.lakeName} report</span>
            </ShareButton>
            {showMapLink && <Link href={reportHref(report)}>Map<span className="sr-only"> of the {report.lakeName} report</span></Link>}
          </div>
        )}
      </footer>
    </article>
  );
}
