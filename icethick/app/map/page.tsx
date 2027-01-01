'use client';

import { useState } from 'react';
import Header from '../components/Header';
import Navigation from '../components/Navigation';
import MapExplorer from './MapExplorer';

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
