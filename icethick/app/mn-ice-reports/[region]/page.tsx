import Link from 'next/link';
import { notFound } from 'next/navigation';
import WebsiteShell from '../../components/WebsiteShell';
import Breadcrumbs from '../../components/Breadcrumbs';
import { RegionList } from '../../components/CommunityActivity';
import ReportList from '../../components/ReportList';
import { ShareReportButton } from '../../components/ReportFlow';
import { formatMonthDay } from '../../../lib/dates';
import type { Lake } from '../../../lib/lakes';
import { createPageMetadata } from '../../../lib/metadata';
import { getRegion, lakesIn, regionMapHref, regionPath, regions, type Region } from '../../../lib/regions';
import { dnrIceInUrl } from '../../../lib/thickness';

type Props = { params: Promise<{ region: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => regions.map(({ slug }) => ({ region: slug }));

const bySize = (region: Region) => lakesIn(region).sort((a, b) => b.acres - a.acres);
const list = new Intl.ListFormat('en-US');

export async function generateMetadata({ params }: Props) {
  const region = getRegion((await params).region);
  if (!region) notFound();
  const names = bySize(region).slice(0, 3).map((lake) => lake.name);
  return createPageMetadata(
    `${region.shortName} Ice Reports and Lake Freeze Dates | Ice Relay`,
    `Recent community ice thickness reports for ${region.inSentence}, with depth and typical freeze dates for ${list.format(names)}.`,
    regionPath(region),
  );
}

const median = (history: Lake['iceIn']) => (history ? formatMonthDay(history.median) : 'Too few records');

export default async function RegionPage({ params }: Props) {
  const region = getRegion((await params).region);
  if (!region) notFound();
  const lakes = bySize(region);

  return (
    <WebsiteShell>
      <main className="ui-page ui-page-wide container">
        <Breadcrumbs items={[{ name: 'Home', path: '/' }, { name: 'MN ice reports', path: '/mn-ice-reports/' }, { name: region.shortName, path: regionPath(region) }]} />
        <h1>{region.name} ice reports</h1>
        <p className="ui-lead">Recent readings from people on the ice, newest first. Each one is a single unverified spot, so measure as you go.</p>
        <div className="ui-actions"><ShareReportButton /><Link className="ui-button ui-button-quiet" href={regionMapHref(region)}>Open this area on the map</Link></div>

        <section aria-labelledby="region-reports">
          <h2 id="region-reports">Recent readings</h2>
          <ReportList bounds={region.bounds} limit={9} browsable emptyTitle="No reports in this area yet" />
          <p className="ui-note">Covers a rectangle on the map, so reports from just outside the area can appear.</p>
        </section>

        <section aria-labelledby="region-lakes">
          <h2 id="region-lakes">Lakes in this area</h2>
          <div className="ui-table" role="region" aria-label="Lake table, scrolls sideways" tabIndex={0}>
            <table>
              <caption>Size, depth and past ice dates</caption>
              <thead><tr><th scope="col">Lake</th><th scope="col">Acres</th><th scope="col">Deepest</th><th scope="col">Median ice-in</th><th scope="col">Median ice-out</th></tr></thead>
              <tbody>
                {lakes.map((lake) => (
                  <tr key={lake.slug}>
                    <th scope="row"><Link href={`/lakes/${lake.slug}/`}>{lake.name}</Link></th>
                    <td>{lake.acres.toLocaleString('en-US')}</td>
                    <td>{lake.maxDepthFt} ft</td>
                    <td>{median(lake.iceIn)}</td>
                    <td>{median(lake.iceOut)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="ui-note">Source: <a href={dnrIceInUrl}>Minnesota DNR records</a>, retrieved January 1, 2027. Past dates do not tell you how thick the ice is now.</p>
        </section>

        <section>
          <h2>Other parts of Minnesota</h2>
          <RegionList current={region.slug} />
        </section>
      </main>
    </WebsiteShell>
  );
}
