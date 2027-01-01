'use client';

import { useState } from 'react';
import Link from 'next/link';
import { api, type FlagReason } from '../../lib/api';

const reasons: [FlagReason, string][] = [
  ['wrong-thickness', 'The thickness looks wrong'],
  ['wrong-location', 'Wrong lake or spot'],
  ['outdated', 'Out of date'],
  ['spam', 'Spam or a fake report'],
  ['offensive', 'Offensive'],
  ['other', 'Something else'],
];

export default function FlagReport({ reportId }: { reportId: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<FlagReason | ''>('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'unavailable'>('idle');
  const [error, setError] = useState('');

  const send = async () => {
    if (!reason) {
      setError('Choose what is wrong first.');
      return;
    }
    setError('');
    setState('sending');
    try {
      setState(await api.flagReport(reportId, reason) ? 'sent' : 'unavailable');
    } catch (problem) {
      setState('idle');
      setError(problem instanceof Error ? problem.message : 'The flag could not be sent.');
    }
  };

  if (state === 'sent') {
    return <p role="status">Thanks. A person will review this report. It stays listed until then.</p>;
  }
  if (state === 'unavailable') {
    return <p role="alert">Flags cannot be sent right now. <Link href="/contact/">Contact us instead</Link></p>;
  }
  if (!open) {
    return <p><button type="button" className="ui-link-button" onClick={() => setOpen(true)}>Is this report wrong?</button></p>;
  }
  return (
    <div className="ui-flag">
      <label htmlFor="flag-reason">What is wrong with this report?</label>
      <select
        id="flag-reason"
        value={reason}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? 'flag-error' : undefined}
        onChange={(event) => { setReason(event.target.value as FlagReason); setError(''); }}
      >
        <option value="" disabled>Choose a reason…</option>
        {reasons.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>
      {error && <p className="rf-error" id="flag-error" role="alert">{error}</p>}
      <button type="button" className="ui-button ui-button-quiet" onClick={send} disabled={state === 'sending'}>
        {state === 'sending' ? 'Sending…' : 'Send for review'}
      </button>
    </div>
  );
}
