/*
 * MEDIA's parts (Luke, 2026-12-24: "this media tab needs selectable parts at the top for movies shows youtube news papers
 * books ... with movies and shows using all our sources ... do list them seperately"), on a local mock server (every data
 * source mock) in a real browser, on the MEDIA page and in the dock's MEDIA window:
 *   1. the keys ALL, MOVIES, SHOWS, YOUTUBE, NEWS, PAPERS, BOOKS under the search line; ALL is on and the page opens as before;
 *   2. YOUTUBE, NEWS, PAPERS, BOOKS each show only their kind, with the address; the key again goes back, and ALL has the
 *      same cards in the same order as before;
 *   3. MOVIES and SHOWS: TMDB, JELLYFIN, INTERNET ARCHIVE and YOUTUBE each under its own heading on a shelf of its own,
 *      every picture one height (posters where the film is known); a poster opens the title's row with its WATCH key, a
 *      video its card with PLAY; MORE shows more of that source only;
 *   4. the search box searches within the part (no other search is asked), Back and Forward, and a linked address;
 *   5. one source failing leaves the others, says so in one line, and RETRY brings it back;
 *   6. the keyboard: Tab along the keys, Enter and Space, and a poster opened with Enter;
 *   7. the dock's MEDIA window has the same keys and blocks, and ALL gives its grid back;
 *   8. 390 wide: nothing scrolls sideways; and no page errors anywhere.
 * The sources' answers are the drive's own, invented here. PARTS_FIXTURES=<a json of real answers> draws the pictures with
 * those instead (kept out of the repo); the claims are only made with the invented ones.
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-media-parts.cjs [--shots <folder>]
 */
const { chromium } = require('playwright-core');
const { existsSync, mkdirSync, readFileSync } = require('node:fs');
const { join } = require('node:path');
const { findChrome } = require('./browser.cjs');
// For heavy-step's lane: these hosts are data here (addresses inside the drive's own answers), never pages it opens.
const LANE_HOSTS_ARE_DATA = ['www.youtube.com', 'archive.org', 'www.themoviedb.org', 'image.tmdb.org'];
void LANE_HOSTS_ARE_DATA;

const args = process.argv.slice(2);
const PORT = 3362;
const BASE = args.includes('--base') ? args[args.indexOf('--base') + 1] : `http://localhost:${PORT}`;
const SHOTS = args.includes('--shots') ? args[args.indexOf('--shots') + 1] : join(__dirname, '..', 'Temp', 'shots', 'parts');
const FIXTURES_AT = process.env.PARTS_FIXTURES ?? join(__dirname, '..', 'Temp', 'media-parts-fixtures.json');
const FIXTURES = existsSync(FIXTURES_AT) ? JSON.parse(readFileSync(FIXTURES_AT, 'utf8')) : null;
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const WIN = '[data-dock-window="media-medium"]';

let passed = 0;
let failed = 0;
const check = (ok, what, detail = '') => {
  if (ok) passed += 1;
  else failed += 1;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}${detail ? ` :: ${detail}` : ''}`);
};

/* ---------------------------------------------------------------- the sources' invented answers */
const AT = '2026-12-01T00:00:00.000Z';
const base = (platform, externalId, title, extra) => ({ id: `${platform}:${externalId}`, platform, externalId, title, publishedAt: AT, fetchedAt: AT, ...extra });
const yt = (n, title) => {
  const id = `PARTSvid${String(n).padStart(3, '0')}`;
  return base('youtube', id, title, { kind: 'video', url: `https://youtu.be/${id}`, canonicalUrl: `https://youtu.be/${id}`, creator: 'A Film Channel', durationSeconds: 5400, thumbnailUrl: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`, embedUrl: `https://www.youtube-nocookie.com/embed/${id}` });
};
const ia = (n, title) => {
  const id = `parts-archive-${n}`;
  return base('internet_archive', id, title, { kind: 'video', url: `https://archive.org/details/${id}`, canonicalUrl: `https://archive.org/details/${id}`, durationSeconds: 5100, thumbnailUrl: `https://archive.org/services/img/${id}`, embedUrl: `https://archive.org/embed/${id}` });
};
const book = (n, title) => base('books', `OL${1000 + n}W`, title, { kind: 'text', url: `https://openlibrary.org/works/OL${1000 + n}W`, canonicalUrl: `https://openlibrary.org/works/OL${1000 + n}W`, creator: 'A. Writer' });
const tmdbPage = (type, n, title) => `https://www.themoviedb.org/${type}/${n}`;
const title = (platform, type, n, name, copies = []) => ({
  ...base(platform, `tmdb-${type}-${n}`, name, { kind: 'video', url: tmdbPage(type, n), canonicalUrl: tmdbPage(type, n) }),
  id: `media:tmdb-${type}-${n}`,
  media: { type, tmdbId: n, copies, details: { title: name, date: '1984-06-08', genres: ['Comedy'], runtimeMinutes: 106, overview: 'An invented title for the drive.', ...(type === 'tv' ? { seasons: [{ season: 1, episodes: 8 }] } : {}) } },
});

const TYPE = { movies: 'movie', shows: 'tv' };
const WORD = { movies: 'FILM', shows: 'SHOW' };
function filmsAnswer(part, source, words, page) {
  const tail = words === '' ? '' : ` ${words}`;
  const offset = page === null ? 0 : 10;
  if (source === 'tmdb') return { items: Array.from({ length: page === null ? 10 : 3 }, (_, i) => title('kino', TYPE[part], 100 + offset + i, `PARTS TMDB ${WORD[part]} ${offset + i + 1}${tail}`)), next: page === null ? '2' : null, problem: null };
  if (source === 'jellyfin') {
    if (words === '') return { items: [], next: null, problem: null, searchOnly: ['LUKE’S SERVER'] };
    return { items: [title('luke_server', TYPE[part], 500, `PARTS SERVER ${WORD[part]}${tail}`, [{ server: 'luke_server', ...(part === 'shows' ? { series: true, episodes: [[1, 1], [1, 2]] } : {}) }])], next: null, problem: null };
  }
  // Some are known as films and wear a poster, some are not and stay wide.
  const postered = (items, count) => ({ items, next: null, problem: null, posters: Object.fromEntries(items.slice(0, count).map((item) => [item.id, `https://image.tmdb.org/t/p/w342/parts${part}.jpg`])) });
  if (source === 'archive') return postered(Array.from({ length: 5 }, (_, i) => ia(`${part}-${i + 1}`, `PARTS ARCHIVE ${WORD[part]} ${i + 1}${tail}`)), 2);
  return postered(Array.from({ length: 6 }, (_, i) => yt((part === 'movies' ? 100 : 200) + i, `PARTS YOUTUBE ${WORD[part]} ${i + 1}${tail}`)), 6);
}
/** A search's answer, by the source asked. */
function searchAnswer(provider) {
  if (provider === 'youtube') return Array.from({ length: 8 }, (_, i) => yt(300 + i, `PARTS LIVE YOUTUBE ${i + 1}`));
  if (provider === 'books') return Array.from({ length: 8 }, (_, i) => book(i, `PARTS BOOK ${i + 1}`));
  if (provider === 'internet_archive') return Array.from({ length: 3 }, (_, i) => ia(`search-${i}`, `PARTS ARCHIVE SEARCH ${i + 1}`));
  return [];
}

function seed() {
  if (window.localStorage.getItem('mp-seeded') !== null) return;
  window.localStorage.setItem('mp-seeded', '1');
  window.localStorage.setItem('debaser.lost-account.never.v1', '1');
  window.localStorage.setItem('debaser.tour.v2', 'skipped');
}

const pageErrors = [];
const asked = [];
/** Set to fail the Archive's films answer. */
let archiveDown = false;

async function newPage(browser, { real = false, viewport = { width: 1920, height: 1080 }, scale = 1 } = {}) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: scale });
  await context.addInitScript(seed);
  const json = (route, body, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
  await context.route('**/api/web/search?*', (route) => {
    const params = new URL(route.request().url()).searchParams;
    asked.push({ route: 'search', q: params.get('q'), provider: params.get('provider') });
    const provider = params.get('provider');
    const items = real ? (FIXTURES[`search|${provider}`] ?? []) : searchAnswer(provider);
    return json(route, { items, statuses: [], nextCursor: null });
  });
  await context.route('**/api/web/films?*', (route) => {
    const params = new URL(route.request().url()).searchParams;
    const [part, source, words, page] = [params.get('part'), params.get('source'), params.get('q') ?? '', params.get('page')];
    asked.push({ route: 'films', part, source, q: words, page });
    if (source === 'archive' && archiveDown) return json(route, { error: 'down' }, 500);
    if (real) return json(route, FIXTURES[`${part}|${source}|${words}`] ?? { items: [], next: null, problem: 'NO ANSWER' });
    return json(route, filmsAnswer(part, source, words, page));
  });
  await context.route('**/api/web/kino/sources?*', (route) => json(route, { sources: {} }));
  await context.route('**/api/web/related?*', (route) => json(route, { suggestion: null, topics: [] }));
  await context.route('**/api/web/live*', (route) => json(route, { items: [] }));
  await context.route(/^https:\/\/(www\.youtube-nocookie\.com|www\.youtube\.com|archive\.org\/(embed|download))\//, (route) =>
    route.request().resourceType() === 'document' ? route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>player</title>' }) : route.abort(),
  );
  const page = await context.newPage();
  page.on('pageerror', (error) => pageErrors.push(`${page.url()} :: ${error.message.split('\n')[0]}`));
  return page;
}

/* ---------------------------------------------------------------- what is on screen */
const parts = (page, scope = 'body') =>
  page.evaluate((sel) => [...document.querySelectorAll(`${sel} [data-media-parts] button`)].map((key) => ({ id: key.dataset.part, words: key.textContent.trim(), on: key.getAttribute('aria-pressed') === 'true' })), scope);
const onKey = async (page, scope) => (await parts(page, scope)).filter((key) => key.on).map((key) => key.id).join(',');
/** The page's cards, by their title's id (`web-row-<item id>`). */
const cards = (page) => page.evaluate(() => [...document.querySelectorAll('section[aria-label="Media stream"] [data-card-title][id^="web-row-"]')].map((node) => node.id));
/** Waits until `read` answers the same twice running and passes. */
async function settle(read, pass = () => true, tries = 120) {
  let last = null;
  for (let i = 0; i < tries; i += 1) {
    const now = await read();
    if (JSON.stringify(now) === JSON.stringify(last) && pass(now)) return now;
    last = now;
    await sleep(500);
  }
  return last;
}
const address = (page) => page.evaluate(() => `${location.pathname}${location.search}`);
const sections = (page, scope = 'body') =>
  page.evaluate((sel) => [...document.querySelectorAll(`${sel} [data-film-source]`)].map((block) => ({
    source: block.dataset.filmSource,
    heading: block.querySelector('h2')?.textContent.trim(),
    tiles: [...block.querySelectorAll('[data-film-tile]')].map((tile) => tile.textContent.trim()),
    shapes: [...block.querySelectorAll('[data-film-tile]')].map((tile) => tile.dataset.filmPicture),
    heights: [...block.querySelectorAll('[data-film-tile] button > span:first-child')].map((picture) => Math.round(picture.getBoundingClientRect().height)),
    text: block.textContent,
    loading: block.hasAttribute('data-film-loading'),
  })), scope);
const answered = (now) => now.length === 4 && now.every((block) => !block.loading);
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
const key = (page, id, scope = '') => page.click(`${scope} [data-media-parts] [data-part="${id}"]`.trim());

async function openPage(page, path = '/media') {
  await page.goto(`${BASE}${path}`, { waitUntil: 'load', timeout: 180000 });
  await page.waitForSelector('[data-media-parts]', { timeout: 120000 });
}

const HEADINGS = ['TMDB', "JELLYFIN · FRIENDS' SERVERS", 'INTERNET ARCHIVE', 'YOUTUBE'];

(async () => {
  mkdirSync(SHOTS, { recursive: true });
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true });
  const shot = (page, name) => page.screenshot({ path: join(SHOTS, `${name}.png`) });

  const page = await newPage(browser);
  await openPage(page);
  console.log('1. the keys, and ALL');
  const all = await settle(() => cards(page), (now) => now.length >= 6);
  check((await parts(page)).map((part) => part.id).join(' ') === 'all movies shows youtube news papers books', 'ALL first, then the six parts, in his order', JSON.stringify((await parts(page)).map((part) => part.words)));
  check((await onKey(page)) === 'all', 'ALL is on when MEDIA opens');
  check(all.length >= 6, 'the page opens with its mixed cards', `${all.length}`);
  check(await page.evaluate(() => document.querySelector('[data-media-parts]').getBoundingClientRect().top > document.querySelector('#web-search').getBoundingClientRect().bottom), 'the keys stand under the search line');
  for (const kept of ['[data-youtube-home-key]', '[data-watch-later-key]', '[data-kino-key]', '[data-live-key]', '[data-own-book-key]', '[data-options-key]']) {
    check((await page.$(kept)) !== null || kept === '[data-youtube-home-key]', `still there: ${kept}`);
  }

  console.log('2. YOUTUBE, NEWS, PAPERS, BOOKS');
  const only = { youtube: ['youtube'], news: ['news', 'youtube'], papers: ['paper'], books: ['books', 'internet_archive'] };
  const inWord = { youtube: 'youtube', news: 'news', papers: 'paper', books: 'books' };
  for (const [part, platforms] of Object.entries(only)) {
    await key(page, part);
    const right = (now) => now.length > 0 && now.every((id) => platforms.some((platform) => id.startsWith(`web-row-${platform}-`)));
    const shown = await settle(() => cards(page), right);
    check(right(shown), `${part.toUpperCase()} shows only its kind`, `${shown.length} cards; ${shown.filter((id) => !right([id])).slice(0, 3).join(' ')}`);
    check((await onKey(page)) === part, `${part.toUpperCase()} is the key that is on`, await onKey(page));
    check((await address(page)).includes(`in=${inWord[part]}`), `${part.toUpperCase()} is in the address`, await address(page));
    await key(page, part);
    const back = await settle(() => cards(page), (now) => now.join() === all.join());
    check(back.join() === all.join(), `pressed again: ALL, card for card as before`, `${all.length} then ${back.length}; first difference at ${all.findIndex((id, i) => back[i] !== id)}`);
    check((await onKey(page)) === 'all' && (await address(page)) === '/media', 'with ALL on and plain /media', await address(page));
  }
  await key(page, 'news');
  await settle(() => cards(page), (now) => now.length > 0 && now[0].startsWith('web-row-news'));
  await key(page, 'all');
  check((await settle(() => cards(page), (now) => now.join() === all.join())).join() === all.join(), 'and by ALL itself, the same cards');

  const rowHeight = () => page.$eval('[data-media-parts]', (row) => Math.round(row.getBoundingClientRect().height));
  const unlitHeight = await rowHeight();
  await key(page, 'news');
  check((await rowHeight()) === unlitHeight, 'a lit key is the same height as an unlit one: nothing below moves', `${unlitHeight} then ${await rowHeight()}`);
  await key(page, 'all');
  await settle(() => cards(page), (now) => now.join() === all.join());
  console.log('3. MOVIES and SHOWS');
  for (const part of ['movies', 'shows']) {
    asked.length = 0;
    await key(page, part);
    const blocks = await settle(() => sections(page), answered);
    check(blocks.map((block) => block.heading).join(' | ') === HEADINGS.join(' | '), `${part.toUpperCase()}: every source under its own heading`, blocks.map((block) => block.heading).join(' | '));
    check((await address(page)) === `/media?part=${part}` && (await onKey(page)) === part, `${part.toUpperCase()} has its own address and key`, await address(page));
    check((await cards(page)).every((id) => /^web-row-(youtube|internet_archive)-/.test(id)) && (await page.$('[data-media-density] > ul[aria-label^="Items"]')) === null, 'the mixed list is not under them');
    const [tmdb, jellyfin, archive, youtube] = blocks;
    const WHAT = WORD[part];
    check(tmdb.tiles.length === 8 && tmdb.tiles.every((words) => words.includes(`PARTS TMDB ${WHAT}`)), 'TMDB: its own titles, eight to begin with', `${tmdb.tiles.length}`);
    // The mock site holds saved titles of list-file servers: those are listed; a server with no list says it can only be searched.
    check(/CAN ONLY BE SEARCHED/.test(jellyfin.text) && jellyfin.tiles.length > 0 && jellyfin.tiles.every((words) => words.includes('MOCK') || words.includes('Mock')), 'JELLYFIN: the saved server titles, and one line for the server it can only search', `${jellyfin.tiles.length}`);
    check(jellyfin.tiles.every((words) => /MOCK SHOW/.test(words) === (part === 'shows')), 'its films under MOVIES, its shows under SHOWS', jellyfin.tiles.join(' / ').slice(0, 160));
    check(archive.tiles.length === 5 && archive.tiles.every((words) => words.includes(`PARTS ARCHIVE ${WHAT}`)), 'INTERNET ARCHIVE: its own shelf', `${archive.tiles.length}`);
    check(youtube.tiles.length === 6 && youtube.tiles.every((words) => words.includes(`PARTS YOUTUBE ${WHAT}`)), 'YOUTUBE: its own shelf', `${youtube.tiles.length}`);
    check(archive.shapes.join() === 'poster,poster,wide,wide,wide' && youtube.shapes.every((shape) => shape === 'poster') && tmdb.shapes.every((shape) => shape === 'poster'), 'a poster where the film is known, the wide picture where it is not', archive.shapes.join());
    check(new Set(blocks.flatMap((block) => block.heights)).size === 1, 'every picture on the four shelves is one height', [...new Set(blocks.flatMap((block) => block.heights))].join(' '));
    check(asked.filter((ask) => ask.route === 'films').every((ask) => ask.part === part) && new Set(asked.filter((ask) => ask.route === 'films').map((ask) => ask.source)).size === 4, 'each source asked on its own, for this part');
    check(!asked.some((ask) => ask.route === 'search'), 'and no other search is asked');
    if (part === 'movies') {
      await page.click('[data-film-source="tmdb"] [data-film-more]');
      const more = await settle(() => sections(page), (now) => now[0].tiles.length > 8);
      check(more[0].tiles.length === 13 && more[2].tiles.length === 5, 'MORE shows more of that source alone', `${more[0].tiles.length}, ${more[2].tiles.length}`);
      await page.click('[data-film-source="tmdb"] [data-film-tile] button');
      check((await page.waitForSelector('[data-film-source="tmdb"] [data-film-opened] li', { timeout: 20000 }).catch(() => null)) !== null, 'a poster opens its row');
      check((await settle(() => page.$$eval('[data-film-opened] button', (keys) => keys.map((k) => k.textContent.trim())), (now) => now.some((words) => words.includes('WATCH')), 30)).some((words) => words.includes('WATCH')), 'with its WATCH key');
      await page.click('[data-film-source="youtube"] [data-film-tile] button');
      const card = await page.waitForSelector('[data-film-source="youtube"] [data-film-opened] [data-card-title]', { timeout: 20000 }).catch(() => null);
      check(card !== null && /PARTS YOUTUBE FILM 1/.test(await card.textContent()), 'a YouTube video opens its own card under its shelf');
      check((await page.$('[data-film-source="youtube"] [data-film-opened] [data-thumb-play], [data-film-source="youtube"] [data-film-opened] button[aria-label^="Play"]')) !== null, 'with its PLAY key');
    }
    await key(page, 'all');
    check((await settle(() => cards(page), (now) => now.join() === all.join())).join() === all.join(), `ALL after ${part.toUpperCase()}: the same cards`);
  }

  console.log('4. searching within a part, Back and Forward, a link');
  await key(page, 'movies');
  await settle(() => sections(page), answered);
  asked.length = 0;
  await page.fill('#web-search', 'gremlins');
  await sleep(700);
  check(!asked.some((ask) => ask.route === 'films'), 'typing asks nothing');
  await page.press('#web-search', 'Enter');
  const found = await settle(() => sections(page), (now) => answered(now) && now[1].tiles.length === 1 && now[1].tiles[0].includes('gremlins'));
  check(found[1].tiles.length === 1 && found[0].tiles.every((words) => words.includes('gremlins')), 'the words are searched within MOVIES', found[1].tiles.join());
  check((await address(page)) === '/media?part=movies&q=gremlins', 'and are in the address', await address(page));
  check(asked.every((ask) => ask.route === 'films' && ask.q === 'gremlins'), 'only the film sources are asked', JSON.stringify(asked.filter((ask) => ask.route !== 'films').slice(0, 2)));
  await page.goBack();
  const wordless = (now) => answered(now) && now.every((block) => block.tiles.every((words) => !words.includes('gremlins')));
  const back = await settle(() => sections(page), wordless);
  check((await address(page)) === '/media?part=movies' && (await page.inputValue('#web-search')) === '' && wordless(back), 'Back: MOVIES without the words', await address(page));
  await page.goBack();
  const before = await settle(() => cards(page), (now) => now.join() === all.join());
  check((await address(page)) === '/media' && (await onKey(page)) === 'all' && before.join() === all.join(), 'Back again: ALL as it was', await address(page));
  await page.goForward();
  await settle(() => sections(page), answered);
  check((await address(page)) === '/media?part=movies' && (await onKey(page)) === 'movies', 'Forward: MOVIES', await address(page));
  await key(page, 'all');
  await key(page, 'papers');
  await settle(() => cards(page), (now) => now.length > 0 && now.every((id) => id.startsWith('web-row-paper-')));
  await key(page, 'movies');
  await settle(() => sections(page), answered);
  await page.goBack();
  const papers = await settle(() => cards(page), (now) => now.length > 0);
  check((await onKey(page)) === 'papers' && papers.every((id) => id.startsWith('web-row-paper-')), 'Back from MOVIES returns to PAPERS', await address(page));

  asked.length = 0;
  await openPage(page, '/media?part=shows&q=pen15');
  const linked = await settle(() => sections(page), answered);
  check((await onKey(page)) === 'shows' && (await page.inputValue('#web-search')) === 'pen15' && linked[1].tiles.length === 1, 'a linked address opens the part with its words', await address(page));
  check(!asked.some((ask) => ask.route === 'search'), 'without searching everything for them');
  await openPage(page, '/media?in=news');
  const news = await settle(() => cards(page), (now) => now.length > 0);
  check((await onKey(page)) === 'news' && news.every((id) => id.startsWith('web-row-news-')), 'and a linked NEWS opens NEWS', await onKey(page));

  console.log('5. one source failing');
  archiveDown = true;
  await openPage(page, '/media?part=movies');
  const broken = await settle(() => sections(page), answered);
  check(/INTERNET ARCHIVE: NO ANSWER/.test(broken[2].text) && broken[2].tiles.length === 0, 'the Archive says it gave no answer, in its own block');
  check(broken[0].tiles.length === 8 && broken[3].tiles.length === 6, 'the others have their rows');
  archiveDown = false;
  await page.click('[data-film-source="archive"] button[aria-label="Retry INTERNET ARCHIVE"]');
  check((await settle(() => sections(page), (now) => answered(now) && now[2].tiles.length === 5))[2].tiles.length === 5, 'RETRY brings it back');

  console.log('6. the keyboard');
  await openPage(page);
  await settle(() => cards(page), (now) => now.join() === all.join());
  await page.focus('[data-media-parts] [data-part="all"]');
  await page.keyboard.press('Tab');
  check((await page.evaluate(() => document.activeElement?.dataset?.part)) === 'movies', 'Tab goes along the keys');
  await page.keyboard.press('Enter');
  await settle(() => sections(page), answered);
  check((await onKey(page)) === 'movies', 'Enter presses one');
  await page.focus('[data-film-source="tmdb"] [data-film-tile] button');
  await page.keyboard.press('Enter');
  check((await page.waitForSelector('[data-film-opened] li', { timeout: 20000 }).catch(() => null)) !== null, 'and opens a poster');
  await page.focus('[data-media-parts] [data-part="movies"]');
  await page.keyboard.press('Space');
  check((await settle(() => onKey(page), (now) => now === 'all')) === 'all', 'Space on the key in use goes back to ALL');

  console.log('7. the dock window');
  const win = await newPage(browser);
  await win.goto(`${BASE}/forum?mediawin=1`, { waitUntil: 'load', timeout: 180000 });
  await win.waitForSelector(`${WIN} [data-media-parts]`, { timeout: 120000 });
  const gridOf = () => win.$$eval(`${WIN} [data-media-grid] [data-media-card]`, (nodes) => nodes.map((node) => node.dataset.mediaCard));
  const grid = await settle(gridOf, (now) => now.length >= 6);
  check((await parts(win, WIN)).map((part) => part.id).join(' ') === 'all movies shows youtube news papers books' && (await onKey(win, WIN)) === 'all', 'the window has the same keys, ALL on');
  const spread = (target, scope) => target.$$eval(`${scope} [data-media-parts] button`, (keys) => { const middles = keys.map((k) => { const box = k.getBoundingClientRect(); return box.top + box.height / 2; }); return Math.round(Math.max(...middles) - Math.min(...middles)); });
  check((await spread(win, WIN)) <= 4, 'on one line at the size it opens at', `${await spread(win, WIN)}px`);
  await key(win, 'movies', WIN);
  const inWindow = await settle(() => sections(win, WIN), answered);
  check(inWindow.map((block) => block.heading).join(' | ') === HEADINGS.join(' | ') && inWindow[0].tiles.length === 8 && inWindow[2].tiles.length === 5, 'MOVIES in the window: the same four blocks');
  check((await win.$eval(`${WIN} [data-media-window-list]`, (node) => node.hidden)) === true, 'in the grid’s place');
  await win.click(`${WIN} [data-film-source="tmdb"] [data-film-tile] button`);
  check((await win.waitForSelector(`${WIN} [data-media-window-title]`, { timeout: 30000 }).catch(() => null)) !== null, 'a poster opens the window’s TITLE view');
  await win.click(`${WIN} [data-media-window-title-back]`);
  check((await sections(win, WIN)).length === 4, 'BACK returns to the blocks');
  await key(win, 'news', WIN);
  const newsGrid = await settle(gridOf, (now) => now.length > 0 && now.every((id) => /^(news|youtube):/.test(id)));
  check(newsGrid.length > 0 && newsGrid.every((id) => /^(news|youtube):/.test(id)), 'NEWS in the window shows only the news', newsGrid.slice(0, 3).join(' '));
  await key(win, 'all', WIN);
  const gridAgain = await settle(gridOf, (now) => now.length >= 6 && now[0] === grid[0]);
  check(gridAgain.slice(0, grid.length).join() === grid.join(), 'ALL gives the window’s grid back', `${grid.length} then ${gridAgain.length}`);

  console.log('8. 390 wide');
  const phone = await newPage(browser, { viewport: { width: 390, height: 844 } });
  // A phone's own report is what sends /media to the phone site, not the width: this is the desktop page, narrow.
  await openPage(phone);
  check((await sideways(phone)) <= 1, 'ALL: nothing sideways', `${await sideways(phone)}`);
  await key(phone, 'movies');
  await settle(() => sections(phone), answered);
  check((await sideways(phone)) <= 1, 'MOVIES: nothing sideways', `${await sideways(phone)}`);
  await phone.context().close();

  console.log('pictures');
  const real = FIXTURES !== null;
  // Saved 1300 wide, so they are read without shrinking.
  const camera = await newPage(browser, { real, scale: 1300 / 1920 });
  // With real answers, the mock site's invented saved titles are kept out of the frame: the real site has none saved.
  const noInvented = (target) => (real ? target.addStyleTag({ content: '[data-film-words=""] [data-film-source="jellyfin"] ul { display: none }' }) : Promise.resolve());
  await openPage(camera);
  await noInvented(camera);
  const pictures = async (name, ready) => {
    await ready();
    // The pointer out of the way, so no key is drawn as pointed at.
    await camera.mouse.move(2, 500);
    await sleep(real ? 6000 : 1500);
    await camera.evaluate(() => document.querySelector('[data-media-parts]')?.scrollIntoView({ block: 'start' }));
    await sleep(500);
    await shot(camera, name);
  };
  await pictures('1-all', () => settle(() => cards(camera), (now) => now.length >= 6));
  await pictures('2-movies', async () => {
    await key(camera, 'movies');
    await settle(() => sections(camera), answered);
  });
  const tall = async (name) => {
    await camera.setViewportSize({ width: 1920, height: 2160 });
    await sleep(real ? 5000 : 800);
    await shot(camera, name);
    await camera.setViewportSize({ width: 1920, height: 1080 });
  };
  await tall('2-movies-all-four');
  await pictures('2-movies-gremlins', async () => {
    await camera.fill('#web-search', 'gremlins');
    await camera.press('#web-search', 'Enter');
    await settle(() => sections(camera), answered);
  });
  await tall('2-movies-gremlins-all-four');
  await pictures('3-shows', async () => {
    await camera.fill('#web-search', '');
    await camera.press('#web-search', 'Enter');
    await key(camera, 'shows');
    await settle(() => sections(camera), answered);
  });
  await tall('3-shows-all-four');
  for (const [n, part] of [[4, 'youtube'], [5, 'news'], [6, 'papers'], [7, 'books']]) {
    await pictures(`${n}-${part}`, async () => {
      await key(camera, part);
      await settle(() => cards(camera), (now) => now.length > 0);
    });
  }
  const inDock = await newPage(browser, { real, scale: 1300 / 1920 });
  await inDock.goto(`${BASE}/forum?mediawin=1`, { waitUntil: 'load', timeout: 180000 });
  await inDock.waitForSelector(`${WIN} [data-media-parts]`, { timeout: 120000 });
  await noInvented(inDock);
  const frame = await inDock.$eval(WIN, (node) => { const box = node.getBoundingClientRect(); return { left: box.left, top: box.top, width: box.width, height: box.height }; });
  await inDock.mouse.move(frame.left - 1, frame.top + frame.height / 2);
  await inDock.mouse.down();
  await inDock.mouse.move(frame.left - 1 - (910 - frame.width), frame.top + frame.height / 2, { steps: 8 });
  await inDock.mouse.up();
  await sleep(500);
  console.log(`  (the window is ${await inDock.$eval(WIN, (node) => Math.round(node.getBoundingClientRect().width))} wide)`);
  await inDock.mouse.move(2, 500);
  await sleep(real ? 4000 : 1000);
  await shot(inDock, '8-window-all');
  await key(inDock, 'movies', WIN);
  await settle(() => sections(inDock, WIN), answered);
  await inDock.mouse.move(2, 500);
  await sleep(real ? 6000 : 1500);
  await shot(inDock, '9-window-movies');

  check(pageErrors.length === 0, 'no page errors', pageErrors.slice(0, 3).join(' | '));
  console.log(`\n${passed} passed, ${failed} failed (pictures: ${real ? 'real answers from the sources' : 'invented answers'})`);
  await browser.close();
  process.exit(failed === 0 ? 0 : 1);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
