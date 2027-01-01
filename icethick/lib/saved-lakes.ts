'use client';

import { useSyncExternalStore } from 'react';
import { getLake, type Lake } from './lakes';

// Saved on this device only. There are no accounts, so nothing is sent anywhere.
const KEY = 'ice-relay-saved-lakes';
const CHANGED = 'ice-relay-saved-lakes-change';

function read() {
  try {
    return localStorage.getItem(KEY) ?? '';
  } catch {
    return '';
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener('storage', onChange);
  window.addEventListener(CHANGED, onChange);
  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener(CHANGED, onChange);
  };
}

const slugsIn = (saved: string) => saved.split(',').filter((slug) => getLake(slug));

export function useSavedLakes() {
  const saved = useSyncExternalStore(subscribe, read, () => '');
  const slugs = slugsIn(saved);
  return {
    lakes: slugs.flatMap<Lake>((slug) => getLake(slug) ?? []),
    isSaved: (slug: string) => slugs.includes(slug),
    /** Returns false when the browser blocks storage. */
    toggle: (slug: string) => {
      const next = slugs.includes(slug) ? slugs.filter((item) => item !== slug) : [...slugs, slug];
      try {
        localStorage.setItem(KEY, next.join(','));
      } catch {
        return false;
      }
      window.dispatchEvent(new Event(CHANGED));
      return true;
    },
  };
}
