import { minnesotaLakes, type Lake } from './lakes';

type Bounds = Lake['bounds'];

export interface Region {
  slug: string;
  name: string;
  /** How the name reads inside a sentence. */
  inSentence: string;
  /** Short form for tight spaces. */
  shortName: string;
  bounds: Bounds;
}

/** The six states Ice Relay covers. */
export const coverageBounds: Bounds = { west: -104.1, south: 40.3, east: -82.1, north: 49.4 };
export const minnesotaBounds: Bounds = { west: -97.24, south: 43.5, east: -89.49, north: 49.38 };

// Plain rectangles that tile Minnesota, because the API looks reports up by rectangle.
// Where two meet or overlap, the first one listed wins.
export const regions: Region[] = [
  { slug: 'twin-cities', name: 'Twin Cities and southern Minnesota', inSentence: 'the Twin Cities and southern Minnesota', shortName: 'Twin Cities and south', bounds: { west: -94.8, south: 43.5, east: -91.2, north: 45.45 } },
  { slug: 'mille-lacs-brainerd', name: 'Mille Lacs and Brainerd area', inSentence: 'the Mille Lacs and Brainerd area', shortName: 'Mille Lacs and Brainerd', bounds: { west: -94.8, south: 45.45, east: -92.2, north: 46.9 } },
  { slug: 'northern-minnesota', name: 'Northern Minnesota', inSentence: 'northern Minnesota', shortName: 'Northern Minnesota', bounds: { west: -97.24, south: 46.9, east: -93.2, north: 49.38 } },
  { slug: 'northeast-minnesota', name: 'Northeast Minnesota', inSentence: 'northeast Minnesota', shortName: 'Northeast Minnesota', bounds: { west: -93.2, south: 46.6, east: -89.49, north: 49.38 } },
  { slug: 'western-minnesota', name: 'Western Minnesota', inSentence: 'western Minnesota', shortName: 'Western Minnesota', bounds: { west: -97.24, south: 43.5, east: -94.8, north: 46.9 } },
];

export const isInside = (bounds: Bounds, latitude: number, longitude: number) =>
  latitude >= bounds.south && latitude <= bounds.north && longitude >= bounds.west && longitude <= bounds.east;

export const getRegion = (slug: string) => regions.find((region) => region.slug === slug);

export const regionAt = (latitude: number, longitude: number) =>
  regions.find((region) => isInside(region.bounds, latitude, longitude));

export const lakesIn = (region: Region) =>
  minnesotaLakes.filter((lake) => regionAt(lake.latitude, lake.longitude) === region);

export const regionPath = (region: Region) => `/mn-ice-reports/${region.slug}/`;

export const regionMapHref = ({ bounds }: Region) =>
  `/map/?lat=${((bounds.north + bounds.south) / 2).toFixed(2)}&lng=${((bounds.east + bounds.west) / 2).toFixed(2)}&zoom=7`;
