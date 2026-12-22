/*
 * LENGTH, DATE and LICENCE in the search fan-out, offline (docs/lanes/filters-length-date.md; run by `npm run checks:web`):
 *   npx tsc app/lib/web/search/run.ts app/lib/web/search/providers/internet-archive.ts app/lib/web/search/providers/openverse.ts app/lib/web/search/providers/peertube.ts --outDir Temp/out-media-attributes-search --rootDir app --module commonjs --target es2022 --lib es2022,dom --skipLibCheck --esModuleInterop --moduleResolution node
 *
 * - the merged list is held to the filter whatever a source did with it; a row that does not say is kept
 * - a source is asked for a filter only where asking cannot lose a row that does not say: dates (Internet Archive,
 *   PeerTube), length (PeerTube), licence (Openverse, which always says)
 * - with no filter, every address is as it was
 */
const { join } = require('node:path');
const { makeAsserts } = require('./web-search-check-kit.cjs');

const OUT = join(__dirname, '..', 'Temp', 'out-media-attributes-search', 'lib', 'web', 'search');
const { searchEverywhere } = require(join(OUT, 'run.js'));
const { internetArchiveSearch } = require(join(OUT, 'providers', 'internet-archive.js'));
const { openverseSearch } = require(join(OUT, 'providers', 'openverse.js'));
const { peertubeSearch } = require(join(OUT, 'providers', 'peertube.js'));
const { ok, same, done } = makeAsserts('MEDIA filters in the search');

const item = (id, extra = {}) => ({
  id: `youtube:${id}`, platform: 'youtube', externalId: id, kind: 'video', url: 'https://example.org/', canonicalUrl: 'https://example.org/',
  title: id, publishedAt: '2005-01-01T12:00:00.000Z', fetchedAt: '2026-12-01T00:00:00.000Z', ...extra,
});
const rows = [item('short', { durationSeconds: 60 }), item('long', { durationSeconds: 3600 }), item('unsaid'), item('late', { durationSeconds: 60, publishedAt: '2020-01-01T12:00:00.000Z' })];
const provider = { platform: 'youtube', allowedHosts: [], timeoutMs: 500, async search() { return { items: rows, next: 2 }; } };

/** The address a provider asks for, without any network. */
async function asked(search, attributes) {
  let address = '';
  const fetch = async (url) => {
    address = String(url);
    return new Response('{}', { status: 500 });
  };
  await search.search('rain', null, { fetch, peertubeHosts: new Set(), ...(attributes ? { attributes } : {}) }).catch(() => undefined);
  ok(address !== '', `${search.platform} asked`);
  return new URL(address).searchParams;
}

(async () => {
  const ids = async (attributes) => (await searchEverywhere('rain', null, [provider], attributes ? { attributes } : {})).items.map((row) => row.externalId).sort();
  same(await ids(), ['late', 'long', 'short', 'unsaid'], 'no filter: every row');
  same(await ids({ dur: 'short' }), ['late', 'short', 'unsaid'], 'length: the long one goes, the unsaid one stays');
  same(await ids({ dur: 'short', until: '2010' }), ['short', 'unsaid'], 'two together');
  same(await ids({ until: '1990' }), [], 'nothing matches');
  ok((await searchEverywhere('rain', null, [provider], { attributes: { until: '1990' } })).nextCursor !== null, 'and LOAD MORE can still ask on');

  const all = { dur: 'medium', since: '2001', until: '2010-02', lic: 'open' };
  const ia = (await asked(internetArchiveSearch, all)).get('q');
  ok(ia.includes('publicdate:[2001-01-01 TO 2010-02-28T23:59:59Z]'), `the Archive is asked for the dates: ${ia}`);
  ok(!ia.includes('licenseurl'), 'not for a licence: most of its rows do not say, and they are kept');
  ok((await asked(internetArchiveSearch, { until: '2010' })).get('q').includes('publicdate:[1000-01-01 TO 2010-12-31T23:59:59Z]'), 'an open start');
  ok((await asked(internetArchiveSearch, { since: '2001' })).get('q').includes('publicdate:[2001-01-01 TO 9999-12-31T23:59:59Z]'), 'an open end');
  ok(!(await asked(internetArchiveSearch)).get('q').includes('publicdate'), 'no filter, no date');

  const pt = await asked(peertubeSearch, all);
  same([pt.get('startDate'), pt.get('endDate'), pt.get('durationMin'), pt.get('durationMax')], ['2001-01-01T00:00:00.000Z', '2010-02-28T23:59:59.999Z', '240', '1200'], 'PeerTube: dates and length');
  ok(!pt.has('licenceOneOf'), 'not a licence: a video may name none');
  same([(await asked(peertubeSearch, { dur: 'short' })).get('durationMax'), (await asked(peertubeSearch, { dur: 'long' })).get('durationMin')], ['239', '1201'], 'the ends of short and long');
  const plain = await asked(peertubeSearch);
  ok(!plain.has('startDate') && !plain.has('durationMin') && !plain.has('durationMax'), 'no filter, none of them');

  same((await asked(openverseSearch, { lic: 'pd' })).get('license'), 'cc0,pdm', 'Openverse: public domain');
  same((await asked(openverseSearch, { lic: 'open' })).get('license'), 'cc0,pdm,by,by-sa', 'Openverse: open');
  same((await asked(openverseSearch, { lic: 'cc' })).get('license'), 'cc0,by,by-sa,by-nc,by-nd,by-nc-sa,by-nc-nd', 'Openverse: Creative Commons');
  ok(!(await asked(openverseSearch, { since: '2001' })).has('license'), 'no licence asked, none sent');
  done();
})();
