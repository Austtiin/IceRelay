'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useReportFlow } from './ReportFlow';

const icons = {
  home: 'M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z',
  find: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zm5 12 4 4',
  map: 'M9 4 4 6v14l5-2 6 2 5-2V4l-5 2zm0 0v14m6-12v14',
  lakes: 'M3 9c3-3 6 3 9 0s6 3 9 0M3 15c3-3 6 3 9 0s6 3 9 0',
};

function Tab({ href, label, icon }: { href: string; label: string; icon: keyof typeof icons }) {
  const pathname = usePathname();
  const active = href === '/' ? pathname === '/' : pathname.startsWith(href);
  return (
    <Link href={href} aria-current={active ? 'page' : undefined}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d={icons[icon]} /></svg>
      {label}
    </Link>
  );
}

export default function MobileTabBar() {
  const { openReport } = useReportFlow();
  return (
    <nav className="ui-tabbar" aria-label="Quick navigation">
      <Tab href="/" label="Home" icon="home" />
      <Tab href="/near-me/" label="Find" icon="find" />
      <button type="button" onClick={() => openReport()}>
        <span aria-hidden="true">+</span>
        Report
      </button>
      <Tab href="/map/" label="Map" icon="map" />
      <Tab href="/lakes/" label="Lakes" icon="lakes" />
    </nav>
  );
}
