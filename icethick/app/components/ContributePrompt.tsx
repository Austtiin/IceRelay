'use client';

import { useEffect, useEffectEvent, useState } from 'react';
import { usePathname } from 'next/navigation';
import { mayPrompt, snoozePrompt } from '../../lib/contribute-prompt';
import { trackEvent } from '../lib/analytics';
import { useReportFlow } from './ReportFlow';

const DELAY = 40_000;
// The map needs the whole screen, and these pages already ask for a report.
const quietPages = ['/map/', '/contribute/', '/report-poor-ice-conditions/'];

/** One small card per visit. It never takes focus, blocks the page, or appears over the form or while typing. */
export default function ContributePrompt() {
  const pathname = usePathname();
  const { openReport, isOpen } = useReportFlow();
  const [state, setState] = useState<'waiting' | 'shown' | 'closed'>('waiting');
  const quiet = quietPages.includes(pathname);

  const consider = useEffectEvent(() => {
    const typing = document.activeElement?.matches('input, textarea, select');
    if (quiet || isOpen || typing || document.hidden || !mayPrompt()) return;
    setState('shown');
    trackEvent('contribute_prompt', 'Reports', 'shown');
  });

  useEffect(() => {
    if (state !== 'waiting') return;
    const timer = setInterval(consider, DELAY);
    return () => clearInterval(timer);
  }, [state]);

  const close = (reason: string) => {
    snoozePrompt();
    setState('closed');
    trackEvent('contribute_prompt', 'Reports', reason);
  };

  if (state !== 'shown' || quiet || isOpen) return null;

  return (
    <aside className="ui-notice ui-prompt" aria-label="Share a report">
      <h2>Already measured the ice today?</h2>
      <p>Your reading helps the next person plan. Only send one you have already taken, and never go out just to get a number.</p>
      <div>
        <button type="button" className="ui-button ui-button-quiet ui-button-small" onClick={() => close('dismissed')}>Not now</button>
        <button type="button" className="ui-button ui-button-small" onClick={() => { close('opened'); openReport(); }}>Share a report</button>
      </div>
    </aside>
  );
}
