'use client';

import { useState } from 'react';
import Link from 'next/link';
import { api } from '../../lib/api';
import { mapHref, toDisplayReport, type DisplayReport } from '../../lib/reports';
import { trackLocationUsage } from '../lib/analytics';
import ReportCard from './ReportCard';
import { ShareReportButton } from './ReportFlow';

const radiusKm = 80; // about 50 miles

type State =
  | { status: 'idle' | 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; reports: DisplayReport[]; latitude: number; longitude: number };

export default function NearbyReports() {
  const [state, setState] = useState<State>({ status: 'idle' });

  const findNearby = () => {
    if (!navigator.geolocation) {
      setState({ status: 'error', message: 'This browser cannot share a location. Search by lake name instead.' });
      return;
    }
    setState({ status: 'loading' });
    navigator.geolocation.getCurrentPosition(async ({ coords: { latitude, longitude } }) => {
      trackLocationUsage();
      try {
        const reports = (await api.getNearbyReports({ latitude, longitude, radiusKm })).map(toDisplayReport);
        setState({ status: 'ready', reports, latitude, longitude });
      } catch {
        setState({ status: 'error', message: 'Reports are not loading right now. Please try again in a moment.' });
      }
    }, (error) => {
      setState({
        status: 'error',
        message: error.code === error.PERMISSION_DENIED
          ? 'Location is blocked for this site. Allow it in your browser settings, or search by lake name.'
          : 'We could not get your location. Try again, or search by lake name.',
      });
    }, { timeout: 15000, maximumAge: 300000 });
  };

  return (
    <section aria-labelledby="nearby-heading">
      <h2 id="nearby-heading">Within about 50 miles</h2>
      {state.status === 'ready' ? (
        <>
          {state.reports.length > 0 ? (
            <div className="ui-report-grid">
              {state.reports.slice(0, 12).map((report) => <ReportCard key={report.id} report={report} />)}
            </div>
          ) : (
            <div className="ui-empty" role="status">
              <h3>No reports within about 50 miles</h3>
              <p>That says nothing about the ice. At the lake with a measurement? Yours would be the first around here.</p>
              <ShareReportButton>Add the first report</ShareReportButton>
            </div>
          )}
          <p><Link href={mapHref(state.latitude, state.longitude, 8)}>See this area on the map</Link></p>
        </>
      ) : (
        <div className="ui-callout">
          <p>Your location is sent once to look up nearby reports. It is not published.</p>
          <button type="button" className="ui-button" onClick={findNearby} disabled={state.status === 'loading'}>
            {state.status === 'loading' ? 'Finding reports…' : 'Use my location'}
          </button>
          {state.status === 'error' && <p className="rf-error" role="alert">{state.message}</p>}
        </div>
      )}
    </section>
  );
}
