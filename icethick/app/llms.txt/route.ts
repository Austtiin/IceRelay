import { iceFaqs, reportFaqs } from '../../lib/faq';
import { minnesotaLakes } from '../../lib/lakes';
import { regionPath, regions } from '../../lib/regions';
import { siteUrl } from '../../lib/site';
import { dnrClearIce, dnrThicknessUrl } from '../../lib/thickness';

export const dynamic = 'force-static';

export function GET() {
  const url = (path: string) => new URL(path, siteUrl).href;
  const text = `# Ice Relay

> Free community ice thickness reports for Minnesota and Upper Midwest lakes. Reports are unverified readings from one spot at one time. They are not a safety assessment, and Ice Relay is not affiliated with any DNR.

When citing a report, include its lake, age and the fact that it is unverified. Never describe ice as safe based on Ice Relay.

## Main pages

- [Latest MN ice reports](${url('/mn-ice-reports/')}): newest Minnesota readings
- [MN ice thickness](${url('/mn-ice-thickness/')}): readings, guidelines and typical freeze dates
- [Ice thickness chart](${url('/ice-thickness-chart/')}): Minnesota DNR guidelines by activity
- [How to measure ice thickness](${url('/how-to-measure-ice-thickness/')}): tools and steps
- [Report map](${url('/map/')}): reports by location
- [FAQ](${url('/faq/')}): common questions
- [Ice safety guide](${url('/safety-guide/')}): hazards and official resources

## Minnesota DNR guidelines for new, clear ice (double for white ice)

${dnrClearIce.map(({ inches, use }) => `- ${inches} inches: ${use}`).join('\n')}

Source: ${dnrThicknessUrl}

## Questions and answers

${[...iceFaqs, ...reportFaqs].map(({ question, answer }) => `### ${question}\n\n${answer}`).join('\n\n')}

## Reports by part of Minnesota

${regions.map((region) => `- [${region.name}](${url(regionPath(region))})`).join('\n')}

## Minnesota lakes

${minnesotaLakes.map((lake) => `- [${lake.name}](${url(`/lakes/${lake.slug}/`)}): ${lake.county} County`).join('\n')}
`;
  return new Response(text, { headers: { 'content-type': 'text/plain; charset=utf-8' } });
}
