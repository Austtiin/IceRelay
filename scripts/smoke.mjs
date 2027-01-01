// Read-only checks against a running site. Nothing is submitted, so this is safe against production.
//   node scripts/smoke.mjs [site-url]
//   node scripts/smoke.mjs --api-only <api-url>
const apiOnly = process.argv[2] === '--api-only';
const target = (process.argv[apiOnly ? 3 : 2] ?? 'https://www.icerelay.net').replace(/\/$/, '');
const site = target;
const api = apiOnly ? target : `${target}/api`;
let failures = 0;

const assert = (condition, message) => {
  if (!condition) throw new Error(message);
};

async function check(name, run) {
  try {
    await run();
    console.log(`PASS  ${name}`);
  } catch (error) {
    failures++;
    console.error(`FAIL  ${name}: ${error.message}${error.cause ? ` (${error.cause.code ?? error.cause.message})` : ''}`);
  }
}

async function status(url, expected, options) {
  const response = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(45_000), ...options });
  assert(response.status === expected, `${url} expected ${expected}, got ${response.status}`);
  return response;
}

await check('API and database respond', async () => {
  // A paused serverless database can need about a minute to resume.
  for (let attempt = 1; attempt < 4; attempt++) {
    const waiting = await fetch(`${api}/health?deep=true`, { signal: AbortSignal.timeout(45_000) })
      .then((response) => response.status === 503, () => true);
    if (!waiting) break;
    await new Promise((resolve) => setTimeout(resolve, 20_000));
  }
  const health = await (await status(`${api}/health?deep=true`, 200)).json();
  assert(health.Status === 'ok' && health.Database === 'ok', JSON.stringify(health));
});

await check('Latest reports', async () => {
  const response = await status(`${api}/reports?limit=1`, 200);
  assert(Array.isArray(await response.json()), 'expected a JSON array');
  assert(response.headers.get('cache-control')?.includes('no-store'), 'reports must not be cached');
  assert(response.headers.get('x-content-type-options') === 'nosniff', 'nosniff is missing');
});

await check('Map bounds', () => status(`${api}/reports/bounds?north=49.4&south=43.5&east=-89.5&west=-97.2`, 200));
await check('Invalid bounds are rejected', () => status(`${api}/reports/bounds?north=x`, 400));
await check('Form posts are rejected', () =>
  status(`${api}/reports`, 415, { method: 'POST', headers: { 'content-type': 'text/plain' }, body: '{}' }));

if (!apiOnly) {
  await check('TRUSTED_PROXY_COUNT matches the proxies in front of the API', async () => {
    const health = await (await status(`${api}/health`, 200)).json();
    assert(
      health.ForwardedEntries === health.TrustedProxyCount,
      `received ${health.ForwardedEntries} forwarded entries but trusts ${health.TrustedProxyCount}; visitors may share one submission limit`
    );
  });

  for (const path of ['/', '/map', '/near-me']) await check(`Page ${path}`, () => status(site + path, 200));
  await check('Unknown pages return 404', () => status(`${site}/no-such-page-smoke-check`, 404));

  await check('Security headers', async () => {
    const { headers } = await status(`${site}/`, 200);
    for (const name of [
      'content-security-policy', 'strict-transport-security', 'x-content-type-options',
      'x-frame-options', 'referrer-policy', 'permissions-policy'
    ]) assert(headers.get(name), `${name} is missing`);
  });

  await check('Every sitemap URL works without a redirect', async () => {
    const robots = await (await status(`${site}/robots.txt`, 200)).text();
    const sitemapUrl = robots.match(/^sitemap:\s*(\S+)/im)?.[1];
    assert(sitemapUrl, 'robots.txt does not name a sitemap');
    const sitemap = await (await status(sitemapUrl, 200)).text();
    const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
    assert(urls.length > 0, 'the sitemap has no URLs');
    for (const url of urls.slice(0, 50)) await status(url, 200);
  });

  await check('The canonical URL works without a redirect', async () => {
    const html = await (await status(`${site}/`, 200)).text();
    const canonical = html.match(/<link[^>]*rel="canonical"[^>]*href="([^"]+)"/)?.[1];
    assert(canonical, 'the home page has no canonical URL');
    await status(canonical, 200);
  });
}

console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
process.exitCode = failures ? 1 : 0;
