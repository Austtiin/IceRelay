import Link from 'next/link';
import WebsiteShell from '../components/WebsiteShell';
import Breadcrumbs from '../components/Breadcrumbs';
import { CommunityStats } from '../components/CommunityActivity';
import { ShareReportButton } from '../components/ReportFlow';
import { createPageMetadata } from '../../lib/metadata';

export const metadata = createPageMetadata(
  'About Ice Relay | Independent Community Ice Reports',
  'Learn about Ice Relay, an independent community project for sharing unverified ice thickness observations across Upper Midwest lakes.',
  '/about/',
);

export default function AboutPage() {
  return (
    <WebsiteShell>
      <main className="ui-page container">
        <Breadcrumbs items={[{ name: 'Home', path: '/' }, { name: 'About', path: '/about/' }]} />
        <h1>About Ice Relay</h1>
        <p className="ui-lead">Ice reports are scattered across forums, group chats and word of mouth. Ice Relay puts them in one place, so you can see what people measured on a lake, where, and when.</p>
        <CommunityStats />

        <section>
          <h2>How it works</h2>
          <ol className="ui-steps">
            <li><h3>Someone measures the ice</h3><p>They are already at the lake and send the thickness and surface from their phone. No account is needed.</p></li>
            <li><h3>The reading goes on the map</h3><p>It shows the spot and its age. After 6 months it drops off.</p></li>
            <li><h3>You use it to plan</h3><p>Then you check the ice yourself, because one reading never describes a whole lake.</p></li>
          </ol>
        </section>

        <section>
          <h2>What Ice Relay is not</h2>
          <ul>
            <li><strong>Not verified.</strong> Nobody checks reports before they appear. They can be wrong or out of date.</li>
            <li><strong>Not official.</strong> This is an independent project, not a government agency or a monitoring service.</li>
            <li><strong>Not permission.</strong> A report never means the ice is safe. No ice is 100% safe, and your safety is your responsibility.</li>
          </ul>
          <p>A lake with no reports tells you nothing about its ice. When in doubt, stay off. The <Link href="/safety-guide/">ice safety guide</Link> links to official advice.</p>
        </section>

        <section className="ui-callout">
          <h2>Help the map grow</h2>
          <p>The most useful thing you can do is share a reading you have already taken. Never take a risk to get one.</p>
          <div className="ui-actions"><ShareReportButton /><Link className="ui-button ui-button-quiet" href="/contribute/">What makes a good report</Link></div>
        </section>

        <section>
          <h2>Who makes it</h2>
          <p>Ice Relay is an open-source project created by AS. To report a problem or suggest a feature, use the <a href="https://github.com/Austtiin/IceRelay" target="_blank" rel="noopener noreferrer">GitHub repository</a> or the <Link href="/contact/">contact page</Link>.</p>
        </section>
      </main>
    </WebsiteShell>
  );
}
