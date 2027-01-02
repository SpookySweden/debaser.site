/* eslint-disable @typescript-eslint/no-require-imports */
/*
 * MEDIA on the phone, first what one does (`/m/disc/media?try=m`), driven as a phone against a LOCAL mock server only:
 *   node Temp/run-mock-drive.cjs scripts/drive-media-way.cjs --part <record|look|hold|read|lookread|listen|looklisten|reader|sideways|feel|play> [--theme dark|default] [--size 390x844] [--gpu]
 * record  as anybody has it, without `try`: from the whole record into WATCH, READ and LISTEN, and out again by the phone's own back; and who still has the list
 * look   a picture of each state
 * hold   what must be so: touches until something plays, back at the same spot, nothing sideways or moving, 44 px, FIND, music videos
 * read   the same for READ: news, essays, books, old papers, FIND, the reader and back
 * lookread  a picture of each state of READ; books and papers come from the libraries themselves, through this site's own route
 * listen  the same for LISTEN: a touch plays, it plays on by itself, music videos and their filter, chapters, go on, FIND
 * looklisten  a picture of each state of LISTEN; the lists come from the Internet Archive, through this site's own route
 * reader  a book opened from BOOKS: the reader's own keys stand where they are from the start, as its name and its pages come
 * sideways  a finger going sideways: from list to list, from what plays to the next; and where it must not
 * feel   frames while it moves, the processor slowed four times (on a built site: --built)
 * play   the first film for real, muted: how many touches on its picture until its clock runs (at home only)
 * The lists are the site's own recorded answers where a folder Temp/way-answers holds them, else made up here (always for `hold`).
 */
const { chromium } = require('playwright-core');
const { existsSync, mkdirSync, readFileSync } = require('node:fs');
const { join } = require('node:path');
const { findChrome } = require('./browser.cjs');
const { testEpub } = require('./made-up-epub.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const BASE = opt('--base', 'http://localhost:3371').replace(/\/$/, '');
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE)) throw new Error('local servers only');
const PART = opt('--part', 'hold');
const THEME = opt('--theme', 'dark');
const [WIDTH, HEIGHT] = opt('--size', '390x844').split('x').map(Number);
// (Recorded with the site's own public answers; not in the repository. Made up where they are missing, and always for `hold`.)
const KEPT = join(__dirname, '..', 'Temp/way-answers');
const ANSWERS = !['hold', 'read', 'listen', 'reader', 'sideways', 'record'].includes(PART) && existsSync(KEPT) ? KEPT : '';
const OUT = join(__dirname, '..', 'Temp/shots/media-way');
mkdirSync(OUT, { recursive: true });
const UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
let bad = 0;
const ok = (name, pass, detail = '') => {
  if (!pass) bad += 1;
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${THEME} ${WIDTH}: ${name}${detail === '' ? '' : `  -- ${detail}`}`);
};

// ------------------------------------------------------------------------------------------------ the answers
const GENRES = ['Crime', 'Comedy', 'Drama', 'Science Fiction', 'Horror', 'Family'];
const film = (n, type = 'movie') => ({
  id: `media:tmdb-${type}-${n}`, platform: 'kino', externalId: `tmdb-${type}-${n}`, kind: 'video', url: `https://www.themoviedb.org/${type}/${n}`, canonicalUrl: `https://www.themoviedb.org/${type}/${n}`,
  title: `${type === 'movie' ? 'Film' : 'Series'} number ${n}${n % 5 === 0 ? ' with a name so long that it needs two lines and more' : ''}`, publishedAt: `${1960 + ((n * 7) % 66)}-05-01T00:00:00.000Z`, fetchedAt: '2027-01-01T00:00:00.000Z',
  thumbnailUrl: `https://image.tmdb.org/t/p/w342/${type}${n}.jpg`,
  media: { type, tmdbId: n, copies: [], details: { title: `${type === 'movie' ? 'Film' : 'Series'} number ${n}`, date: `${1960 + ((n * 7) % 66)}-05-01`, overview: 'Somebody wants something, somebody else does not want them to have it, and by the end neither is who they were. '.repeat(1 + (n % 3)), genres: [GENRES[n % 6], GENRES[(n + 2) % 6]], language: n % 2 === 1 ? 'fr' : 'en', ...(type === 'movie' ? { runtimeMinutes: 80 + (n % 70) } : { seasons: [{ season: 1, episodes: n % 20 === 1 ? 900 : 8 }, { season: 2, episodes: 10 }] }) } },
});
const clip = (n, place = 'youtube') => ({
  id: `${place}:clip${n}`, platform: place, externalId: `clip${n}`, kind: 'video', url: `https://www.youtube.com/watch?v=clip${n}`, canonicalUrl: `https://www.youtube.com/watch?v=clip${n}`,
  title: n % 3 === 0 ? `The Singers - Song ${n} (Official Music Video)` : n % 3 === 1 ? `How to mend a bicycle, part ${n}` : `Trains ${n}`, creator: n % 3 === 0 ? 'The Singers' : 'A Channel', durationSeconds: 60 * (3 + (n % 60)),
  thumbnailUrl: `https://i.ytimg.com/vi/clip${n}/hqdefault.jpg`, embedUrl: `https://www.youtube-nocookie.com/embed/clip${n}`, publishedAt: '2026-12-01T00:00:00.000Z', fetchedAt: '2027-01-01T00:00:00.000Z',
});
const range = (from, count, make) => Array.from({ length: count }, (_, n) => make(from + n));
const recorded = (name) => (ANSWERS !== '' && existsSync(join(ANSWERS, `${name}.json`)) ? readFileSync(join(ANSWERS, `${name}.json`), 'utf8') : null);
const book = (n) => ({ id: `books:OL${n}W`, platform: 'books', externalId: `OL${n}W`, kind: 'text', url: `https://openlibrary.org/works/OL${n}W`, canonicalUrl: `https://openlibrary.org/works/OL${n}W`, title: `Book number ${n}${n % 5 === 0 ? ', or what happened to everybody who was there at the time' : ''}`, creator: 'A. Writer', description: n % 4 === 0 ? undefined : 'It was late when they came to the house, and nobody had lit a lamp.', publishedAt: `${n % 7 === 0 ? '1000' : 1800 + ((n * 13) % 125)}-01-01T00:00:00.000Z`, fetchedAt: '2027-01-01T00:00:00.000Z', thumbnailUrl: `https://covers.openlibrary.org/b/id/${n}-M.jpg` });
const paper = (n, day) => ({ id: `internet_archive:paper-${n}`, platform: 'internet_archive', externalId: `paper-${n}`, kind: 'text', url: `https://archive.org/details/paper-${n}`, canonicalUrl: `https://archive.org/details/paper-${n}`, title: `The Daily Number ${n} ${day}: Vol 7 Iss ${n}`, publishedAt: `${day}T00:00:00.000Z`, fetchedAt: '2027-01-01T00:00:00.000Z', thumbnailUrl: `https://archive.org/services/img/paper-${n}` });
const sound = (n, of) => ({ id: `internet_archive:${of}-${n}`, platform: 'internet_archive', externalId: `${of}-${n}`, kind: 'audio', url: `https://archive.org/details/${of}-${n}`, canonicalUrl: `https://archive.org/details/${of}-${n}`, title: of === 'songs' ? `SONG NUMBER ${n}` : of === 'radio' ? `The Show ${n} - Single Episodes` : `Book ${n}, by A. Writer`, creator: of === 'songs' ? 'The Band, Somebody' : of === 'radio' ? 'Old Time Radio Researchers Group' : 'A. Writer', durationSeconds: of === 'songs' ? 189 : undefined, publishedAt: of === 'songs' ? '1942-01-01T00:00:00.000Z' : '1000-01-01T00:00:00.000Z', fetchedAt: '2027-01-01T00:00:00.000Z', thumbnailUrl: `https://archive.org/services/img/${of}-${n}` });
/** Silence, as long as is asked. */
function silence(seconds) {
  const size = seconds * 8000;
  const wav = Buffer.alloc(44 + size, 128);
  wav.write('RIFF', 0); wav.writeUInt32LE(36 + size, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22); wav.writeUInt32LE(8000, 24); wav.writeUInt32LE(8000, 28); wav.writeUInt16LE(1, 32); wav.writeUInt16LE(8, 34); wav.write('data', 36); wav.writeUInt32LE(size, 40);
  return wav;
}
function shelfOf(url) {
  const of = url.searchParams.get('of');
  if (['songs', 'radio', 'aloud'].includes(of)) {
    const items = range(10 * Number(url.searchParams.get('page') ?? 1), 24, (n) => sound(n, of));
    // (Blues are the same songs the other way round: two lists that overlap.)
    return JSON.stringify({ items: url.searchParams.get('sort') === 'blues' ? items.reverse() : items, next: '2', problem: null });
  }
  const page = Number(url.searchParams.get('page') ?? 1);
  const from = 100 * page + [...(url.searchParams.get('sort') ?? '')].length;
  return JSON.stringify({ items: of === 'books' ? range(from, 24, book) : range(from, 11, (n) => paper(n, url.searchParams.get('day') ?? '1935-03-01')), next: of !== 'day' && page < 3 ? String(page + 1) : null, problem: null });
}
/** What a list answers, and after how long. */
function answerOf(url) {
  const words = url.searchParams.get('q') ?? '';
  const page = url.searchParams.get('page');
  if (url.pathname.endsWith('/films')) {
    const shows = url.searchParams.get('part') === 'shows';
    const source = url.searchParams.get('source');
    if (source !== 'tmdb') return recorded(`films-${source}`) ?? JSON.stringify({ items: range(500, 12, (n) => clip(n)), next: null });
    if (words !== '') return recorded('films-find') ?? JSON.stringify({ items: range(shows ? 900 : 800, 6, (n) => film(n, shows ? 'tv' : 'movie')), next: null });
    return recorded(shows ? 'films-shows' : page === null ? 'films-movies' : 'films-movies-2') ?? JSON.stringify({ items: range((page === null ? 1 : 1 + 20 * (Number(page) - 1)) + (shows ? 300 : 0), 20, (n) => film(n, shows ? 'tv' : 'movie')), next: page === null ? '2' : null });
  }
  const place = url.searchParams.get('provider') ?? 'youtube';
  if (place === 'books') return JSON.stringify({ items: range(800, 12, book), statuses: [], nextCursor: null });
  return recorded(place === 'youtube' ? 'yt-daft' : 'pt-trains') ?? JSON.stringify({ items: range(place === 'youtube' ? 600 : 700, 20, (n) => clip(n, place)), statuses: [], nextCursor: null });
}
const COLOURS = ['#7a3b2e', '#2e5a7a', '#5a7a2e', '#7a2e6b', '#2e7a6a', '#8a7a2e'];
const cover = (address) => `<svg xmlns="http://www.w3.org/2000/svg" width="342" height="513"><rect width="342" height="513" fill="${COLOURS[[...address].reduce((sum, each) => sum + each.charCodeAt(0), 0) % 6]}"/></svg>`;

async function phone(browser, { query = '', still = false, before = null, at = null } = {}) {
  const context = await browser.newContext({ viewport: { width: WIDTH, height: HEIGHT }, deviceScaleFactor: PART === 'play' ? 1 : 2, userAgent: UA, isMobile: true, hasTouch: true, reducedMotion: still ? 'reduce' : 'no-preference' });
  await context.addInitScript(([worn, kept]) => {
    if (window.location.protocol !== 'http:') return;
    window.localStorage.setItem('debaser.tour.v2', 'skipped');
    window.localStorage.setItem('debaser.disc.turned.v1', '1');
    window.localStorage.setItem('debaser.disc.returned.v1', '1');
    window.localStorage.setItem('debaser.site.theme.v3', worn);
    if (kept !== null && window.localStorage.getItem('debaser.media.way.v1') === null) window.localStorage.setItem('debaser.media.way.v1', kept);
    // The site's one player keeps its element out of the page: whatever plays says so here.
    window.__sounds = [];
    const begin = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function play() {
      if (!window.__sounds.includes(this)) window.__sounds.push(this);
      return begin.call(this);
    };
    // How far things already drawn are pushed about.
    window.__moved = 0;
    window.__what = [];
    new PerformanceObserver((list) => {
      for (const each of list.getEntries()) {
        // (What goes away because another list was asked for has not jumped.)
        if (each.hadRecentInput || (each.sources ?? []).every((one) => one.currentRect.width === 0)) continue;
        // (The reader is a page of its own: its keys move as a book comes, and are not what is held here.)
        if (/\/read\//.test(window.location.pathname)) continue;
        window.__moved += each.value;
        // What moved, from where to where, and when: a red line that says nothing helps nobody.
        for (const { node, previousRect: a, currentRect: b } of (each.sources ?? []).slice(0, 2)) window.__what.push(`${Math.round(each.startTime)} ms ${each.value.toFixed(3)} ${node?.nodeName}.${String(node?.className ?? '').slice(0, 24)} in ${document.querySelector('.disc-root')?.dataset.near} ${Math.round(a.x)},${Math.round(a.y)} > ${Math.round(b.x)},${Math.round(b.y)}`);
      }
    }).observe({ type: 'layout-shift', buffered: true });
  }, [THEME, before === null ? null : JSON.stringify(before)]);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => {
    if (/https?:\/\/(?!localhost|127\.0\.0\.1)/.test(error.stack ?? '') && !(error.stack ?? '').includes(BASE)) return;
    errors.push(`${error.message} ${(error.stack ?? '').slice(0, 300)}`);
  });
  const asked = [];
  {
    const wait = Number(opt('--late', '150'));
    await page.route(/\/api\/web\/(films|search)\?/, async (route) => {
      const url = new URL(route.request().url());
      asked.push(`${url.pathname}${url.search}`);
      // (They come apart, as they do in life: series after films, PeerTube and the free films after YouTube.)
      const apart = url.searchParams.get('part') === 'shows' ? 2 : url.searchParams.get('provider') === 'peertube' || ['youtube', 'archive'].includes(url.searchParams.get('source')) ? 3 : 1;
      await sleep(wait * apart);
      await route.fulfill({ status: 200, contentType: 'application/json', body: answerOf(url) }).catch(() => undefined);
    });
    if (!['lookread', 'looklisten'].includes(PART)) {
      await page.route(/\/api\/web\/shelf\?/, async (route) => {
        const url = new URL(route.request().url());
        asked.push(`${url.pathname}${url.search}`);
        await sleep(wait);
        await route.fulfill({ status: 200, contentType: 'application/json', body: shelfOf(url) }).catch(() => undefined);
      });
      await page.route(/^https:\/\/(covers\.openlibrary\.org\/|archive\.org\/services\/img\/)/, (route) => route.fulfill({ status: 200, contentType: 'image/svg+xml', body: cover(route.request().url()) }));
    }
    if (['listen', 'sideways', 'record'].includes(PART))
      await page.route(/\/api\/web\/audio\//, async (route) => {
        const [, , , , , id, n] = new URL(route.request().url()).pathname.split('/');
        const song = id.startsWith('songs');
        await sleep(wait);
        // (A song is over in four seconds, so that one sees what comes after it.)
        if (n !== undefined) return route.fulfill({ status: 200, contentType: 'audio/wav', headers: { 'accept-ranges': 'bytes' }, body: silence(song && PART === 'listen' ? 4 : 120) }).catch(() => undefined);
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ title: id, creator: 'The Band', files: song ? [{ title: '', seconds: 189 }] : range(1, 5, (each) => ({ title: `Part ${each}`, seconds: 120 })) }) }).catch(() => undefined);
      });
    if (ANSWERS === '') await page.route(/^https:\/\/(image\.tmdb\.org|i\.ytimg\.com)\//, (route) => route.fulfill({ status: 200, contentType: 'image/svg+xml', body: cover(route.request().url()) }));
    // No outside player is opened for a drive but `play`: an empty page stands for it.
    if (PART !== 'play') await page.route(/^https:\/\/(vidsrc\.sh|vidlink\.pro|www\.nontongo\.win|www\.youtube-nocookie\.com|archive\.org)\//, (route) => (route.request().resourceType() === 'document' ? route.fulfill({ status: 200, contentType: 'text/html', body: '<body style="background:#123">' }) : route.continue()));
  }
  const cdp = await context.newCDPSession(page);
  await page.goto(`${BASE}${at ?? `/m/disc/media?try=m${query}`}`, { waitUntil: 'domcontentloaded', timeout: 90000 });
  if (at === null) await page.waitForSelector('.way', { timeout: 60000 });
  await page.waitForSelector('.disc-root[data-ready]', { timeout: 30000 });
  await page.addStyleTag({ content: 'nextjs-portal { display: none }' });
  const touch = (type, x, y, at) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }], ...(at === undefined ? {} : { timestamp: at / 1000 }) });
  const swipe = async (x0, y0, x1, y1, ms = 140) => {
    const from = Date.now();
    await touch('touchStart', x0, y0, from);
    for (let t = 0; t < 1; ) {
      await sleep(8);
      t = Math.min(1, (Date.now() - from) / ms);
      await touch('touchMove', x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, from + ms * t);
    }
    await touch('touchEnd', x1, y1, from + ms + 4);
  };
  /** A finger put down, drawn so far, and held there. */
  const pull = async (x0, y, x1) => {
    await touch('touchStart', x0, y, Date.now());
    for (let n = 1; n <= 12; n += 1) {
      await sleep(16);
      await touch('touchMove', x0 + ((x1 - x0) * n) / 12, y, Date.now());
    }
    return () => touch('touchEnd', x1, y, Date.now());
  };
  const shot = (name) => page.screenshot({ path: join(OUT, `${THEME === 'default' ? 'light' : THEME}-${WIDTH}-${name}.png`) });
  const scrolled = () => page.evaluate(() => Math.round(document.querySelector('.disc-page[data-up]')?.scrollTop ?? -1));
  return { context, page, cdp, errors, swipe, pull, shot, scrolled, asked };
}
const has = (page, selector) => page.locator(selector).count().then((n) => n > 0);

async function look(browser) {
  const p = await phone(browser);
  const { page, swipe, shot } = p;
  await sleep(1800);
  await shot('1-doors');
  await page.locator('.way-doors > button').first().tap();
  await sleep(2500);
  await shot('2-kino');
  await swipe(WIDTH * 0.8, HEIGHT * 0.5, WIDTH * 0.25, HEIGHT * 0.5);
  await sleep(1200);
  await shot('3-flipped');
  await swipe(WIDTH / 2, HEIGHT * 0.75, WIDTH / 2, HEIGHT * 0.1, 220);
  await sleep(1500);
  await shot('4-list');
  await page.locator('.way-film > button').nth(2).tap();
  await sleep(1200);
  await shot('5-film');
  await sleep(7500);
  await shot('6-film-stands');
  await page.goBack();
  await sleep(600);
  await page.locator('.way-line button', { hasText: 'Series' }).tap();
  await sleep(1500);
  await page.locator('.way-flip button').first().tap();
  await sleep(1000);
  await shot('7-series');
  await page.goBack();
  await sleep(500);
  await page.locator('.disc-page[data-up]').evaluate((each) => each.scrollTo(0, 0));
  await sleep(500);
  await shot('8-go-on');
  await page.locator('.way-line button', { hasText: 'By year' }).tap();
  await sleep(1200);
  await shot('9-years');
  await page.locator('.way-parts button', { hasText: 'YOUTUBE' }).tap();
  await sleep(2500);
  await shot('a-youtube');
  await page.locator('.disc-foot button', { hasText: 'FIND' }).tap();
  await page.keyboard.type('daft punk', { delay: 30 });
  await sleep(1800);
  await shot('b-find');
  await page.goBack();
  await sleep(500);
  await page.locator('.way-parts button', { hasText: 'ALL' }).tap();
  await sleep(2200);
  await shot('c-all');
  ok('no page errors', p.errors.length === 0, p.errors.slice(0, 2).join(' | ').slice(0, 400));
  await p.context.close();
}

async function hold(browser) {
  const p = await phone(browser);
  const { page, swipe, scrolled, errors, asked } = p;
  await sleep(1500);
  ok('first it asks what one wants to do', (await page.locator('.way-doors > button').count()) === 3);
  await page.locator('.way-doors > button').first().tap();
  await page.waitForSelector('.way-flip button', { timeout: 5000 });
  await sleep(600);
  // (Two touches: WATCH, and the film.)
  await page.locator('.way-flip button').first().tap();
  await sleep(700);
  ok('a film plays at the second touch of a first visit', await has(page, '.way-show'));
  ok('the player has its picture', await has(page, 'iframe[src^="https://vidsrc.sh/embed/movie/"], iframe[src^="https://vidlink.pro/movie/"]'));
  await sleep(1400);
  ok('a film that stands says what to press, at once', (await page.locator('.way-show-says').textContent())?.includes('Press ▶') === true);
  const tongue = () => page.locator('.way-tongues p').textContent();
  const plain = await tongue();
  await page.locator('.way-tongues select').selectOption('nl');
  await sleep(500);
  await page.screenshot({ path: join(OUT, `${THEME}-${WIDTH}-tongues.png`) });
  ok('it says in what language it was made, and its subtitles can be chosen', plain?.startsWith('Made in French. Subtitles: list inside its player.') === true && (await tongue()) === 'Made in French. Subtitles: starts in Dutch, if it has it. Sound: not said.' && (await has(page, 'iframe[src*="ds_lang=nl"][src*="autoplay=1"]')), `${plain} > ${await tongue()}`);
  await page.locator('.way-players button').nth(1).tap();
  await sleep(400);
  ok('another player says its own', (await tongue())?.includes('list inside its player') === true && !(await has(page, 'iframe[src*="ds_lang"]')), await tongue());
  await page.goBack();
  await sleep(500);
  ok("the phone's back leads to the list", !(await has(page, '.way-show')) && (await has(page, '.way-flip, .way-film')));
  ok('what was begun can be gone on with', (await page.locator('.way-goon button').count()) === 1);
  // Further down, a film, and back: the same spot.
  for (let n = 0; n < 3; n += 1) {
    await swipe(WIDTH / 2, HEIGHT * 0.7, WIDTH / 2, HEIGHT * 0.3);
    await sleep(900);
  }
  // (Until it stands: a touch on a rolling list only stops it.)
  for (let last = -1; last !== (await scrolled()); ) {
    last = await scrolled();
    await sleep(300);
  }
  const at = await scrolled();
  const foot = await page.locator('.disc-foot').boundingBox();
  ok('far down the list the way out is still there', at > 600 && foot !== null && foot.y < HEIGHT - 20, `${at}, ${Math.round(foot?.y ?? -1)}`);
  // The one in the middle of the screen, where a thumb is.
  const middle = await page.evaluate((y) => {
    const all = [...document.querySelectorAll('.way-film > button')];
    return all.findIndex((each) => each.getBoundingClientRect().top < y && each.getBoundingClientRect().bottom > y);
  }, HEIGHT * 0.45);
  await page.touchscreen.tap(WIDTH / 2, HEIGHT * 0.45);
  await sleep(700);
  const up = await has(page, '.way-show');
  if (up) await page.locator('.disc-foot button', { hasText: 'BACK' }).tap();
  await sleep(600);
  ok('a film far down, and back at the same spot', middle >= 0 && up && !(await has(page, '.way-show')) && Math.abs((await scrolled()) - at) <= 2, `${up ? 'opened' : 'NO FILM OPENED'}, ${at} > ${await scrolled()}`);
  // HOME and in again.
  await page.locator('.disc-page[data-up]').evaluate((each) => each.scrollTo(0, 0));
  await sleep(700);
  await page.locator('[data-disc-foot-home]').tap();
  const home = await page.waitForSelector('.disc-root[data-near="deck"]', { timeout: 5000 }).then(() => true, () => false);
  await sleep(500);
  await page.locator('.disc-name', { hasText: /^media$/i }).evaluate((each) => each.click());
  await page.waitForSelector('.disc-root[data-near="open"]', { timeout: 5000 }).catch(() => undefined);
  await sleep(1200);
  ok('HOME, and in again: still WATCH, no doors', home && (await has(page, '.way-parts')) && !(await has(page, '.way-doors')));
  // A series of 900 episodes: some of them stand there, the rest one turn away; season 2, episode 3.
  await page.locator('.way-line button', { hasText: 'Series' }).tap();
  await page.waitForFunction(() => document.querySelector('.way-flip button')?.textContent?.startsWith('Series'), null, { timeout: 5000 });
  await sleep(300);
  await page.locator('.way-flip button').first().tap();
  await sleep(700);
  const many = await page.locator('.way-numbers button').count();
  await page.locator('.way-episodes .way-words button', { hasText: 'Later' }).tap();
  await sleep(200);
  const turned = await page.locator('.way-numbers button').first().textContent();
  await page.locator('.way-episodes button', { hasText: 'Season 2' }).tap();
  await sleep(200);
  await page.locator('.way-numbers button').nth(2).tap();
  await sleep(500);
  ok('a long series, and any episode of it', many === 24 && turned === '25' && (await page.locator('.way-facts').first().textContent())?.startsWith('Season 2, episode 3') === true && (await has(page, 'iframe[src*="/2/3"]')), `${many}, ${turned}, ${await page.locator('.way-facts').first().textContent()}`);
  await page.goBack();
  await sleep(500);
  await page.locator('.way-line button', { hasText: 'Films' }).tap();
  await sleep(600);
  // FIND: its name and one touch.
  await page.locator('.disc-foot button', { hasText: 'FIND' }).tap();
  await page.keyboard.type('number 8', { delay: 25 });
  await page.waitForSelector('.way-find .way-film', { timeout: 5000 }).catch(() => undefined);
  await sleep(500);
  await page.locator('.way-find .way-film > button').first().tap();
  await sleep(600);
  ok('a name and one touch, and it plays', await has(page, '.way-show'));
  await page.goBack();
  await sleep(500);
  ok('back to what was found, with its words', (await has(page, '.way-find')) && (await page.locator('.way-find input').inputValue()) === 'number 8');
  await page.goBack();
  await sleep(500);
  ok('and back to the list', !(await has(page, '.way-find')));
  // Films of the 1940s: asked for by their years, not sifted out of what is popular now.
  await page.locator('.way-line button', { hasText: 'By year' }).tap();
  await sleep(600);
  await page.locator('.way-slide button', { hasText: '1940s' }).tap();
  await sleep(900);
  await page.screenshot({ path: join(OUT, `${THEME}-${WIDTH}-decades.png`) });
  ok('films of ten years at a time, four touches from anywhere in KINO', (await has(page, '.way-posters button')) && asked.some((each) => each.includes('decade=1940')), asked.filter((each) => each.includes('decade')).join(' '));
  await page.locator('.way-line button', { hasText: 'By year' }).tap();
  await sleep(400);
  // Videos, and only music videos.
  await page.locator('.way-parts button', { hasText: 'YOUTUBE' }).tap();
  await page.waitForSelector('.way-tube', { timeout: 5000 });
  await sleep(800);
  await page.locator('.way-slide button', { hasText: 'Music videos' }).tap();
  await sleep(400);
  const marks = await page.evaluate(() => [...document.querySelectorAll('.way-tube')].map((each) => each.querySelector('em') !== null));
  ok('MUSIC VIDEOS shows only what is marked as one', marks.length > 0 && marks.every(Boolean), `${marks.length}`);
  await page.locator('.way-parts button', { hasText: 'ALL' }).tap();
  await sleep(1500);
  ok('ALL holds films, series and videos', (await has(page, '.way-film')) && (await has(page, '.way-tube')));
  const wide = await page.evaluate(() => [...document.querySelectorAll('.disc-page[data-up]')].map((each) => each.scrollWidth - each.clientWidth));
  ok('nothing sideways', wide.every((each) => each <= 0), wide.join(','));
  const small = await page.evaluate(() => [...document.querySelectorAll('.way button, .way select, .disc-foot button')].filter((each) => each.offsetParent !== null).map((each) => [each.textContent?.slice(0, 18), Math.round(each.getBoundingClientRect().height)]).filter(([, h]) => h > 0 && h < 44));
  ok('every key 44 px', small.length === 0, JSON.stringify(small.slice(0, 4)));
  const moved = await page.evaluate(() => window.__moved);
  ok('nothing jumps as covers and lists arrive', moved < 0.05, `${moved.toFixed(3)} ${(await page.evaluate(() => window.__what)).slice(0, 8).join(' | ')}`);
  ok('no page errors', errors.length === 0, errors.slice(0, 2).join(' | ').slice(0, 400));
  ok('few questions asked', asked.length < 18, `${asked.length}`);
  await p.context.close();
}

const part = (page, name) => page.locator('.way-parts button', { hasText: name }).tap();

async function read(browser) {
  const p = await phone(browser);
  const { page, swipe, scrolled, errors } = p;
  await sleep(1500);
  ok("READ's door shows book covers", (await page.locator('.way-doors > button').nth(1).locator('.way-pic img').count()) >= 3);
  await page.locator('.way-doors > button').nth(1).tap();
  await page.waitForSelector('.way-news li a', { timeout: 5000 });
  await sleep(500);
  ok('READ opens with the headlines, two touches from a story', (await page.locator('.way-news b').count()) >= 6);
  const first = page.locator('.way-news .way-opens').first();
  ok('a story opens where it was written, in a tab of its own', (await first.getAttribute('target')) === '_blank' && /^https:/.test((await first.getAttribute('href')) ?? ''));
  await part(page, 'ESSAYS');
  await sleep(300);
  ok('essays say who wrote them and what about', (await page.locator('.way-essays li').count()) >= 4 && (await has(page, '.way-essays small')));
  const essays = await page.locator('.way-essays i').allTextContents();
  ok('no two essays after each other from one magazine', essays.length > 1 && essays[0].split(' · ')[1] !== essays[1].split(' · ')[1], essays.slice(0, 2).join(' / '));
  await part(page, 'BOOKS');
  await page.waitForSelector('.way-book', { timeout: 5000 });
  await page.locator('.way-slide button', { hasText: 'Fairy tales' }).tap();
  await page.waitForFunction(() => document.querySelector('.way-book b')?.textContent?.includes('105'), null, { timeout: 5000 }).catch(() => undefined);
  ok('a year nobody knows is not shown', !(await page.locator('.way-books i').allTextContents()).some((each) => each.includes('1000')));
  for (let n = 0; n < 3; n += 1) {
    await swipe(WIDTH / 2, HEIGHT * 0.7, WIDTH / 2, HEIGHT * 0.3);
    await sleep(900);
  }
  for (let last = -1; last !== (await scrolled()); ) {
    last = await scrolled();
    await sleep(300);
  }
  const at = await scrolled();
  await page.touchscreen.tap(WIDTH / 2, HEIGHT * 0.45);
  const inReader = await page.waitForURL(/\/m\/(disc\/)?read\/books/, { timeout: 30000 }).then(() => true, () => false);
  await sleep(2500);
  ok('a book opens here, in the reader', inReader && at > 400, page.url());
  await page.goBack();
  await page.waitForSelector('.disc-page[data-up] .way-book', { timeout: 15000 }).catch(() => undefined);
  await sleep(1500);
  ok('back from the reader: the same books, at the same spot', (await page.locator('.way-slide [aria-pressed="true"]').textContent()) === 'Fairy tales' && Math.abs((await scrolled()) - at) <= 2, `${at} > ${await scrolled()}, ${page.url()}`);
  await page.locator('.way-line button', { hasText: 'By year' }).tap();
  await sleep(400);
  ok('by year: a wall of covers under their years', (await has(page, '.way-posters .way-opens')) && (await page.locator('.way-read h3').last().textContent()) === 'Who knows when');
  await part(page, 'OLD PAPERS');
  await page.waitForSelector('.way-fronts .way-opens', { timeout: 5000 });
  await sleep(500);
  const named = await page.locator('.way-fronts b').last().textContent();
  ok('the papers of this day a hundred years ago, by their own names', (await page.locator('.way-read h3').first().textContent())?.startsWith('100 years ago today') === true && /^The Daily Number \d+$/.test(named ?? ''), `${await page.locator('.way-read h3').first().textContent()} / ${named}`);
  const year = await page.locator('.way-slide [aria-pressed="true"]').boundingBox();
  ok('its year stands in sight', year !== null && year.x >= 0 && year.x + year.width <= WIDTH, JSON.stringify(year));
  await page.locator('.way-line button', { hasText: 'Magazines' }).tap();
  await page.waitForFunction(() => document.querySelector('.way-fronts i') !== null, null, { timeout: 5000 }).catch(() => undefined);
  ok('magazines say when they came out', (await page.locator('.way-fronts i').first().textContent()) === 'March 1935');
  // FIND, in the part one is in.
  await part(page, 'BOOKS');
  await sleep(300);
  await page.locator('.disc-foot button', { hasText: 'FIND' }).tap();
  await page.keyboard.type('number', { delay: 25 });
  await page.waitForSelector('.way-find .way-book', { timeout: 8000 }).catch(() => undefined);
  await sleep(900);
  ok('FIND: books first, old papers under them', (await has(page, '.way-find .way-book')) && (await page.locator('.way-find h3').allTextContents()).includes('Old papers'), (await page.locator('.way-find h3').allTextContents()).join(','));
  await page.locator('.way-find .way-opens').first().tap();
  await page.waitForURL(/\/m\/(disc\/)?read\/books/, { timeout: 30000 }).catch(() => undefined);
  await sleep(1500);
  await page.goBack();
  await page.waitForSelector('.way-find input', { timeout: 15000 }).catch(() => undefined);
  await sleep(1000);
  ok('back to what was found, with its words', (await has(page, '.way-find')) && (await page.locator('.way-find input').inputValue()) === 'number');
  await page.goBack();
  await sleep(700);
  ok('and back to the books', !(await has(page, '.way-find')) && (await has(page, '.way-posters .way-opens')), page.url());
  await page.locator('.disc-foot button', { hasText: 'READ' }).tap();
  await sleep(500);
  ok('the foot brings the three again', (await page.locator('.way-doors > button').count()) === 3);
  await page.locator('.way-doors > button').nth(1).tap();
  await sleep(600);
  ok('and READ is where one was: BOOKS', (await page.locator('.way-parts [aria-pressed="true"]').textContent()) === 'BOOKS');
  for (const name of ['NEWS', 'ESSAYS', 'BOOKS', 'OLD PAPERS']) {
    await part(page, name);
    await sleep(600);
    const wide = await page.evaluate(() => [...document.querySelectorAll('.disc-page[data-up], .way-parts')].map((each) => each.scrollWidth - each.clientWidth));
    const small = await page.evaluate(() => [...document.querySelectorAll('.way button, .way a, .disc-foot button')].filter((each) => each.offsetParent !== null).map((each) => [each.textContent?.slice(0, 18), Math.round(each.getBoundingClientRect().height)]).filter(([, h]) => h > 0 && h < 44));
    ok(`${name}: nothing sideways, every key 44 px`, wide.every((each) => each <= 0) && small.length === 0, `${wide.join(',')} ${JSON.stringify(small.slice(0, 4))}`);
  }
  const moved = await page.evaluate(() => window.__moved);
  ok('nothing jumps as lists arrive', moved < 0.05, `${moved.toFixed(3)} ${(await page.evaluate(() => window.__what)).slice(0, 8).join(' | ')}`);
  ok('no page errors', errors.length === 0, errors.slice(0, 2).join(' | ').slice(0, 400));
  await p.context.close();
}

async function lookread(browser) {
  const p = await phone(browser);
  const { page, swipe, shot } = p;
  await sleep(9000);
  await shot('r1-doors');
  await page.locator('.way-doors > button').nth(1).tap();
  await sleep(2000);
  await shot('r2-news');
  await part(page, 'ESSAYS');
  await sleep(1000);
  await shot('r3-essays');
  await part(page, 'BOOKS');
  await sleep(7000);
  await shot('r4-books');
  await swipe(WIDTH / 2, HEIGHT * 0.75, WIDTH / 2, HEIGHT * 0.2, 220);
  await sleep(2500);
  await shot('r5-books-down');
  await page.locator('.disc-page[data-up]').evaluate((each) => each.scrollTo(0, 0));
  await page.locator('.way-line button', { hasText: 'By year' }).tap();
  await sleep(3000);
  await shot('r6-years');
  await part(page, 'OLD PAPERS');
  await sleep(12000);
  await shot('r7-papers');
  await page.locator('.way-line button', { hasText: 'Magazines' }).tap();
  await sleep(12000);
  await shot('r8-magazines');
  await page.locator('.disc-foot button', { hasText: 'FIND' }).tap();
  await page.keyboard.type('number', { delay: 30 });
  await sleep(9000);
  await shot('r9-find');
  ok('no page errors', p.errors.length === 0, p.errors.slice(0, 2).join(' | ').slice(0, 400));
  await p.context.close();
}

const playing = (page) => page.evaluate(() => window.__sounds.map((each) => ({ src: each.currentSrc.split('/audio/')[1] ?? '', at: each.currentTime, runs: !each.paused })).find((each) => each.src !== '') ?? null);

async function listen(browser) {
  const p = await phone(browser);
  const { page, errors } = p;
  await sleep(1500);
  await page.locator('.way-doors > button').nth(2).tap();
  await page.waitForSelector('.way-sound', { timeout: 5000 });
  await sleep(900);
  ok('LISTEN opens with songs, a music video after every third', (await page.evaluate(() => [...document.querySelectorAll('.way-sounds > li')].slice(0, 5).map((each) => each.className).join(' '))) === 'way-sound way-sound way-sound way-tube way-sound');
  ok('a name all in capitals is read as words', (await page.locator('.way-sound b').nth(0).textContent())?.includes('Song Number') === true);
  const t0 = Date.now();
  await page.locator('.way-sound > button').nth(1).tap();
  await page.waitForSelector('.way-sound[data-on]', { timeout: 3000 });
  const answered = Date.now() - t0;
  await page.waitForFunction(() => window.__sounds.some((each) => !each.paused && each.currentTime > 0.2), null, { timeout: 8000 }).catch(() => undefined);
  const first = await playing(page);
  ok('a song plays at a touch', first?.runs === true && first.src.startsWith('internet_archive/songs-11/0'), `${JSON.stringify(first)}, the row answered after ${answered} ms`);
  // (By itself, whenever the first is over: a slow computer may have heard most of it already.)
  await page.waitForFunction(() => window.__sounds.some((each) => !each.paused && each.currentSrc.includes('songs-12/0') && each.currentTime > 0.2), null, { timeout: 12000 }).catch(() => undefined);
  const second = await playing(page);
  ok('and the next one plays by itself', second?.runs === true && second.src.startsWith('internet_archive/songs-12/0'), JSON.stringify(second));
  ok('the row that is on says so', (await page.locator('.way-sound[data-on] em').textContent()) === 'Playing');
  await page.locator('.way-now button[aria-label="Pause"]').tap();
  await sleep(300);
  ok('the line above the foot pauses', (await playing(page))?.runs === false);
  await page.locator('.way-line button', { hasText: 'Music videos' }).tap();
  await sleep(900);
  const marks = await page.evaluate(() => [...document.querySelectorAll('.way-sounds > li')].map((each) => each.querySelector('em')?.textContent === 'Music video'));
  ok('the filter leaves music videos only', marks.length > 0 && marks.every(Boolean), `${marks.length}`);
  await page.locator('.way-tube button').first().tap();
  await sleep(800);
  ok('a music video plays at a touch', (await has(page, '.way-show-box')) && (await has(page, 'iframe[src*="youtube-nocookie.com"]')));
  await page.goBack();
  await sleep(500);
  // A book: a touch plays it and shows its chapters; then one is gone, and it goes on where it was.
  await part(page, 'READ ALOUD');
  await page.waitForSelector('.way-sound', { timeout: 5000 });
  await sleep(400);
  ok('a book read aloud bears its own name', (await page.locator('.way-sound span > b').first().textContent()) === 'Book 10');
  await page.locator('.way-sound > button').first().tap();
  await page.waitForSelector('.way-hear-parts button', { timeout: 6000 });
  await page.waitForFunction(() => window.__sounds.some((each) => !each.paused && each.currentTime > 0.2), null, { timeout: 8000 }).catch(() => undefined);
  await page.locator('.way-hear-parts button').nth(2).tap();
  await sleep(1500);
  await page.locator('.way-hear-keys button', { hasText: '+30' }).tap();
  await sleep(700);
  const chapter = await playing(page);
  ok('its third chapter, half a minute on', chapter?.runs === true && chapter.src === 'internet_archive/aloud-10/2' && chapter.at > 29, JSON.stringify(chapter));
  await sleep(5200);
  await page.goBack();
  await sleep(600);
  ok("the phone's back leads to the list, and it plays on", !(await has(page, '.way-hear')) && (await playing(page))?.runs === true);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.way-goon-sounds button', { timeout: 15000 }).catch(() => undefined);
  ok('asked for anew one level in, one stays in MEDIA', /\/media/.test(page.url()), page.url());
  await sleep(1500);
  ok('another day: READ ALOUD again, and the book to go on with', (await page.locator('.way-goon-sounds i').first().textContent({ timeout: 2000 }).catch(() => null))?.startsWith('Part 3, at 0:3') === true, await page.locator('.way-goon-sounds i').first().textContent({ timeout: 2000 }).catch(() => 'nothing'));
  await page.locator('.way-goon-sounds button').first().tap();
  await page.waitForFunction(() => window.__sounds.some((each) => !each.paused && each.currentTime > 29), null, { timeout: 8000 }).catch(() => undefined);
  const again = await playing(page);
  ok('one touch, and it reads on where it was', again?.src === 'internet_archive/aloud-10/2' && again.at > 29 && again.runs, JSON.stringify(again));
  await page.goBack();
  await sleep(500);
  // From the three doors: what one was in the middle of, whichever door it lies behind.
  await page.locator('.disc-foot button', { hasText: 'LISTEN' }).tap();
  await sleep(1200);
  const over = await page.evaluate(() => ({ goes: [...document.querySelectorAll('.way-all li i')].map((each) => each.textContent), doors: [...document.querySelectorAll('.way-doors > button')].every((each) => each.getBoundingClientRect().bottom <= window.innerHeight + 1) }));
  await page.screenshot({ path: join(OUT, `${THEME}-${WIDTH}-doors-goon.png`) });
  ok('over the three doors stands what one was in, a film, a clip or a book read aloud', over.goes.includes('Listen') && over.goes.includes('Watch') && over.doors, JSON.stringify(over));
  await page.locator('.way-all li', { hasText: 'Listen' }).locator('button').tap();
  await sleep(1800);
  ok('one touch there, and it reads on', (await has(page, '.way-hear')) && (await playing(page))?.runs === true, JSON.stringify(await playing(page)));
  await page.goBack();
  await sleep(500);
  await part(page, 'MUSIC');
  await sleep(600);
  await page.locator('.disc-foot button', { hasText: 'FIND' }).tap();
  await page.keyboard.type('number 1', { delay: 25 });
  await page.waitForSelector('.way-find .way-sound', { timeout: 8000 }).catch(() => undefined);
  await sleep(900);
  ok('FIND: songs and music videos, books read aloud under them', (await has(page, '.way-find .way-sound')) && (await page.locator('.way-find .way-line button').count()) === 3 && (await page.locator('.way-find h3').allTextContents()).join() === 'Read aloud,Radio', (await page.locator('.way-find h3').allTextContents()).join());
  const wide = await page.evaluate(() => [...document.querySelectorAll('.disc-page[data-up], .way-parts, .way-find-found')].map((each) => each.scrollWidth - each.clientWidth));
  const small = await page.evaluate(() => [...document.querySelectorAll('.way button, .way a, .disc-foot button')].filter((each) => each.offsetParent !== null).map((each) => [each.textContent?.slice(0, 18), Math.round(each.getBoundingClientRect().height)]).filter(([, h]) => h > 0 && h < 44));
  ok('nothing sideways, every key 44 px', wide.every((each) => each <= 0) && small.length === 0, `${wide.join(',')} ${JSON.stringify(small.slice(0, 4))}`);
  const moved = await page.evaluate(() => window.__moved);
  ok('nothing jumps as lists arrive', moved < 0.05, `${moved.toFixed(3)} ${(await page.evaluate(() => window.__what)).slice(0, 8).join(' | ')}`);
  ok('no page errors', errors.length === 0, errors.slice(0, 2).join(' | ').slice(0, 400));
  await p.context.close();
}

async function sideways(browser) {
  const p = await phone(browser);
  const { page, swipe, pull, shot, scrolled, errors } = p;
  const on = () => page.locator('.way-parts [aria-pressed="true"]').textContent();
  const after = (y = 0.7) => swipe(WIDTH * 0.8, HEIGHT * y, WIDTH * 0.25, HEIGHT * y).then(() => sleep(700));
  const before = (y = 0.7) => swipe(WIDTH * 0.25, HEIGHT * y, WIDTH * 0.8, HEIGHT * y).then(() => sleep(700));
  const name = async () => (await page.locator('.way-show h2').textContent({ timeout: 3000 }).catch(() => null)) ?? (await shot('s-lost'), `NOTHING OPEN ${errors.slice(0, 2).join(' | ')} ${(await page.evaluate(() => window.__touches ?? [])).slice(-12).join(' | ')}`);
  const down = async (times) => {
    for (let n = 0; n < times; n += 1) {
      await swipe(WIDTH / 2, HEIGHT * 0.75, WIDTH / 2, HEIGHT * 0.3);
      await sleep(900);
    }
    for (let last = -1; last !== (await scrolled()); ) {
      last = await scrolled();
      await sleep(300);
    }
  };
  await sleep(1500);
  await page.locator('.way-doors > button').first().tap();
  await page.waitForSelector('.way-flip button', { timeout: 5000 });
  await sleep(900);
  const flip = await page.locator('.way-flip').boundingBox();
  const inFlip = (flip.y + 80) / HEIGHT;
  await after(inFlip);
  ok('on a row that goes sideways itself, the row goes and the list stays', (await on()) === 'KINO' && (await page.locator('.way-flip').evaluate((each) => each.scrollLeft)) > 50);
  await down(2);
  const at = await scrolled();
  ok('up and down is up and down', at > 300 && (await on()) === 'KINO', String(at));
  await swipe(8, HEIGHT * 0.6, WIDTH * 0.7, HEIGHT * 0.6);
  await sleep(600);
  ok("from the very edge it is the phone's own back, not ours", (await on()) === 'KINO');
  await swipe(WIDTH * 0.5, HEIGHT * 0.6, WIDTH * 0.44, HEIGHT * 0.6, 300);
  await sleep(500);
  ok('a little way and let go: it stays, and nothing opens', (await on()) === 'KINO' && !(await has(page, '.way-show')) && (await page.locator('.way-goes').evaluate((each) => each.style.transform)) === '');
  const go = await pull(WIDTH * 0.8, HEIGHT * 0.6, WIDTH * 0.25);
  const card = await page.evaluate(() => { const each = document.querySelector('.way-aside'); const box = each.getBoundingClientRect(); return { says: each.textContent, sure: each.hasAttribute('data-sure'), in: box.left < window.innerWidth && box.right <= window.innerWidth + 1, goes: document.querySelector('.way-goes').getBoundingClientRect().left }; });
  await shot('s1-pulled');
  ok('the list goes along with the finger, and the name of the next comes in', card.says === 'YOUTUBE' && card.sure && card.in && card.goes < -100, JSON.stringify(card));
  await page.evaluate(() => { window.__touches = []; for (const type of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) document.addEventListener(type, (event) => window.__touches.push(`${type.slice(5)} ${Math.round((event.touches[0] ?? event.changedTouches[0]).clientX)} ${type === 'touchstart' ? `${event.target.nodeName}.${event.target.className}` : ''}`), true); });
  await page.evaluate(() => document.addEventListener('click', (event) => window.__touches.push(`CLICK ${event.target.textContent.slice(0, 30)}`), true));
  await go();
  await sleep(700);
  ok('let go: YOUTUBE, and the strip says so', (await on()) === 'YOUTUBE' && (await scrolled()) < 5, `${await on()} ${await scrolled()}`);
  await before();
  ok('back again: KINO, at the spot one left', (await on()) === 'KINO' && Math.abs((await scrolled()) - at) <= 4, `${at} > ${await scrolled()}, ${await on()} ${(await page.evaluate(() => window.__touches)).join(' | ')}`);
  await before();
  ok('before the first comes the last', (await on()) === 'ALL', await on());
  await after();
  // What plays: films by the list, a series by its episodes.
  await page.locator('.disc-page[data-up]').evaluate((each) => each.scrollTo(0, 0));
  await sleep(400);
  await page.locator('.way-flip button').nth(1).evaluate((each) => each.click());
  await sleep(700);
  const first = await name();
  await after();
  const second = await name();
  ok('a film, sideways: the next one of the list plays', second !== first && (await page.locator('iframe').evaluateAll((all, t) => all.some((each) => each.title === t), second)), `${first} > ${second}`);
  await before();
  ok('and back to the one before', (await name()) === first, await name());
  await before();
  const end = await pull(WIDTH * 0.25, HEIGHT * 0.7, WIDTH * 0.8);
  const says = await page.locator('.way-show .way-aside').textContent();
  await shot('s2-first');
  await end();
  await sleep(500);
  ok('before the first there is nothing, and it says so', says === 'This is the first' && (await has(page, '.way-show')), says);
  await page.goBack();
  await sleep(500);
  ok("the phone's back still leads to the list, in one", !(await has(page, '.way-show')) && (await on()) === 'KINO');
  await page.locator('.way-line button', { hasText: 'Series' }).tap();
  await page.waitForFunction(() => document.querySelector('.way-flip button')?.textContent?.startsWith('Series'), null, { timeout: 5000 });
  await sleep(300);
  await page.locator('.way-flip button').nth(1).evaluate((each) => each.click());
  await sleep(700);
  await after();
  ok('a series, sideways: its next episode', (await page.locator('.way-facts').first().textContent())?.startsWith('Season 1, episode 2') === true, await page.locator('.way-facts').first().textContent());
  await page.goBack();
  await sleep(500);
  // LISTEN.
  await page.locator('.disc-foot button', { hasText: 'WATCH' }).tap();
  await sleep(500);
  ok('to the doors by the key at the foot: no empty step is left behind', (await page.evaluate(() => window.history.state?.wayDepth ?? 0)) === 0);
  await page.locator('.way-doors > button').nth(2).tap();
  await page.waitForSelector('.way-sound', { timeout: 5000 });
  await sleep(900);
  const runs = (src) => page.waitForFunction((want) => window.__sounds.some((each) => !each.paused && each.currentSrc.includes(want) && each.currentTime > 0.1), src, { timeout: 8000 }).then(() => true, () => false);
  await page.locator('.way-sound > button').first().tap();
  await runs('songs-10/0');
  const line = await page.locator('.way-now-name').boundingBox();
  const inLine = (line.y + line.height / 2) / HEIGHT;
  await swipe(WIDTH * 0.55, HEIGHT * inLine, WIDTH * 0.15, HEIGHT * inLine);
  ok('the line of what is on, sideways: the next song', await runs('songs-11/0'));
  // (It sounds at once now: a thumb needs a moment more.)
  await sleep(600);
  await page.locator('.way-now-name').tap();
  await sleep(600);
  ok('opened: the song that is on, by its name', (await name()) === 'Song Number 11', await name());
  await after(0.8);
  ok('sideways: the next song, and it is shown', (await runs('songs-12/0')) && (await name()) === 'Song Number 12', await name());
  await before(0.8);
  ok('and the one before', (await runs('songs-11/0')) && (await name()) === 'Song Number 11', await name());
  await page.evaluate(() => window.__sounds.find((each) => !each.paused).dispatchEvent(new Event('ended')));
  await runs('songs-12/0');
  await sleep(300);
  ok('a song over: the next one is shown by itself', (await name()) === 'Song Number 12', await name());
  const slider = await page.locator('.way-hear input[type="range"]').boundingBox();
  await swipe(WIDTH * 0.2, slider.y + slider.height / 2, WIDTH * 0.8, slider.y + slider.height / 2);
  await sleep(600);
  ok('on the line of how far it is, it stays this song', (await name()) === 'Song Number 12');
  await page.goBack();
  await sleep(500);
  // Another list with the same songs in it, the other way round: what comes next is the next of the list one sees, by every way there is.
  await page.locator('.way-slide button', { hasText: 'Blues' }).tap();
  await page.waitForFunction(() => /33/.test(document.querySelector('.way-sound b')?.textContent ?? ''), null, { timeout: 5000 }).catch(() => undefined);
  await sleep(300);
  await page.locator('.way-sound > button').nth(2).tap();
  await runs('songs-31/0');
  await page.locator('.way-now button[aria-label="Next"]').tap();
  ok('two lists with the same songs: NEXT is the next of the one he sees', await runs('songs-30/0'), JSON.stringify(await playing(page)));
  await sleep(600);
  await page.locator('.way-now-name').tap();
  await sleep(600);
  await after(0.8);
  ok('a finger going sideways brings that one too', (await runs('songs-29/0')) && (await name()) === 'Song Number 29', await name());
  await page.evaluate(() => { const on = window.__sounds.find((each) => !each.paused); on.currentTime = on.duration - 0.4; });
  const went = await runs('songs-28/0');
  await sleep(300);
  const state = await page.locator('.way-hear [role="status"]').textContent();
  ok('and so does the end of the song: it plays, and says so', went && (await name()) === 'Song Number 28' && state === 'Playing', `${await name()}: ${state}`);
  await page.goBack();
  await sleep(500);
  await after();
  ok('MUSIC, sideways: RADIO', (await on()) === 'RADIO', await on());
  await page.waitForSelector('.way-sounds[data-large] .way-sound', { timeout: 5000 });
  await sleep(300);
  await page.locator('.way-sound > button').first().tap();
  await page.waitForSelector('.way-hear-parts button', { timeout: 6000 });
  await runs('radio-10/0');
  await after(0.8);
  ok('a radio show, sideways: its next part', (await runs('radio-10/1')) && (await page.locator('.way-hear-part').textContent())?.startsWith('2 of 5') === true);
  await page.goBack();
  await sleep(500);
  // READ, and FIND in it.
  await page.goBack();
  await sleep(700);
  ok("the phone's back from a view just chosen leads to the three doors", (await page.locator('.way-doors > button').count()) === 3, page.url());
  await page.locator('.way-doors > button').nth(1).tap();
  await page.waitForSelector('.way-news li a', { timeout: 5000 });
  await sleep(400);
  await after();
  ok('NEWS, sideways: ESSAYS, and no story opened', (await on()) === 'ESSAYS' && p.context.pages().length === 1, await on());
  await before();
  await page.locator('.disc-foot button', { hasText: 'FIND' }).tap();
  await page.keyboard.type('number', { delay: 25 });
  await page.waitForSelector('.way-find .way-book', { timeout: 8000 }).catch(() => undefined);
  await sleep(900);
  ok('FIND: what is not news is said in one line, and the books stand under it', (await has(page, '.way-find-not')) && !(await has(page, '.way-find .way-none')) && (await has(page, '.way-find .way-book')));
  await after();
  ok('FIND stays where it is', await has(page, '.way-find'));
  const wide = await page.evaluate(() => [...document.querySelectorAll('.disc-page[data-up]')].map((each) => each.scrollWidth - each.clientWidth));
  ok('nothing sideways at rest', wide.every((each) => each <= 0), wide.join(','));
  ok('no page errors', errors.length === 0, errors.slice(0, 2).join(' | ').slice(0, 400));
  await p.context.close();
  const q = await phone(browser, { still: true, before: { kind: 'read', parts: { read: 'books' }, begun: [], opened: [], heard: [], newsSeen: null } });
  await sleep(1500);
  const held = await q.pull(WIDTH * 0.8, HEIGHT * 0.6, WIDTH * 0.35);
  const rests = await q.page.locator('.way-goes').evaluate((each) => each.style.transform);
  await held();
  await sleep(300);
  ok('for who wants nothing to move: nothing does, and it turns', rests === '' && (await q.page.locator('.way-parts [aria-pressed="true"]').textContent()) === 'OLD PAPERS', rests);
  await q.context.close();
}

async function reader(browser) {
  const p = await phone(browser);
  const { page, errors, shot } = p;
  let none = false;
  // The book's name comes after a while, its pages after longer, as in life.
  await page.route(/\/api\/web\/book\/info/, async (route) => {
    await sleep(700);
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ item: { ...book(100), title: 'The Extraordinary and Most Surprising Adventures of a Person With a Very Long Name' } }) }).catch(() => undefined);
  });
  await page.route(/\/api\/web\/book\/epub/, async (route) => {
    await sleep(2200);
    if (none) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ noFreeCopy: { openLibraryUrl: 'https://openlibrary.org/works/OL1W' } }) }).catch(() => undefined);
    await route.fulfill({ status: 200, contentType: 'application/epub+zip', body: testEpub('A Made Up Book', (n) => `Chapter ${n}, in which a great many things happen to everybody at once`) }).catch(() => undefined);
  });
  // Where every key of the reader stands, in every frame there is one.
  await page.evaluate(() => {
    window.__keys = new Map();
    window.__went = [];
    const from = performance.now();
    const look = () => {
      for (const each of document.querySelectorAll('.disc-reader header :is(button, h1), .disc-reader footer :is(button, input)')) {
        const box = each.getBoundingClientRect();
        if (box.width === 0) continue;
        const name = (each.getAttribute('aria-label') ?? each.textContent ?? '').replace(/\d+/g, '').trim() || each.nodeName;
        const key = each.nodeName === 'H1' ? 'its name' : name;
        // (Within the reader: the page it stands on comes in from the side.)
        const root = document.querySelector('.disc-reader').getBoundingClientRect();
        const now = [Math.round(box.left - root.left), Math.round(box.top - root.top), Math.round(box.width), Math.round(box.height)];
        const was = window.__keys.get(key);
        if (was !== undefined && was.some((one, n) => Math.abs(one - now[n]) > 1)) window.__went.push(`${Math.round(performance.now() - from)} ms ${key} ${was} > ${now}`);
        window.__keys.set(key, now);
      }
      requestAnimationFrame(look);
    };
    look();
  });
  await page.locator('.way-doors > button').nth(1).tap();
  await part(page, 'BOOKS');
  await page.waitForSelector('.way-book', { timeout: 5000 });
  await page.locator('.way-book .way-opens').first().tap();
  await page.waitForSelector('.disc-reader header button', { timeout: 30000 });
  await sleep(300);
  await shot('b1-comes');
  const ready = await page.waitForFunction(() => document.querySelector('.disc-reader footer button')?.disabled === false, null, { timeout: 20000 }).then(() => true, () => false);
  await sleep(1500);
  await shot('b2-there');
  ok('the book is there', ready, page.url());
  await page.locator('.disc-reader footer button').last().tap();
  await sleep(1200);
  const { keys, went } = await page.evaluate(() => ({ keys: [...window.__keys].map(([name, at]) => `${name} ${at}`), went: window.__went }));
  ok('its keys stand still from the start', keys.length >= 8 && went.length === 0, went.length === 0 ? `${keys.length} keys` : went.slice(0, 14).join(' | '));
  const small = await page.evaluate(() => [...document.querySelectorAll('.disc-reader :is(header, footer) button')].map((each) => [each.textContent?.slice(0, 18), Math.round(each.getBoundingClientRect().height)]).filter(([, h]) => h < 44));
  ok('every key 44 px', small.length === 0, JSON.stringify(small));
  // One nobody may give away: the keys for what it has not stay where they are, quiet.
  none = true;
  await page.goBack();
  await page.waitForSelector('.disc-page[data-up] .way-book', { timeout: 15000 });
  await sleep(1200);
  await page.evaluate(() => { window.__keys.clear(); window.__went = []; });
  await page.locator('.way-book .way-opens').nth(1).tap();
  const said = await page.waitForFunction(() => document.querySelector('.disc-reader')?.textContent?.includes('NO FREE COPY'), null, { timeout: 30000 }).then(() => true, () => false);
  await sleep(800);
  await shot('b3-none');
  const still = await page.evaluate(() => window.__went.filter((each) => !/Page (back|forward)|INPUT/.test(each)));
  ok('a book nobody may give away: the same keys, in the same places', said && still.length === 0 && (await page.locator('.disc-reader header button').count()) === 7, still.slice(0, 8).join(' | '));
  ok('no page errors', errors.length === 0, errors.slice(0, 2).join(' | ').slice(0, 400));
  await p.context.close();
}

async function looklisten(browser) {
  const p = await phone(browser);
  const { page, shot } = p;
  await sleep(8000);
  await shot('l1-doors');
  await page.locator('.way-doors > button').nth(2).tap();
  await sleep(7000);
  await shot('l2-music');
  await page.locator('.way-sound > button').nth(1).tap();
  await sleep(6000);
  await shot('l3-playing');
  await page.locator('.way-now-name').tap();
  await sleep(1500);
  await shot('l4-song');
  await page.goBack();
  await sleep(400);
  await part(page, 'RADIO');
  await sleep(6000);
  await shot('l5-radio');
  await page.locator('.way-sound > button').first().tap();
  await sleep(7000);
  await shot('l6-show');
  await page.goBack();
  await sleep(400);
  await part(page, 'READ ALOUD');
  await sleep(6000);
  await shot('l7-aloud');
  await part(page, 'MUSIC');
  await page.locator('.way-slide button', { hasText: 'Hip hop' }).tap();
  await sleep(6000);
  await shot('l8-hiphop');
  await page.locator('.disc-foot button', { hasText: 'FIND' }).tap();
  await page.keyboard.type('louis armstrong', { delay: 30 });
  await sleep(7000);
  await shot('l9-find');
  ok('no page errors', p.errors.length === 0, p.errors.slice(0, 2).join(' | ').slice(0, 400));
  await p.context.close();
}

async function feel(browser) {
  const p = await phone(browser, { before: { kind: 'watch', parts: {}, begun: [] } });
  const { page, cdp, swipe } = p;
  await sleep(4000);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await page.evaluate(() => {
    window.__frames = [];
    let last = performance.now();
    const tick = (now) => {
      window.__frames.push(now - last);
      last = now;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  let late = 0;
  let all = 0;
  const measured = async (name, act, times = 3) => {
    await page.evaluate(() => void (window.__frames.length = 0));
    for (let n = 0; n < times; n += 1) await act(n);
    const frames = (await page.evaluate(() => window.__frames.slice(1))).sort((a, b) => a - b);
    const over = frames.filter((each) => each > 34).length;
    late += over;
    all += frames.length;
    console.log(`FEEL  ${name}: ${frames.length} pictures, ${over} late, 95th ${frames[Math.floor(frames.length * 0.95)]?.toFixed(1)} ms, longest ${frames.at(-1)?.toFixed(0)} ms`);
  };
  const flip = async () => {
    await swipe(WIDTH * 0.8, HEIGHT * 0.45, WIDTH * 0.25, HEIGHT * 0.45);
    await sleep(700);
  };
  const scroll = async () => {
    await swipe(WIDTH / 2, HEIGHT * 0.75, WIDTH / 2, HEIGHT * 0.25);
    await sleep(900);
  };
  await measured('flipping', flip, 5);
  await measured('scrolling films', scroll, 5);
  // How long until something answers a touch.
  const answers = async (name, select, want) => {
    const took = await page.evaluate(
      ([from, to]) =>
        new Promise((done) => {
          const started = performance.now();
          const look = () => (document.querySelector(to) !== null ? requestAnimationFrame(() => done(performance.now() - started)) : performance.now() - started > 3000 ? done(-1) : requestAnimationFrame(look));
          const all = [...document.querySelectorAll(from)];
          (all.find((each) => each.getBoundingClientRect().top > 60 && each.getBoundingClientRect().top < 500) ?? all[0]).click();
          look();
        }),
      [select, want],
    );
    console.log(`FEEL  ${name}: seen after ${took.toFixed(0)} ms`);
    return took;
  };
  await measured('opening a film', async () => {
    await answers('a touch on a film', '.way-film > button', '.way-show');
    await sleep(900);
    await page.evaluate(() => document.querySelector('.disc-foot button').click());
    await sleep(600);
  });
  await answers('YOUTUBE', '.way-parts button:nth-child(2)', '.way-tube, .way-waiting');
  await sleep(2500);
  await measured('scrolling videos', scroll, 5);
  ok('at most 1 late picture in 100', late / all <= 0.01, `${late} of ${all}`);
  await p.context.close();
}

async function play(browser) {
  const p = await phone(browser, { before: { kind: 'watch', parts: {}, begun: [] } });
  const { page } = p;
  const clock = async () => Math.max(-1, ...(await Promise.all(page.frames().map((frame) => Promise.race([frame.evaluate(() => [...document.querySelectorAll('video')].map((each) => each.currentTime)).catch(() => []), sleep(1200).then(() => [])])))).flat());
  let adverts = 0;
  p.context.on('page', (other) => {
    adverts += 1;
    other.close().catch(() => undefined);
  });
  await page.waitForSelector('.way-film > button', { timeout: 15000 });
  await sleep(1500);
  await page.locator('.way-film > button').nth(1).tap();
  await page.waitForSelector('.way-show', { timeout: 4000 });
  const title = await page.locator('.way-show h2').textContent();
  await sleep(6000);
  const said = await page.locator('.way-show-says').textContent();
  let touches = 0;
  while ((await clock()) < 0.5 && touches < 4) {
    const box = await page.locator('.way-show-box').boundingBox();
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    touches += 1;
    await sleep(5000);
  }
  const first = await clock();
  await sleep(4000);
  const second = await clock();
  ok('a film really runs in WATCH', second > first + 2, `"${title}": ${touches} touch(es) on its picture, ${adverts} advert(s), ${first.toFixed(1)} s > ${second.toFixed(1)} s; before it said "${said}", now "${await page.locator('.way-show-says').textContent()}"`);
  await p.shot('p-playing');
  await page.goBack();
  await sleep(1200);
  ok('and it can be gone on with, as far as it was', (await page.locator('.way-goon button').count()) >= 1, await page.evaluate(() => JSON.stringify(JSON.parse(window.localStorage.getItem('debaser.media.way.v1')).begun.map((each) => [each.thing.title, Math.round(each.at), Math.round(each.length ?? 0)]))));
  await p.context.close();
}

async function record(browser) {
  const near = (page) => page.evaluate(() => document.querySelector('.disc-root')?.dataset.near);
  const until = async (test, ms = 15000) => {
    for (const end = Date.now() + ms; Date.now() < end; await sleep(100)) if (await test()) return true;
    return false;
  };
  const UP = '.disc-page[data-up]';
  const doors = {
    WATCH: async (page) => {
      await page.locator('.way-flip button').first().tap();
      return [await until(() => has(page, '.way-show')), 2];
    },
    READ: async (page) => {
      await page.locator('.way-parts button', { hasText: 'BOOKS' }).tap();
      return [await until(() => has(page, '.way-book')), 1];
    },
    LISTEN: async (page) => {
      await page.locator('.way-sound > button').first().tap();
      return [await until(() => page.evaluate(() => window.__sounds.some((each) => !each.paused))), 1];
    },
  };
  for (const [door, goes] of Object.entries(doors)) {
    const { context, page, errors, shot } = await phone(browser, { at: '/m/disc' });
    await until(async () => (await near(page)) === 'deck');
    await page.locator('.disc-name', { hasText: /^MEDIA$/ }).evaluate((node) => node.click());
    const asks = await until(async () => (await near(page)) === 'open' && (await has(page, `${UP} .way-doors`)));
    await sleep(900);
    ok(`${door}: from the record, MEDIA asks what one wants to do`, asks && new URL(page.url()).search === '', page.url());
    if (door === 'WATCH') await shot('r0-doors');
    await page.locator('.way-doors > button', { has: page.getByText(door, { exact: true }) }).tap();
    await page.waitForSelector(`${UP} .way:not(.way-doors)`, { timeout: 15000 });
    await sleep(900);
    const [came, steps] = await goes(page);
    await sleep(900);
    await shot(`r-${door.toLowerCase()}`);
    ok(`${door}: and something is there, or plays, at the next touch`, came);
    for (let n = 1; n <= steps; n += 1) {
      await page.goBack();
      await sleep(900);
      const there = await has(page, `${UP} .way-doors`);
      ok(`${door}: back ${n} of ${steps} leads ${n === steps ? 'to the three' : 'to the list'}`, there === (n === steps) && (await near(page)) === 'open', page.url());
    }
    await page.goBack();
    ok(`${door}: and the next back to the whole record`, await until(async () => (await near(page)) === 'deck' && new URL(page.url()).pathname === '/m/disc'), page.url());
    ok(`${door}: no page errors`, errors.length === 0, errors.slice(0, 2).join(' | ').slice(0, 400));
    await context.close();
  }
  // What only the whole list has is a touch away in WATCH, and the phone's back leads to where one was.
  {
    const { context, page, scrolled, errors, shot } = await phone(browser, { at: '/m/disc/media' });
    await page.waitForSelector(`${UP} .way-doors`, { timeout: 60000 });
    await sleep(900);
    await page.locator('.way-doors > button', { hasText: 'WATCH' }).tap();
    await page.waitForSelector('.way-also a', { timeout: 15000 });
    await sleep(900);
    const theList = () => until(async () => (await has(page, `${UP} [data-phone-media]`)) && !(await has(page, `${UP} .way`)), 30000);
    const deep = () => page.evaluate(() => window.history.state?.wayDepth ?? 0);
    const inWatch = () => until(() => has(page, `${UP} .way-parts`));
    const small = await page.evaluate(() => [...document.querySelectorAll('.way-also a')].map((each) => each.getBoundingClientRect()).filter((each) => each.height < 44 || each.right > window.innerWidth).length);
    ok('the quiet line: every word 44 px high, and on the screen', small === 0);
    ok('and it is one line', (await page.evaluate(() => new Set([...document.querySelectorAll('.way-also a')].map((each) => Math.round(each.getBoundingClientRect().top))).size)) === 1);
    await shot('r-watch-list');
    const words = await page.locator('.way-also a').allTextContents();
    ok('it leads to what is live, to YOUR YOUTUBE and to everything', words.join() === 'Live,Your YouTube,Everything', words.join());
    const wants = { Live: '?live=1', 'Your YouTube': '?home=youtube', Everything: '?type=all' };
    for (const word of words) {
      await page.locator('.way-also a', { hasText: word }).tap();
      const came = await theList();
      await sleep(900);
      const at = new URL(page.url());
      const says = (await page.locator(`${UP} .phone-chip[aria-pressed="true"]`).allTextContents()).join();
      const wanted = word === 'Live' ? /LIVE NOW/ : word === 'Everything' ? /ALL/ : /YOUR YOUTUBE/;
      ok(`${word}: one touch, and it is there`, came && wanted.test(says), `${at.search} ${says}`);
      await shot(`r-${word.replace(/\W+/g, '-').toLowerCase()}`);
      await page.goBack();
      ok(`${word}: back leads to WATCH`, (await inWatch()) && wants[word] !== undefined && new URL(page.url()).search === '', page.url());
      await sleep(900);
      ok(`${word}: one step behind it the three, as before`, (await deep()) === 1, String(await deep()));
    }
    // FIND, everywhere, and back to FIND with its words, and to the same spot of the list under it.
    await page.evaluate(() => document.querySelector('.disc-page[data-up]').scrollTo({ top: 1200, behavior: 'instant' }));
    await sleep(600);
    const spot = await scrolled();
    await page.locator('.disc-foot button', { hasText: 'FIND' }).tap();
    await page.locator('.way-find input').fill('moon');
    await page.locator('.way-find .way-also a').waitFor({ timeout: 15000 });
    await page.locator('.way-find .way-also a').tap();
    const from = Date.now();
    const there = await theList();
    const box = there ? await page.locator(`${UP} #phone-media-search`).inputValue() : null;
    ok('FIND: everywhere, for the same words', box === 'moon', JSON.stringify({ there, box, ms: Date.now() - from, url: page.url(), ...(box === 'moon' ? {} : { shows: (await page.locator(UP).innerText()).slice(0, 160), line: await page.locator('.way-find .way-also a').first().boundingBox({ timeout: 500 }).catch(() => null) }) }));
    if (box !== 'moon') await shot('r-everywhere');
    await sleep(900);
    await page.goBack();
    ok('and back to FIND, with its words', (await until(() => has(page, '.way-find input'))) && (await page.locator('.way-find input').inputValue()) === 'moon');
    await sleep(900);
    await page.goBack();
    ok('back: the list', await until(async () => !(await has(page, '.way-find')) && (await has(page, `${UP} .way-parts`))));
    await sleep(600);
    ok('where one was in it', spot > 600 && Math.abs((await scrolled()) - spot) < 60, `${spot} > ${await scrolled()}`);
    await page.goBack();
    ok('back: the three', await until(() => has(page, `${UP} .way-doors`)));
    // The list cleans its own address while one uses it: it stays. And it has a way to the first page.
    await page.locator('.way-doors > button', { hasText: 'WATCH' }).tap();
    await page.waitForSelector('.way-also a', { timeout: 15000 });
    await sleep(600);
    await page.locator('.way-also a', { hasText: 'Live' }).tap();
    await theList();
    await sleep(900);
    // (An empty box searched: the list's own address is the plain one then.)
    await page.locator(`${UP} #phone-media-search`).fill('');
    await page.locator(`${UP} .phone-media-go`).tap();
    ok('its box emptied: the plain address', await until(() => new URL(page.url()).search === ''), page.url());
    await sleep(1200);
    ok('the list stays under the hand that uses it', await has(page, `${UP} [data-phone-media]`), page.url());
    await shot('r-list');
    await page.locator('[data-media-way]').tap();
    ok('its own line leads to the three, not to where one was', await until(() => has(page, `${UP} .way-doors`)), page.url());
    ok('no page errors', errors.length === 0, errors.slice(0, 2).join(' | ').slice(0, 400));
    await context.close();
  }
  // What asks for something has the list that answers it; `try=off` has it everywhere, for as long as the tab is open.
  const { context, page } = await phone(browser, { at: '/m/disc/media?q=moon&type=video' });
  const list = () => until(async () => (await has(page, `${UP} [data-phone-media]`)) && !(await has(page, `${UP} .way`)), 30000);
  const go = (address) => page.goto(`${BASE}${address}`, { waitUntil: 'domcontentloaded', timeout: 90000 });
  ok('a search address has the list', await list(), page.url());
  await go('/m/disc/media?type=video');
  ok('so has a kind (MY ROOM opens MEDIA on videos)', await list(), page.url());
  // (The lives are slow here: the feed waits a second for them, and says that it reads.)
  await page.route('**/api/web/live*', async (route) => {
    await sleep(6000);
    await route.continue().catch(() => undefined);
  });
  await page.addInitScript(() => {
    window.__blank = 0;
    const look = () => {
      const list = document.querySelector('.disc-page[data-up] [data-phone-media-list]');
      if (list !== null && list.querySelector('.phone-media-line, .phone-media-cards > li') === null) window.__blank += 1;
      setTimeout(look, 50);
    };
    look();
  });
  await go('/m/disc/media?type=all');
  ok('every kind: its cards come', await until(() => has(page, `${UP} .phone-media-cards > li`), 30000));
  const blank = await page.evaluate(() => window.__blank);
  ok('and it never stands empty without a word', blank <= 1, `${blank} looks`);
  await page.unroute('**/api/web/live*');
  await go('/m/disc/media');
  ok('the plain address asks first', await until(() => has(page, `${UP} .way`), 30000));
  await go('/m/disc/media?try=off');
  ok('try=off: the list', await list());
  // (The server's own page shows it before the phone has read a word: it is remembered a moment later.)
  await until(() => page.evaluate(() => window.sessionStorage.getItem('debaser.media.try') === 'off'), 30000);
  await go('/m/disc/media');
  ok('and still, at the plain address', await list());
  await go('/m/disc/media?try=m');
  ok('until try=m', await until(() => has(page, `${UP} .way`), 30000));
  await context.close();
}

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--mute-audio', ...(args.includes('--gpu') ? [] : ['--use-angle=swiftshader'])] });
  await { record, look, hold, read, lookread, listen, looklisten, reader, sideways, feel, play }[PART](browser).catch((error) => ok(`${PART}: ran to its end`, false, error.message.slice(0, 500)));
  await browser.close();
  console.log(bad === 0 ? 'ALL GOOD' : `${bad} FAILED`);
  process.exit(bad === 0 ? 0 : 1);
})();
