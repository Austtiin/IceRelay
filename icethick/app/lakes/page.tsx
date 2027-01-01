import Link from 'next/link';
import WebsiteShell from '../components/WebsiteShell';
import Breadcrumbs from '../components/Breadcrumbs';
import LakeSearch from '../components/LakeSearch';
import { createPageMetadata } from '../../lib/metadata';
import { minnesotaLakes } from '../../lib/lakes';
import { lakesIn, regionPath, regions } from '../../lib/regions';

export const metadata = createPageMetadata(
  'Minnesota Lakes: Ice Reports, Depth and Freeze Dates | Ice Relay',
  `Ice reports for ${minnesotaLakes.length} popular Minnesota lakes, from Mille Lacs and Lake of the Woods to Minnetonka, with size, depth and typical ice-in dates.`,
  '/lakes/',
);

const plainName = (name: string) => name.replace(/^Lake /, '');

export default function LakesPage() {
  return (
    <WebsiteShell>
      <main className="ui-page ui-page-wide container">
        <Breadcrumbs items={[{ name: 'Home', path: '/' }, { name: 'Minnesota lakes', path: '/lakes/' }]} />
        <h1>Minnesota lake ice reports</h1>
        <p className="ui-lead">Pick a lake to see recent readings, its size and depth, and when it usually freezes.</p>
        <LakeSearch />
        {regions.map((region) => (
          <section key={region.slug} aria-labelledby={region.slug}>
            <div className="ui-band-heading">
              <h2 id={region.slug}>{region.name}</h2>
              <Link href={regionPath(region)} className="ui-more">Reports in this area</Link>
            </div>
            <ul className="ui-lake-grid">
              {lakesIn(region).sort((a, b) => plainName(a.name).localeCompare(plainName(b.name))).map((lake) => (
                <li key={lake.slug}><Link href={`/lakes/${lake.slug}/`}><strong>{lake.name}</strong><span>{lake.county} County, {lake.maxDepthFt} ft deep</span></Link></li>
              ))}
            </ul>
          </section>
        ))}
        <p className="ui-note">This is a starting list, not every lake. Any lake can be reported and then found in search.</p>
      </main>
    </WebsiteShell>
  );
}
