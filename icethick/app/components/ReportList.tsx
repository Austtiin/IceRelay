'use client';

import { useState, type ReactNode } from 'react';
import { filterReports, noFilter, type DisplayReport } from '../../lib/reports';
import { coverageBounds } from '../../lib/regions';
import { REPORT_CAP, useReports } from '../../lib/use-reports';
import type { Lake } from '../../lib/lakes';
import ReportCard from './ReportCard';
import ReportFilters from './ReportFilters';
import { ShareReportButton } from './ReportFlow';

interface ReportListProps {
  /** The area to show. Defaults to everywhere Ice Relay covers. */
  bounds?: Lake['bounds'];
  limit?: number;
  lakeName?: string;
  emptyTitle?: string;
  /** Adds age and surface filters, and a button for the rest of the list. */
  browsable?: boolean;
  /** Drawn above the reports once there are some. */
  intro?: (reports: DisplayReport[]) => ReactNode;
}

export default function ReportList({ bounds = coverageBounds, limit = 6, lakeName, emptyTitle = 'No reports yet', browsable, intro }: ReportListProps) {
  const state = useReports(bounds);
  const [filter, setFilter] = useState(noFilter);
  const [shown, setShown] = useState(limit);

  if (state.status === 'loading') {
    return (
      <div className="ui-report-grid" role="status" aria-label="Loading ice reports">
        {[0, 1, 2].map((index) => <div key={index} className="ui-skeleton" />)}
        {/* The API can take about 30 seconds to wake after a quiet spell. */}
        <p className="ui-slow">Still loading. The first visit after a quiet spell can take up to half a minute.</p>
      </div>
    );
  }

  if (state.status === 'error') {
    return (
      <div className="ui-empty" role="status">
        <h3>Reports are not loading right now</h3>
        <p>This is a problem on our side or with your connection. It says nothing about the ice.</p>
        <button type="button" className="ui-button ui-button-quiet" onClick={state.retry}>Try again</button>
      </div>
    );
  }

  if (state.reports.length === 0) {
    return (
      <div className="ui-empty">
        <h3>{emptyTitle}</h3>
        <p>No report does not mean the ice is safe or unsafe. Already at the lake with a measurement? Yours would be the first.</p>
        <ShareReportButton lakeName={lakeName}>Add the first report</ShareReportButton>
      </div>
    );
  }

  const matching = filterReports(state.reports, filter);
  const visible = matching.slice(0, shown);
  const canFilter = browsable && state.reports.length > 3;

  return (
    <>
      {intro?.(state.reports)}
      {canFilter && (
        <div className="ui-list-tools">
          <ReportFilters filter={filter} onChange={(next) => { setFilter(next); setShown(limit); }} />
          <p role="status">Showing {visible.length} of {matching.length} reports</p>
        </div>
      )}
      {matching.length > 0 ? (
        <div className="ui-report-grid">
          {visible.map((report) => <ReportCard key={report.id} report={report} />)}
        </div>
      ) : (
        <div className="ui-empty">
          <h3>No reports match these filters</h3>
          <p>There are {state.reports.length} reports here if you look wider.</p>
          <button type="button" className="ui-button ui-button-quiet" onClick={() => setFilter(noFilter)}>Clear filters</button>
        </div>
      )}
      {browsable && matching.length > shown && (
        <button type="button" className="ui-button ui-button-quiet ui-show-more" onClick={() => setShown(shown + limit)}>Show more reports</button>
      )}
      {browsable && state.reports.length >= REPORT_CAP && <p className="ui-note">This list holds the newest {REPORT_CAP} reports. Older ones are left out.</p>}
    </>
  );
}
