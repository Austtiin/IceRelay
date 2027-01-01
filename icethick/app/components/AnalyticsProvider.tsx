'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { initializeIfConsented, trackPageView } from '../lib/analytics';

export default function AnalyticsProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  useEffect(() => initializeIfConsented(), []);
  useEffect(() => trackPageView(pathname), [pathname]);

  return <>{children}</>;
}
