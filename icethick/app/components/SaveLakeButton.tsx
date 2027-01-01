'use client';

import { useState } from 'react';
import { trackEvent } from '../lib/analytics';
import { useSavedLakes } from '../../lib/saved-lakes';

export default function SaveLakeButton({ slug }: { slug: string }) {
  const { isSaved, toggle } = useSavedLakes();
  const [blocked, setBlocked] = useState(false);
  const saved = isSaved(slug);

  return (
    <>
      <button
        type="button"
        className="ui-button ui-button-quiet ui-save"
        aria-pressed={saved}
        onClick={() => {
          setBlocked(!toggle(slug));
          if (!saved) trackEvent('save_lake', 'Lakes', slug);
        }}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h12v16l-6-4.5L6 20z" /></svg>
        {saved ? 'Saved' : 'Save'}<span className="sr-only"> lake</span>
      </button>
      {blocked && <span className="rf-error" role="alert">This browser is blocking saved lakes.</span>}
    </>
  );
}
