'use client';

import { useState } from 'react';
import { trackEvent } from '../lib/analytics';
import { shareLink } from '../../lib/share';

interface ShareButtonProps {
  path: string;
  text: string;
  kind: 'lake' | 'report';
  className?: string;
  children: React.ReactNode;
}

export default function ShareButton({ path, text, kind, className = 'ui-button ui-button-quiet', children }: ShareButtonProps) {
  const [message, setMessage] = useState('');

  const share = async () => {
    trackEvent('share', 'Sharing', kind);
    setMessage(await shareLink(path, text));
    setTimeout(() => setMessage(''), 4000);
  };

  return (
    <>
      <button type="button" className={className} onClick={share}>{message || children}</button>
      <span className="sr-only" role="status">{message}</span>
    </>
  );
}
