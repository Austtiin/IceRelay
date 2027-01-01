import Link from 'next/link';
import WebsiteShell from '../components/WebsiteShell';
import Breadcrumbs from '../components/Breadcrumbs';
import HazardDiagram from '../components/HazardDiagram';
import { officialIceSafetyResources } from '../../lib/ice-coverage';
import { createPageMetadata } from '../../lib/metadata';
import { dnrSurvivalUrl } from '../../lib/thickness';

export const metadata = createPageMetadata(
  'Ice Safety Guide | Ice Thickness Reports & Safety Resources | Ice Relay',
  'Find Minnesota DNR ice safety guidance, Wisconsin and North Dakota resources, and context for community ice thickness reports. Reports are unverified, not safety assessments.',
  '/safety-guide/',
);

const contents = [
  ['#fall-through', 'If you fall through'],
  ['#hazards', 'Where ice is weak'],
  ['#before', 'Before you go'],
  ['#on-the-ice', 'On the ice'],
  ['#weather', 'Weather'],
  ['#official', 'Official guidance'],
];

export default function SafetyGuidePage() {
  return (
    <WebsiteShell>
      <main className="ui-page ui-page-wide container">
        <Breadcrumbs items={[{ name: 'Home', path: '/' }, { name: 'Ice safety guide', path: '/safety-guide/' }]} />
        <h1>Ice safety guide</h1>
        <p className="ui-lead">No ice is 100% safe. Thickness changes across a single lake, and thickness alone does not tell you how strong the ice is. When in doubt, stay off.</p>
        <nav aria-label="On this page"><ul className="ui-states">{contents.map(([href, label]) => <li key={href}><a href={href}>{label}</a></li>)}</ul></nav>

        <section id="fall-through" className="ui-emergency" aria-labelledby="fall-through-title">
          <h2 id="fall-through-title">If you fall through the ice</h2>
          <p>In near-freezing water you have roughly 10 minutes before your arms and legs stop working well. Call 911 as soon as anyone can.</p>
          <ol className="ui-steps">
            <li><h3>Control your breathing</h3><p>The cold makes you gasp. Slow it down before you do anything else.</p></li>
            <li><h3>Turn back the way you came</h3><p>That ice held you a moment ago. It is your best chance.</p></li>
            <li><h3>Dig in your ice picks and kick</h3><p>Get your body flat, like swimming, and pull yourself up and forward.</p></li>
            <li><h3>Roll away from the hole</h3><p>Do not stand up. Roll or crawl to spread your weight.</p></li>
            <li><h3>Get warm</h3><p>Find shelter, take off wet clothes and get medical help. Hypothermia sets in fast.</p></li>
          </ol>
          <p><a href={dnrSurvivalUrl}>Cold water survival advice from the Minnesota DNR</a></p>
        </section>

        <section id="hazards" aria-labelledby="hazards-title">
          <h2 id="hazards-title">Where ice is often weak</h2>
          <div className="ui-hazards">
            <HazardDiagram />
            <ol className="ui-steps">
              <li><h3>Moving water</h3><p>Inlets, outlets, channels, narrows and bridges. Current thins ice from below.</p></li>
              <li><h3>Springs and bubbling spots</h3><p>Warmer water keeps the ice thin, often with no sign on top.</p></li>
              <li><h3>Cracks and pressure ridges</h3><p>The ice has moved, and there can be open water beside the ridge.</p></li>
              <li><h3>Snow cover</h3><p>Snow slows freezing and hides thin spots, cracks and old holes.</p></li>
              <li><h3>The shoreline</h3><p>Ice pulling away from shore means it is shifting or warming.</p></li>
            </ol>
            <div>
              <h3 className="ui-states-heading">What the color can and cannot tell you</h3>
              <dl className="ui-definitions">
                <div><dt>Clear, blue or black ice</dt><dd>Generally the strongest kind, but looks alone never prove it will hold.</dd></div>
                <div><dt>White or snow ice</dt><dd>Weaker than clear ice. The DNR says to double its thickness guidelines.</dd></div>
                <div><dt>Slush</dt><dd>Waterlogged and unpredictable. Do not treat it as solid ice.</dd></div>
              </dl>
            </div>
          </div>
          <p>Also keep clear of dark spots and areas with many old fishing holes.</p>
          <p><Link href="/ice-thickness-chart/">See the DNR ice thickness chart</Link></p>
        </section>

        <div className="ui-pair">
          <section id="before" aria-labelledby="before-title">
            <h2 id="before-title">Before you go</h2>
            <ul>
              <li>Read recent reports, then plan to check the ice yourself.</li>
              <li>Tell someone where you are going and when you will be back.</li>
              <li>Check the forecast. Stay off after a warm spell or rain.</li>
              <li>Go with someone else, and keep your phone charged and dry.</li>
            </ul>
            <h3 className="ui-states-heading">Bring with you</h3>
            <ul>
              <li><strong>Life jacket or float coat.</strong> Wear it the whole time.</li>
              <li><strong>Ice picks,</strong> worn around your neck.</li>
              <li><strong>Chisel or spud bar</strong> to test the ice as you walk.</li>
              <li><strong>Rope,</strong> at least 50 feet, and a whistle.</li>
              <li><strong>Ice cleats</strong> for clear ice.</li>
            </ul>
          </section>
          <section id="on-the-ice" aria-labelledby="on-the-ice-title">
            <h2 id="on-the-ice-title">On the ice</h2>
            <ul>
              <li>Measure at least every 150 feet. One hole does not describe a lake.</li>
              <li>Spread out. Do not stand or park close together.</li>
              <li>Keep away from cracks, dark spots and flowing water.</li>
              <li>If the ice starts to crack, lie flat and crawl back the way you came.</li>
            </ul>
            <p><Link href="/how-to-measure-ice-thickness/">How to measure ice thickness</Link></p>
          </section>
        </div>

        <section id="weather" aria-labelledby="weather-title">
          <h2 id="weather-title">Weather that weakens ice</h2>
          <dl className="ui-definitions ui-columns">
            <div><dt>Thaw and refreeze</dt><dd>Repeated swings break down the ice.</dd></div>
            <div><dt>Rain</dt><dd>Adds weight and creates slush layers.</dd></div>
            <div><dt>Snow</dt><dd>Insulates the ice, so it stops growing.</dd></div>
            <div><dt>Wind</dt><dd>Opens cracks and can break up whole sheets.</dd></div>
            <div><dt>Sun</dt><dd>Dark ice soaks up heat and weakens quickly.</dd></div>
            <div><dt>Early and late season</dt><dd>Ice is least predictable while it forms and breaks up.</dd></div>
          </dl>
        </section>

        <section id="official" aria-labelledby="official-title">
          <h2 id="official-title">Official guidance</h2>
          <p>Follow the agency responsible for the water you plan to visit. Ice Relay is independent, and these links do not mean they endorse it.</p>
          <ul className="ui-lake-grid">
            {officialIceSafetyResources.map((resource) => (
              <li key={resource.state}><a href={resource.url} target="_blank" rel="noopener noreferrer"><strong>{resource.state === 'Minnesota' ? 'Minnesota DNR (MN DNR)' : resource.state}</strong><span>Ice safety, opens in a new tab</span></a></li>
            ))}
          </ul>
        </section>
      </main>
    </WebsiteShell>
  );
}
