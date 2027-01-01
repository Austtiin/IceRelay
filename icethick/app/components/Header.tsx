'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { warmMapConnection } from '../../lib/map-preload';
import { ShareReportButton } from './ReportFlow';

const links = [
  { href: '/near-me/', label: 'Find reports' },
  { href: '/map/', label: 'Map' },
  { href: '/lakes/', label: 'Minnesota lakes' },
  { href: '/ice-thickness-chart/', label: 'Ice chart' },
  { href: '/safety-guide/', label: 'Safety' },
  { href: '/faq/', label: 'FAQ' },
];

export default function Header({ onMenuToggle }: { onMenuToggle: () => void }) {
  const router = useRouter();
  const pathname = usePathname();
  const preloadMap = () => {
    warmMapConnection();
    router.prefetch('/map/');
  };

  return (
    <header className="ui-header">
      <div className="container">
        <Link href="/" className="ui-logo">
          <Image src="/ice-relay-logo.webp" alt="Ice Relay home" width={187} height={160} priority />
        </Link>
        <nav aria-label="Main navigation">
          {links.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              aria-current={pathname === href || (href === '/lakes/' && pathname.startsWith(href)) ? 'page' : undefined}
              onMouseEnter={href === '/map/' ? preloadMap : undefined}
              onFocus={href === '/map/' ? preloadMap : undefined}
            >
              {label}
            </Link>
          ))}
        </nav>
        <ShareReportButton className="ui-button ui-button-small ui-header-cta" />
        <button type="button" className="ui-menu-button" onClick={onMenuToggle} aria-haspopup="dialog">Menu</button>
      </div>
    </header>
  );
}
