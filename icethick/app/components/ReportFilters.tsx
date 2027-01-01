'use client';

import { surfaceOptions, type ReportFilter } from '../../lib/reports';

const ages = [
  { days: 0, label: 'Any age' },
  { days: 1, label: 'Past 24 hours' },
  { days: 3, label: 'Past 3 days' },
  { days: 7, label: 'Past week' },
  { days: 14, label: 'Past 2 weeks' },
];

// No thickness filter on purpose: sorting lakes by "thick enough" would read as a safety rating.
export default function ReportFilters({ filter, onChange }: { filter: ReportFilter; onChange: (filter: ReportFilter) => void }) {
  return (
    <div className="ui-filters" role="group" aria-label="Filter reports">
      <select aria-label="Report age" value={filter.days} onChange={(event) => onChange({ ...filter, days: Number(event.target.value) })}>
        {ages.map(({ days, label }) => <option key={days} value={days}>{label}</option>)}
      </select>
      <select aria-label="Surface" value={filter.surface} onChange={(event) => onChange({ ...filter, surface: event.target.value })}>
        <option value="">Any surface</option>
        {surfaceOptions.map((surface) => <option key={surface}>{surface}</option>)}
      </select>
    </div>
  );
}
