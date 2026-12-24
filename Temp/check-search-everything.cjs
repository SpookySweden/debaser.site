/*
 * SPEC-search-everything.md: what a SEARCH row may say (row-details.ts), the SITES section and who it opens in BROWSER, and
 * the tabs with their counts (sections.ts).
 *   npx tsc app/components/SearchWindow.tsx app/lib/search/row-details.ts app/components/search/SearchRow.tsx --rootDir app --outDir Temp/out-search-everything --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop
 *   node Temp/check-search-everything.cjs
 *   node Temp/check-search-everything.cjs --prove   breaks the code one way at a time: each must go red
 *
 * The window drawn from stubbed stores. In a browser: scripts/drive-search-everything.cjs.
 */
const assert = require('node:assert/strict');
const { cpSync, readFileSync, rmSync, writeFileSync } = require('node:fs');
const { spawnSync } = require('node:child_process');
const path = require('node:path');

const at = process.argv.indexOf('--out');
const OUT = at === -1 ? path.join(__dirname, 'out-search-everything') : process.argv[at + 1];
const DETAILS = 'lib/search/row-details.js';
const WINDOW = 'components/SearchWindow.js';
const SECTIONS = 'lib/search/sections.js';

/** Each: the file, what is taken out, what stands there instead. */
const MUTANTS = {
  invented: [DETAILS, 'item.publishedAt !== item.fetchedAt', 'true'],
  openverse: [DETAILS, "|| item.platform === 'openverse'", ''],
  books: [DETAILS, "case 'books':", "case 'never':"],
  short: [DETAILS, 'days / 365)', 'days / 365.25)'],
  added: [DETAILS, '`ADDED ${details.added}`', 'details.added'],
  sheet: [DETAILS, "item.source === 'sheet' ? undefined :", ''],
  empty: [DETAILS, "part !== undefined && part !== ''", 'true'],
  address: [WINDOW, '|| (0, link_shape_1.holdsAddress)(asked)', ''],
  browser: [WINDOW, 'return onBar && (owner || extension);', 'return true;'],
  owner: [WINDOW, 'return onBar && (owner || extension);', 'return false;'],
  retry: [WINDOW, '(0, site_results_1.canRetry)(problem)', 'true'],
  plus: [SECTIONS, "more || asking ? '+' : ''", "''"],
  greyed: ['components/search/SearchTabs.js', '(0, sections_1.isEmpty)(count)', 'false'],
  held: [SECTIONS, "held > 0 ?", "held < 0 ?"],
  tabstop: ['components/search/SearchRow.js', 'pick.tabbable ? 0 : -1', '0'],
  queue: ['lib/search/row-actions.js', 'return picture === null ? null :', 'return null; picture === null ? null :'],
  pictures: ['lib/search/pictures-setting.js', '() => false', '() => true'],
  turns: ['lib/search/sort.js', '[...turns, ...unknown]', '[...unknown, ...turns]'],
  newest: ['lib/search/sort.js', 'b.ranks?.at ?? -Infinity', 'a.ranks?.at ?? -Infinity'],
};

if (process.argv.includes('--prove')) {
  let bad = 0;
  for (const [name, [file, from, to]] of Object.entries(MUTANTS)) {
    const out = `${OUT}-${name}`;
    rmSync(out, { recursive: true, force: true });
    cpSync(OUT, out, { recursive: true });
    const text = readFileSync(path.join(out, file), 'utf8');
    if (text.split(from).length !== 2) {
      bad += 1;
      console.log(`FAIL ${name}: "${from}" stands ${text.split(from).length - 1} times`);
    } else {
      writeFileSync(path.join(out, file), text.replace(from, () => to));
      const run = spawnSync(process.execPath, [__filename, '--out', out], { encoding: 'utf8' });
      if (run.status !== 0 && /AssertionError/.test(run.stderr)) console.log(`red  ${name}`);
      else {
        bad += 1;
        console.log(`FAIL ${name}: ${run.status === 0 ? 'stayed green' : `crashed: ${run.stderr.slice(0, 200)}`}`);
      }
    }
    rmSync(out, { recursive: true, force: true });
  }
  console.log(bad === 0 ? `ok: all ${Object.keys(MUTANTS).length} breakages go red` : `${bad} NOT PROVED`);
  process.exit(bad === 0 ? 0 : 1);
}

const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const el = React.createElement;

function stub(file, exports) {
  const resolved = require.resolve(path.join(OUT, file));
  require.cache[resolved] = { id: resolved, filename: resolved, loaded: true, exports: { __esModule: true, ...exports } };
}

/** What the stubbed stores hold, changed between renders. */
const now = { modules: { on: {}, colours: {} }, moderator: false, sites: null, asked: [], threads: [] };

stub('components/AuthProvider.js', { useAuth: () => ({ status: 'signed-in', user: { id: 'me', displayName: 'ME' } }) });
stub('components/DockWindow.js', { default: ({ children }) => el('section', null, children) });
stub('components/CommsProvider.js', { useComms: () => ({ accounts: [] }) });
stub('components/ForumProvider.js', { useForum: () => ({ threads: now.threads }) });
stub('components/ModerationProvider.js', { useModeration: () => ({ role: { moderator: now.moderator, owner: now.moderator } }) });
stub('components/SeeKey.js', { SeeLine: () => null });
stub('components/media-card/use-sites.js', {
  useSites: (words) => {
    now.asked.push(words);
    return { answer: words === null ? null : now.sites, slow: false, retry: () => undefined };
  },
});
stub('lib/ui/modules-slot.js', { modulesState: () => now.modules, serverModules: () => now.modules, subscribeToModules: () => () => undefined });
stub('lib/watch/canvas-repository.js', { getCanvasRepository: () => ({ listPieces: async () => [] }) });
stub('lib/recommendations/store.js', { useRecommendationList: () => ({ value: [], error: null, loading: false }) });
stub('lib/books/repository.js', { getBooksRepository: () => ({ places: async () => [] }) });
stub('lib/docs/repository.js', { getDocsRepository: () => ({ listDocs: async () => [] }) });
stub('lib/media/catalogue.js', {
  useCatalogue: () => ({
    items: [
      { id: 'f1', kind: 'audio', title: 'Zebra theme', source: 'upload', createdAt: '2026-01-02T10:00:00.000Z', length: '5:12' },
      { id: 'f2', kind: 'image', title: 'Zebra sheet', source: 'sheet', createdAt: '2026-09-21T00:00:00.000Z', length: '' },
    ],
  }),
});
stub('lib/web/everywhere-client.js', { searchEverywhere: async () => ({ items: [], problems: [], nextCursor: null, link: null }) });
const navigation = require.resolve('next/navigation');
require.cache[navigation] = { id: navigation, filename: navigation, loaded: true, exports: { useSearchParams: () => new URLSearchParams(''), usePathname: () => '/forum', useRouter: () => ({ replace: () => undefined }) } };

const { itemDetails, fileDetails, detailsLine } = require(path.join(OUT, DETAILS));
const { SearchBody } = require(path.join(OUT, WINDOW));
const { default: SearchRow } = require(path.join(OUT, 'components/search/SearchRow.js'));

/* What a row may say ------------------------------------------------------------------------------------ */
const NOW = Date.parse('2026-12-23T12:00:00.000Z');
const READ = '2026-12-23T11:00:00.000Z';
const ago = (days) => new Date(Date.parse(READ) - days * 86_400_000).toISOString();
const item = (extra) => ({ id: 'x', platform: 'peertube', externalId: 'x', kind: 'video', url: 'https://a.test/x', canonicalUrl: 'https://a.test/x', title: 'T', publishedAt: '2024-03-01T09:00:00.000Z', fetchedAt: READ, ...extra });
const line = (extra) => detailsLine(itemDetails(item(extra), NOW));

assert.equal(line({ durationSeconds: 602 }), '2024-03-01 · 10:02', 'the day it was published and its length');
assert.equal(line({ publishedAt: READ, durationSeconds: 602 }), '10:02', 'a date nobody gave is left out');
assert.equal(line({ publishedAt: READ }), '', 'nothing known: nothing said');
assert.equal(line({ platform: 'vimeo', publishedAt: READ }), '', 'the same for any source');
assert.equal(line({ platform: 'youtube', publishedAt: ago(3 * 365), durationSeconds: 602 }), '3 yr ago · 10:02', "YouTube's 3 years stays 3");
assert.equal(line({ platform: 'youtube', publishedAt: ago(6 * 30) }), '6 mo ago', 'and its months');
assert.equal(line({ platform: 'youtube', publishedAt: ago(2) }), '2 d ago', 'and its days');
assert.equal(line({ platform: 'openverse', kind: 'audio', durationSeconds: 75 }), '01:15', "Openverse's listing date is not the thing's");
assert.equal(line({ platform: 'books', publishedAt: '1965-01-01T00:00:00.000Z' }), '1965', 'a book says its year');
assert.equal(line({ platform: 'audiobooks', publishedAt: '1897-01-01T00:00:00.000Z', durationSeconds: 3700 }), '1897 · 1:01:40', 'an audiobook its year and length');
assert.equal(line({ platform: 'internet_archive', publishedAt: '2010-05-04T17:30:00.000Z' }), 'ADDED 2010-05-04', 'the Archive says when it was added');
assert.equal(line({ platform: 'internet_archive', publishedAt: '1924-01-01T00:00:00.000Z' }), '1924', 'a book scan listed by its year');
const film = { type: 'movie', tmdbId: 603, copies: [], details: { title: 'F', genres: [], date: '1999-03-31', runtimeMinutes: 136 } };
assert.equal(line({ platform: 'kino', media: film, durationSeconds: 136 * 60 }), '1999 · 2:16:00', 'a film says its release year, as RARBG does');
assert.equal(line({ platform: 'kino', media: { ...film, details: { title: 'F', genres: [] } }, publishedAt: READ }), '', 'no release date: no year made up');
const show = { type: 'tv', tmdbId: 1396, copies: [], details: { title: 'S', genres: [], date: '2008-01-20', seasons: [{ season: 0, episodes: 9 }, { season: 1, episodes: 7 }, { season: 2, episodes: 13 }] } };
assert.equal(line({ platform: 'kino', media: show, durationSeconds: 45 * 60 }), '2008 · 2 SEASONS · 20 EPISODES', 'a show its seasons and episodes');
assert.equal(line({ platform: 'twitch', live: true, publishedAt: ago(0) }), '● LIVE', 'a live says it is live');
assert.equal(detailsLine(fileDetails({ source: 'upload', createdAt: '2026-01-02T10:00:00.000Z', length: '5:12' })), 'ADDED 2026-01-02 · 5:12', 'a file of the site');
assert.equal(detailsLine(fileDetails({ source: 'sheet', createdAt: '2026-09-21T00:00:00.000Z', length: '' })), '', "a sheet's stand-in date is not shown");

/* The row ------------------------------------------------------------------------------------------------ */
const bare = renderToStaticMarkup(el(SearchRow, { row: { key: 'k', href: '/x', text: '<script>alert(1)</script>', details: '' }, onLeave: () => undefined }));
assert.ok(bare.includes('&lt;script&gt;alert(1)&lt;/script&gt;') && !bare.includes('<script>'), "somebody's words stay words");
assert.doesNotMatch(bare, /data-row-details|data-row-maker|—|unknown/i, 'a missing detail leaves no gap, dash or word');
const logoRow = (src) => renderToStaticMarkup(el(SearchRow, { row: { key: 'k', href: '/x', text: 'T', source: 'YOUTUBE', logo: { host: 'www.youtube.com', letters: 'YT', src } }, onLeave: () => undefined }));
assert.match(logoRow(undefined), /data-row-logo="www\.youtube\.com"[^>]*>YT</, 'letters until the logo is here');
assert.match(logoRow('/api/web/icon/abc'), /<img src="\/api\/web\/icon\/abc"/, 'then the logo, our own copy');
assert.match(logoRow(undefined), /class="sr-only">· (<!-- -->)?YOUTUBE/, 'and the source is still read out');
const pictured = (on) => renderToStaticMarkup(el(SearchRow, { row: { key: 'k', href: '/x', text: 'T', about: { picture: '/assets/x.png' } }, onLeave: () => undefined, pictures: on }));
assert.doesNotMatch(pictured(false), /<img/, 'PICTURES off: no picture');
assert.match(pictured(true), /<img src="\/assets\/x\.png"/, 'PICTURES on: the row starts with it');

/* The tabs' rules ---------------------------------------------------------------------------------------- */
const { countOf, countWords, isEmpty, moreWords } = require(path.join(OUT, SECTIONS));
const two = [{ title: 'A', tab: 'media', rows: [1, 2], more: true }, { title: 'B', tab: 'media', rows: [3] }, { title: 'C', tab: 'posts', rows: [] }];
assert.equal(countWords(countOf(two, 'media')), '3+', 'the sections under a tab, added up');
assert.equal(countWords(countOf(two, 'posts')), '0');
assert.equal(isEmpty(countOf(two, 'posts')), true);
assert.equal(isEmpty(countOf([{ title: 'D', tab: 'sites', rows: [], asking: true }], 'sites')), false, 'on its way is not empty');
assert.equal(moreWords(3, false), '[ MORE (3) ]');
assert.equal(moreWords(14, true), '[ MORE (14+) ]');
assert.equal(moreWords(0, true), '[ MORE ]', 'the source has another page, of a size nobody knows');

/* Q and + QUEUE ------------------------------------------------------------------------------------------ */
const { queueLink } = require(path.join(OUT, 'lib/search/row-actions.js'));
// Shaped as the YouTube source gives them (youtube.ts `youtubeItem`).
const yt = 'https://youtu.be/dQw4w9WgXcQ';
assert.equal(queueLink(item({ platform: 'youtube', url: yt, canonicalUrl: yt, embedUrl: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ' }))?.url, 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'a video can be queued');
assert.equal(queueLink(item({ platform: 'books', kind: 'text' })), null, 'a book cannot');
assert.equal(queueLink(item({ platform: 'kino', media: film })), null, 'nor a film page');
assert.ok(queueLink(item({ platform: 'openverse', kind: 'image', url: 'https://openverse.org/image/0aff3595-8168-440b-83ff-7a80b65dea42', thumbnailUrl: 'https://api.openverse.org/v1/images/0aff3595-8168-440b-83ff-7a80b65dea42/thumb/' })) !== null, 'a picture goes in as a picture');

/* SORT and the filters ----------------------------------------------------------------------------------- */
const { arrange } = require(path.join(OUT, 'lib/search/sort.js'));
const rows = [
  { k: 'a', ranks: { at: 1, count: { n: 5, of: 'views' }, source: 'youtube', is: ['video'] } },
  { k: 'b', ranks: { count: { n: 900, of: 'downloads' }, source: 'ia', is: ['book'] } },
  { k: 'c', ranks: { at: 3, count: { n: 50, of: 'views' }, source: 'youtube', is: ['video'] } },
  { k: 'd' },
];
const order = (sort, only) => arrange(rows, sort, only).map((row) => row.k).join('');
assert.equal(order('best', null), 'abcd');
assert.equal(order('newest', null), 'cabd', 'newest first, undated after in their order');
assert.equal(order('viewed', null), 'cbad', 'each source by its count, taking turns; no count last');
assert.equal(order('best', 'video'), 'ac');
assert.equal(order('best', 'site'), '');

/* The window --------------------------------------------------------------------------------------------- */
const find = (words) => renderToStaticMarkup(el(SearchBody, { initial: words, onLeave: () => undefined }));
const sitesPart = (markup) => (markup.split('data-search-group="SITES"')[1] ?? '').split('</section>')[0];
const found = { source: 'MARGINALIA', sites: Array.from({ length: 9 }, (_, n) => ({ address: `https://site${n}.org/a`, site: `site${n}.org`, title: `Zebra page ${n}`, says: '' })) };
now.threads = [{ id: 't1', title: '<script>window.stolen=1</script> zebra', body: 'b', author: { id: 'jo', displayName: 'JO' }, comments: [], anchor: { kind: 'board', id: 'b', label: 'B' }, tags: [], createdAt: READ, origin: 'user' }];

now.sites = found;
let drawn = find('zebra');
assert.ok(drawn.includes('&lt;script&gt;window.stolen=1&lt;/script&gt; zebra') && !drawn.includes('<script>window'), 'a post titled <script> stays text');
assert.match(drawn, /data-search-pictures="off"/, 'PICTURES off until somebody switches it on');
assert.match(drawn, /data-search-group="FILES &amp; TRACKS"[\s\S]*Zebra theme[\s\S]*ADDED 2026-01-02 · 5:12/, 'a file says when it was added and how long it is');
assert.ok(drawn.indexOf('data-search-group="MEDIA"') < drawn.indexOf('data-search-group="SITES"'), 'SITES comes after MEDIA');
assert.match(drawn, /data-search-group="MEDIA"[\s\S]*data-search-group="FILMS &amp; SHOWS"[\s\S]*ASKING FOR FILMS AND SHOWS[\s\S]*data-search-group="SITES"/, 'FILMS & SHOWS between them, asked on its own');
assert.equal((sitesPart(drawn).match(/href="/g) ?? []).length, 6, 'six sites at a glance');
assert.match(sitesPart(drawn), /\[ MORE \((<!-- -->)?3(<!-- -->)?\) \]|\[ MORE \(3\) \]/, 'and MORE says how many are held back');
// The keys along the top.
const tabKey = (markup, id) => (new RegExp(`<button[^>]*data-search-tab="${id}"[^>]*>([\\s\\S]*?)</button>`).exec(markup) ?? [''])[0];
const said = (markup, id) => tabKey(markup, id).replace(/<!-- -->/g, '').replace(/<[^>]*>/g, '');
assert.equal(said(drawn, 'posts'), '[ POSTS 1 ]', 'a tab says how many it holds');
assert.equal(said(drawn, 'files'), '[ FILES 2 ]');
assert.equal(said(drawn, 'sites'), '[ SITES 9 ]', 'all of them, not the six shown');
assert.equal(said(drawn, 'media'), '[ MEDIA ... ]', 'still asking: no number yet');
assert.equal(said(drawn, 'all'), '[ ALL 12+ ]', 'a + while more may still come');
assert.match(tabKey(drawn, 'people'), / disabled=""/, 'an empty tab is greyed');
assert.doesNotMatch(tabKey(drawn, 'sites'), / disabled=""/);
assert.match(tabKey(drawn, 'all'), /aria-pressed="true"/, 'ALL first');
// One tab stop among the rows: the arrows walk the rest.
assert.equal((drawn.match(/data-search-row="[^"]*" tabindex="0"/gi) ?? []).length, 1, 'one row is the tab stop');
assert.ok((drawn.match(/tabindex="-1"/gi) ?? []).length > 3, 'the others are walked to');
assert.doesNotMatch(drawn, /data-search-preview/, 'no PREVIEW until the window is wide');
assert.match(sitesPart(drawn), /VIA <!-- -->MARGINALIA|VIA MARGINALIA/, 'and which search found them');
assert.match(sitesPart(drawn), /data-row-logo="site0\.org"[^>]*>SI</, "a site's letters until its logo is here");
assert.match(sitesPart(drawn), /target="_blank"[^>]*href="https:\/\/site0\.org\/a"|href="https:\/\/site0\.org\/a"[^>]*target="_blank"/, 'BROWSER not on the bar: a new tab');
assert.match(sitesPart(drawn), /↗/, 'marked as leaving');

now.modules = { on: { browser: true }, colours: {} };
assert.doesNotMatch(sitesPart(find('zebra')), /\/browser#see=/, 'on the bar but no way to show it (no extension, not the owner): still a new tab');
now.moderator = true;
assert.match(sitesPart(find('zebra')), /href="\/browser#see=https%3A%2F%2Fsite0\.org%2Fa"/, 'the owner: it opens in BROWSER');
now.modules = { on: {}, colours: {} };
assert.doesNotMatch(sitesPart(find('zebra')), /\/browser#see=/, 'BROWSER off the bar: a new tab, the owner too');

now.sites = null;
assert.match(sitesPart(find('zebra')), /ASKING THE WEB\.\.\./, 'while it is on its way');
now.sites = { problem: 'busy' };
assert.match(sitesPart(find('zebra')), /THE WEB SEARCH IS BUSY[\s\S]*\[ TRY AGAIN \]/, 'busy: said, with TRY AGAIN');
now.sites = { problem: 'day' };
assert.doesNotMatch(sitesPart(find('zebra')), /TRY AGAIN/, "today's limit: no TRY AGAIN");
now.sites = { problem: 'slow' };
assert.doesNotMatch(sitesPart(find('zebra')), /MEDIA/, 'a slow search does not speak of MEDIA here');
now.sites = { source: 'WIBY', sites: [] };
assert.match(sitesPart(find('zebra')), /NO SITES FOUND\./, 'nothing found is said');

now.asked = [];
now.sites = found;
drawn = find('https://bank.example/reset?token=abc');
assert.deepEqual([...new Set(now.asked)], [null], 'an address is never sent to the web search');
assert.doesNotMatch(drawn, /data-search-group="(SITES|FILMS &amp; SHOWS)"/, 'and has no SITES or films section');
now.asked = [];
find('');
assert.deepEqual([...new Set(now.asked)], [null], 'nothing typed: nothing asked');

console.log('search everything: the row facts, the SITES section, who opens in BROWSER, the tabs - all pass');
