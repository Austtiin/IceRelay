'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import Header from '../components/Header';
import Navigation from '../components/Navigation';

// The map library is several times larger than the rest of the site. Loading it here, instead of importing it,
// keeps links to this page from downloading it in the background on every other page.
const MapExplorer = dynamic(() => import('./MapExplorer'), {
  ssr: false,
  loading: () => <p className="ui-map-fallback" role="status">Loading the map…</p>,
});

export default function MapPage() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <div className="ui-map-page">
      <Header onMenuToggle={() => setIsMenuOpen(!isMenuOpen)} />
      <Navigation isOpen={isMenuOpen} onClose={() => setIsMenuOpen(false)} />
      <main>
        <h1 className="sr-only">Community ice thickness report map</h1>
        <p className="ui-map-note">Unverified readings, one spot each. Always measure the ice yourself.</p>
        <MapExplorer />
      </main>
    </div>
  );
}
