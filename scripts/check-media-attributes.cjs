/*
 * MEDIA's LENGTH, DATE and LICENCE filters, offline (docs/lanes/filters-length-date.md; run by `npm run checks:web`):
 *   npx tsc app/lib/web/attribute-filters.ts app/lib/web/web-filters.ts app/lib/web/search-panel.ts app/lib/web/media-filter-groups.ts --outDir Temp/out-media-attributes --rootDir app --module commonjs --target es2022 --lib es2022,dom --skipLibCheck --esModuleInterop --moduleResolution node
 *
 * - `dur:` `since:` `until:` `lic:` are read out of the box, unknown values dropped, and written back
 * - each is a removable chip, a part of the READ AS line, and in the address; an old address has none
 * - one rule keeps a row: a row that says and does not match goes, a row that does not say stays and is named UNKNOWN
 * - a year-only date covers its whole year
 * - a since after the until, or after today, can match nothing and says so
 * - a count is only of rows that say
 */
const { join } = require('node:path');
const { makeAsserts } = require('./web-search-check-kit.cjs');

const OUT = join(__dirname, '..', 'Temp', 'out-media-attributes', 'lib', 'web');
const a = require(join(OUT, 'attribute-filters.js'));
const f = require(join(OUT, 'web-filters.js'));
const panel = require(join(OUT, 'search-panel.js'));
const { ok, same, done } = makeAsserts('MEDIA length, date and licence filters');

/* ---------------------------------------------------------------- the box */
same(f.parseWebSearch('rain dur:short since:2001 until:2010-06 lic:pd'), { text: 'rain', source: 'all', type: 'all', dur: 'short', since: '2001', until: '2010-06', lic: 'pd' }, 'the four are read out of the words');
same(f.parseWebSearch('rain DUR:Long lic:CC'), { text: 'rain', source: 'all', type: 'all', dur: 'long', lic: 'cc' }, 'any case');
same(f.parseWebSearch('rain dur:huge since:yesterday until:2001-02-30 lic:mine'), { text: 'rain', source: 'all', type: 'all' }, 'unknown values and dates that do not exist are dropped');
same(f.parseWebSearch('x dur:short dur:any since:2000 since:any lic:pd lic:all'), { text: 'x', source: 'all', type: 'all' }, 'any / all clears one');
same(f.formatWebSearch(f.parseWebSearch('lic:open until:2010 since:2001 dur:medium rain')), 'rain dur:medium since:2001 until:2010 lic:open', 'written back');
same(f.withFilter('rain', 'dur', 'long'), 'rain dur:long', 'a LENGTH key writes dur:');
same(f.withFilter('rain dur:long lic:pd', 'dur', 'any'), 'rain lic:pd', 'ANY takes it out, the other stays');
same(f.withFilter('rain', 'since', '1999'), 'rain since:1999', 'SINCE writes since:');
same(f.withoutFilters('rain dur:long since:2001 lic:pd'), 'rain', 'RESET takes them out');
same(f.withAuthor('rain dur:long lic:pd', 'Ann'), 'from:Ann dur:long lic:pd', 'a creator keeps them');
ok(f.hasFilters(f.parseWebSearch('lic:pd')) && f.hasFilters(f.parseWebSearch('until:2001')), 'each counts as a filter');
ok(f.activeFilter('rain dur:sh', 11)?.key === 'dur', 'suggestions know dur:');
same(f.suggestFilterValues('lic', '').map((option) => option.word), ['pd', 'cc', 'open'], 'lic: suggestions');

/* ---------------------------------------------------------------- the address */
const address = f.searchAddress(f.parseWebSearch('rain dur:short since:2001 until:2010 lic:cc'));
same(address, '/media?q=rain&dur=short&since=2001&until=2010&lic=cc', 'all four are in the address');
same(f.boxFromAddress(new URL(address, 'https://x.test').searchParams), 'rain dur:short since:2001 until:2010 lic:cc', 'and read back');
same(f.boxFromAddress(new URLSearchParams('q=rain&in=youtube')), 'rain in:youtube', 'an old link has none');
same(f.boxFromAddress(new URLSearchParams('q=rain&dur=nope&since=13&lic=zz')), 'rain', 'junk in an address is dropped');

/* ---------------------------------------------------------------- chips and READ AS */
const box = 'rain dur:short since:2001 until:2010 lic:pd';
same(panel.chipsOf(box).map((chip) => chip.label), ['LENGTH SHORT', 'SINCE 2001', 'UNTIL 2010', 'LICENCE PUBLIC DOMAIN'], 'one chip each');
same(panel.chipsOf(box)[1].removed, 'rain dur:short until:2010 lic:pd', 'a chip takes only its own filter out');
same(panel.clearedChips(box), 'rain', 'CLEAR ALL');
same(panel.readAsLine(box), 'WORDS "RAIN" · ALL SOURCES · ALL KINDS · SHORT (UNDER 4 MIN) · SINCE 2001 · UNTIL 2010 · PUBLIC DOMAIN · BEST MATCH', 'READ AS');
ok(panel.readAsLine('since:2010 until:2001').includes('NOTHING CAN MATCH: SINCE IS AFTER UNTIL'), 'READ AS says a contradiction');

/* ---------------------------------------------------------------- the one rule */
const row = (extra = {}) => ({ platform: 'peertube', kind: 'video', publishedAt: '2005-03-04T10:00:00.000Z', fetchedAt: '2026-12-01T00:00:00.000Z', ...extra });
const keeps = (item, words) => a.matchesAttributes(item, f.parseWebSearch(words));
const unknown = (item, words) => a.unknownFacts(item, f.parseWebSearch(words));
for (const [seconds, dur] of [[1, 'short'], [239, 'short'], [240, 'medium'], [1200, 'medium'], [1201, 'long']]) {
  same(['short', 'medium', 'long'].filter((word) => keeps(row({ durationSeconds: seconds }), `dur:${word}`)), [dur], `${seconds} s is ${dur}`);
}
for (const [item, what] of [[row(), 'no length'], [row({ durationSeconds: 0 }), 'a length of zero'], [row({ durationSeconds: 90, live: true }), 'a live stream']]) {
  ok(keeps(item, 'dur:long'), `${what}: kept`);
  same(unknown(item, 'dur:long'), ['LENGTH'], `${what}: named UNKNOWN`);
}
same(unknown(row({ durationSeconds: 90 }), 'dur:short'), [], 'a row that says is not marked');
same(unknown(row(), 'rain'), [], 'no filter, no mark');
ok(keeps(row(), 'since:2005') && keeps(row(), 'until:2005') && keeps(row(), 'since:2005-03-04 until:2005-03-04'), 'the ends are included');
ok(!keeps(row(), 'since:2005-03-05') && !keeps(row(), 'until:2005-03-03') && !keeps(row(), 'since:2006') && !keeps(row(), 'until:2004'), 'outside the range goes');
const year = row({ platform: 'books', publishedAt: '1965-01-01T00:00:00.000Z' });
ok(keeps(year, 'since:1965-06-01') && keeps(year, 'until:1965-01-01') && !keeps(year, 'since:1966') && !keeps(year, 'until:1964'), 'a year-only date covers its whole year');
ok(!keeps(row({ publishedAt: '1965-01-01T00:00:00.000Z' }), 'since:1965-06-01'), 'a real first of January is that day');
const dateless = row({ platform: 'kino', publishedAt: '2026-12-01T00:00:00.000Z' });
ok(keeps(dateless, 'until:1990'), 'a row dated only when it was read: kept');
same(unknown(dateless, 'until:1990'), ['DATE'], 'and named UNKNOWN');
const CC = 'https://creativecommons.org/';
const licensed = (path) => row({ licenseUrl: CC + path });
for (const [path, classes] of [
  ['publicdomain/zero/1.0/', ['pd', 'cc', 'open']],
  ['publicdomain/mark/1.0/', ['pd', 'open']],
  ['licenses/publicdomain/', ['pd', 'open']],
  ['licenses/by/4.0/', ['cc', 'open']],
  ['licenses/by-sa/3.0/de/', ['cc', 'open']],
  ['licenses/by-nc/2.0/', ['cc']],
  ['licenses/by-nc-nd/4.0/', ['cc']],
  ['licenses/by-nd/4.0/', ['cc']],
]) {
  same(['pd', 'cc', 'open'].filter((word) => keeps(licensed(path), `lic:${word}`)), classes, path);
}
for (const item of [row(), licensed('about/'), row({ licenseUrl: 'https://example.org/licenses/by/4.0/' }), row({ licenseUrl: 'not a url' })]) {
  ok(keeps(item, 'lic:pd'), `${item.licenseUrl ?? 'no licence'}: kept`);
  same(unknown(item, 'lic:pd'), ['LICENCE'], `${item.licenseUrl ?? 'no licence'}: named UNKNOWN`);
}
ok(!keeps(licensed('licenses/by/4.0/', ), 'lic:pd dur:short') && !keeps(row({ durationSeconds: 9999 }), 'dur:short lic:pd'), 'two filters together: either can put a row out');
same(unknown(row(), 'dur:short lic:pd'), ['LENGTH', 'LICENCE'], 'two unknowns, both named');

/* matchesFilters, the rule the page holds every row to */
ok(!f.matchesFilters(row({ durationSeconds: 9999 }), f.parseWebSearch('dur:short'), false), 'the page rule holds the length');
ok(!f.matchesFilters(row(), f.parseWebSearch('since:2020'), true), 'and the date, on stream rows too');

/* ---------------------------------------------------------------- nothing can match */
const now = new Date('2026-12-22T12:00:00.000Z');
same(a.impossibleWords(f.parseWebSearch('since:2010 until:2001'), now), 'NOTHING CAN MATCH: SINCE IS AFTER UNTIL.', 'contradicting dates');
same(a.impossibleWords(f.parseWebSearch('since:2027'), now), 'NOTHING CAN MATCH: SINCE IS LATER THAN TODAY.', 'a since in the future');
same(a.impossibleWords(f.parseWebSearch('since:2026 until:2030'), now), null, 'this year is not');
same(f.sourcesToAsk(f.parseWebSearch('rain since:2099')), { stream: false, live: [] }, 'and no source is asked');

/* ---------------------------------------------------------------- counts */
same(
  a.countAttributes([row({ durationSeconds: 10 }), row({ durationSeconds: 5000, licenseUrl: CC + 'publicdomain/zero/1.0/' }), row()]),
  { dur: { short: 1, long: 1 }, lic: { pd: 1, cc: 1, open: 1 } },
  'only rows that say are counted',
);
done();
