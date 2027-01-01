import Link from 'next/link';
import WebsiteShell from './components/WebsiteShell';
import { CommunityStats, RegionList } from './components/CommunityActivity';
import FaqList from './components/FaqList';
import LakeSearch from './components/LakeSearch';
import ReportList from './components/ReportList';
import { ShareReportButton } from './components/ReportFlow';
import SavedLakes from './components/SavedLakes';
import { homeFaqs } from '../lib/faq';
import { iceCoverageStates } from '../lib/ice-coverage';
import { getLake } from '../lib/lakes';

const featuredLakes = [
  'mille-lacs-lake', 'lake-of-the-woods', 'upper-red-lake', 'leech-lake',
  'lake-winnibigoshish', 'lake-minnetonka', 'lake-waconia', 'white-bear-lake',
].flatMap((slug) => getLake(slug) ?? []);

export default function Home() {
  return (
    <WebsiteShell>
      <main>
        <section className="ui-hero" aria-labelledby="home-title">
          {/* eslint-disable-next-line @next/next/no-img-element -- the static export cannot resize images, so list the two sizes here */}
          <img src="/home-hero-1519.webp" srcSet="/home-hero-800.webp 800w, /home-hero-1519.webp 1519w" sizes="(max-width: 767px) 67vw, 100vw" alt="" width={1519} height={1016} fetchPriority="high" />
          <div className="container">
            <h1 id="home-title">Ice thickness reports from people on the lake</h1>
            <p>Look up a lake in Minnesota or the Upper Midwest to see what others measured, where, and how long ago. Free, with no account.</p>
            <LakeSearch />
            <div className="ui-actions">
              <ShareReportButton />
              <Link className="ui-button ui-button-quiet" href="/near-me/">Reports near me</Link>
            </div>
            <p className="ui-hero-note">Reports are unverified. No ice is ever completely safe.</p>
          </div>
        </section>

        <SavedLakes />

        <section className="ui-band" aria-labelledby="recent-reports">
          <div className="container">
            <div className="ui-band-heading">
              <h2 id="recent-reports">Latest reports</h2>
              <p>Each card is one reading at one spot. Check its age, then check the ice yourself.</p>
            </div>
            <CommunityStats />
            <div className="ui-home-list"><ReportList /></div>
            <div className="ui-actions ui-after-list">
              <Link href="/map/" className="ui-button ui-button-quiet">See all reports on the map</Link>
              <Link href="/mn-ice-reports/" className="ui-button ui-button-quiet">Filter Minnesota reports</Link>
            </div>
          </div>
        </section>

        <section className="ui-band ui-band-tint" aria-labelledby="share-heading">
          <div className="container ui-split">
            <div>
              <h2 id="share-heading">On the ice today? Pass it on.</h2>
              <p>One measured reading helps the next person decide whether the drive is worth it. Only report what you measured yourself, and never take a risk to get a number.</p>
              <ShareReportButton />
            </div>
            <ol className="ui-steps">
              <li><h3>Use your location at the lake</h3><p>We suggest the lake name. Lakes that are not listed work too.</p></li>
              <li><h3>Enter what you measured</h3><p>Thickness in inches and what the surface looks like.</p></li>
              <li><h3>Check it and send</h3><p>Add cracks, slush or a note if it helps.</p></li>
            </ol>
          </div>
        </section>

        <section className="ui-band" aria-labelledby="lakes-heading">
          <div className="container">
            <div className="ui-band-heading">
              <h2 id="lakes-heading">Around Minnesota</h2>
              <p>Pick an area to see its reports and lakes.</p>
            </div>
            <RegionList />
            <div className="ui-band-heading ui-subheading">
              <h3 id="popular-lakes">Popular lakes</h3>
              <Link href="/lakes/" className="ui-more">All listed lakes</Link>
            </div>
            <ul className="ui-lake-grid">
              {featuredLakes.map((lake) => (
                <li key={lake.slug}><Link href={`/lakes/${lake.slug}/`}><strong>{lake.name}</strong><span>{lake.county} County</span></Link></li>
              ))}
            </ul>
            <h3 className="ui-states-heading">Or open the map by state</h3>
            <ul className="ui-states">
              {iceCoverageStates.map((state) => (
                <li key={state.code}><Link href={`/map/?lat=${state.latitude}&lng=${state.longitude}&zoom=6`}>{state.name}</Link></li>
              ))}
            </ul>
          </div>
        </section>

        <section className="ui-band ui-band-tint" aria-labelledby="guides-heading">
          <div className="container">
            <h2 id="guides-heading">Know before you go</h2>
            <ul className="ui-guides">
              <li><Link href="/ice-thickness-chart/">Ice thickness chart</Link><p>Minnesota DNR guidelines for walking, snowmobiles, ATVs, cars and trucks.</p></li>
              <li><Link href="/how-to-measure-ice-thickness/">How to measure ice</Link><p>Chisel, auger or drill, and how to read the hole you made.</p></li>
              <li><Link href="/mn-ice-thickness/">MN ice thickness</Link><p>Recent readings and the dates popular lakes usually freeze.</p></li>
              <li><Link href="/safety-guide/">Ice safety guide</Link><p>Hazards to watch for and links to official state guidance.</p></li>
            </ul>
          </div>
        </section>

        <section className="ui-band" aria-labelledby="questions-heading">
          <div className="container">
            <div className="ui-band-heading">
              <h2 id="questions-heading">Common questions</h2>
              <Link href="/faq/" className="ui-more">All questions</Link>
            </div>
            <FaqList items={homeFaqs} />
          </div>
        </section>
      </main>
    </WebsiteShell>
  );
}
