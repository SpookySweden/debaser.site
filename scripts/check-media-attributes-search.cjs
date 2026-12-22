/*
 * LENGTH, DATE and LICENCE in the search fan-out, offline (docs/lanes/filters-length-date.md; run by `npm run checks:web`):
 *   npx tsc app/lib/web/search/run.ts app/lib/web/search/providers/internet-archive.ts app/lib/web/search/providers/openverse.ts app/lib/web/search/providers/peertube.ts app/lib/web/live-merge.ts --outDir Temp/out-media-attributes-search --rootDir app --module commonjs --target es2022 --lib es2022,dom --skipLibCheck --esModuleInterop --moduleResolution node
 *
 * - the server drops no row for a filter; the page does, and a row that does not say is kept
 * - by date, a source whose whole page the filter empties (still short of the asked dates) holds nothing back
 * - a source is asked for a filter only where asking cannot lose a row that does not say: dates (Internet Archive,
 *   PeerTube), length (PeerTube), licence (Openverse, which always says)
 * - with no filter, every address is as it was
 */
const { join } = require('node:path');
const { makeAsserts } = require('./web-search-check-kit.cjs');

const OUT = join(__dirname, '..', 'Temp', 'out-media-attributes-search', 'lib', 'web', 'search');
const { searchEverywhere } = require(join(OUT, 'run.js'));
const { emptiedByFilters, matchesAttributes } = require(join(OUT, '..', 'attribute-filters.js'));
const { arrive, emptyLive, heldBack, lanesToAsk } = require(join(OUT, '..', 'live-merge.js'));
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
  // The page's rule over what the server sends (web-filters.ts `matchesFilters`).
  const found = async (attributes) => (await searchEverywhere('rain', null, [provider], { attributes })).items.filter((row) => matchesAttributes(row, attributes));
  const ids = async (attributes) => (await found(attributes ?? {})).map((row) => row.externalId).sort();
  same(await ids(), ['late', 'long', 'short', 'unsaid'], 'no filter: every row');
  same(await ids({ dur: 'short' }), ['late', 'short', 'unsaid'], 'length: the long one goes, the unsaid one stays');
  same(await ids({ dur: 'short', until: '2010' }), ['short', 'unsaid'], 'two together');
  same(await ids({ until: '1990' }), [], 'nothing matches');
  // ...and the screen knows it has been emptied, not finished: it reads on and offers LOAD MORE (never "nothing matches").
  const old = { until: '1990' };
  const emptied = await searchEverywhere('rain', null, [provider], { attributes: old });
  same(emptied.items.length, rows.length, 'the server sends every row, for the dates the merge reads');
  ok(emptiedByFilters(old, (await found(old)).length, emptied.nextCursor === null ? 0 : 1), 'emptied with more to fetch: said so, not finished');
  ok(!emptiedByFilters({}, 0, 1) && !emptiedByFilters(old, 1, 1) && !emptiedByFilters(old, 0, 0), 'not without a filter, not with a row, not at the end');
  ok(!emptiedByFilters({ since: '2010', until: '2001' }, 0, 1), 'nor for dates that can match nothing');

  // By date, one source at a time as the page asks: YouTube's whole page is after UNTIL and it has more.
  const source = (platform, stamp) => ({
    platform, allowedHosts: [], timeoutMs: 500, orders: ['newest', 'oldest'],
    async search() { return { items: ['1', '2'].map((n) => item(`${platform}${n}`, { id: `${platform}:${n}`, platform, externalId: n, publishedAt: stamp })), next: 2 }; },
  });
  for (const [dir, attributes, far, near] of [['desc', { until: '2005' }, '2026', '2004'], ['asc', { since: '2005' }, '1990', '2006']]) {
    let list = emptyLive({ kind: 'date', dir });
    for (const each of [source('youtube', `${far}-03-01T00:00:00.000Z`), source('internet_archive', `${near}-03-01T00:00:00.000Z`)]) {
      const page = await searchEverywhere('rain', null, [each], { attributes, order: dir === 'desc' ? 'newest' : 'oldest' });
      const kept = page.items.filter((row) => matchesAttributes(row, attributes)).map((row) => ({ ...row, alsoOn: [] }));
      list = arrive(list, kept, false, { lane: each.platform, more: page.nextCursor !== null, page: page.items, asked: attributes });
    }
    same([list.shown.map((row) => row.id).sort(), heldBack(list)], [['internet_archive:1', 'internet_archive:2'], 0], `${dir}: a source short of the dates, its page emptied, does not hold the others back`);
    // ... and is still asked by LOAD MORE while another source's rows wait: holding nothing back, it is never the one that holds them.
    let three = emptyLive({ kind: 'date', dir });
    const [first, second] = dir === 'desc' ? ['2003', '2001'] : ['2007', '2009'];
    for (const [platform, year] of [['youtube', far], ['internet_archive', first], ['peertube', second]]) {
      const row = { ...item(`${platform}9`, { id: `${platform}:9`, platform, externalId: '9', publishedAt: `${year}-03-01T00:00:00.000Z` }), alsoOn: [] };
      three = arrive(three, platform === 'youtube' ? [] : [row], false, { lane: platform, more: true, page: [row], asked: attributes });
    }
    same([heldBack(three), lanesToAsk(three).sort()], [1, ['internet_archive', 'youtube']], `${dir}: LOAD MORE asks the source holding rows back and the one short of the dates`);
  }

  // A source that refuses is named and never empties the others.
  const refusing = (status) => ({ ...openverseSearch, search: (words, page, deps) => openverseSearch.search(words, page, { ...deps, fetch: async () => new Response('{}', { status }) }) });
  for (const [status, line] of [[400, 'COULD NOT READ'], [401, 'COULD NOT READ'], [429, 'DAILY LIMIT REACHED']]) {
    const answer = await searchEverywhere('rain', null, [provider, refusing(status)], { attributes: { lic: 'pd' } });
    same([answer.statuses.find((row) => row.platform === 'openverse').problem, answer.items.length], [line, 4], `Openverse answering ${status}: its own line, the others' rows stay`);
  }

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
