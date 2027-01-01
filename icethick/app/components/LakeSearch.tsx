'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { api } from '../../lib/api';
import { describeAge, findLake, mapHref, searchLakeDirectory } from '../../lib/reports';
import { trackLakeSearch } from '../lib/analytics';
import { ShareReportButton } from './ReportFlow';

interface Result {
  key: string;
  name: string;
  detail: string;
  href: string;
}

const fromDirectory = (query: string): Result[] => searchLakeDirectory(query).map((lake) => ({
  key: lake.slug,
  name: lake.name,
  detail: `${lake.county} County`,
  href: `/lakes/${lake.slug}/`,
}));

export default function LakeSearch({ id = 'lake-search' }: { id?: string }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Result[]>([]);
  const [status, setStatus] = useState<'idle' | 'searching' | 'done' | 'offline'>('idle');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef(0);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const search = (text: string) => {
    setQuery(text);
    const requestId = ++latest.current;
    if (timer.current) clearTimeout(timer.current);
    const term = text.trim();
    if (term.length < 2) {
      setResults([]);
      setStatus('idle');
      return;
    }
    // Known lakes appear at once; lakes that only exist in reports follow from the API.
    const known = fromDirectory(term);
    setResults(known);
    setStatus('searching');
    timer.current = setTimeout(async () => {
      try {
        const reported = await api.searchLakes(term);
        if (requestId !== latest.current) return;
        const merged = new Map(known.map((result) => [result.key, result]));
        for (const item of reported) {
          const name = item.LakeName ?? item.lakeName;
          const latitude = item.Latitude ?? item.latitude;
          const longitude = item.Longitude ?? item.longitude;
          if (!name || latitude === undefined || longitude === undefined) continue;
          const lake = findLake(name, latitude, longitude);
          const count = item.ReportCount ?? item.reportCount ?? 0;
          const last = describeAge(item.LastReportDate ?? item.lastReportDate ?? null).label.toLowerCase();
          const key = lake?.slug ?? `${name}-${latitude}`;
          merged.set(key, {
            key,
            name: lake?.name ?? name,
            detail: `${count} report${count === 1 ? '' : 's'}, latest ${last}`,
            href: lake ? `/lakes/${lake.slug}/` : mapHref(latitude, longitude),
          });
        }
        trackLakeSearch(merged.size);
        setResults([...merged.values()]);
        setStatus('done');
      } catch {
        if (requestId === latest.current) setStatus('offline');
      }
    }, 300);
  };

  const open = query.trim().length >= 2;

  return (
    <search className="ui-search">
      <label htmlFor={id}>Find your lake</label>
      <input
        id={id}
        type="search"
        className="ui-input"
        placeholder="Mille Lacs, Waconia, Gull…"
        autoComplete="off"
        value={query}
        onChange={(event) => search(event.target.value)}
        onKeyDown={(event) => { if (event.key === 'Escape') search(''); }}
      />
      {open && (
        <div className="ui-search-results">
          {results.length > 0 && (
            <ul>
              {results.slice(0, 8).map((result) => (
                <li key={result.key}><Link href={result.href}><strong>{result.name}</strong><span>{result.detail}</span></Link></li>
              ))}
            </ul>
          )}
          <p role="status">
            {status === 'searching' && results.length === 0 && 'Searching…'}
            {status === 'offline' && 'Report search is unavailable, so only listed lakes are shown.'}
            {status === 'done' && results.length === 0 && 'No reports for that name yet.'}
          </p>
          {status === 'done' && results.length === 0 && (
            <ShareReportButton className="ui-link-button" lakeName={query.trim()}>At this lake now? Add the first report</ShareReportButton>
          )}
        </div>
      )}
    </search>
  );
}
