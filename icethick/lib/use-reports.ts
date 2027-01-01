'use client';

import { useEffect, useState } from 'react';
import { useReportFlow } from '../app/components/ReportFlow';
import { api } from './api';
import type { Lake } from './lakes';
import { newestFirst, toDisplayReport, type DisplayReport } from './reports';

/** The API returns at most this many reports for an area, newest first. */
export const REPORT_CAP = 100;
const CACHE_LIFETIME = 60_000;

type Result = { status: 'loading' } | { status: 'error' } | { status: 'ready'; reports: DisplayReport[] };

// Several parts of a page show the same area. They share one request, which matters on weak signal.
const cache = new Map<string, { at: number; request: Promise<DisplayReport[]> }>();

function loadReports(key: string, bounds: Lake['bounds']) {
  const cached = cache.get(key);
  if (cached && Date.now() - cached.at < CACHE_LIFETIME) return cached.request;
  const request = api.getReportsInBounds({ ...bounds, zoom: 10 })
    .then((reports) => reports.map(toDisplayReport).sort(newestFirst));
  cache.set(key, { at: Date.now(), request });
  request.catch(() => cache.delete(key));
  return request;
}

/** Reports in an area, newest first. Reloads after the visitor sends a report. */
export function useReports(bounds: Lake['bounds']): Result & { retry: () => void } {
  const { submittedCount } = useReportFlow();
  const area = JSON.stringify(bounds);
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState<{ area: string; result: Result } | null>(null);

  useEffect(() => {
    let current = true;
    const finish = (result: Result) => { if (current) setLoaded({ area, result }); };
    loadReports(`${area}#${submittedCount}`, JSON.parse(area)).then(
      (reports) => finish({ status: 'ready', reports }),
      () => finish({ status: 'error' }),
    );
    return () => { current = false; };
  }, [area, submittedCount, attempt]);

  // Keep showing earlier reports while a refresh is on its way.
  const result: Result = loaded?.area === area ? loaded.result : { status: 'loading' };
  return { ...result, retry: () => { setLoaded(null); setAttempt(attempt + 1); } };
}
