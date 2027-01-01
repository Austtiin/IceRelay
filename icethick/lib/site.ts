import { minnesotaLakes } from './lakes';
import { regionPath, regions } from './regions';

export const siteUrl = new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://www.icerelay.net');

export const publicPagePaths = [
  '/',
  '/mn-ice-thickness/',
  '/mn-ice-reports/',
  ...regions.map(regionPath),
  '/lakes/',
  ...minnesotaLakes.map((lake) => `/lakes/${lake.slug}/`),
  '/ice-thickness-chart/',
  '/how-to-measure-ice-thickness/',
  '/faq/',
  '/near-me/',
  '/map/',
  '/contribute/',
  '/community-ice-reports/',
  '/report-poor-ice-conditions/',
  '/resources/',
  '/safety-guide/',
  '/about/',
  '/contact/',
  '/acceptable-use/',
  '/disclaimer/',
  '/privacy-policy/',
  '/terms/',
  '/cookie-policy/',
];
