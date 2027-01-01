'use client';

import Link from 'next/link';
import { useReportFlow } from './ReportFlow';

const groups = [
  {
    title: 'Ice reports',
    links: [
      ['/mn-ice-reports/', 'Latest MN ice reports'],
      ['/near-me/', 'Reports near you'],
      ['/map/', 'Report map'],
      ['/lakes/', 'Minnesota lakes'],
      ['/community-ice-reports/', 'How to read a report'],
    ],
  },
  {
    title: 'Ice guides',
    links: [
      ['/mn-ice-thickness/', 'MN ice thickness'],
      ['/ice-thickness-chart/', 'Ice thickness chart'],
      ['/how-to-measure-ice-thickness/', 'How to measure ice'],
      ['/report-poor-ice-conditions/', 'Reporting poor ice'],
      ['/safety-guide/', 'Ice safety guide'],
      ['/faq/', 'FAQ'],
    ],
  },
  {
    title: 'About',
    links: [
      ['/about/', 'About Ice Relay'],
      ['/contribute/', 'How to contribute'],
      ['/resources/', 'Resources'],
      ['/contact/', 'Contact'],
      ['https://github.com/Austtiin/IceRelay/issues', 'Report a site issue (GitHub)'],
    ],
  },
  {
    title: 'Policies',
    links: [
      ['/privacy-policy/', 'Privacy policy'],
      ['/cookie-policy/', 'Cookie policy'],
      ['/terms/', 'Terms of use'],
      ['/acceptable-use/', 'Community standards'],
      ['/disclaimer/', 'Data and safety disclaimer'],
    ],
  },
];

export default function Footer() {
  const { openReport } = useReportFlow();

  return (
    <footer className="ui-footer">
      <div className="container">
        <p className="ui-footer-note">
          <strong>Reports are not a safety check.</strong> They come from community members, are unverified, and can be out of date.
          Ice varies across a lake and changes quickly. When in doubt, stay off.
        </p>
        <div className="ui-footer-grid">
          <div>
            <h2>Ice Relay</h2>
            <p>An independent community project for Minnesota, Wisconsin, Michigan, Iowa, North Dakota and South Dakota. Not run or endorsed by any DNR.</p>
            <ul><li><button type="button" onClick={() => openReport()}><strong>Share a report</strong></button></li></ul>
          </div>
          {groups.map((group) => (
            <div key={group.title}>
              <h2>{group.title}</h2>
              <ul>
                {group.links.map(([href, label]) => (
                  <li key={href}>{href.startsWith('/') ? <Link href={href}>{label}</Link> : <a href={href} target="_blank" rel="noopener noreferrer">{label}</a>}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="ui-footer-end">
          &copy; Ice Relay. All rights reserved. Created by AS, <a href="https://github.com/Austtiin" target="_blank" rel="noopener noreferrer">GitHub</a>.
        </p>
      </div>
    </footer>
  );
}
