'use client';

import Link from 'next/link';
import { describeAge, findLake } from '../../lib/reports';
import { coverageBounds } from '../../lib/regions';
import { useSavedLakes } from '../../lib/saved-lakes';
import { REPORT_CAP, useReports } from '../../lib/use-reports';

/** Shortcuts to the lakes saved on this device. Renders nothing until one is saved. */
export default function SavedLakes() {
  const { lakes } = useSavedLakes();
  const state = useReports(coverageBounds);
  if (lakes.length === 0) return null;

  const detail = (slug: string) => {
    if (state.status !== 'ready') return 'See reports';
    const newest = state.reports.find((report) => findLake(report.lakeName, report.latitude, report.longitude)?.slug === slug);
    if (newest) return `${newest.thickness}" at one spot, ${describeAge(newest.createdAt).label.toLowerCase()}`;
    // Past the cap an older report may exist that this list does not hold.
    return state.reports.length < REPORT_CAP ? 'No reports yet' : 'See reports';
  };

  return (
    <section className="ui-band ui-band-saved" aria-labelledby="saved-lakes">
      <div className="container">
        <div className="ui-band-heading">
          <h2 id="saved-lakes">Your lakes</h2>
          <p>Saved on this device only.</p>
        </div>
        <ul className="ui-lake-grid">
          {lakes.map((lake) => (
            <li key={lake.slug}><Link href={`/lakes/${lake.slug}/`}><strong>{lake.name}</strong><span>{detail(lake.slug)}</span></Link></li>
          ))}
        </ul>
      </div>
    </section>
  );
}
