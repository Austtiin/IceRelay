import Link from 'next/link';
import WebsiteShell from '../components/WebsiteShell';
import Breadcrumbs from '../components/Breadcrumbs';
import ReportList from '../components/ReportList';
import ThicknessTable from '../components/ThicknessTable';
import { createPageMetadata } from '../../lib/metadata';
import { formatMonthDay } from '../../lib/dates';
import { minnesotaLakes } from '../../lib/lakes';
import { minnesotaBounds } from '../../lib/regions';
import { dnrIceInUrl } from '../../lib/thickness';

export const metadata = createPageMetadata(
  'MN Ice Thickness: Current Reports, Chart and Freeze Dates | Ice Relay',
  'Minnesota ice thickness in one place: recent community readings, the DNR thickness chart, and typical freeze-up and ice-out dates for popular lakes.',
  '/mn-ice-thickness/',
);

const lakesWithHistory = minnesotaLakes.filter((lake) => lake.iceIn)
  .sort((a, b) => a.iceIn!.median.localeCompare(b.iceIn!.median));

export default function MinnesotaIceThicknessPage() {
  return (
    <WebsiteShell>
      <main className="ui-page ui-page-wide container">
        <Breadcrumbs items={[{ name: 'Home', path: '/' }, { name: 'MN ice thickness', path: '/mn-ice-thickness/' }]} />
        <h1>Minnesota ice thickness</h1>
        <p className="ui-lead">Nobody measures every lake, and the Minnesota DNR does not measure any. What you can see here is what people on the ice have reported, what the DNR guidelines say, and when lakes usually freeze.</p>
        <section aria-labelledby="readings">
          <h2 id="readings">Recent readings</h2>
          <ReportList bounds={minnesotaBounds} limit={3} emptyTitle="No Minnesota reports yet" />
          <p><Link href="/mn-ice-reports/">See all recent MN ice reports</Link></p>
        </section>
        <section><h2>How thick is thick enough?</h2><ThicknessTable /><p><Link href="/ice-thickness-chart/">What the chart leaves out</Link></p></section>
        <section aria-labelledby="freeze-dates">
          <h2 id="freeze-dates">When Minnesota lakes usually freeze</h2>
          <p>Ice-in is the date the whole lake froze over. It is not the date the ice was thick enough to use. Half of recorded years since 1950 were earlier than the median and half were later.</p>
          <div className="ui-table">
            <table>
              <caption>Ice-in and ice-out history for popular lakes</caption>
              <thead><tr><th scope="col">Lake</th><th scope="col">Median ice-in</th><th scope="col">Median ice-out</th></tr></thead>
              <tbody>
                {lakesWithHistory.map((lake) => (
                  <tr key={lake.slug}><th scope="row"><Link href={`/lakes/${lake.slug}/`}>{lake.name}</Link></th><td>{formatMonthDay(lake.iceIn!.median)}</td><td>{lake.iceOut ? formatMonthDay(lake.iceOut.median) : 'No median'}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="ui-note">Source: <a href={dnrIceInUrl}>Minnesota DNR ice-in records</a>, retrieved January 1, 2027. Only lakes with at least 20 DNR entries are listed.</p>
        </section>
        <section>
          <h2>Why two lakes can be so different</h2>
          <ul>
            <li><strong>Size and depth.</strong> The DNR lists water depth and the size of the lake among the things that affect ice strength.</li>
            <li><strong>Snow.</strong> It insulates the ice, slows freezing and adds weight.</li>
            <li><strong>Moving water.</strong> Ice near streams, narrows, bridges and culverts is often dangerous.</li>
          </ul>
          <p><Link href="/lakes/">Look up a Minnesota lake</Link></p>
        </section>
      </main>
    </WebsiteShell>
  );
}
