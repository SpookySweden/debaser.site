/*
 * THE DISC as what a phone gets by default (docs/disc.md, "The default"), against a LOCAL mock dev server only:
 *   node Temp/run-mock-drive.cjs scripts/drive-disc-default.cjs --part <table|walk|room> [--out] [--size 360x640] [--half 1|2]
 * Each part is its own run, so that they can go side by side. Pictures: Temp/shots/disc-default/.
 *
 *   table  every desktop address that is forwarded, and every window, opened as a phone: it lands on the record in one step, and
 *          what the record shows is what the older /m screen shows (their lines of words, read from both and compared)
 *   walk   home, a post and a reply by their links, a profile, a book, a letter, sign-in and its way back; out of each by the
 *          phone's own back, to the page one came from, in one press; then about inside the record and back the same way
 *   room   a real room by its link, its video playing
 * --out: signed out. --size: the phone's size (390x844 when left out).
 */
const { chromium } = require('playwright-core');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { findChrome, olderPhone } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const BASE = opt('--base', '').replace(/\/$/, '');
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE)) {
  console.error('drive-disc-default: local servers only');
  process.exit(2);
}
const PART = opt('--part', 'walk');
const OUT = args.includes('--out');
const HALF = Number(opt('--half', 0));
const [WIDTH, HEIGHT] = opt('--size', '390x844').split('x').map(Number);
const TAG = `${PART}-${OUT ? 'out' : 'in'}-${WIDTH}`;
const SHOTS = join(__dirname, '..', 'Temp', 'shots', 'disc-default');
mkdirSync(SHOTS, { recursive: true });
const PHONE_UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';

const results = [];
const ok = (name, pass, detail = '') => {
  results.push(pass);
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail === '' ? '' : `  -- ${detail}`}`);
};
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
async function until(ask, ms = 30000) {
  const from = Date.now();
  for (;;) {
    const said = await ask().catch(() => null);
    if (said || Date.now() - from > ms) return said;
    await sleep(100);
  }
}

// ------------------------------------------------------------------------------------------------ what is on the site
const now = new Date().toISOString();
const person = (id, name) => ({ id, email: `${id}@example.test`, displayName: name, createdAt: now, salt: 'drive', secretHash: 'drive' });
const ME = 'drive-c';
const post = (n, comments = []) => ({ id: `default-post-${n}`, title: `DRIVE POST ${n}`, body: `The words of drive post ${n}, long enough to be read as a post.`, author: { id: 'drive-b', displayName: 'DRIVE B' }, createdAt: new Date(Date.now() - n * 3600000).toISOString(), anchor: { kind: 'board', id: 'board-general', label: 'GENERAL BOARD', href: '/forum' }, tags: [], comments, origin: 'user' });
const SEED = {
  'debaser.auth.mock.v1': { users: [person('drive-b', 'DRIVE B'), person(ME, 'DRIVE C')], sessionUserId: OUT ? null : ME, bannedIds: [] },
  'debaser.tour.v2': 'skipped',
  'debaser.disc.turned.v1': '1',
  'debaser.lost-account.never.v1': '1',
  'debaser.forum.ugc.v2': { version: 2, pins: [], threads: [post(1, [{ id: 'default-reply-1', threadId: 'default-post-1', body: 'A reply with its own address.', author: { id: 'drive-b', displayName: 'DRIVE B' }, createdAt: now, tags: [] }]), post(2), post(3)] },
  'debaser.profile.mock.v1': { version: 1, profiles: Object.fromEntries([['drive-b', 'DRIVE B'], [ME, 'DRIVE C'], ['debaser-site', 'DEBASER']].map(([userId, displayName]) => [userId, { userId, displayName, bio: `The line of ${displayName}.`, tags: [], comments: [], updatedAt: now, privacySeen: true }])) },
};
const BOOK = 'books:OL1W-pg345';
const bookItem = (ref) => ({ id: ref, platform: 'books', externalId: ref.slice('books:'.length), kind: 'text', url: 'https://openlibrary.org/works/OL1W', canonicalUrl: 'https://openlibrary.org/works/OL1W', title: 'DRIVE BOOK', creator: 'DRIVE AUTHOR', publishedAt: '2020-01-01T00:00:00.000Z', fetchedAt: now, tags: [] });

const errors = [];
const isOutside = (url) => /^https?:$/.test(url.protocol) && !/^(localhost|127\.0\.0\.1)$/.test(url.hostname);
/** A phone; `older` is one that chose OLDER PHONE VIEW. */
async function phone(browser, older = false) {
  const context = await browser.newContext({ ...(older ? { storageState: olderPhone(BASE) } : {}), viewport: { width: WIDTH, height: HEIGHT }, deviceScaleFactor: 2, userAgent: PHONE_UA, isMobile: true, hasTouch: true, reducedMotion: 'reduce', extraHTTPHeaders: { 'sec-ch-ua-mobile': '?1' } });
  await context.route(isOutside, (route) => route.abort());
  await context.route('**/api/web/book/info?**', (route) => {
    const ref = new URL(route.request().url()).searchParams.get('ref');
    return ref !== null && ref.startsWith('books:') ? route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ item: bookItem(ref) }) }) : route.fallback();
  });
  await context.addInitScript((seed) => {
    if (window.location.protocol !== 'http:') return;
    if (window.localStorage.getItem('debaser.tour.v2') === null) for (const [key, value] of Object.entries(seed)) window.localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
    document.addEventListener('DOMContentLoaded', () => {
      const style = document.createElement('style');
      style.textContent = 'nextjs-portal { display: none !important; }';
      document.head.appendChild(style);
    });
  }, SEED);
  const page = await context.newPage();
  page.setDefaultTimeout(30000);
  page.on('pageerror', (error) => {
    errors.push(error.message.split('\n')[0]);
    console.log(`PAGE ERROR  ${String(error.stack ?? error.message).split('\n').slice(0, 2).join(' ')}`);
  });
  page.on('console', (message) => {
    if (message.type() === 'error' && /TypeError|RangeError|ReferenceError/.test(message.text())) console.log(`CONSOLE  ${message.text().split('\n')[0].slice(0, 200)}`);
  });
  return { context, page };
}
const at = (page) => { const url = new URL(page.url()); return decodeURIComponent(url.pathname + url.search); };
/**
 * How many times the server sends this address on, asked as this phone itself. (Not read off the browser: once the site's
 * service worker is in, it fetches a page itself, and the browser's record of the opening shows no forward.)
 */
async function sentOn(page, address) {
  let url = new URL(address, BASE);
  let steps = 0;
  while (steps < 5) {
    const answer = await page.request.get(url.href.split('#')[0], { maxRedirects: 0, timeout: 90000 });
    if (answer.status() < 300 || answer.status() >= 400) break;
    url = new URL(answer.headers().location, url);
    steps += 1;
  }
  return steps;
}
/** Opens an address as a link does, and says how many times it was sent on. */
async function open(page, address) {
  const steps = await sentOn(page, address);
  await page.goto(`${BASE}${address}`, { waitUntil: 'domcontentloaded', timeout: 90000 }).catch(() => page.goto(`${BASE}${address}`, { waitUntil: 'domcontentloaded', timeout: 90000 }));
  return steps;
}
const ready = (page) => page.waitForSelector('[data-disc][data-ready]', { timeout: 90000 });
const RECORD = '.disc-page[data-up]';
const OLDER = 'main.phone-screen, [data-phone-home], [data-phone-room]';
/** A page's words once they have stopped changing. */
async function wordsOf(page, selector) {
  let before = '';
  let same = 0;
  const end = Date.now() + 15000;
  while (Date.now() < end) {
    const text = await page.evaluate((each) => document.querySelector(each)?.innerText ?? '', selector).catch(() => '');
    same = text === before && text.trim() !== '' && !/(^|\n)\s*(LOADING|CHECKING YOUR SIGN IN|READING THE |ASKING THE )/.test(text) ? same + 1 : 0;
    before = text;
    if (same >= 4) break;
    await sleep(250);
  }
  return before;
}
/** What is read on both: whole lines, without case, clocks and counts that move. */
const lines = (text) => [...new Set(text.toUpperCase().split('\n').map((line) => line.replace(/[^A-Z ]+/g, ' ').replace(/\s+/g, ' ').trim()).filter((line) => line.length > 3))];
const look = (page, name) => page.screenshot({ path: join(SHOTS, `${TAG}-${name}.png`) });

// ------------------------------------------------------------------------------------------------ the parts
/** [address, drawn anew for the record: the words it must show instead of most of /m's] */
const TABLE = [
  ['/account'], ['/media', /WATCH[\s\S]*READ[\s\S]*LISTEN/],['/media?q=moon&type=video', /RESULTS FOR .MOON./], ['/stream', /NOBODY IS LIVE/], ['/forum', /DOWN TO THE VERY FIRST POST[\s\S]*THE FIRST POST\. NOTHING BEFORE IT/], ['/forum?view=activity&sort=new'], ['/comms'], ['/users'], ['/profile/drive-b'],
  ['/recommendations'], ['/projects'], ['/projects/debaser'], ['/concepts'], ['/notes'], ['/links'], ['/docs'], ['/docs?folder=shared'], ['/docs/doc-abcd1234'],
  ['/lore'], ['/lore/the-glass-corridor'], ['/discover?tag=space&view=list'], ['/files'], ['/files?kind=audio'], ['/read'], [`/read/${BOOK}?at=p12`],
  ['/comic'], ['/comic/1'], ['/comic/1/2'], [`/media/book/${BOOK}`], ['/leaguebot'],
  ['/forum?letter=l1'], ['/forum?reports=1'], ['/forum?desk=1'], ['/forum?arcade=1'], ['/forum?invite=i1'], ['/forum?watch=r1'], ['/forum?music=1'], ['/forum?queues=1'], ['/forum?search=DRIVE'],
];
const PARTS = {
  async table(browser) {
    const one = await phone(browser);
    const other = await phone(browser, true);
    const rows = TABLE.filter((_, index) => HALF === 0 || index % 2 === HALF - 1);
    for (const [address, anew] of rows) {
      const [steps] = await Promise.all([open(one.page, address), open(other.page, address)]);
      await ready(one.page).catch(() => null);
      const [record, older] = await Promise.all([wordsOf(one.page, RECORD), wordsOf(other.page, OLDER)]);
      const dial = await one.page.evaluate(() => [...document.querySelectorAll('.disc-name, .disc-part')].map((each) => each.textContent).join('\n')).catch(() => '');
      const [landed, there] = [at(one.page), at(other.page)];
      const wanted = lines(older);
      const all = lines(`${record}\n${dial}`).join('\n');
      const missing = wanted.filter((line) => !all.includes(line));
      const share = wanted.length === 0 ? 0 : 1 - missing.length / wanted.length;
      const same = landed === there.replace(/^\/m/, '/m/disc');
      const empty = /NOTHING HERE|THIS PAGE BROKE/.test(record) || record.trim() === '';
      const pass = steps === 1 && same && !empty && (anew === undefined ? share >= 0.7 : anew.test(record));
      // A red row keeps the older screen's picture beside the record's, so that the two can be looked at.
      if (!pass) await other.page.screenshot({ path: join(SHOTS, `${TAG}-${address.replace(/[^a-z0-9]+/gi, '-')}-older.png`), timeout: 10000 }).catch(() => console.log(`(no picture of the older screen for ${address})`));
      ok(address, pass, `${landed}, sent on ${steps} time, ${Math.round(share * 100)}% of ${wanted.length} lines of ${there}${missing.length > 0 ? `; not there: ${missing.slice(0, 5).map((line) => line.slice(0, 40)).join(' / ')}` : ''}`);
      await look(one.page, address.replace(/[^a-z0-9]+/gi, '-'));
    }
  },

  async walk(browser) {
    const { page } = await phone(browser);
    /** In by a link from another page, seen, and out again by one press of the phone's back. */
    const inAndOut = async (name, address, lands, shows) => {
      await page.goto(`${BASE}/app-icon-192.png`);
      const steps = await open(page, address);
      await ready(page);
      const there = await until(async () => lands.test(at(page)));
      const seen = await until(() => shows(page));
      await sleep(600);
      const wide = await page.evaluate(() => Math.max(document.scrollingElement.scrollWidth - window.innerWidth, ...[...document.querySelectorAll('.disc-page[data-up]')].map((each) => each.scrollWidth - each.clientWidth)));
      ok(`${name}: ${address} opens on the record in one step, nothing scrolls sideways`, steps === 1 && there === true && Boolean(seen) && wide <= 1, `${at(page)}, sent on ${steps} time, ${wide}px`);
      await look(page, name.replace(/[^a-z]+/gi, '-'));
      const landed = page.url();
      await page.goBack().catch(() => null);
      ok(`${name}: the phone's back leads out to where one came from, in one press`, (await until(async () => at(page) === '/app-icon-192.png', 8000)) === true, `${landed} then ${page.url()}`);
    };
    const says = (words) => (each) => each.evaluate(([selector, wanted]) => (document.querySelector(selector)?.innerText ?? '').includes(wanted), [RECORD, words]);
    await inAndOut('home', '/', /^\/m\/disc$/, (each) => each.evaluate(() => document.querySelector('[data-disc]')?.getAttribute('data-near') === 'deck' && document.querySelector('.disc-name[aria-current]')?.getClientRects().length === 1));
    await inAndOut('a post', '/forum#thread-default-post-2', /^\/m\/disc\/thread\/default-post-2$/, says('The words of drive post 2'));
    await inAndOut('a reply', '/forum#comment-default-reply-1', /^\/m\/disc\/thread\/default-post-1$/, says('A reply with its own address'));
    await inAndOut('a profile', '/profile/drive-b', /^\/m\/disc\/profile\/drive-b$/, says('The line of DRIVE B'));
    await inAndOut('a book', `/media/book/${BOOK}`, /^\/m\/disc\/media\/book\/books:OL1W-pg345$/, says('DRIVE BOOK'));
    await inAndOut('a ping', '/m/thread/default-post-3', /^\/m\/disc\/thread\/default-post-3$/, says('The words of drive post 3'));

    // About inside it, and back the same way.
    await open(page, '/');
    await ready(page);
    await sleep(500);
    const press = (words) => page.locator('.disc-name', { hasText: new RegExp(`^${words}$`) }).evaluate((node) => node.click());
    await press('FORUM');
    await until(async () => at(page) === '/m/disc/forum');
    const name = page.locator('.fp-post .fp-name').first();
    await name.waitFor();
    await name.click();
    const inside = await until(async () => /^\/m\/disc\/profile\//.test(at(page)));
    await page.goBack();
    const board = await until(async () => at(page) === '/m/disc/forum', 8000);
    await page.goBack();
    const deck = await until(async () => at(page) === '/m/disc' && (await page.getAttribute('[data-disc]', 'data-near')) === 'deck', 8000);
    ok('inside: FORUM, the person who wrote a post, and back by the phone to the board and to the whole record', inside === true && board === true && deck === true, at(page));

    if (!OUT) return;
    // Sign-in: from the record, and back to it.
    await open(page, '/account');
    await ready(page);
    await page.waitForSelector('form.phone-form');
    await page.fill('input[autocomplete="username"]', 'ADMIN1212');
    await page.fill('input[autocomplete="current-password"]', 'ADMIN1212');
    await page.locator('form.phone-form button[type="submit"]').evaluate((node) => node.click());
    const signed = await until(says('SIGN OUT').bind(null, page), 20000);
    ok('sign-in: ACCOUNT on the record signs in and stays there', Boolean(signed) && at(page) === '/m/disc/account', at(page));
    await look(page, 'signed-in');
    for (const [name, address] of [['#access_token', '/account#access_token=drive-not-a-token&token_type=bearer&expires_in=3600'], ['?code=', '/account?code=drive-not-a-code']]) {
      await open(page, '/app-icon-192.png');
      await open(page, address);
      await ready(page);
      const back = await until(says('SIGN OUT').bind(null, page), 20000);
      ok(`sign-in: Google's way back (${name}) lands on ACCOUNT on the record, signed in, its answer kept, no warning`, Boolean(back) && new URL(page.url()).pathname === '/m/disc/account' && page.url().includes(name.replace('?', '')) && (await page.locator('[data-sign-in-unfinished]').count()) === 0, page.url().slice(0, 80));
    }
    const fresh = await phone(browser);
    await open(fresh.page, '/account#error=access_denied&error_description=The+user+denied+the+request');
    await ready(fresh.page);
    const said = await until(() => fresh.page.textContent('[data-sign-in-unfinished]'), 20000);
    ok('sign-in: a refusal is said on the record, in Google\'s own words', /DIDN.T FINISH/i.test(said ?? '') && /user denied/.test(said ?? ''), at(fresh.page));
  },

  /** A lore page a signed-in member may write on: may they on the record too, as on the older screen? Said at 3 s and 15 s. */
  async lore(browser) {
    const saved = (each) => each.evaluate(() => document.querySelector('[data-doc-saved]')?.getAttribute('data-doc-saved') ?? 'no editor');
    for (const older of [false, true]) {
      const { page } = await phone(browser, older);
      await open(page, '/lore/the-glass-corridor');
      if (!older) await ready(page);
      await sleep(3000);
      const early = await saved(page);
      await sleep(12000);
      const late = await saved(page);
      ok(`${older ? 'the older screen' : 'the record'}: a signed-in member may write on a lore page`, late !== 'reading' && late !== 'no editor', `at 3 s ${early}, at 15 s ${late}`);
      await look(page, older ? 'lore-older' : 'lore-record');
    }
  },

  /** FORUM's sort keys on the record: there, swiped by a finger without the record turning, TOP pressed and how far back it looks; the tabs stay on the dial. */
  async sort(browser) {
    const { context, page } = await phone(browser);
    // POSTS on the record is one page in one order (docs/phone.md, "FORUM, one page"); the sorts are on the other three.
    await open(page, '/forum?view=gallery');
    await ready(page);
    const group = (label) => page.locator(`.disc-page[data-up] [role="group"][aria-label="${label}"]`);
    const row = (label) => group(label).locator('button');
    /** The keys that are drawn, and of those the ones wholly on the screen. */
    const drawn = (label) => row(label).evaluateAll((keys) => keys.filter((key) => key.getBoundingClientRect().width > 0).map((key) => key.textContent.trim()));
    const inView = (key) => key.evaluate((node) => { const box = node.getBoundingClientRect(); return box.width > 0 && box.left >= 0 && box.right <= window.innerWidth; });
    await until(async () => (await row('Sort').count()) > 0);
    await sleep(800);
    const sorts = await drawn('Sort');
    ok('forum: all six sort keys are on the record', sorts.length === 6, sorts.join(' / '));

    // A finger along the row: the row scrolls, the record stays where it is.
    const box = await group('Sort').boundingBox();
    const cdp = await context.newCDPSession(page);
    const y = box.y + box.height / 2;
    const touch = (type, x) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    await touch('touchStart', WIDTH - 40);
    for (let step = 1; step <= 10; step += 1) { await touch('touchMove', WIDTH - 40 - (step * (WIDTH - 80)) / 10); await sleep(20); }
    await touch('touchEnd', 0);
    await sleep(800);
    const moved = await group('Sort').evaluate((node) => node.scrollLeft);
    ok('forum: a finger along the sort row scrolls it, and the record does not turn', moved > 20 && at(page) === '/m/disc/forum?view=gallery', `scrolled ${moved}px, at ${at(page)}`);

    const top = row('Sort').filter({ hasText: /^TOP$/ });
    await top.click({ timeout: 10000 });
    await until(async () => (await drawn('Top of').catch(() => [])).length >= 6);
    await sleep(600);
    const frames = await drawn('Top of');
    const pressed = row('Top of').and(page.locator('[aria-pressed="true"]'));
    ok('forum: TOP is pressed and in sight, and how far back it looks is there with its choice in sight', (await top.getAttribute('aria-pressed')) === 'true' && (await inView(top)) && frames.length === 6 && (await inView(pressed)), `${at(page)}; ${frames.join(' / ')}`);
    await look(page, 'forum-top');
    ok('forum: the tabs stay on the dial, not in the page', (await drawn('Board')).length === 0, 'Board');
  },

  /** The desktop's moving background, fetched only where it is drawn (LazyBackdrops.tsx): still drawn on a computer, not on the record. */
  async desk(browser) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await context.route(isOutside, (route) => route.abort());
    const page = await context.newPage();
    page.on('pageerror', (error) => errors.push(error.message.split('\n')[0]));
    await page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded', timeout: 90000 });
    const drawn = await until(() => page.evaluate(() => { const canvas = document.querySelector('[data-backdrop-scene="cyclical"] canvas.backdrop-canvas'); return canvas !== null && canvas.clientWidth > 1000; }), 60000);
    ok('a computer: the moving background is on the board', drawn === true, at(page));
    await sleep(4000);
    await look(page, 'desktop-board');
    const { page: record } = await phone(browser);
    await open(record, '/');
    await ready(record);
    await sleep(2000);
    ok('a phone on the record: no moving background is mounted', (await record.locator('[data-backdrop-scene]').count()) === 0, at(record));
  },

  /** A real room: played by a computer's page in this browser, then opened by its link on the phone's. */
  async room(browser) {
    const { context, page } = await phone(browser);
    const samples = 8000 * 120;
    const sound = Buffer.alloc(44 + samples, 128);
    sound.write('RIFF', 0); sound.writeUInt32LE(36 + samples, 4); sound.write('WAVEfmt ', 8); sound.writeUInt32LE(16, 16); sound.writeUInt16LE(1, 20); sound.writeUInt16LE(1, 22);
    sound.writeUInt32LE(8000, 24); sound.writeUInt32LE(8000, 28); sound.writeUInt16LE(1, 32); sound.writeUInt16LE(8, 34); sound.write('data', 36); sound.writeUInt32LE(samples, 40);
    await context.route('**/__drive-media/**', (route) => {
      const range = /bytes=(\d+)-(\d*)/.exec(route.request().headers().range ?? '');
      const from = Number(range?.[1] ?? 0);
      const to = range?.[2] ? Math.min(Number(range[2]), sound.length - 1) : sound.length - 1;
      return route.fulfill({ status: range === null ? 200 : 206, contentType: 'audio/wav', headers: { 'Accept-Ranges': 'bytes', ...(range === null ? {} : { 'Content-Range': `bytes ${from}-${to}/${sound.length}` }) }, body: sound.subarray(from, to + 1) });
    });
    await context.addInitScript(() => {
      if (window.location.protocol === 'http:') window.localStorage.setItem('debaser.media.items.v1', JSON.stringify([{ id: 'default-room-1', kind: 'video', bucket: '', path: '', src: `${window.location.origin}/__drive-media/one.wav`, sha256: 'default-room-1', bytes: 1, mime: 'video/webm', length: '2:00', title: 'DRIVE ROOM ONE', credit: 'THE DRIVE', tags: [], source: 'upload', uploadedBy: null, uploadedByLabel: 'THE DRIVE', createdAt: new Date().toISOString() }]));
    });
    const desk = await context.newPage();
    await desk.setViewportSize({ width: 1440, height: 900 });
    await open(desk, '/files?kind=video&layout=desktop');
    const title = 'DRIVE ROOM ONE';
    await until(() => desk.evaluate((wanted) => {
      const play = document.querySelector(`button[aria-label='Play "${wanted}" here']`);
      if (play !== null) { play.click(); return true; }
      const shut = [...document.querySelectorAll('button[aria-expanded="false"]')];
      (shut.find((each) => each.textContent.includes(wanted)) ?? shut.find((each) => each.textContent.includes('[+] VIDEOS')))?.click();
      return false;
    }, title), 60000);
    const roomId = await until(() => desk.evaluate(() => {
      const tables = JSON.parse(localStorage.getItem('debaser.watch.v1'));
      const room = tables.rooms.find((each) => each.origin === 'music' && each.endedAt === null);
      if (room === undefined) return null;
      Object.assign(room, { isPublic: true, updatedAt: new Date().toISOString() });
      localStorage.setItem('debaser.watch.v1', JSON.stringify(tables));
      return room.id;
    }), 30000);
    await page.goto(`${BASE}/app-icon-192.png`);
    const steps = await open(page, `/forum?watch=${encodeURIComponent(String(roomId))}`);
    await ready(page);
    const playing = await until(() => page.evaluate(() => { const video = document.querySelector('[data-phone-room] video[data-watch-video]'); return video !== null && video.currentTime > 1 && /one\.wav$/.test(video.currentSrc || video.src); }), 40000);
    ok('a room by its link opens on the record in one step, its video on', steps === 1 && at(page) === `/m/disc/room/${roomId}` && playing === true, `${at(page)}, sent on ${steps} time, on ${playing}`);
    await look(page, 'room');
    await page.goBack().catch(() => null);
    ok("a room: the phone's back leads out to where one came from", (await until(async () => at(page) === '/app-icon-192.png', 8000)) === true, page.url());
    // Said, not judged: what the room was when it did not play, the record a second time, and then the same link on the
    // older phone screen, so that a fault of the room's own, or of its timing, is not laid on the record.
    if (playing !== true) {
      console.log(`ROOM  after the failure it holds ${await page.evaluate((id) => { const room = JSON.parse(localStorage.getItem('debaser.watch.v1')).rooms.find((each) => each.id === id); return JSON.stringify({ isPublic: room?.isPublic, privacy: room?.privacy, origin: room?.origin, host: room?.hostId ?? null, ended: room?.endedAt ?? null }); }, roomId)}`);
      await open(page, `/forum?watch=${encodeURIComponent(String(roomId))}`);
      await ready(page);
      const again = await until(() => page.evaluate(() => { const video = document.querySelector('[data-phone-room] video[data-watch-video]'); return video !== null && video.currentTime > 1; }), 40000);
      console.log(`ROOM  the record a second time: video on ${again === true}`);
    }
    await context.addCookies(olderPhone(BASE).cookies);
    await open(page, `/forum?watch=${encodeURIComponent(String(roomId))}`);
    const beside = await until(() => page.evaluate(() => { const video = document.querySelector('[data-phone-room] video[data-watch-video]'); return video !== null && video.currentTime > 1; }), 40000);
    console.log(`BESIDE  ${at(page)}: video on ${beside === true}; says ${JSON.stringify((await page.evaluate(() => document.querySelector('[data-phone-room]')?.innerText ?? '')).slice(0, 120))}`);
    // And the desktop's own window for the same link, in this same browser.
    await open(desk, `/forum?watch=${encodeURIComponent(String(roomId))}&layout=desktop`);
    const onDesk = await until(() => desk.evaluate(() => [...document.querySelectorAll('video[data-watch-video]')].some((video) => video.currentTime > 1)), 40000);
    console.log(`BESIDE  the desktop: video on ${onDesk === true}${(await desk.evaluate(() => document.body.innerText)).includes('NO SUCH STREAM') ? '; it says NO SUCH STREAM' : ''}`);
  },
};

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
  try {
    await PARTS[PART](browser);
  } catch (error) {
    ok('the drive ran to its end', false, String(error.stack).split('\n').slice(0, 3).join(' '));
  }
  await browser.close();
  ok('no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
  const bad = results.filter((each) => !each).length;
  console.log(`\ndrive-disc-default ${TAG}: ${results.length - bad}/${results.length} passed`);
  process.exit(bad === 0 ? 0 : 1);
})();
