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
 * CLEAR    nothing of it lies over the player, its keys are 44 px, its words 16 px, and the keys', the titles' and the notes' own 18 px, nothing is pushed sideways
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
    for (const name of ['[data-video-notes-keys]', '[data-video-notes-page]']) {
      const each = document.querySelector(name);
      if (each === null) continue;
      const a = rect(each);
      // (The keys clear the room's whole window, the page its picture and the window's own keys above it.)
      const layer = document.querySelector('[data-floating-player]') ?? (name.includes('keys') ? (picture?.closest('[data-dock-window]') ?? null) : picture);
      if (name.includes('page') && picture !== null && a.top < rect(picture).top - 1 && a.right > rect(picture).left) out.push('the page lies over the keys of the room');
      if (a.left < -1 || a.top < -1 || a.right > innerWidth + 1 || a.bottom > innerHeight + 1) out.push(`${name} leaves the screen`);
      if (layer !== null) {
        const b = rect(layer);
        const wide = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const high = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (wide > 1 && high > 1) out.push(`${name} lies over the player by ${Math.round(wide)}x${Math.round(high)}`);
      }
      for (const key of each.querySelectorAll('button')) {
        if (rect(key).height > 0 && (rect(key).height < 43.5 || rect(key).width < 43.5)) out.push(`"${key.textContent.trim()}" is ${Math.round(rect(key).width)}x${Math.round(rect(key).height)}`);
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

async function run(browser) {
  // ------------------------------------------------------------ without the switch
  {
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

    await press(page.locator('[data-video-notes-open]'));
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
