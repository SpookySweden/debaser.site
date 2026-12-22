/*
 * MEDIA FILTERS groups (piece 3; run by `npm run checks -- --only check-media-f`, and in checks:changed): offline rules in app/lib/web/media-filter-groups.ts.
 *   npx tsc app/lib/web/media-filter-groups.ts --outDir Temp/out-media-filter-groups --rootDir app --module commonjs --target es2022 --lib es2022,dom --skipLibCheck --esModuleInterop --moduleResolution node
 *
 * - four groups in the designed order, each with its own fold word, all distinct
 * - counts: by source and by kind, only of the rows given; a badge is drawn for 1 and up, never for 0 or unknown, 99+ at the top
 * - the source list narrows by a typed word (label or heading), keeps everything for empty text, and an unmatched word leaves nothing
 * - ATTRIBUTES: LENGTH, DATE, LICENCE, in that order, each with its line
 */
const { join } = require('node:path');
const { makeAsserts } = require('./web-search-check-kit.cjs');

const g = require(join(__dirname, '..', 'Temp', 'out-media-filter-groups', 'lib', 'web', 'media-filter-groups.js'));
const { ok, same, done } = makeAsserts('MEDIA filter groups');

same(g.FILTER_GROUPS.map((group) => group.label), ['CONTENT', 'SOURCE', 'ORDER', 'PERSONAL'], 'the four groups, in order');
ok(new Set(g.GROUP_FOLD_IDS).size === 4, 'four distinct fold words');
same(g.shutId('source'), 'media-shut-source', 'the fold word');
same(g.ATTRIBUTE_ROWS.map((a) => a.label), ['LENGTH', 'DATE', 'LICENCE'], 'the three attribute rows');
ok(g.ATTRIBUTE_ROWS.every((a) => a.says.length > 0) && g.LATER_ATTRIBUTES === undefined, 'each says something, and none is LATER');

const counted = g.countRows([
  { platform: 'youtube', kind: 'video' },
  { platform: 'youtube', kind: 'video' },
  { platform: 'vimeo', kind: 'video' },
  { platform: 'soundcloud', kind: 'audio' },
]);
same(counted.platform, { youtube: 2, vimeo: 1, soundcloud: 1 }, 'counts by source');
same(counted.kind, { video: 3, audio: 1 }, 'counts by kind');
same(g.countRows([]), { platform: {}, kind: {} }, 'no rows, no counts');

same(g.badge(undefined), '', 'unknown count: no badge');
same(g.badge(0), '', 'zero: no badge');
same(g.badge(7), ' 7', 'seven');
same(g.badge(100), ' 99+', 'a hundred is 99+');

const groups = [
  { heading: 'FILMS AND VIDEO', options: [{ label: 'YOUTUBE' }, { label: 'VIMEO' }] },
  { heading: 'SOUND', options: [{ label: 'SOUNDCLOUD' }, { label: 'BANDCAMP' }] },
];
same(g.narrowSources(groups, '').map((x) => x.options.length), [2, 2], 'empty text keeps all');
same(g.narrowSources(groups, '  ').map((x) => x.options.length), [2, 2], 'blank text keeps all');
same(g.narrowSources(groups, 'tube'), [{ heading: 'FILMS AND VIDEO', options: [{ label: 'YOUTUBE' }] }], 'a word in a label');
same(g.narrowSources(groups, 'sound').map((x) => `${x.heading}:${x.options.length}`), ['SOUND:2'], 'a word in a heading keeps its whole group');
same(g.narrowSources(groups, 'zzz'), [], 'nothing matches');

/* R1206-13: the site's own files stand at the top only when their read had answered before anything was drawn */
same(g.siteFilesSpot(null, true, 0), null, 'still reading, nothing drawn: not decided');
same(g.siteFilesSpot(null, false, 0), true, 'answered first: at the top');
same(g.siteFilesSpot(null, false, 12), true, 'answered by the time the rows draw: at the top');
same(g.siteFilesSpot(null, true, 12), false, 'rows drawn while still reading: under the list');
same(g.siteFilesSpot(false, false, 12), false, 'once under the list it stays there (nothing moves)');
same(g.siteFilesSpot(true, true, 0), true, 'once at the top it stays there');

done();
