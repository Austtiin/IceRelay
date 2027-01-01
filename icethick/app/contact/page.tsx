import Link from 'next/link';
import WebsiteShell from '../components/WebsiteShell';
import Breadcrumbs from '../components/Breadcrumbs';
import { createPageMetadata } from '../../lib/metadata';

export const metadata = createPageMetadata(
  'Contact Us - Ice Relay',
  'Get in touch with the Ice Relay team. Report bugs, suggest features, or contribute to our open-source ice thickness tracking platform.',
  '/contact/',
);

export default function ContactPage() {
  return (
    <WebsiteShell>
      <main className="ui-page container">
        <Breadcrumbs items={[{ name: 'Home', path: '/' }, { name: 'Contact', path: '/contact/' }]} />
        <h1>Contact Ice Relay</h1>
        <p className="ui-lead">Ice Relay is an open-source project made by AS. Questions, problems and ideas all go through GitHub.</p>

        <section className="ui-callout">
          <h2>Report a problem or suggest something</h2>
          <p>Found a bug, a wrong ice report or a missing feature? Open an issue. For a wrong report, include the lake, when it was posted and what looks wrong. Issues are public, so leave out private details.</p>
          <a className="ui-button" href="https://github.com/Austtiin/IceRelay/issues" target="_blank" rel="noopener noreferrer">Open an issue on GitHub</a>
          <p className="ui-note">You need a free GitHub account.</p>
        </section>

        <section>
          <h2>Help build it</h2>
          <p>Code, design and documentation help are welcome. See the <a href="https://github.com/Austtiin/IceRelay" target="_blank" rel="noopener noreferrer">Ice Relay repository</a>, or <a href="https://github.com/Austtiin" target="_blank" rel="noopener noreferrer">other projects by AS</a>. You can also help by <Link href="/contribute/">sharing an ice report</Link>.</p>
        </section>

        <section>
          <h2>In an emergency, call 911</h2>
          <p>Nobody monitors this site for emergencies. If someone is in danger on the ice, call 911 right away.</p>
        </section>
      </main>
    </WebsiteShell>
  );
}
