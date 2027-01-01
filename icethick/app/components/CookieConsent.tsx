'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { initializeAnalytics } from '../lib/analytics';
import Link from 'next/link';

const CONSENT_STORAGE_KEY = 'ice-relay-analytics-consent';
const CONSENT_CHANGE_EVENT = 'ice-relay-analytics-consent-change';

type AnalyticsConsent = 'unanswered' | 'accepted' | 'declined' | 'unknown';

const getConsentSnapshot = (): AnalyticsConsent => {
  const consent = localStorage.getItem(CONSENT_STORAGE_KEY);
  return consent === 'accepted' || consent === 'declined' ? consent : 'unanswered';
};

// The server cannot know the choice. Rendering nothing avoids a flash for returning visitors.
const getServerConsentSnapshot = (): AnalyticsConsent => 'unknown';

const subscribeToConsent = (onStoreChange: () => void) => {
  const handleStorageChange = (event: StorageEvent) => {
    if (event.key === null || event.key === CONSENT_STORAGE_KEY) {
      onStoreChange();
    }
  };

  window.addEventListener('storage', handleStorageChange);
  window.addEventListener(CONSENT_CHANGE_EVENT, onStoreChange);

  return () => {
    window.removeEventListener('storage', handleStorageChange);
    window.removeEventListener(CONSENT_CHANGE_EVENT, onStoreChange);
  };
};

export default function CookieConsent() {
  const consent = useSyncExternalStore(
    subscribeToConsent,
    getConsentSnapshot,
    getServerConsentSnapshot
  );

  useEffect(() => {
    if (consent === 'accepted') {
      initializeAnalytics();
    }
  }, [consent]);

  const saveConsent = (value: 'accepted' | 'declined') => {
    localStorage.setItem(CONSENT_STORAGE_KEY, value);
    window.dispatchEvent(new Event(CONSENT_CHANGE_EVENT));
  };

  const handleAccept = () => {
    saveConsent('accepted');
  };

  const handleDecline = () => {
    saveConsent('declined');
  };

  if (consent !== 'unanswered') return null;

  return (
    <div role="region" aria-label="Privacy and analytics choices" className="ui-notice">
      <p>
        May we use Google Analytics and Microsoft Clarity to see which pages help? Essential storage is always on.
        By using Ice Relay you agree to our <Link href="/terms/">Terms of Use</Link>. See
        our <Link href="/privacy-policy/">Privacy Policy</Link> and <Link href="/cookie-policy/">Cookie Policy</Link>.
      </p>
      <div>
        <button type="button" className="ui-button ui-button-quiet ui-button-small" onClick={handleDecline}>Essential only</button>
        <button type="button" className="ui-button ui-button-quiet ui-button-small" onClick={handleAccept}>Accept all</button>
      </div>
    </div>
  );
}
