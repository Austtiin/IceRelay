import Link from 'next/link';
import WebsiteShell from '../components/WebsiteShell';
import Breadcrumbs from '../components/Breadcrumbs';
import { ShareReportButton } from '../components/ReportFlow';
import { createPageMetadata } from '../../lib/metadata';
import { dnrMeasureUrl } from '../../lib/thickness';

export const metadata = createPageMetadata(
  'How to Measure Ice Thickness: Chisel, Auger or Drill | Ice Relay',
  'How to check ice thickness with a spud bar, auger or cordless drill and a tape measure, where to test, and the mistakes that lead to a wrong reading.',
  '/how-to-measure-ice-thickness/',
);

export default function MeasureIcePage() {
  return (
    <WebsiteShell>
      <main className="ui-page container">
        <Breadcrumbs items={[{ name: 'Home', path: '/' }, { name: 'How to measure ice', path: '/how-to-measure-ice-thickness/' }]} />
        <h1>How to measure ice thickness</h1>
        <p className="ui-lead">Make a hole, hook a tape measure under the ice, and read it at the top. Then do it again a little further on, because one hole only tells you about one spot.</p>
        <section>
          <h2>Before you step out</h2>
          <p>Wear a life jacket or float coat, carry ice picks where you can reach them, and tell someone where you are going. The Minnesota DNR advises waiting for at least 4 inches of new, clear ice before you consider walking out.</p>
        </section>
        <section>
          <h2>Step by step</h2>
          <ol className="ui-steps">
            <li><h3>Start near shore</h3><p>Test before you commit your weight. Ice by the shore can be weaker than ice further out, so do not assume it gets better or worse.</p></li>
            <li><h3>Make a hole</h3><p>Use one of the tools below. Do not judge by how easily it breaks through: the DNR warns that this makes people overestimate.</p></li>
            <li><h3>Hook the tape</h3><p>Lower a tape measure, hook the bottom edge of the ice, and read the number at the top surface.</p></li>
            <li><h3>Look at the layers</h3><p>Note how much is clear and how much is white. White ice is only about half as strong as new, clear ice.</p></li>
            <li><h3>Keep checking</h3><p>Measure again often as you move. Turn back if the ice gets thinner or you are unsure.</p></li>
          </ol>
        </section>
        <section>
          <h2>Which tool to use</h2>
          <dl className="ui-definitions">
            <div><dt>Ice chisel or spud bar</dt><dd>Best in early and late season. You can strike the ice ahead of each step to catch a sudden thin patch, but still stop and measure with a tape.</dd></div>
            <div><dt>Ice auger</dt><dd>Hand, electric and gas augers all work, and you may have one for fishing already. Start near shore and stop often.</dd></div>
            <div><dt>Cordless drill</dt><dd>Use a long 5/8-inch wood auger bit, which lifts the chips out. The DNR says it can go through 8 inches of ice in under 30 seconds.</dd></div>
          </dl>
          <p>Source: <a href={dnrMeasureUrl}>Minnesota DNR, how to check ice thickness</a>.</p>
        </section>
        <section className="ui-callout">
          <h2>Got a reading?</h2>
          <p>Share it with others heading to the same lake. Compare it with the <Link href="/ice-thickness-chart/">ice thickness chart</Link> first.</p>
          <ShareReportButton />
        </section>
      </main>
    </WebsiteShell>
  );
}
