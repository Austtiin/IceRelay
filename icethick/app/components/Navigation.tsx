'use client';

import Link from 'next/link';
import Modal, { closeModal } from './Modal';
import { useReportFlow } from './ReportFlow';

interface NavigationProps {
  isOpen: boolean;
  onClose: () => void;
}

const groups = [
  {
    title: 'Ice reports',
    links: [
      { href: '/near-me/', label: 'Find reports near you' },
      { href: '/map/', label: 'Report map' },
      { href: '/mn-ice-reports/', label: 'Latest MN ice reports' },
      { href: '/lakes/', label: 'Minnesota lakes' },
    ],
  },
  {
    title: 'Know before you go',
    links: [
      { href: '/mn-ice-thickness/', label: 'MN ice thickness' },
      { href: '/ice-thickness-chart/', label: 'Ice thickness chart' },
      { href: '/how-to-measure-ice-thickness/', label: 'How to measure ice' },
      { href: '/safety-guide/', label: 'Ice safety guide' },
      { href: '/faq/', label: 'Questions and answers' },
    ],
  },
  {
    title: 'Ice Relay',
    links: [
      { href: '/contribute/', label: 'How to contribute' },
      { href: '/resources/', label: 'Resources' },
      { href: '/about/', label: 'About' },
      { href: '/contact/', label: 'Contact' },
    ],
  },
];

export default function Navigation({ isOpen, onClose }: NavigationProps) {
  const { openReport } = useReportFlow();

  if (!isOpen) return null;

  return (
    <Modal labelledBy="menu-title" className="ui-drawer" onClose={onClose}>
      <div className="ui-drawer-top">
        <strong id="menu-title">Menu</strong>
        <button type="button" onClick={closeModal} aria-label="Close menu">✕</button>
      </div>
      <button type="button" className="ui-button" onClick={(event) => { closeModal(event); openReport(); }}>Share a report</button>
      <nav aria-label="Site menu">
        {groups.map((group) => (
          <section key={group.title}>
            <h2>{group.title}</h2>
            <ul>{group.links.map((link) => <li key={link.href}><Link href={link.href} onClick={closeModal}>{link.label}</Link></li>)}</ul>
          </section>
        ))}
      </nav>
    </Modal>
  );
}
