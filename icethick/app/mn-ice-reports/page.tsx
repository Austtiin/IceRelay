import Link from 'next/link';
import WebsiteShell from '../components/WebsiteShell';
import Breadcrumbs from '../components/Breadcrumbs';
import { RegionList } from '../components/CommunityActivity';
import LakeSearch from '../components/LakeSearch';
import ReportList from '../components/ReportList';
import { ShareReportButton } from '../components/ReportFlow';
import { createPageMetadata } from '../../lib/metadata';
import { minnesotaBounds } from '../../lib/regions';

export const metadata = createPageMetadata(
  'MN Ice Reports: Latest Minnesota Lake Ice Conditions | Ice Relay',
  'The latest Minnesota ice reports from people on the lakes: measured thickness, surface, conditions and how long ago each was sent. Free, no account needed.',
  '/mn-ice-reports/',
);

export default function MinnesotaIceReportsPage() {
  return (
    <WebsiteShell>
      <main className="ui-page ui-page-wide container">
        <Breadcrumbs items={[{ name: 'Home', path: '/' }, { name: 'MN ice reports', path: '/mn-ice-reports/' }]} />
        <h1>Latest Minnesota ice reports</h1>
        <p className="ui-lead">Newest first, sent in by people on the ice. Each one is a single unverified reading at one spot, so use it to plan and then measure for yourself.</p>
        <div className="ui-actions"><ShareReportButton /><Link className="ui-button ui-button-quiet" href="/map/?lat=46.00000&lng=-94.50000&zoom=6">View on the map</Link></div>
        <section aria-labelledby="mn-latest">
          <h2 id="mn-latest">Newest reports</h2>
          <ReportList bounds={minnesotaBounds} limit={12} browsable emptyTitle="No Minnesota reports yet" />
          <p className="ui-note">Covers a rectangle around Minnesota, so a few reports may be just across the border.</p>
        </section>
        <section><h2>By part of the state</h2><RegionList /></section>
        <section><h2>Looking for one lake?</h2><LakeSearch /><p><Link href="/lakes/">Browse Minnesota lakes</Link></p></section>
        <section>
          <h2>How to read an ice report</h2>
          <ul>
            <li><strong>Check the age first.</strong> A thaw, rain or fresh snow since the report can make it meaningless.</li>
            <li><strong>Check the spot.</strong> A reading in one bay does not describe the next one.</li>
            <li><strong>Look past the number.</strong> Slush, pressure ridges and white ice matter as much as inches.</li>
          </ul>
          <p><Link href="/community-ice-reports/">More on community reports</Link></p>
        </section>
      </main>
    </WebsiteShell>
  );
}
