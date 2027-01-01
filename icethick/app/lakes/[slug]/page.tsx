import Link from 'next/link';
import { notFound } from 'next/navigation';
import WebsiteShell from '../../components/WebsiteShell';
import Breadcrumbs from '../../components/Breadcrumbs';
import JsonLd from '../../components/JsonLd';
import { LakeHistory, LakeReportList } from '../../components/LakeReports';
import { LakeInsights, LakeWeather } from '../../components/LakeInsights';
import SaveLakeButton from '../../components/SaveLakeButton';
import ShareButton from '../../components/ShareButton';
import { ShareReportButton } from '../../components/ReportFlow';
import { createPageMetadata } from '../../../lib/metadata';
import { formatIsoDate, formatMonthDay } from '../../../lib/dates';
import { getLake, minnesotaLakes, type Lake } from '../../../lib/lakes';
import { regionAt, regionPath } from '../../../lib/regions';
import { mapHref, plainLakeName } from '../../../lib/reports';
import { siteUrl } from '../../../lib/site';
import { dnrIceInUrl, dnrThicknessUrl } from '../../../lib/thickness';

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => minnesotaLakes.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props) {
  const lake = getLake((await params).slug);
  if (!lake) notFound();
  return createPageMetadata(
    `${lake.name} Ice Thickness and Ice Reports | Ice Relay`,
    `Recent ice reports for ${lake.name}, ${lake.county} County, Minnesota, plus lake size, ${lake.maxDepthFt} ft maximum depth${lake.iceIn ? ` and a median ice-in date of ${formatMonthDay(lake.iceIn.median)}` : lake.iceOut ? ` and a median ice-out date of ${formatMonthDay(lake.iceOut.median)}` : ''}.`,
    `/lakes/${lake.slug}/`,
  );
}

const distance = (a: Lake, b: Lake) =>
  Math.hypot(a.latitude - b.latitude, (a.longitude - b.longitude) * Math.cos((a.latitude * Math.PI) / 180));

export default async function LakePage({ params }: Props) {
  const lake = getLake((await params).slug);
  if (!lake) notFound();
  const name = plainLakeName(lake);
  const region = regionAt(lake.latitude, lake.longitude);
  const nearby = minnesotaLakes.filter((other) => other !== lake)
    .sort((a, b) => distance(lake, a) - distance(lake, b)).slice(0, 4);

  return (
    <WebsiteShell>
      <main className="ui-page ui-page-wide container">
        <Breadcrumbs items={[{ name: 'Home', path: '/' }, { name: 'Minnesota lakes', path: '/lakes/' }, { name: lake.name, path: `/lakes/${lake.slug}/` }]} />
        <h1>{lake.name} ice reports</h1>
        <p className="ui-lead">Recent ice thickness readings from people on {name}, in {lake.county} County, Minnesota. Every reading is one unverified spot, so measure as you go.</p>
        <div className="ui-actions ui-lake-actions"><ShareReportButton lakeName={name}>Report ice on {name}</ShareReportButton><Link className="ui-button ui-button-quiet" href={mapHref(lake.latitude, lake.longitude, 10)}>Map</Link><SaveLakeButton slug={lake.slug} /><ShareButton kind="lake" path={`/lakes/${lake.slug}/`} text={`Ice reports for ${name}. Community readings, unverified.`}>Share</ShareButton></div>

        <section aria-labelledby="lake-reports">
          <h2 id="lake-reports">Recent readings</h2>
          <LakeReportList lake={lake} name={name} />
          <p className="ui-note">Shows reports in a rectangle around the lake, so neighboring waters can appear.</p>
        </section>

        <LakeHistory lake={lake} name={name} />
        <LakeInsights lake={lake} name={name} />
        <LakeWeather lake={lake} name={name} />

        <section>
          <h2>About the lake</h2>
          <dl className="ui-facts">
            <div><dt>Size</dt><dd>{lake.acres.toLocaleString('en-US')} acres</dd></div>
            <div><dt>Maximum depth</dt><dd>{lake.maxDepthFt} ft</dd></div>
            {lake.shallowPercent !== null && <div><dt>15 ft deep or less</dt><dd>{lake.shallowPercent}% of the lake</dd></div>}
            <div><dt>Nearest community</dt><dd>{lake.nearestCommunity}</dd></div>
          </dl>
          {lake.sharedWith && <p>{name} is shared with {lake.sharedWith}. Rules and local advice can differ on each side.</p>}
        </section>

        <section>
          <h2>When {name} freezes and thaws</h2>
          {lake.iceIn || lake.iceOut ? (
            <div className="ui-table">
              <table>
                <caption>DNR ice history for {name}</caption>
                <thead><tr><th scope="col">Event</th><th scope="col">Median</th><th scope="col">Earliest</th><th scope="col">Latest</th></tr></thead>
                <tbody>
                  {lake.iceIn && <tr><th scope="row">Ice-in</th><td>{formatMonthDay(lake.iceIn.median)}</td><td>{formatIsoDate(lake.iceIn.earliest)}</td><td>{formatIsoDate(lake.iceIn.latest)}</td></tr>}
                  {lake.iceOut && <tr><th scope="row">Ice-out</th><td>{formatMonthDay(lake.iceOut.median)}</td><td>{formatIsoDate(lake.iceOut.earliest)}</td><td>{formatIsoDate(lake.iceOut.latest)}</td></tr>}
                </tbody>
              </table>
            </div>
          ) : <p>The DNR does not have enough dated records to give a typical ice-in or ice-out date for this lake.</p>}
          {(lake.iceIn || lake.iceOut) && <p>{!lake.iceIn && 'The DNR has too few ice-in records here to give a median. '}{!lake.iceOut && 'The DNR has too few ice-out records here to give a median. '}These dates describe past years. They do not tell you how thick the ice is now.</p>}
          <p className="ui-note">Sources: <a href={`https://www.dnr.state.mn.us/lakefind/lake.html?id=${lake.id}`}>DNR LakeFinder</a> and <a href={dnrIceInUrl}>DNR ice records</a>, retrieved January 1, 2027.</p>
        </section>

        <section>
          <h2>Official guidance</h2>
          <p>Reports above come from the community. For safety advice, go to the <a href={dnrThicknessUrl}>Minnesota DNR</a>. Check the <Link href="/ice-thickness-chart/">ice thickness chart</Link>, learn <Link href="/how-to-measure-ice-thickness/">how to measure ice</Link>, and ask a local bait shop or resort about current trouble spots.</p>
        </section>

        <section>
          <h2>Other lakes nearby</h2>
          <ul className="ui-lake-grid">{nearby.map((other) => <li key={other.slug}><Link href={`/lakes/${other.slug}/`}><strong>{other.name}</strong><span>{other.county} County</span></Link></li>)}</ul>
          {region && <p><Link href={regionPath(region)}>All reports in {region.inSentence}</Link></p>}
        </section>
      </main>
      <JsonLd data={{
        '@context': 'https://schema.org',
        '@type': 'LakeBodyOfWater',
        name,
        url: new URL(`/lakes/${lake.slug}/`, siteUrl).href,
        sameAs: `https://www.dnr.state.mn.us/lakefind/lake.html?id=${lake.id}`,
        geo: { '@type': 'GeoCoordinates', latitude: lake.latitude, longitude: lake.longitude },
        containedInPlace: { '@type': 'AdministrativeArea', name: `${lake.county} County, Minnesota` },
      }} />
    </WebsiteShell>
  );
}
