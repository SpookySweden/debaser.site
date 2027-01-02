/* eslint-disable @typescript-eslint/no-require-imports */
/*
 * NOTES ON VIDEOS (app/lib/video-notes/), in a real browser against a LOCAL mock server only, on the desktop (1366x768) and as a phone (390x844):
 *   node Temp/run-mock-drive.cjs scripts/drive-video-notes.cjs [--only desktop|phone] [--theme dark|default]
 * OFF      without the switch nothing of it is on the page, loaded or kept
 * WATCHED  a video watched is found again after a reload and goes on where it was
 * NOTE     the video waits, the note is kept at the second the player stands at, and the video goes on
 * JUMP     a press on a note takes the video to its second
 * RELOAD   the note is there after a reload, found by a word of it, and a press plays from its second
 * TAKE     taken away it is gone for good; UNDO puts it back; a video off the list with its notes the same
 * BEGUN    until a video runs the keys are away from the line under it that says how to start it; a player that never says its time has them after 20 s
 * LEFT     signing out leaves nothing to see; signed in again it is all there
 * NO ORDERS a player that takes none is not moved: the page says where to go
 * DRAW     the video waits under a sheet that lies exactly on the picture; what is drawn is kept at its second in parts of the picture,
 *          comes back by itself when the video runs over it or is put on it, once, for 4 s, on the same spot at another size;
 *          PUT AWAY takes it off at once, COME BACK: NO keeps it away; nothing comes while one draws
 * QUICK    (--part quick, and in every run on the phone) ten strokes begun within 50 ms of DRAW, from the left edge too, and twenty strokes each followed
 *          at once by DONE: none closes the film, none is lost
 * CLEAR    nothing of it lies over the player, its keys are 48 px, its words 16 px, and the keys', the titles' and the notes' own 18 px, nothing is pushed sideways
 * On the phone a video plays in the site's one player, on the desktop on the screen of one's own room: PLAY on a row goes there.
 * `--part real`: the same with YouTube's own player and one long-lived film, as a phone, muted, at home only (an embed does not play on GitHub's
 * computers): what the stand-ins may have got wrong.
 *   node Temp/run-mock-drive.cjs scripts/drive-video-notes.cjs --gpu --part real
 * Pages of our own stand in for the outside players: they say their time once a second and take the orders the real ones take; in the
 * room it is the drives' own stand-in for YouTube (youtube-stand-in.cjs).
 */
const { chromium } = require('playwright-core');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { findChrome } = require('./browser.cjs');
const { YOUTUBE_STAND_IN } = require('./youtube-stand-in.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const BASE = opt('--base', 'http://localhost:3362').replace(/\/$/, '');
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE)) throw new Error('local servers only');
const ONLY = opt('--only', '');
const THEME = opt('--theme', 'dark');
const REAL = opt('--part', '') === 'real';
const OUT = join(__dirname, '..', 'Temp/shots/video-notes');
mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
let where = '';
let bad = 0;
const ok = (name, pass, detail = '') => {
  if (!pass) bad += 1;
  console.log(`${pass ? 'ok   ' : 'FAIL '} ${where}: ${name}${detail === '' ? '' : `  -- ${detail}`}`);
};
async function until(ask, ms = 15000) {
  for (const end = Date.now() + ms; ; await sleep(100)) {
    const answer = await ask().catch(() => null);
    if (answer || Date.now() > end) return answer;
  }
}

/** The outside player: YouTube's words, or VidSrc's, which hears nothing. It begins where its address says, else at 95 s. */
const PLAYER = `<!doctype html><title>player</title><body style="margin:0;background:#246;color:#fff;font:700 28px sans-serif;display:grid;place-items:center;height:100vh"><p id="t"></p><script>
const asked = new URLSearchParams(location.search), tube = location.hostname.includes('youtube');
// (Our film player waits to be pressed; the third one never says anything.)
const silent = location.hostname.includes('nontongo');
let at = Number(asked.get('start') ?? asked.get('startAt') ?? 95), from = performance.now(), runs = tube;
window.begin = () => { from = performance.now(); runs = true; };
window.now = () => at + (runs ? (performance.now() - from) / 1000 : 0);
window.runs = () => runs;
window.jump = (to) => { at = to; from = performance.now(); setTimeout(say, 150); };
const say = () => {
  if (silent || (!tube && !runs)) return;
  t.textContent = now().toFixed(1) + (runs ? '' : ' II');
  parent.postMessage(tube ? JSON.stringify({ event: 'infoDelivery', info: { currentTime: now(), duration: 1800, playerState: runs ? 1 : 2 } }) : { type: 'PLAYER_EVENT', data: { player_progress: now(), player_duration: 5400, player_status: 'playing' } }, '*');
};
addEventListener('message', (event) => {
  if (!tube) return;
  let said; try { said = JSON.parse(event.data); } catch { return; }
  const go = (to, on) => { at = to; runs = on; from = performance.now(); };
  if (said.func === 'pauseVideo') go(now(), false);
  else if (said.func === 'playVideo') go(now(), true);
  else if (said.func === 'seekTo') go(said.args[0], runs);
  else if (said.event !== 'listening') return;
  setTimeout(say, 150);
});
setInterval(say, 1000);
</script>`;
const clip = (n) => ({
  id: `youtube:mendbike${n}`, platform: 'youtube', externalId: `mendbike${n}`, kind: 'video', url: `https://www.youtube.com/watch?v=mendbike${n}`, canonicalUrl: `https://www.youtube.com/watch?v=mendbike${n}`, title: `How to mend a bicycle, part ${n}`, creator: 'A Channel', durationSeconds: 1800,
  thumbnailUrl: `https://i.ytimg.com/vi/mendbike${n}/hqdefault.jpg`, embedUrl: `https://www.youtube-nocookie.com/embed/mendbike${n}`, publishedAt: '2026-12-01T00:00:00.000Z', fetchedAt: '2027-01-01T00:00:00.000Z',
});
const film = (n) => ({
  id: `media:tmdb-movie-${n}`, platform: 'kino', externalId: `tmdb-movie-${n}`, kind: 'video', url: `https://www.themoviedb.org/movie/${n}`, canonicalUrl: `https://www.themoviedb.org/movie/${n}`, title: `Film number ${n}`, publishedAt: '1999-05-01T00:00:00.000Z', fetchedAt: '2027-01-01T00:00:00.000Z',
  thumbnailUrl: `https://image.tmdb.org/t/p/w342/movie${n}.jpg`,
  media: { type: 'movie', tmdbId: n, copies: [], details: { title: `Film number ${n}`, date: '1999-05-01', overview: 'Somebody wants something, and somebody else does not want them to have it.', genres: ['Crime'], language: 'en', runtimeMinutes: 90 } },
});
/** Detour, 1945: free to all, and on YouTube for years. */
const REAL_FILM = { ...clip(0), id: 'youtube:FJRAcsgrFV4', externalId: 'FJRAcsgrFV4', url: 'https://www.youtube.com/watch?v=FJRAcsgrFV4', canonicalUrl: 'https://www.youtube.com/watch?v=FJRAcsgrFV4', title: 'Detour', embedUrl: 'https://www.youtube-nocookie.com/embed/FJRAcsgrFV4', thumbnailUrl: 'https://i.ytimg.com/vi/FJRAcsgrFV4/hqdefault.jpg', durationSeconds: 4080 };
const list = (make, from) => JSON.stringify({ items: Array.from({ length: 12 }, (_, n) => make(from + n)), statuses: [], next: null, nextCursor: null });
const STILL = '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180"><rect width="320" height="180" fill="#7a3b2e"/></svg>';

const phone = () => where.startsWith('phone');
const USER = '00000000-0000-4000-8000-0000000000b7';

async function visit(browser) {
  const context = await browser.newContext(
    phone()
      ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36' }
      : { viewport: { width: 1366, height: 768 } },
  );
  await context.addInitScript(LOOKOUT);
  await context.addInitScript(
    ([theme, id]) => {
      if (window.location.protocol !== 'http:') return;
      const keep = (name, value) => window.localStorage.getItem(name) === null && window.localStorage.setItem(name, value);
      for (const [name, value] of Object.entries({ 'debaser.lost-account.never.v1': '1', 'debaser.tour.v2': 'skipped', 'debaser.disc.turned.v1': '1', 'debaser.disc.returned.v1': '1', 'debaser.site.theme.v3': theme, 'debaser.site.theme.v2': theme })) keep(name, value);
      window.__youtubeLength = 1800;
      const user = { id, email: 'test-drive@debaser.site', displayName: 'TEST DRIVE', createdAt: '2026-12-01T00:00:00.000Z', salt: '', secretHash: '', hidden: true };
      // (Its privacy first look, which would lie over the page, is seen already.)
      keep('debaser.profile.mock.v1', JSON.stringify({ version: 1, profiles: { [id]: { userId: id, displayName: 'TEST DRIVE', bio: '', tags: [], comments: [], updatedAt: '2026-12-01T00:00:00.000Z', privacySeen: true } } }));
      keep('debaser.auth.mock.v1', JSON.stringify({ users: [user], sessionUserId: id, bannedIds: [] }));
    },
    [THEME, USER],
  );
  // (With the real player nothing outside is answered here but the search.)
  if (!REAL) await context.route(/^https:\/\//, (route) => {
    const url = route.request().url();
    if (/^https:\/\/(www\.youtube-nocookie\.com|vidsrc\.sh|www\.nontongo\.win)\//.test(url)) return route.fulfill({ status: 200, contentType: 'text/html', body: PLAYER });
    if (url.startsWith('https://www.youtube.com/iframe_api')) return route.fulfill({ status: 200, contentType: 'text/javascript', body: YOUTUBE_STAND_IN });
    if (route.request().resourceType() === 'image') return route.fulfill({ status: 200, contentType: 'image/svg+xml', body: STILL });
    return route.abort();
  });
  await context.route(/\/api\/web\/(films|search)\?/, (route) => {
    const url = new URL(route.request().url());
    if (REAL) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ items: url.searchParams.get('provider') === 'youtube' ? [REAL_FILM] : [], statuses: [], next: null, nextCursor: null }) });
    const films = url.pathname.endsWith('/films') && url.searchParams.get('source') === 'tmdb';
    if (url.pathname.endsWith('/search') && url.searchParams.get('provider') !== 'youtube') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ items: [], statuses: [], nextCursor: null }) });
    return route.fulfill({ status: 200, contentType: 'application/json', body: films ? list(film, 601) : list(clip, url.searchParams.get('source') === 'archive' ? 500 : 100) });
  });
  const page = await context.newPage();
  const errors = [];
  const loaded = [];
  page.on('pageerror', (error) => errors.push(error.message.slice(0, 300)));
  // (A piece of the page that breaks is taken away by itself and says so only here.)
  page.on('console', (said) => said.type() === 'error' && /video-notes|Maximum update|getSnapshot/.test(said.text()) && errors.push(said.text().slice(0, 300)));
  page.on('request', (request) => /video-notes_(VideoNotes|NotesPage|WatchedList)_/.test(request.url()) && loaded.push(request.url()));
  return { context, page, errors, loaded };
}

const press = (at) => (phone() ? at.tap({ timeout: 15000 }) : at.click({ timeout: 15000 }));
const KEYS = '[data-video-notes-keys]';
const PAGE = '[data-video-notes-page]';

async function go(page, extra = '') {
  await page.goto(`${BASE}${phone() ? '/m/disc/media?try=m' : '/media?'}${extra}`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForSelector(phone() ? '.disc-root[data-ready]' : 'main [data-scroll-pane="page"]', { timeout: 120000 });
  await page.addStyleTag({ content: 'nextjs-portal { display: none }' });
  await sleep(2500);
}

/** A YouTube video put on the way anybody would. */
async function watch(page, name = 'How to mend') {
  if (phone()) {
    const doors = page.locator('.way-doors > button');
    if ((await doors.count()) > 0) await doors.first().tap();
    await page.locator('.way-parts button', { hasText: 'YOUTUBE' }).tap({ timeout: 15000 });
    await page.locator('.way-tube button', { hasText: 'How to mend' }).first().tap({ timeout: 15000 });
  } else {
    await page.getByPlaceholder(/^Words, a link/).fill('in:youtube bicycle');
    await page.keyboard.press('Enter');
    const row = page.locator('li', { hasText: name }).locator('[data-thumb-play]').first();
    await row.waitFor({ state: 'attached', timeout: 60000 });
    // (The room's window may lie over it.)
    await row.evaluate((each) => each.click());
    if (await until(async () => (await player(page)).runs, 30000)) await page.evaluate(() => window.__yt.at(-1).press.seek(95));
  }
  return plays(page);
}
const playerFrame = (page) => page.frames().find((frame) => /^https:\/\/(www\.youtube-nocookie\.com\/embed|vidsrc\.sh|www\.nontongo\.win)\//.test(frame.url())) ?? null;
const player = (page) => (phone() ? playerFrame(page).evaluate(() => ({ at: window.now(), runs: window.runs() })) : page.evaluate(() => { const { time, playing } = window.__yt.filter((each) => !each.state().gone).at(-1).state(); return { at: time, runs: playing }; }));
const plays = (page) => until(async () => { const { at, runs } = await player(page); return runs && at > 1; }, 30000);

/** What one watched. (On the desktop one's own room comes back with its video after a reload, and the page opens on that one's notes.) */
async function watched(page) {
  await press(page.locator('[data-video-notes-open]'));
  await press(page.locator(PAGE).getByRole('button', { name: '[ WATCHED ]' }));
}

/** What this browser holds, read from its own store. */
const kept = (page) =>
  page.evaluate(async () => {
    if (!(await indexedDB.databases()).some((each) => each.name === 'debaser-video-notes')) return null;
    const open = (request) => new Promise((done, fail) => { request.onsuccess = () => done(request.result); request.onerror = () => fail(request.error); });
    const db = await open(indexedDB.open('debaser-video-notes'));
    const books = db.transaction('books').objectStore('books');
    const names = await open(books.getAllKeys());
    const all = await open(books.getAll());
    db.close();
    return Object.fromEntries(names.map((name, n) => [name, all[n]]));
  });
const mine = async (page) => (await kept(page))?.[USER] ?? { watched: [], notes: [] };

/** What is wrong with where it stands and how large it is; empty when nothing is. */
const faults = (page) =>
  page.evaluate(() => {
    const out = [];
    const rect = (each) => each.getBoundingClientRect();
    const picture = document.querySelector('[data-room-picture]');
    for (const name of ['[data-video-notes-keys]', '[data-video-notes-more]', '[data-video-notes-page]']) {
      const each = document.querySelector(name);
      if (each === null) continue;
      const a = rect(each);
      // (The keys clear the room's whole window, the page its picture and the window's own keys above it.)
      const layer = document.querySelector('[data-floating-player]') ?? (!name.includes('page') ? (picture?.closest('[data-dock-window]') ?? null) : picture);
      if (name.includes('page') && picture !== null && a.top < rect(picture).top - 1 && a.right > rect(picture).left) out.push('the page lies over the keys of the room');
      if (a.left < -1 || a.top < -1 || a.right > innerWidth + 1 || a.bottom > innerHeight + 1) out.push(`${name} leaves the screen`);
      if (layer !== null) {
        const b = rect(layer);
        const wide = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const high = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (wide > 1 && high > 1) out.push(`${name} lies over the player by ${Math.round(wide)}x${Math.round(high)}`);
      }
      for (const key of each.querySelectorAll('button')) {
        if (rect(key).height > 0 && (rect(key).height < 47.5 || rect(key).width < 47.5)) out.push(`"${key.textContent.trim()}" is ${Math.round(rect(key).width)}x${Math.round(rect(key).height)}`);
        if (!key.matches('[data-video-watched] > button') && parseFloat(getComputedStyle(key).fontSize) < 18) out.push(`"${key.textContent.trim()}" is ${getComputedStyle(key).fontSize}`);
      }
      // Words: every one of them 16 px or more, a title and a note's own 18.
      const words = document.createTreeWalker(each, NodeFilter.SHOW_TEXT);
      while (words.nextNode()) {
        const said = words.currentNode;
        if (said.textContent.trim() === '') continue;
        const size = parseFloat(getComputedStyle(said.parentElement).fontSize);
        if (size < (said.parentElement.matches('h2, .font-strong, [class*=whitespace-pre-wrap]') ? 18 : 16)) out.push(`"${said.textContent.trim().slice(0, 30)}" is ${size}px`);
      }
      if (each.scrollWidth > each.clientWidth + 1) out.push(`${name} is wider than its place`);
    }
    const keep = document.querySelector('[data-video-note-keep]');
    const page = document.querySelector('[data-video-notes-page]');
    if (keep !== null && rect(keep).bottom > rect(page).bottom) out.push('KEEP is out of sight');
    if (document.documentElement.scrollWidth > document.documentElement.clientWidth) out.push('the page goes sideways');
    return out;
  });
const clear = async (page, when) => {
  const found = await faults(page);
  ok(`CLEAR ${when}: beside the player, large enough, nothing sideways`, found.length === 0, found.join('; '));
};
const shot = (page, name) => page.screenshot({ path: join(OUT, `${phone() ? 'phone' : 'desktop'}-${THEME}-${name}.png`) });

/** The picture as the player has it, and the sheet over it with what is painted on it there. */
const sheet = (page, x = 0.5, y = 0.5) =>
  page.evaluate(
    ([px, py]) => {
      const frame = document.querySelector('[data-floating-player] :is(iframe, video)') ?? document.querySelector('[data-room-picture] [data-watch-video]');
      const outer = document.querySelector('[data-video-notes-sheet]');
      const four = (each) => { const r = each.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round); };
      if (outer === null || outer.style.visibility === 'hidden' || outer.dataset.videoNotesSheet === 'empty') return null;
      const canvas = outer.querySelector('canvas');
      const wide = Math.min(canvas.clientWidth, (canvas.clientHeight * 16) / 9);
      const at = (part, whole, size) => Math.round(((whole - size) / 2 + part * size) * (canvas.width / canvas.clientWidth));
      const ink = [...canvas.getContext('2d').getImageData(at(px, canvas.clientWidth, wide), at(py, canvas.clientHeight, (wide * 9) / 16), 1, 1).data];
      return { state: outer.dataset.videoNotesSheet, frame: four(frame), canvas: four(canvas), ink };
    },
    [x, y],
  );
const lies = (at) => at !== null && at.frame.every((each, n) => Math.abs(each - at.canvas[n]) <= 2);
const isPink = (ink) => ink[3] > 200 && ink[0] > 200 && ink[1] < 90;
const isYellow = (ink) => ink[3] > 200 && ink[0] > 200 && ink[1] > 180 && ink[2] < 90;
/** Somebody moves the video in its own player. */
const jump = (page, to) => (phone() ? playerFrame(page).evaluate((at) => window.jump(at), to) : page.evaluate((at) => window.__yt.filter((each) => !each.state().gone).at(-1).press.seek(at), to));
/** One line to the browser for the finger, kept: closing it after a stroke now and then swallowed the next tap. */
const fingers = new WeakMap();
/** A hand drawn over the picture, from one place on it to another. */
async function stroke(page, from, to) {
  const { canvas } = await sheet(page);
  const wide = Math.min(canvas[2], (canvas[3] * 16) / 9);
  const high = (wide * 9) / 16;
  const place = ([x, y]) => [canvas[0] + (canvas[2] - wide) / 2 + x * wide, canvas[1] + (canvas[3] - high) / 2 + y * high];
  const [a, b] = [place(from), place(to)];
  const between = (n) => [a[0] + ((b[0] - a[0]) * n) / 20, a[1] + ((b[1] - a[1]) * n) / 20];
  if (phone()) {
    if (!fingers.has(page)) fingers.set(page, await page.context().newCDPSession(page));
    const cdp = fingers.get(page);
    const touch = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y]) => ({ x, y })) });
    await touch('touchStart', [a]);
    for (let n = 1; n <= 20; n += 1) { await sleep(16); await touch('touchMove', [between(n)]); }
    await touch('touchEnd', []);
  } else {
    await page.mouse.move(...a);
    await page.mouse.down();
    for (let n = 1; n <= 20; n += 1) { await sleep(16); await page.mouse.move(...between(n)); }
    await page.mouse.up();
  }
  await sleep(150);
}

/** Who was touched, pressed and sent back, written down in the page: what a red line of QUICK is explained by. */
const LOOKOUT = () => {
  if (window.top !== window) return;
  const seen = (window.__seen = []);
  const name = (each) => (each instanceof Element ? `${each.tagName.toLowerCase()}${[...each.attributes].filter((a) => a.name.startsWith('data-video')).map((a) => `[${a.name}]`).join('')}.${String(each.className).slice(0, 18)}` : 'the page');
  const note = (what) => seen.push({ what, at: Math.round(performance.now()) });
  for (const way of ['back', 'go', 'pushState', 'replaceState']) {
    const real = window.history[way].bind(window.history);
    window.history[way] = (...given) => { note(`history.${way}(${way === 'go' ? given[0] : ''}) by ${(new Error().stack ?? '').split('\n').slice(2, 4).map((line) => line.trim().slice(0, 90)).join(' < ')}`); return real(...given); };
  }
  window.addEventListener('popstate', () => note('popstate'));
  for (const type of ['touchstart', 'touchend', 'touchcancel', 'pointercancel', 'click']) window.addEventListener(type, (event) => note(`${type} on ${name(event.target)}`), { capture: true, passive: true });
};
/** One finger, put down and lifted as fast as the browser takes it. */
async function finger(page) {
  if (!fingers.has(page)) fingers.set(page, await page.context().newCDPSession(page));
  const cdp = fingers.get(page);
  const touch = (type, ...at) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: at.map(([x, y]) => ({ x, y })) });
  const middle = async (selector) => { const { x, y, width, height } = await page.locator(selector).boundingBox(); return [x + width / 2, y + height / 2]; };
  return {
    middle,
    tap: async (at) => { await touch('touchStart', at); await touch('touchEnd'); },
    line: async ([x0, y0], [x1, y1]) => {
      await touch('touchStart', [x0, y0]);
      for (let n = 1; n <= 8; n += 1) { await sleep(12); await touch('touchMove', [x0 + ((x1 - x0) * n) / 8, y0 + ((y1 - y0) * n) / 8]); }
      await touch('touchEnd');
    },
  };
}
const QUICK = args.includes('--strokes') ? Number(opt('--strokes', '10')) : 10;

/** DRAW and the hand at once; the hand and DONE at once. */
async function quick(page, what) {
  const hand = await finger(page);
  const shown = () => page.locator('.way-show').count();
  const told = async () => (await page.evaluate(() => window.__seen.splice(0).map((each) => `${each.at} ${each.what}`))).slice(-14).join(' | ');
  const draw = await hand.middle('[data-video-draw]');
  const box = await page.locator('[data-floating-player]').boundingBox();
  const high = box.y + box.height / 2;
  await told();
  const wrong = [];
  const gaps = [];
  // (So many within 50 ms: a computer that is slow for a moment begins one later, which has to be drawn just the same.)
  const soon = () => gaps.filter((each) => each <= 50).length;
  for (let n = args.includes('--done-only') ? 2 * QUICK : 0; n < 2 * QUICK && soon() < QUICK && (await shown()) === 1; n += 1) {
    const from = [[box.width * 0.2, high], [3, high], [30, high - 40], [box.width * 0.9, high], [14, high + 30]][n % 5];
    await hand.tap(draw);
    await hand.line(from, [n % 5 === 3 ? 30 : box.width * 0.85, high + 10]);
    await sleep(250);
    const times = await page.evaluate(() => ({ up: window.__seen.find((each) => each.what.startsWith('touchend'))?.at, down: window.__seen.filter((each) => each.what.startsWith('touchstart'))[1]?.at }));
    // (From the finger's leaving DRAW to its coming down on the picture; a touch the page never heard of is no number.)
    gaps.push(times.down - times.up);
    const drawn = await page.locator('[data-video-drawing-undo]:not([disabled])').count();
    const log = await told();
    if ((await shown()) !== 1 || drawn !== 1) wrong.push(`stroke ${n + 1} from x ${Math.round(from[0])}: ${(await shown()) === 1 ? 'not drawn' : 'THE FILM IS SHUT'} (${log})`);
    if ((await page.locator('[data-video-drawing-cancel]').count()) === 1) await hand.tap(await hand.middle('[data-video-drawing-cancel]'));
    await sleep(250);
    await told();
  }
  ok(`QUICK ${what}: ${QUICK} strokes begun within 50 ms of DRAW, from the left edge too, are all drawn and close nothing`, wrong.length === 0 && (args.includes('--done-only') || soon() >= QUICK), `begun ${gaps.map((each) => `${each}`).join(', ')} ms after it${wrong.length === 0 ? '' : `; ${wrong.join(' ;; ')}`}`);
  if ((await shown()) !== 1) return;

  const drawings = async () => (await mine(page)).notes.filter((each) => each.drawing !== undefined).length;
  const before = await drawings();
  const lost = [];
  for (let n = 0; n < 2 * QUICK && (await shown()) === 1; n += 1) {
    await hand.tap(draw);
    await until(async () => (await sheet(page))?.state === 'drawing', 3000);
    const done = await hand.middle('[data-video-drawing-done]');
    await sleep(args.includes('--done-only') ? 500 : n % 2 === 0 ? 60 : 300);
    await told();
    if (args.includes('--old-finger')) {
      const cdp = await page.context().newCDPSession(page);
      const touch = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y]) => ({ x, y })) });
      await touch('touchStart', [[80, high - 50]]);
      for (let k = 1; k <= 20; k += 1) { await sleep(16); await touch('touchMove', [[80 + 10 * k, high - 50 + 4 * k]]); }
      await touch('touchEnd', []);
      await cdp.detach();
      await sleep(150);
      await page.locator('[data-video-drawing-done]').tap();
    } else {
      await hand.line([box.width * 0.2, high - 50], [box.width * 0.8, high + 40]);
      await hand.tap(done);
    }
    const gone = await until(async () => (await page.locator('[data-video-drawing-done]').count()) === 0, 1500);
    const log = await told();
    if (gone !== true) {
      lost.push(`DONE ${n + 1} (${log})`);
      await hand.tap(await hand.middle('[data-video-drawing-cancel]'));
    }
    await sleep(350);
  }
  const kept = (await until(async () => { const now = await drawings(); return now - before >= 2 * QUICK && now; }, 2000)) ?? (await drawings());
  ok(`QUICK ${what}: ${2 * QUICK} strokes, each with DONE right after it, are all kept`, lost.length === 0 && kept - before === 2 * QUICK, `${kept - before} kept${lost.length === 0 ? '' : `; ${lost.join(' ;; ')}`}`);
}

async function pen(page) {
  await press(page.locator('[data-video-notes-open]'));
  await jump(page, 200);
  await sleep(2500);
  await press(page.locator('[data-video-draw]'));
  await until(async () => (await sheet(page))?.state === 'drawing');
  await sleep(700);
  const stood = await player(page);
  const open = await sheet(page);
  ok('DRAW: the video waits under a sheet exactly on its picture', !stood.runs && lies(open), `${JSON.stringify(stood)} picture ${open.frame}, sheet ${open.canvas}`);
  await stroke(page, [0.2, 0.2], [0.8, 0.8]);
  await press(page.locator('[data-video-drawing-ink="1"]'));
  await stroke(page, [0.2, 0.8], [0.45, 0.55]);
  const two = (await sheet(page, 0.3, 0.7)).ink;
  await press(page.locator('[data-video-drawing-undo]'));
  await sleep(150);
  const one = await sheet(page, 0.3, 0.7);
  ok('DRAW: the line lies under the hand in its ink, and UNDO takes the last one', isYellow((await sheet(page)).ink) && isPink(two) && one.ink[3] === 0, `${(await sheet(page)).ink} / ${two} / ${one.ink}`);
  await stroke(page, [0.1, 0.9], [0.9, 0.9]);
  await clear(page, 'while one draws');
  await shot(page, 'a-drawing');
  await press(page.locator('[data-video-drawing-done]'));
  const drawn = await until(async () => (await mine(page)).notes.find((each) => each.drawing !== undefined));
  const ends = drawn === null ? [] : [...drawn.drawing.strokes[0].points.slice(0, 2), ...drawn.drawing.strokes[0].points.slice(-2)];
  ok('DRAW: kept at the second it stands at, in parts of the picture', drawn !== null && Math.abs(drawn.seconds - stood.at) < 0.3 && drawn.drawing.strokes.length === 2 && ends.every((each, n) => Math.abs(each - [0.2, 0.2, 0.8, 0.8][n]) < 0.02), `${drawn?.seconds} of ${stood.at}, ${ends}`);
  const on = await until(async () => (await player(page)).runs, 3000);
  await sleep(1800);
  ok('DRAW: the video goes on, and what was just drawn does not come back at once', on === true && (await sheet(page)) === null);

  /** How the drawing comes and goes while the video runs for so long: when it was first seen, and for how long. */
  const look = async (ms) => {
    let first = null;
    let seen = 0;
    for (const from = Date.now(); Date.now() - from < ms; await sleep(100)) {
      const at = await sheet(page);
      if (at === null) continue;
      if (first === null) first = { ...at, second: (await player(page)).at, from: Date.now() };
      seen = Date.now() - first.from;
    }
    return { first, seen };
  };
  await jump(page, drawn.seconds - 2.5);
  const passed = await look(9500);
  ok('DRAW: it comes back by itself when the video runs over its second, once, for about 4 seconds', passed.first !== null && passed.first.second >= drawn.seconds - 0.2 && passed.first.second < drawn.seconds + 1.8 && passed.seen > 3000 && passed.seen < 5200 && isYellow(passed.first.ink) && lies(passed.first), `its second ${drawn.seconds.toFixed(1)}, seen from ${passed.first?.second.toFixed(1)} for ${(passed.seen / 1000).toFixed(1)} s, ${passed.first?.ink}`);
  await jump(page, drawn.seconds + 60);
  const beyond = await look(2500);
  await jump(page, drawn.seconds);
  const landed = await until(() => sheet(page), 4000);
  ok('DRAW: a jump past it brings nothing, a jump onto it does', beyond.first === null && landed !== null);
  await sleep(300);
  await clear(page, 'with a drawing over the picture');
  await shot(page, 'b-back');
  await press(page.locator('[data-video-notes-more] [data-video-drawing-away]'));
  const gone = await until(async () => (await sheet(page)) === null, 400);
  ok('DRAW: PUT AWAY takes it off at once', gone === true);

  // Another size of the player, and the press on its note.
  const size = page.viewportSize();
  await page.setViewportSize(phone() ? { width: 320, height: 700 } : { width: 1000, height: 660 });
  await sleep(1200);
  await press(page.locator('[data-video-notes-open]'));
  await press(page.locator(`[data-video-note="${drawn.id}"] [data-video-note-jump]`));
  const small = await until(() => sheet(page), 3000);
  // (The pink line too: the yellow one goes through the middle at any size.)
  const low = await sheet(page, 0.5, 0.9);
  await clear(page, 'on a narrow screen');
  await shot(page, 'c-smaller');
  ok('DRAW: a press on its note shows it, on the same spot of a picture of another size', small !== null && lies(small) && Math.abs(small.frame[2] - open.frame[2]) > 30 && isYellow(small.ink) && low !== null && isPink(low.ink), `${open.frame[2]} wide, then ${small?.frame[2]}: picture ${small?.frame}, sheet ${small?.canvas}, ${small?.ink} / ${low?.ink}`);
  await page.setViewportSize(size);
  await sleep(800);

  // The setting.
  await press(page.locator('[data-video-notes-page] [data-video-drawing-come-back]'));
  await press(page.locator('[data-video-notes-open]'));
  await sleep(4500);
  await jump(page, drawn.seconds - 1.5);
  const kept = await look(5000);
  ok('DRAW: with COME BACK: NO it stays away', kept.first === null, kept.first === null ? '' : `seen at ${kept.first.second.toFixed(1)}`);
  await press(page.locator('[data-video-notes-open]'));
  await press(page.locator(`[data-video-note="${drawn.id}"] [data-video-note-jump]`));
  ok('DRAW: a press on its note shows it all the same', (await until(() => sheet(page), 3000)) !== null);
  await shot(page, 'd-list');
  await press(page.locator('[data-video-notes-page] [data-video-drawing-come-back]'));
  await sleep(4500);
}

/** The phone's film, running. */
async function openFilm(page) {
  const doors = page.locator('.way-doors > button');
  if ((await doors.count()) > 0) await doors.first().tap();
  await page.locator('.way-parts button', { hasText: 'KINO' }).tap({ timeout: 15000 }).catch(() => undefined);
  await page.locator('.way-flip button, .way-film > button').first().tap({ timeout: 15000 });
  await until(async () => playerFrame(page)?.url().includes('vidsrc') && (await player(page)).at > 0, 30000);
  await playerFrame(page).evaluate(() => window.begin());
  await until(() => page.locator('[data-video-draw]').isVisible(), 8000);
}

async function run(browser) {
  // ------------------------------------------------------------ without the switch
  if (opt('--part', '') !== 'quick') {
    const { context, page, errors, loaded } = await visit(browser);
    await go(page);
    ok('a video plays', await watch(page));
    console.log(`     ${where}: it plays in ${await page.evaluate(() => [...document.querySelectorAll('iframe')].map((each) => `${each.src.slice(0, 60)} of ${each.closest('[data-floating-player]') !== null ? 'the one player' : each.closest('[data-dock-window]')?.getAttribute('data-dock-window')}`).join(' + '))}`);
    await shot(page, '0-off');
    await sleep(2500);
    const there = await page.evaluate(() => [...document.querySelectorAll('[data-video-notes-keys], [data-video-notes-page]')].length);
    ok('OFF: nothing of it is on the page, loaded or kept', there === 0 && loaded.length === 0 && (await kept(page)) === null, `${there} on the page, ${loaded.length} loaded`);
    ok('OFF: no page errors', errors.length === 0, errors.join(' | '));
    await context.close();
  }

  const { context, page, errors } = await visit(browser);
  await go(page, '&notes=1');
  if (opt('--part', '') === 'quick') {
    await openFilm(page);
    await quick(page, 'over a film that runs');
    await go(page);
    await watch(page);
    await until(() => page.locator('[data-video-draw]').isVisible());
    await quick(page, 'over a video that waits');
    await context.close();
    return;
  }
  ok('with nothing on, one key opens what one watched', (await until(() => page.locator(KEYS).innerText())) === '[ WATCHED ]');
  await clear(page, 'with nothing on');
  await shot(page, '1-nothing-on');
  await watch(page);
  await until(() => page.locator('[data-video-note-new]').isVisible());
  await sleep(1500);
  console.log(`     ${where}: the player is ${await page.evaluate(() => { const each = document.querySelector('[data-floating-player], [data-room-picture]'); const r = each?.getBoundingClientRect(); return each && `${each.getAttribute('data-floating-player') ?? `in the room, ${each.getAttribute('data-room-picture')}`} ${[r.left, r.top, r.width, r.height].map(Math.round)}`; })}`);
  await clear(page, 'beside a playing video');
  await shot(page, '2-playing');

  // ------------------------------------------------------------ a note
  await press(page.locator('[data-video-note-new]'));
  await page.waitForSelector('[data-video-note-field] textarea', { timeout: 15000 });
  await sleep(600);
  const stood = await player(page);
  ok('NOTE: the video waits', !stood.runs, JSON.stringify(stood));
  ok('NOTE: one can type at once', await page.evaluate(() => document.activeElement?.tagName === 'TEXTAREA'));
  await page.keyboard.type('Here he takes the wheel off');
  await clear(page, 'while one writes');
  await shot(page, '3-writing');
  if (phone()) {
    // (What the phone's keyboard leaves of the screen.)
    await page.setViewportSize({ width: 390, height: 540 });
    await sleep(700);
    await clear(page, 'with the keyboard up');
    await shot(page, '3b-keyboard');
    await page.setViewportSize({ width: 390, height: 844 });
    await sleep(400);
  }
  await press(page.locator('[data-video-note-keep]'));
  const note = await until(async () => (await mine(page)).notes[0]);
  ok('NOTE: kept at the second the player stands at', note?.text === 'Here he takes the wheel off' && Math.abs(note.seconds - stood.at) < 0.3, `${note?.seconds} of ${stood.at}`);
  ok('NOTE: the video goes on', await until(async () => (await player(page)).runs, 3000));
  await sleep(4000);

  // ------------------------------------------------------------ a press jumps there
  const before = (await player(page)).at;
  await press(page.locator('[data-video-note-jump]').first());
  await sleep(700);
  const after = (await player(page)).at;
  ok('JUMP: the video is at the second of the note', before - note.seconds > 2.5 && after - note.seconds >= 0 && after - note.seconds < 2, `${before.toFixed(1)} > ${after.toFixed(1)}, the note at ${note.seconds.toFixed(1)}`);
  await clear(page, 'with a note');
  await shot(page, '4-note');

  // ------------------------------------------------------------ taken away, and back
  await press(page.locator('[data-video-note-take]').first());
  await until(async () => (await mine(page)).notes.length === 0);
  ok('TAKE: taken away it is gone, from the list and the browser', (await page.locator('[data-video-note]').count()) === 0 && (await mine(page)).notes.length === 0);
  await press(page.locator('[data-video-note-taken] button'));
  const back = await until(async () => (await mine(page)).notes[0]);
  ok('TAKE: UNDO puts the same note back', JSON.stringify(back) === JSON.stringify(note) && (await until(() => page.locator('[data-video-note]').count())) === 1);

  // ------------------------------------------------------------ the pen
  await pen(page);

  // ------------------------------------------------------------ found again
  await sleep(6000);
  const left = (await player(page)).at;
  await go(page);
  ok('RELOAD: the switch is kept', /NOTES|WATCHED/.test(await until(() => page.locator(KEYS).innerText())));
  await watched(page);
  const row = page.locator('[data-video-watched]');
  ok('WATCHED: the video is found again, once', (await until(() => row.count())) === 1, `${await row.count()} rows`);
  await sleep(700);
  await clear(page, 'what one watched');
  await shot(page, '5-watched');
  await press(row.locator('button').first());
  await plays(page);
  const on = (await player(page)).at;
  ok('WATCHED: a press goes on where one was', on > left - 7 && on < left + 4, `left at ${left.toFixed(1)}, on at ${on.toFixed(1)}`);
  await sleep(1200);
  await clear(page, 'put on from the list');
  await shot(page, '6-on-again');

  await go(page);
  await watched(page);
  await page.locator('[data-video-notes-find]').fill('bicycle nowhere');
  const none = await until(async () => (await row.count()) === 0);
  await page.locator('[data-video-notes-find]').fill('WHEEL mend');
  ok('RELOAD: the note is there, found by a word of it and one of the title', none && (await until(() => row.count())) === 1 && (await row.innerText()).includes('Here he takes the wheel off'));
  await shot(page, '7-found');
  if (!phone()) {
    // (Another one on in the room, so that the press has to put this one on again, and not only to go to its second.)
    await watch(page, 'part 105');
    await sleep(2500);
  }
  await press(row.getByRole('button', { name: /^Play from / }));
  await until(async () => phone() || (await page.evaluate(() => window.__yt.filter((each) => !each.state().gone).at(-1).videoId)) === 'mendbike100');
  await plays(page);
  const again = (await player(page)).at;
  ok('RELOAD: a press on it plays from its second', again >= Math.floor(note.seconds) && again < note.seconds + 4, `${again.toFixed(1)}, the note at ${note.seconds.toFixed(1)}`);

  // ------------------------------------------------------------ a player that takes no orders
  if (phone()) {
    await go(page);
    await page.locator('.way-parts button', { hasText: 'KINO' }).tap({ timeout: 15000 }).catch(() => undefined);
    await page.locator('.way-flip button, .way-film > button').first().tap({ timeout: 15000 });
    await until(async () => playerFrame(page)?.url().includes('vidsrc') && (await player(page)).at > 0, 30000);
    await sleep(4000);
    // Whatever lies over the line under the picture, looked for along the whole of it.
    const over = () =>
      page.evaluate(() => {
        const line = document.querySelector('.way-show-says');
        const { left, right, top, bottom } = line.getBoundingClientRect();
        const found = [];
        for (let x = left + 2; x < right; x += 12) for (let y = top + 2; y < bottom; y += 8) if (!line.contains(document.elementFromPoint(x, y))) found.push(Math.round(x));
        return { says: line.textContent, height: bottom - top, covered: found.length };
      });
    const waiting = { ...(await over()), keys: await page.locator(KEYS).innerText() };
    ok('BEGUN: before the film runs, the line that says how to start it is free and the keys are away', /Press/.test(waiting.says) && waiting.height > 20 && waiting.covered === 0 && waiting.keys === '[ WATCHED ]', JSON.stringify(waiting));
    await clear(page, 'beside a film that waits');
    await shot(page, '8-film-waits');
    await playerFrame(page).evaluate(() => window.begin());
    ok('BEGUN: once it runs, the keys are there', await until(() => page.locator('[data-video-note-new]').isVisible(), 6000));
    ok('BEGUN: they lie over nothing of the line then either', (await over()).covered === 0);
    await sleep(1000);
    await press(page.locator('[data-video-note-new]'));
    await page.locator('[data-video-note-field] textarea').fill('A film note');
    const pressed = (await player(page)).at;
    await press(page.locator('[data-video-note-keep]'));
    const filmNote = await until(async () => (await mine(page)).notes.find((each) => each.text === 'A film note'));
    await sleep(3000);
    await press(page.locator('[data-video-note-jump]').first());
    await sleep(500);
    const says = await page.locator('[data-video-notes-by-hand]').innerText();
    ok('NO ORDERS: the note has its time, the film is not moved, and the page says where to go', filmNote !== null && Math.abs(filmNote.seconds - pressed) < 4 && (await player(page)).at > pressed + 2 && /GO TO \d\d:\d\d IN IT/.test(says), `${filmNote?.seconds} of ${pressed.toFixed(1)}: ${says}`);
    await clear(page, 'beside a film');
    await shot(page, '8-film');

    // The film cannot be stopped: it runs over a drawing of its own while one draws the next.
    await press(page.locator('[data-video-notes-open]'));
    await press(page.locator('[data-video-draw]'));
    await until(async () => (await sheet(page))?.state === 'drawing');
    await stroke(page, [0.2, 0.5], [0.8, 0.5]);
    await press(page.locator('[data-video-drawing-done]'));
    const over2 = await until(async () => (await mine(page)).notes.find((each) => each.drawing !== undefined && each.video === filmNote.video));
    await jump(page, over2.seconds - 3);
    await sleep(1200);
    await press(page.locator('[data-video-draw]'));
    const meanwhile = [];
    for (let n = 0; n < 14; n += 1) { await sleep(300); meanwhile.push(await sheet(page)); }
    ok('DRAW: nothing comes back while one draws', (await player(page)).at > over2.seconds + 0.8 && meanwhile.every((each) => each?.state === 'drawing' && each.ink[3] === 0), `the film at ${(await player(page)).at.toFixed(1)}, the other drawing at ${over2.seconds.toFixed(1)}`);
    await press(page.locator('[data-video-drawing-cancel]'));
    ok('DRAW: CANCEL keeps nothing', (await mine(page)).notes.filter((each) => each.drawing !== undefined && each.video === filmNote.video).length === 1);

    await quick(page, 'over a film that runs');

    await page.getByRole('button', { name: 'Player 3' }).tap({ timeout: 15000 });
    await until(async () => playerFrame(page)?.url().includes('nontongo'));
    await sleep(8000);
    const early = await page.locator('[data-video-note-new]').count();
    const late = await until(() => page.locator('[data-video-note-new]').isVisible(), 20000);
    ok('BEGUN: a player that never says its time has the keys after 20 seconds', early === 0 && late === true, `${early} after 8 s`);
    await press(page.locator('[data-video-note-new]'));
    await page.locator('[data-video-note-field] textarea').fill('A note without a time');
    await press(page.locator('[data-video-note-keep]'));
    const timeless = await until(async () => (await mine(page)).notes.find((each) => each.text === 'A note without a time'));
    ok('BEGUN: a note on it has no time, and the page says why', timeless?.seconds === null && /DOES NOT SAY WHERE IT IS/.test(await page.locator(PAGE).innerText()), JSON.stringify(timeless));
    await clear(page, 'beside a player that says nothing');
  }

  // ------------------------------------------------------------ a video off the list, and back
  await go(page);
  await watched(page);
  await until(() => row.count());
  const whole = await mine(page);
  const named = whole.notes[0].video;
  await press(page.locator(`[data-video-watched="${named}"] [data-video-watched-take]`));
  const rest = await until(async () => { const now = await mine(page); return now.watched.length === whole.watched.length - 1 && now; });
  ok('TAKE: a video is off the list with its notes', rest && !rest.notes.some((each) => each.video === named) && (await page.locator(`[data-video-watched="${named}"]`).count()) === 0 && /TAKEN AWAY WITH ITS/.test(await page.locator('[data-video-note-taken]').innerText()));
  await clear(page, 'with one taken off');
  await shot(page, '9-taken-off');
  await press(page.locator('[data-video-note-taken] button'));
  const given = await until(async () => { const now = await mine(page); return now.watched.length === whole.watched.length && now; });
  const sorted = (notes) => JSON.stringify([...notes].sort((a, b) => a.id.localeCompare(b.id)));
  ok('TAKE: UNDO puts it back where it was, notes and all', given && JSON.stringify(given.watched.map((each) => each.key)) === JSON.stringify(whole.watched.map((each) => each.key)) && sorted(given.notes) === sorted(whole.notes));

  // ------------------------------------------------------------ signed out and in
  const session = (id) => page.evaluate((to) => localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ ...JSON.parse(localStorage.getItem('debaser.auth.mock.v1')), sessionUserId: to })), id);
  const count = (await mine(page)).notes.length;
  await session(null);
  await go(page);
  await watched(page);
  await sleep(1200);
  const guest = await row.count();
  await session(USER);
  await go(page);
  await watched(page);
  const home = await until(() => row.count());
  ok('LEFT: signed out nothing of it shows, signed in again it is all there', guest === 0 && home > 0 && (await mine(page)).notes.length === count, `${guest} rows signed out, ${home} signed in, ${count} notes`);
  ok('no page errors', errors.length === 0, errors.join(' | '));
  await context.close();
}

/** The real thing: what YouTube's own <video> does, read inside its frame. */
async function real(browser) {
  const { context, page, errors } = await visit(browser);
  const film = () =>
    until(async () => {
      for (const frame of page.frames().filter((each) => /youtube/.test(each.url()))) {
        const said = await Promise.race([frame.evaluate(() => { const v = document.querySelector('video'); return v === null ? null : { at: v.currentTime, runs: !v.paused, advert: document.querySelector('.ad-showing') !== null, length: v.duration }; }).catch(() => null), sleep(1500).then(() => null)]);
        if (said !== null) return said;
      }
      return null;
    }, 4000);
  const says = (said) => (said === null ? 'no player' : `${said.at.toFixed(1)} s, ${said.runs ? 'running' : 'stopped'}${said.advert ? ', an advert' : ''}`);
  /** Until it really runs; a touch on its picture where a browser wants one. */
  const runs = async () => {
    let touches = 0;
    for (const end = Date.now() + 40000; Date.now() < end; ) {
      const one = await film();
      await sleep(1200);
      const two = await film();
      if (one !== null && two !== null && two.at > one.at + 0.5 && !two.advert) return { ...two, touches };
      if (one !== null && !one.runs && touches < 3) {
        const box = await page.locator('[data-floating-player]').boundingBox();
        await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
        touches += 1;
      }
    }
    return null;
  };
  await go(page, '&notes=1');
  await page.locator('.way-doors > button').first().tap();
  await page.locator('.way-parts button', { hasText: 'YOUTUBE' }).tap({ timeout: 15000 });
  await page.locator('.disc-foot button', { hasText: 'FIND' }).tap();
  await page.keyboard.type('detour', { delay: 30 });
  await page.locator('.way-find .way-tube button', { hasText: 'Detour' }).first().tap({ timeout: 15000 });
  const begun = await runs();
  ok('REAL: the film runs', begun !== null, `${says(begun)}, ${begun?.touches} touches, ${begun?.length} s long`);
  const bar = await until(() => page.locator('[data-video-note-new]').isVisible(), 8000);
  ok('REAL: then the keys are there', bar === true);
  await sleep(6000);
  await shot(page, 'real-1-runs');

  const before = await film();
  await page.locator('[data-video-note-new]').tap();
  await page.waitForSelector('[data-video-note-field] textarea', { timeout: 8000 });
  await sleep(800);
  const stops = await film();
  await page.keyboard.type('The long road at night', { delay: 90 });
  await sleep(2500);
  const still = await film();
  ok('REAL: NOTE stops it, and it stays stopped while one types', !stops.runs && !still.runs && Math.abs(still.at - stops.at) < 0.2, `pressed at ${says(before)}; then ${says(stops)}; after typing ${says(still)}`);
  await shot(page, 'real-2-writing');
  await page.locator('[data-video-note-keep]').tap();
  const note = await until(async () => (await mine(page)).notes[0]);
  ok('REAL: kept at the second it stands at', note && Math.abs(note.seconds - still.at) < 0.5, `the note at ${note?.seconds?.toFixed(1)}, the film at ${still.at.toFixed(1)}`);
  await sleep(1500);
  const goes = await film();
  ok('REAL: KEEP lets it go on', goes.runs && goes.at > still.at, says(goes));
  await sleep(9000);

  const far = await film();
  await page.locator('[data-video-note-jump]').first().tap();
  await sleep(1200);
  const jumped = await film();
  ok('REAL: a press on the note takes it back there', far.at - note.seconds > 5 && Math.abs(jumped.at - note.seconds) < 2 && jumped.runs, `${says(far)} > ${says(jumped)}, the note at ${note.seconds.toFixed(1)}`);
  await sleep(7000);
  const left = await film();

  await page.locator('[data-video-notes-open]').tap();
  await page.goBack();
  await sleep(1500);
  ok('REAL: closed, nothing plays', (await page.locator('[data-floating-player]').count()) === 0);
  const held = (await mine(page)).watched[0];
  await go(page);
  await watched(page);
  await page.locator('[data-video-watched] button').first().tap({ timeout: 10000 });
  const again = await runs();
  ok('REAL: after a reload WATCHED plays it again from where it was', again !== null && again.at > left.at - 7 && again.at < left.at + 8, `left at ${says(left)}, kept as ${held?.seconds?.toFixed(1)}, on again at ${says(again)}`);
  await shot(page, 'real-3-again');
  ok('REAL: no page errors', errors.length === 0, errors.join(' | '));
  await context.close();
}

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
  if (REAL) where = `phone ${THEME}`;
  if (REAL) await real(browser).catch((error) => ok('ran to its end', false, error.message.slice(0, 500)));
  for (const each of ['desktop', 'phone']) {
    if (REAL || (ONLY !== '' && ONLY !== each)) continue;
    where = `${each} ${THEME}`;
    await run(browser).catch(async (error) => {
      ok('ran to its end', false, error.message.slice(0, 500));
      for (const context of browser.contexts()) for (const page of context.pages()) await page.screenshot({ path: join(OUT, `${each}-${THEME}-stopped.png`) }).then(() => page.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 1500))).then((words) => console.log(`     the page said: ${words}`)).catch(() => undefined);
    });
    for (const context of browser.contexts()) await context.close();
  }
  await browser.close();
  console.log(bad === 0 ? 'all passed' : `${bad} FAILED`);
  process.exit(bad === 0 ? 0 : 1);
})();
