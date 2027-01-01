import Link from 'next/link';
import WebsiteShell from '../components/WebsiteShell';
import Breadcrumbs from '../components/Breadcrumbs';
import LakeSearch from '../components/LakeSearch';
import NearbyReports from '../components/NearbyReports';
import { iceCoverageStates } from '../../lib/ice-coverage';

export default function NearMePage() {
  return (
    <WebsiteShell>
      <main className="ui-page ui-page-wide container">
        <Breadcrumbs items={[{ name: 'Home', path: '/' }, { name: 'Find reports', path: '/near-me/' }]} />
        <h1>Ice reports near you</h1>
        <p className="ui-lead">Search for a lake, or use your location to list the readings closest to you.</p>
        <LakeSearch />
        <NearbyReports />
        <section>
          <h2>Browse another way</h2>
          <ul className="ui-states">
            {iceCoverageStates.map((state) => (
              <li key={state.code}><Link href={`/map/?lat=${state.latitude}&lng=${state.longitude}&zoom=6`}>{state.name} map</Link></li>
            ))}
            <li><Link href="/lakes/">Minnesota lake list</Link></li>
          </ul>
        </section>
      </main>
    </WebsiteShell>
  );
}
