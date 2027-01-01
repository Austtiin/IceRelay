import type { IceReport } from './api';
import { minnesotaLakes, type Lake } from './lakes';
import { isInside } from './regions';

export interface DisplayReport {
  id: string;
  lakeName: string;
  thickness: number;
  createdAt: string | null;
  latitude: number | null;
  longitude: number | null;
  location?: string;
  notes?: string;
  conditions: string[];
  surface: string;
  isMeasured: boolean;
}

const surfaceLabels: Record<string, string> = {
  clear: 'Clear ice',
  snow: 'Snow-covered',
  'snow-covered': 'Snow-covered',
  slush: 'Slush',
  refrozen: 'Refrozen',
};

export function formatSurface(type?: string) {
  return type ? surfaceLabels[type.toLowerCase()] ?? type : 'Surface not given';
}

/** The API has returned both PascalCase and camelCase, so accept either. */
export function toDisplayReport(report: IceReport): DisplayReport {
  const lakeName = report.LakeName ?? report.lakeName ?? 'Unnamed lake';
  const createdAt = report.CreatedAt ?? report.createdAt ?? null;
  const latitude = report.Latitude ?? report.latitude ?? null;
  const longitude = report.Longitude ?? report.longitude ?? null;
  return {
    id: report.Id ?? report.id ?? `${lakeName}-${createdAt}-${latitude}-${longitude}`,
    lakeName,
    thickness: report.Thickness ?? report.thickness,
    createdAt,
    latitude,
    longitude,
    location: report.Location ?? report.location ?? undefined,
    notes: report.Notes ?? report.notes ?? undefined,
    conditions: report.IceQuality ?? report.iceQuality ?? [],
    surface: formatSurface(report.SurfaceType ?? report.surfaceType),
    isMeasured: report.IsMeasured ?? report.isMeasured ?? false,
  };
}

export const newestFirst = (a: DisplayReport, b: DisplayReport) =>
  Date.parse(b.createdAt ?? '') - Date.parse(a.createdAt ?? '') || 0;

export type Freshness = 'recent' | 'aging' | 'old';

/** Age of a report. Freshness describes time only; it never implies that ice is safe. */
export function describeAge(createdAt: string | null, now = Date.now()): { label: string; freshness: Freshness } {
  const time = Date.parse(createdAt ?? '');
  if (Number.isNaN(time)) return { label: 'Date unknown', freshness: 'old' };
  const hours = Math.max(0, now - time) / 3_600_000;
  if (hours < 1) return { label: 'Within the hour', freshness: 'recent' };
  if (hours < 24) {
    const count = Math.floor(hours);
    return { label: `${count} hour${count === 1 ? '' : 's'} ago`, freshness: 'recent' };
  }
  const days = Math.floor(hours / 24);
  return { label: `${days} day${days === 1 ? '' : 's'} ago`, freshness: days < 4 ? 'aging' : 'old' };
}

const normalizeName = (name: string) =>
  name.toLowerCase().replace(/\(.*?\)/g, '').replace(/\blake\b/g, '').replace(/[^a-z]/g, '');

/** Lake name without the qualifier used to tell same-named lakes apart. */
export const plainLakeName = (lake: Lake) => lake.name.replace(/\s*\(.*\)$/, '');

const contains = ({ bounds }: Lake, latitude: number, longitude: number) => isInside(bounds, latitude, longitude);

/** Match by name and position: many Minnesota lakes share a name. */
export function findLake(name: string, latitude: number | null, longitude: number | null) {
  if (latitude === null || longitude === null) return undefined;
  const wanted = normalizeName(name);
  return minnesotaLakes.find((lake) =>
    contains(lake, latitude, longitude) &&
    [lake.name, ...lake.aliases].some((candidate) => normalizeName(candidate) === wanted));
}

/** Smallest listed lake whose bounding box holds the point. A guess to confirm with the user. */
export function guessLakeAt(latitude: number, longitude: number) {
  return minnesotaLakes
    .filter((lake) => contains(lake, latitude, longitude))
    .sort((a, b) => a.acres - b.acres)[0];
}

export function searchLakeDirectory(query: string) {
  const wanted = query.trim().toLowerCase();
  if (wanted.length < 2) return [];
  return minnesotaLakes.filter((lake) =>
    [lake.name, ...lake.aliases, lake.nearestCommunity].some((value) => value.toLowerCase().includes(wanted)));
}

export function mapHref(latitude: number, longitude: number, zoom = 12) {
  return `/map/?lat=${latitude.toFixed(5)}&lng=${longitude.toFixed(5)}&zoom=${zoom}`;
}

/** Opens the map on one report. The map selects it if it is still listed. */
export const reportHref = (report: DisplayReport) =>
  report.latitude === null || report.longitude === null
    ? '/map/'
    : `${mapHref(report.latitude, report.longitude)}&report=${encodeURIComponent(report.id)}`;

const hoursOld = (report: DisplayReport, now: number) => (now - Date.parse(report.createdAt ?? '')) / 3_600_000;

/** False for reports without a readable date. */
export const isWithinDays = (report: DisplayReport, days: number, now = Date.now()) => hoursOld(report, now) <= days * 24;

export interface ReportFilter {
  /** Maximum age in days, or 0 for any age. */
  days: number;
  /** A label from surfaceOptions, or '' for any surface. */
  surface: string;
}

export const noFilter: ReportFilter = { days: 0, surface: '' };
export const surfaceOptions = ['Clear ice', 'Snow-covered', 'Slush', 'Refrozen'];

export const filterReports = (reports: DisplayReport[], { days, surface }: ReportFilter) =>
  reports.filter((report) => (!days || isWithinDays(report, days)) && (!surface || report.surface === surface));

// Only conditions that warn. Praise such as "Great ice" is one person's opinion, so it is never repeated in a summary.
const warnings = ['Thin ice', 'Weak ice', 'Pressure cracks', 'Pressure ridges', 'Be careful', 'ATV broke through', 'Vehicle broke through'];

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;

function tally(values: string[]) {
  const counts = new Map<string, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1]).map(([value, count]) => `${value.toLowerCase()} (${count})`).join(', ');
}

/** Counts what reports say, in plain sentences. It never averages readings or judges the ice. Expects newest first. */
export function summarizeReports(reports: DisplayReport[], now = Date.now()): { headline: string; details: string[] } | null {
  if (reports.length === 0) return null;
  const newest = reports[0];
  const week = reports.filter((report) => isWithinDays(report, 7, now));
  if (week.length === 0) {
    return {
      headline: 'No readings in the past 7 days',
      details: [`The newest is ${newest.thickness}" from ${describeAge(newest.createdAt, now).label.toLowerCase()}. Treat it as history, not as today's ice.`],
    };
  }
  const inches = week.map((report) => report.thickness);
  const [low, high] = [Math.min(...inches), Math.max(...inches)];
  const caution = tally(week.flatMap((report) => report.conditions.filter((condition) => warnings.includes(condition))));
  return {
    headline: `${plural(week.length, 'reading')} in the past 7 days`,
    details: [
      ...(caution ? [`Cautions mentioned: ${caution}.`] : []),
      `Newest: ${newest.thickness}", ${describeAge(newest.createdAt, now).label.toLowerCase()}.`,
      ...(week.length > 1 ? [low === high ? `All read ${low}".` : `Individual readings run from ${low}" to ${high}". They come from different spots and times.`] : []),
      `Surface: ${tally(week.map((report) => report.surface))}.`,
    ],
  };
}
