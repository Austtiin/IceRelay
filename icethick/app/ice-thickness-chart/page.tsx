import Link from 'next/link';
import WebsiteShell from '../components/WebsiteShell';
import Breadcrumbs from '../components/Breadcrumbs';
import ThicknessTable from '../components/ThicknessTable';
import { createPageMetadata } from '../../lib/metadata';
import { dnrIceTypesUrl, dnrThicknessUrl } from '../../lib/thickness';

export const metadata = createPageMetadata(
  'Ice Thickness Chart: Walking, Snowmobile, ATV, Car and Truck | Ice Relay',
  'Minnesota DNR ice thickness guidelines in one chart, for clear ice and white ice: on foot, snowmobile, ATV, car, truck and wheelhouse. Plus what the chart leaves out.',
  '/ice-thickness-chart/',
);

export default function IceThicknessChartPage() {
  return (
    <WebsiteShell>
      <main className="ui-page container">
        <Breadcrumbs items={[{ name: 'Home', path: '/' }, { name: 'Ice thickness chart', path: '/ice-thickness-chart/' }]} />
        <h1>Ice thickness chart</h1>
        <p className="ui-lead">The Minnesota DNR guideline is at least 4 inches of new, clear ice on foot, and more for anything with an engine. On white ice, double it.</p>
        <ThicknessTable />
        <section>
          <h2>Check what kind of ice you have</h2>
          <p>The guidelines are for new, clear ice only. White ice forms when snow melts and refreezes, and the DNR rates it at about half the strength. Many holes show both: measure the clear layer separately.</p>
          <p>The guidelines do not apply at all to honeycombed spring ice. The DNR&apos;s advice there is to stay off.</p>
          <p><a href={dnrIceTypesUrl}>DNR guide to ice types and conditions</a></p>
        </section>
        <section>
          <h2>What the numbers leave out</h2>
          <ul>
            <li><strong>Thickness changes fast across a lake.</strong> The DNR notes ice can be two feet thick in one place and one inch thick a few yards away.</li>
            <li><strong>Parked is harder than moving.</strong> Loads left for more than two hours need thicker ice than the chart shows. The DNR suggests parking at least 50 feet apart and moving every two hours.</li>
            <li><strong>Current, springs and snow weaken ice.</strong> Be most careful near inlets, narrows, bridges and under deep snow.</li>
          </ul>
          <p><a href={dnrThicknessUrl}>DNR thickness guidelines, including parked loads</a></p>
        </section>
        <section className="ui-callout">
          <h2>Know the number for your spot</h2>
          <p>A chart only helps if you measure. Learn how, then see what others have found.</p>
          <div className="ui-actions"><Link className="ui-button" href="/how-to-measure-ice-thickness/">How to measure ice</Link><Link className="ui-button ui-button-quiet" href="/mn-ice-reports/">Latest MN reports</Link></div>
        </section>
      </main>
    </WebsiteShell>
  );
}
