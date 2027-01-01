// Phone MEDIA (SPEC-android-app.md, step 4a; card R1130-71), against a LOCAL dev server only (mock data sources):
//   node scripts/drive-phone-media.cjs http://localhost:3371 [--order-only]
// Never point it at the live site.
//
// 1. SAME ORDER (the coordinator, 2026-12-01): desktop /media and phone /m/media are asked the same thing on the same
//    data, and the first dozen item ids must come in the same order (minus the rows the phone leaves on the desktop: a
//    media server's or KINO's title). The answers of /api/web/* are recorded once on the desktop page, then replayed
//    to both pages, so both rank the very same items; /api/web/live is refused on all runs (it changes by the minute).
// 2. The phone screen at 390x700 and 360x640: no sideways scroll, keys 44 px at least, the search and a chip write the
//    address, the item sheet closes on Android's back without leaving the page, a video plays in its card, moves to the
//    tile above the music bar when the card scrolls away and on HOME (same player, no reload), never covers the thumb
//    bar or a card's keys, BACK brings it to the card, CLOSE stops it; QUEUE answers.
// 3. The sound rule (the desktop's MusicRoomKeeper, which runs on /m too): a video starting pauses the bar's song; a
//    song starting pauses a video the site's own player holds (own files, YouTube, Vimeo, Twitch take the order).
const path = require('node:path');
const fs = require('node:fs');
const { open, goto, close } = require('./browser.cjs');

// `--serve [--port 3371]` starts and stops a mock dev server of its own (every data switch on mock, BROWSER's history
// included, Supabase pointed at nothing); else the address given is a mock server already running.
const SERVE = process.argv.includes('--serve');
const PORT = process.argv.includes('--port') ? process.argv[process.argv.indexOf('--port') + 1] : '3371';
const base = process.argv.slice(2).find((arg) => /^https?:\/\//.test(arg)) || `http://localhost:${PORT}`;
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(base)) {
  console.error('drive-phone-media: local dev servers only');
  process.exit(2);
}
const { spawn, execSync } = require('node:child_process');
function startServer() {
  const switches = 'AQUARIUM BEATBOX BOOKS COMIC COMMS DOCS FORUM GAMES HISTORY LEAGUEBOT LETTERS LORE MEDIA MUSIC NOTIFICATIONS PROFILE_CHARACTER PROFILE RECOMMENDATIONS SEEING WATCH WEB WINDOWS'.split(' ');
  const env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_ANON_KEY: '', NEXT_PUBLIC_AUTH_BACKEND: 'mock' };
  for (const s of switches) env[`NEXT_PUBLIC_${s}_DATA_SOURCE`] = 'mock';
  const child = spawn('npx', ['next', 'dev', '-p', PORT], { env, stdio: ['ignore', 'pipe', 'pipe'], shell: true });
  child.stdout.on('data', () => {});
  child.stderr.on('data', () => {});
  return child;
}
function stopServer(child) {
  if (!child) return;
  try {
    if (process.platform === 'win32') execSync(`taskkill /pid ${child.pid} /T /F`, { stdio: 'ignore' });
    else child.kill('SIGTERM');
  } catch {
    // already gone
  }
}
async function waitForServer() {
  for (let i = 0; i < 180; i += 1) {
    try {
      if ((await fetch(`${base}/m`, { headers: { cookie: 'debaser-layout=phone-always' } })).ok) {
        for (const warm of ['/media', '/m/media']) await fetch(`${base}${warm}`, warm.startsWith('/m') ? { headers: { cookie: 'debaser-layout=phone-always' } } : undefined).catch(() => null);
        return true;
      }
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 2000));
  }
  return false;
}
const orderOnly = process.argv.includes('--order-only');
const outDir = path.join(__dirname, '..', 'Temp', 'drive-phone-media');
fs.mkdirSync(outDir, { recursive: true });

const results = [];
const ok = (name, pass, detail = '') => {
  results.push({ name, pass });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? '  -- ' + detail : ''}`);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const PHONE_UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
const sanitize = (id) => id.replace(/[^A-Za-z0-9_-]/g, '-');

/* --- 1. same order ------------------------------------------------------------------------------------ */
const recorded = new Map();
let misses = [];

async function routeWeb(context, mode) {
  await context.route('**/api/web/**', async (route) => {
    const url = route.request().url();
    if (/\/api\/web\/live\b/.test(url)) return route.abort();
    if (route.request().method() !== 'GET') return route.continue();
    if (mode === 'record') {
      try {
        const response = await route.fetch();
        const body = await response.body();
        recorded.set(url, { status: response.status(), headers: response.headers(), body });
        return route.fulfill({ status: response.status(), headers: response.headers(), body });
      } catch {
        return route.abort();
      }
    }
    const hit = recorded.get(url);
    if (hit === undefined) {
      misses.push(url.replace(base, ''));
      return route.abort();
    }
    return route.fulfill({ status: hit.status, headers: hit.headers, body: hit.body });
  });
}

/** Waits until the ids stop changing (3 s), at least `want` of them, or 45 s. */
async function settledIds(page, read, want = 12) {
  let last = '';
  let since = Date.now();
  const start = Date.now();
  for (;;) {
    const ids = await page.evaluate(read);
    const now = ids.join('|');
    if (now !== last) {
      last = now;
      since = Date.now();
    }
    if ((ids.length >= want && Date.now() - since > 3000) || Date.now() - start > 45000) return ids;
    await sleep(500);
  }
}

// The desktop draws a row three ways (WebStream.tsx renderRow): WebRow and BROWSER's folded cards are `li[data-view]`; a media
// server's or KINO's title (WebMediaRow.tsx) is `li.col-span-full`. All three are read, in the page's order.
const desktopIds = () => [...document.querySelectorAll('li[data-view], li.col-span-full')].map((li) => li.querySelector('[id^="web-row-"]')).filter(Boolean).map((el) => el.id.slice('web-row-'.length));
const phoneIds = () => [...document.querySelectorAll('li.phone-media-card[data-item-id]')].map((el) => el.getAttribute('data-item-id'));

async function readDesktop(mode) {
  const session = await open({ size: [1440, 1000], reducedMotion: true });
  try {
    await routeWeb(session.context, mode);
    await goto(session.page, `${base}/media`, { settle: 3000 });
    return await settledIds(session.page, desktopIds);
  } finally {
    await close(session);
  }
}

async function readPhone() {
  const session = await open({ size: [390, 700], mobile: true, reducedMotion: true });
  try {
    await session.context.addCookies([{ name: 'debaser-layout', value: 'phone-always', url: base }]);
  await session.context.setExtraHTTPHeaders({ 'user-agent': PHONE_UA, 'sec-ch-ua-mobile': '?1' });
    await routeWeb(session.context, 'replay');
    await goto(session.page, `${base}/m/media`, { settle: 3000 });
    return (await settledIds(session.page, phoneIds)).map(sanitize);
  } finally {
    await close(session);
  }
}

async function sameOrder() {
  await readDesktop('record');
  ok('same order: answers recorded from the desktop page', recorded.size > 0, `${recorded.size} answers`);
  for (let round = 1; round <= 2; round += 1) {
    misses = [];
    const desk = (await readDesktop('replay')).slice(0, 12);
    const deskMisses = misses.length;
    misses = [];
    const phone = (await readPhone()).slice(0, 12);
    ok(`same order, round ${round}: the desktop drew a dozen`, desk.length === 12, `${desk.length} (unrecorded asks ${deskMisses})`);
    ok(`same order, round ${round}: the phone's first dozen ids are the desktop's, in order`, desk.length === 12 && JSON.stringify(desk) === JSON.stringify(phone), `desktop ${JSON.stringify(desk)}\n        phone   ${JSON.stringify(phone)}\n        phone asked ${misses.length} things the desktop did not${misses.length ? ': ' + misses.slice(0, 4).join(' ') : ''}`);
  }
}

/* --- 1b. the fold (R1201-19, feed-fold.ts): BROWSER's cards land in the same places on both pages --------------- */
// A signed-in mock reader whose BROWSER history holds one video the room plays (drive-see.cjs's browsing step does the
// same on the desktop). Both pages are read as one sequence: an item's id, or `browsed` / `kept` for a folded card.
const FOLD_READER = { id: '11111111-1111-4111-8111-111111111111', displayName: 'FOLD ANN', email: 'fold-ann@example.com', createdAt: '2026-11-01T00:00:00.000Z', salt: '', secretHash: '', hidden: true };
async function seedReader(context) {
  const at = Date.now();
  const history = [['https://www.youtube.com/watch?v=aqz-KE-bpKQ', 'Big Buck Bunny - YouTube'], ['https://en.wikipedia.org/wiki/Comics', 'Comics']].map(([address, title], i) => ({ address, title, at: at - i * 60000, from: null }));
  await context.addInitScript(
    ({ user, history }) => {
      if (window.top !== window) return;
      localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ users: [user], sessionUserId: user.id, bannedIds: [] }));
      localStorage.setItem('debaser.lost-account.never.v1', '1');
      localStorage.setItem('debaser.tour.v2', 'skipped');
      localStorage.setItem('debaser.profile.mock.v1', JSON.stringify({ version: 1, profiles: { [user.id]: { userId: user.id, displayName: user.displayName, bio: '', tags: [], comments: [], updatedAt: user.createdAt, privacySeen: true } } }));
      localStorage.setItem(`debaser-seeing-history-v1:${user.id}`, JSON.stringify(history));
    },
    { user: FOLD_READER, history },
  );
}
const desktopSequence = () => [...document.querySelectorAll('li[data-view], li.col-span-full')].map((li) => (li.dataset.feedLane === 'browsed' || li.dataset.feedLane === 'kept' ? li.dataset.feedLane : li.querySelector('[id^="web-row-"]')?.id.slice('web-row-'.length) ?? '?'));
const phoneSequence = () => [...document.querySelectorAll('li.phone-media-card')].map((li) => (li.dataset.feedLane === 'browsed' || li.dataset.feedLane === 'kept' ? li.dataset.feedLane : li.getAttribute('data-item-id') ?? '?'));

async function readFolded(side, mode) {
  const phone = side === 'phone';
  const session = await open(phone ? { size: [390, 700], mobile: true, reducedMotion: true } : { size: [1440, 1000], reducedMotion: true });
  try {
    if (phone) await session.context.addCookies([{ name: 'debaser-layout', value: 'phone-always', url: base }]);
    if (phone) await session.context.setExtraHTTPHeaders({ 'user-agent': PHONE_UA, 'sec-ch-ua-mobile': '?1' });
    await seedReader(session.context);
    await routeWeb(session.context, mode);
    await goto(session.page, `${base}${phone ? '/m/media' : '/media'}`, { settle: 3000 });
    await session.page.locator('[data-feed-lane="browsed"]').first().waitFor({ timeout: 60000 }).catch(() => {});
    return (await settledIds(session.page, phone ? phoneSequence : desktopSequence, 13)).map(sanitize);
  } finally {
    await close(session);
  }
}

async function foldOrder() {
  recorded.clear();
  await readFolded('desktop', 'record');
  ok('fold: answers recorded from the desktop page (signed in, one video in BROWSER history)', recorded.size > 0, `${recorded.size} answers`);
  misses = [];
  const desk = (await readFolded('desktop', 'replay')).slice(0, 13);
  misses = [];
  const phone = (await readFolded('phone', 'replay')).slice(0, 13);
  ok('fold: the desktop folds FROM YOUR BROWSING into its first screen', desk.includes('browsed'), JSON.stringify(desk));
  ok("fold: the phone's first thirteen (a dozen and the folded card) match the desktop's, the folded card in the same place", JSON.stringify(desk) === JSON.stringify(phone), `desktop ${JSON.stringify(desk)}\n        phone   ${JSON.stringify(phone)}`);
  const card = phone.indexOf('browsed');
  // feed-fold.ts FOLD_BEFORE: the feed's own first five, then a browsed card (the 6th place); the second one is the 13th.
  ok('fold: and that place is the fold rule\'s (the 6th place, or the 13th for a second card)', card === 5 || card === 12, `phone place ${card + 1}`);
}

/* --- 2 and 3. the phone screen ----------------------------------------------------------------------- */
const rectOf = (el) => {
  if (el === null) return null;
  const r = el.getBoundingClientRect();
  return { x: r.x, y: r.y, w: r.width, h: r.height, b: r.bottom, r: r.right };
};
const overlap = (a, b) => a !== null && b !== null && a.x < b.r - 1 && b.x < a.r - 1 && a.y < b.b - 1 && b.y < a.b - 1;

async function layout(page, where) {
  const seen = await page.evaluate(() => {
    const doc = document.scrollingElement;
    const list = document.querySelector('.phone-media-list');
    const keys = [...document.querySelectorAll('.phone-key, .phone-thumb-key, .phone-media-creator')]
      .filter((el) => el.offsetParent !== null || getComputedStyle(el).position === 'fixed')
      .map((el) => ({ text: el.textContent.trim().slice(0, 20), h: el.getBoundingClientRect().height, w: el.getBoundingClientRect().width }))
      .filter((k) => k.h > 0 && k.w > 0);
    return { docWide: doc.scrollWidth - window.innerWidth, listWide: list ? list.scrollWidth - list.clientWidth : 0, small: keys.filter((k) => k.h < 43.5 || k.w < 43.5) };
  });
  ok(`${where}: no sideways scroll`, seen.docWide <= 0 && seen.listWide <= 0, `page ${seen.docWide}, list ${seen.listWide}`);
  ok(`${where}: every key 44 px at least`, seen.small.length === 0, JSON.stringify(seen.small.slice(0, 5)));
}

/** Page errors from this site's own code only (an outside player's own script, archive.org's embed, is not ours). */
function ownErrors(session) {
  const errors = [];
  session.page.on('pageerror', (error) => {
    const stack = String(error.stack || error.message);
    const first = /https?:\/\/[^\s)]+/.exec(stack);
    if (first === null || first[0].startsWith(base)) errors.push(stack.split('\n').slice(0, 2).join(' '));
  });
  return errors;
}

/** Every audio and video element's state, in the page and in every frame (Playwright reads cross-origin frames). */
async function mediaAll(page) {
  const out = [];
  for (const frame of page.frames()) {
    const host = frame === page.mainFrame() ? 'page' : (() => { try { return new URL(frame.url()).host; } catch { return '?'; } })();
    const found = await frame.evaluate(() => [...document.querySelectorAll('audio, video')].map((m) => ({ tag: m.tagName, paused: m.paused, t: Math.round(m.currentTime * 10) / 10 }))).catch(() => []);
    for (const m of found) out.push({ host, ...m });
  }
  return out;
}

async function phoneSession(size) {
  const session = await open({ size, mobile: true, reducedMotion: true });
  session.own = ownErrors(session);
  // Next's dev badge sits over the thumb bar's first key in a dev build only.
  await session.context.addInitScript(() => {
    document.addEventListener('DOMContentLoaded', () => {
      const style = document.createElement('style');
      style.textContent = 'nextjs-portal { display: none !important; }';
      document.head.appendChild(style);
    });
  });
  await session.context.addCookies([{ name: 'debaser-layout', value: 'phone-always', url: base }]);
  await session.context.setExtraHTTPHeaders({ 'user-agent': PHONE_UA, 'sec-ch-ua-mobile': '?1' });
  await session.context.route('**/api/web/live**', (route) => route.abort());
  await session.context.addInitScript(() => {
    window.__media = [];
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function (...args) {
      if (!window.__media.includes(this)) window.__media.push(this);
      return play.apply(this, args);
    };
  });
  return session;
}

const layerVideo = () => {
  const v = [...document.querySelectorAll('video')].find((el) => el.closest('.phone-media-card') === null);
  return v ?? null;
};

async function waitCards(page, ms = 30000) {
  await page.waitForSelector('li.phone-media-card', { timeout: ms }).catch(() => {});
  return page.locator('li.phone-media-card').count();
}

async function searchFor(page, words) {
  await page.fill('#phone-media-search', words);
  await page.press('#phone-media-search', 'Enter');
  await sleep(1500);
}

async function screenRun(size) {
  const where = `${size[0]}x${size[1]}`;
  const session = await phoneSession(size);
  const { page } = session;
  try {
    await screenSteps(page, where);
  } catch (error) {
    ok(`${where}: the run reached its end`, false, String(error.message).split('\n')[0]);
  } finally {
    const errs = session.own ?? [];
    ok(`${where}: no page errors from the site's code`, errs.length === 0, errs.slice(0, 3).join(' | '));
    await close(session);
  }
}

async function screenSteps(page, where) {
  {
    // The search and the address.
    await goto(page, `${base}/m/media?q=nature&in=archive&type=video`, { settle: 2000 });
    const cards = await waitCards(page);
    ok(`${where}: an address search draws cards`, cards > 0, `${cards}`);
    ok(`${where}: the box reads the address`, /nature/.test(await page.inputValue('#phone-media-search')));
    await layout(page, `${where} results`);
    await page.click('.phone-chip:has-text("MUSIC")');
    await sleep(1500);
    const afterChip = new URL(page.url());
    ok(`${where}: a chip writes the address (MUSIC: type=audio, the words kept)`, afterChip.pathname === '/m/media' && afterChip.searchParams.get('type') === 'audio' && afterChip.searchParams.get('q') === 'nature', page.url());

    // The item sheet, and Android's back.
    await waitCards(page);
    await page.click('li.phone-media-card .phone-media-more');
    await page.waitForSelector('[role="dialog"]', { timeout: 5000 }).catch(() => {});
    ok(`${where}: the ⋯ key opens the item sheet`, (await page.locator('[role="dialog"]').count()) === 1);
    await layout(page, `${where} sheet open`);
    await page.screenshot({ path: path.join(outDir, `sheet-${where}.png`) });
    await page.goBack();
    await sleep(800);
    ok(`${where}: back closes the sheet and stays on MEDIA`, (await page.locator('[role="dialog"]').count()) === 0 && new URL(page.url()).pathname === '/m/media', page.url());

    // QUEUE answers.
    const queue = page.locator('li.phone-media-card .phone-media-queue:not([disabled])').first();
    if ((await queue.count()) > 0) {
      const before = await queue.textContent();
      await queue.click();
      await sleep(1200);
      const card = queue.locator('xpath=ancestor::li[1]');
      const after = await card.innerText();
      ok(`${where}: QUEUE answers`, after !== '' && (after.includes('QUEUE') || after !== before), after.replace(/\s+/g, ' ').slice(0, 140));
    } else {
      ok(`${where}: QUEUE answers`, false, 'no QUEUE key on an audio card');
    }

    // A video: in its card, then the tile.
    await searchFor(page, 'nature in:archive type:video');
    await waitCards(page);
    const play = page.locator('li.phone-media-card button[data-play="frame"]').first();
    ok(`${where}: a video card has PLAY`, (await play.count()) > 0);
    if ((await play.count()) === 0) return;
    await play.click();
    await sleep(4000);
    const inCard = await page.evaluate(() => {
      const box = document.querySelector('li.phone-media-card .phone-media-box');
      const v = [...document.querySelectorAll('video, iframe')].find((el) => el.getBoundingClientRect().width > 50);
      if (v) v.__driveMark = 'same';
      const r = (el) => (el ? el.getBoundingClientRect().toJSON() : null);
      return { box: r(box), player: r(v), tag: v ? v.tagName : null };
    });
    const near = (a, b) => a && b && Math.abs(a.x - b.x) < 3 && Math.abs(a.y - b.y) < 3 && Math.abs(a.width - b.width) < 3;
    ok(`${where}: PLAY plays the video over its card`, near(inCard.box, inCard.player), JSON.stringify(inCard));
    await page.screenshot({ path: path.join(outDir, `in-card-${where}.png`) });

    await page.evaluate(() => document.querySelector('.phone-media-list').scrollBy(0, 2200));
    await sleep(1500);
    const docked = await page.evaluate(() => {
      const strip = document.querySelector('.phone-video-dock');
      const r = (el) => (el ? el.getBoundingClientRect().toJSON() : null);
      const v = [...document.querySelectorAll('video, iframe')].find((el) => el.__driveMark === 'same');
      // A key counts where it can be seen: inside the list's own pane (scrolled past its edge, it is hidden, not covered).
      const pane = document.querySelector('.phone-media-list').getBoundingClientRect();
      const keys = [...document.querySelectorAll('.phone-media-keys')]
        .map((el) => el.getBoundingClientRect())
        .map((k) => ({ x: k.x, right: k.right, y: Math.max(k.top, pane.top), bottom: Math.min(k.bottom, pane.bottom) }))
        .filter((k) => k.bottom > k.y);
      const list = r(document.querySelector('.phone-media-list'));
      const close = [...document.querySelectorAll('.phone-dock-key')].find((el) => el.textContent.includes('CLOSE'));
      return { state: strip?.getAttribute('data-phone-video-dock'), shown: strip ? getComputedStyle(strip).display !== 'none' : false, box: r(document.querySelector('.phone-video-dock-box')), player: r(v), thumb: r(document.querySelector('.phone-thumb-bar')), keys, list, close: r(close), vh: window.innerHeight, same: Boolean(v) };
    });
    ok(`${where}: scrolled away, the video moves to the tile (same player)`, docked.state === 'docked' && docked.shown && docked.same && near(docked.box, docked.player), JSON.stringify({ state: docked.state, box: docked.box, player: docked.player }));
    const p = docked.player && { x: docked.player.x, y: docked.player.y, r: docked.player.right, b: docked.player.bottom };
    const t = docked.thumb && { x: docked.thumb.x, y: docked.thumb.y, r: docked.thumb.right, b: docked.thumb.bottom };
    ok(`${where}: the tile never covers the thumb bar`, p !== null && !overlap(p, t), JSON.stringify({ p, t }));
    const covered = docked.keys.filter((k) => overlap(p, { x: k.x, y: k.y, r: k.right, b: k.bottom }));
    ok(`${where}: the tile never covers a card's keys`, covered.length === 0, JSON.stringify(covered));
    // The stronger promise: the cards' pane ends above the tile, so nothing in the list is ever under it.
    ok(`${where}: the list's pane ends above the tile`, docked.list !== null && p !== null && docked.list.bottom <= p.y + 0.5, JSON.stringify({ listBottom: docked.list && docked.list.bottom, tileTop: p && p.y }));
    ok(`${where}: CLOSE is a thumb's reach (44 px, on screen, in the lower half)`, docked.close !== null && docked.close.height >= 43.5 && docked.close.width >= 43.5 && docked.close.bottom <= docked.vh && docked.close.top > docked.vh / 2, JSON.stringify(docked.close));
    await layout(page, `${where} with the tile`);
    await page.screenshot({ path: path.join(outDir, `docked-${where}.png`) });

    await page.click('.phone-dock-key:has-text("BACK")');
    await sleep(1800);
    const back = await page.evaluate(() => document.querySelector('.phone-video-dock')?.getAttribute('data-phone-video-dock'));
    ok(`${where}: BACK scrolls to the card and the video goes back into it`, back === 'away', back);

    // HOME: client-side, the same player keeps going in the tile.
    await page.click('.phone-thumb-key:has-text("HOME")');
    await page.waitForURL((u) => u.pathname === '/m', { timeout: 15000 }).catch(() => {});
    await sleep(1500);
    const home = await page.evaluate(() => {
      const v = [...document.querySelectorAll('video, iframe')].find((el) => el.__driveMark === 'same');
      return { path: location.pathname, state: document.querySelector('.phone-video-dock')?.getAttribute('data-phone-video-dock'), same: Boolean(v), paused: v && v.tagName === 'VIDEO' ? v.paused : null };
    });
    home.inFrames = (await mediaAll(page)).filter((m) => m.host !== 'page');
    ok(`${where}: on HOME the same video plays on in the tile (no reload)`, home.path === '/m' && home.state === 'docked' && home.same && home.paused !== true, JSON.stringify(home));
    await page.screenshot({ path: path.join(outDir, `home-${where}.png`) });
    await page.click('.phone-dock-key:has-text("CLOSE")');
    await sleep(1000);
    const closed = await page.evaluate(() => ({ any: [...document.querySelectorAll('video, iframe')].some((el) => el.__driveMark === 'same' && el.isConnected), shown: getComputedStyle(document.querySelector('.phone-video-dock')).display !== 'none' }));
    ok(`${where}: CLOSE stops it and the tile goes`, !closed.any && !closed.shown, JSON.stringify(closed));
  }
}

async function soundRun() {
  const session = await phoneSession([390, 700]);
  const { page } = session;
  const probe = () => (window.__media || []).map((m) => ({ tag: m.tagName, paused: m.paused, t: Math.round(m.currentTime * 10) / 10 }));
  try {
    await soundSteps(page, probe);
  } catch (error) {
    ok('sound: the run reached its end', false, String(error.message).split('\n')[0]);
  } finally {
    const errs = session.own ?? [];
    ok("sound: no page errors from the site's code", errs.length === 0, errs.slice(0, 3).join(' | '));
    await close(session);
  }
}

async function soundSteps(page, probe) {
  {
    await goto(page, `${base}/m/media?q=jazz&in=archive&type=audio`, { settle: 2000 });
    await waitCards(page);
    const bar = page.locator('li.phone-media-card button[data-play="bar"]:not([disabled])').first();
    ok('sound: an audio card plays in the music bar', (await bar.count()) > 0);
    if ((await bar.count()) === 0) return;
    await bar.click();
    await sleep(5000);
    const song = (await page.evaluate(probe)).filter((m) => m.tag === 'AUDIO' && !m.paused);
    ok('sound: the song is playing', song.length > 0, JSON.stringify(await page.evaluate(probe)));

    await searchFor(page, 'nature documentary in:youtube type:video');
    await waitCards(page);
    await page.click('li.phone-media-card button[data-play="frame"]');
    await sleep(8000);
    const one = [...(await page.evaluate(probe)), ...(await mediaAll(page)).filter((m) => m.host !== 'page')];
    const videoPlaying = one.some((m) => m.tag === 'VIDEO' && !m.paused);
    ok('sound: the YouTube video plays', videoPlaying, JSON.stringify(one));
    ok('sound: a video starting pauses the bar\'s song', one.filter((m) => m.tag === 'AUDIO').every((m) => m.paused), JSON.stringify(one));
    await page.screenshot({ path: path.join(outDir, 'sound-video.png') });

    await searchFor(page, 'jazz in:archive type:audio');
    await waitCards(page);
    await sleep(1000);
    const docked = await page.evaluate(() => document.querySelector('.phone-video-dock')?.getAttribute('data-phone-video-dock'));
    ok('sound: its card gone with the new search, the video sits in the tile', docked === 'docked', docked);
    await page.click('li.phone-media-card button[data-play="bar"]:not([disabled])');
    await sleep(5000);
    const two = [...(await page.evaluate(probe)), ...(await mediaAll(page)).filter((m) => m.host !== 'page')];
    ok('sound: a song starting pauses the video', two.some((m) => m.tag === 'AUDIO' && !m.paused) && (!videoPlaying || two.filter((m) => m.tag === 'VIDEO').every((m) => m.paused)), JSON.stringify(two) + (videoPlaying ? '' : ' (the video never played, so this proves nothing about the order)'));
  }
}

/** KINO's and media servers' titles: a title card each, in the feed's order, WATCH on the desktop page (step 4b). */
async function leftOutRun() {
  const session = await phoneSession([390, 700]);
  const { page } = session;
  try {
    // The mock server has no TMDB key (KINO answers NOT SET UP), so KINO's ask is answered here with one title shaped as
    // app/lib/web/kino.ts `kinoItem` makes it: what matters is a row carrying `media`, which the phone draws as a title card.
    const now = new Date().toISOString();
    const kinoTitle = { id: 'media:tmdb-movie-348', platform: 'kino', externalId: 'tmdb-movie-348', kind: 'video', url: 'https://www.themoviedb.org/movie/348', canonicalUrl: 'https://www.themoviedb.org/movie/348', title: 'Alien', publishedAt: '1979-05-25T00:00:00.000Z', fetchedAt: now, media: { type: 'movie', tmdbId: 348, copies: [], details: { title: 'Alien', genres: [], date: '1979-05-25' } } };
    await page.route(/\/api\/web\/search\?.*provider=kino/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ items: [kinoTitle], statuses: [], nextCursor: null }) }));
    await goto(page, `${base}/m/media?q=alien&in=kino`, { settle: 2000 });
    await page.waitForSelector('[data-media-title], li.phone-media-card, .phone-media-line', { timeout: 30000 }).catch(() => {});
    await sleep(4000);
    const seen = await page.evaluate(() => ({
      leftOut: document.querySelector('[data-left-out]') !== null,
      title: document.querySelector('[data-media-title="kino"] .phone-media-title')?.textContent ?? null,
      facts: document.querySelector('[data-media-title="kino"] .phone-media-facts')?.textContent ?? null,
      href: document.querySelector('[data-media-title="kino"] a.phone-media-play')?.getAttribute('href') ?? null,
      wide: document.documentElement.scrollWidth > window.innerWidth,
      cards: document.querySelectorAll('li.phone-media-card').length,
      lines: [...document.querySelectorAll('.phone-media-line')].map((el) => el.textContent.trim()),
    }));
    ok('KINO on the phone: the title is a card (FILM · 1979 · KINO), WATCH opens the desktop page on the same words for one visit, nothing left out, no sideways scroll', seen.title === 'Alien' && seen.facts === 'FILM · 1979 · KINO' && seen.href !== null && seen.href.startsWith('/media?') && seen.href.includes('in=kino') && seen.href.includes('layout=desktop') && !seen.leftOut && !seen.wide, JSON.stringify(seen));
    const sheet = await (async () => {
      // The source chip names the source chosen (here KINO ▾), so it is found by being the first chip with a sheet.
      await page.click('.phone-chip[aria-haspopup="dialog"] >> nth=0');
      await page.waitForSelector('[role="dialog"]', { timeout: 5000 });
      return page.evaluate(() => [...document.querySelectorAll('[role="dialog"] button')].map((b) => b.textContent.trim()));
    })();
    ok('KINO on the phone: the SOURCE sheet does not offer it', !sheet.some((t) => /^KINO$/i.test(t)) && sheet.length > 3, sheet.join(', '));
  } catch (error) {
    ok('KINO on the phone: the run reached its end', false, String(error.message).split(String.fromCharCode(10))[0]);
  } finally {
    await close(session);
  }
}

/**
 * YOUR YOUTUBE on the phone (step 4b), signed out on the mock (the dev server needs NEXT_PUBLIC_GOOGLE_VIDEOS_LINK=on, as
 * .env.production has it): the desktop's `/media?home=youtube` forwards to it, the view says LOG IN, the chip leaves and
 * comes back with the address following, and a search leaves it.
 */
async function youtubeRun() {
  const session = await phoneSession([390, 700]);
  const { page } = session;
  // The forward reads the browser's own phone report first (proxy.ts, `browserSaysPhone`): say it, as a phone's Chrome
  // does, or this desktop Chromium reports ?0 and is rightly kept on the desktop page (drive-phone-layout.cjs `PHONE`).
  await session.context.addCookies([{ name: 'debaser-layout', value: 'phone-always', url: base }]);
  await session.context.setExtraHTTPHeaders({ 'user-agent': PHONE_UA, 'sec-ch-ua-mobile': '?1' });
  try {
    await goto(page, `${base}/media?home=youtube`, { settle: 2000 });
    await page.waitForSelector('[data-youtube-home]', { timeout: 30000 }).catch(() => {});
    const first = await page.evaluate(() => ({
      at: location.pathname + location.search,
      view: document.querySelector('[data-youtube-home]') !== null,
      chip: document.querySelector('[data-youtube-home-key]')?.getAttribute('aria-pressed') ?? null,
      login: document.querySelector('[data-youtube-home] a')?.getAttribute('href') ?? null,
      cards: document.querySelectorAll('li.phone-media-card').length,
      wide: document.documentElement.scrollWidth > window.innerWidth,
    }));
    ok('YOUR YOUTUBE: /media?home=youtube on a phone opens the phone view, chip pressed, LOG IN to /m/account, no sideways scroll', first.at === '/m/media?home=youtube' && first.view && first.chip === 'true' && first.login === '/m/account' && first.cards === 0 && !first.wide, JSON.stringify(first));
    await page.click('[data-youtube-home-key]');
    await sleep(800);
    const out = await page.evaluate(() => ({ at: location.pathname + location.search, view: document.querySelector('[data-youtube-home]') !== null, chip: document.querySelector('[data-youtube-home-key]')?.getAttribute('aria-pressed') ?? null }));
    ok('YOUR YOUTUBE: the chip pressed again leaves the view and the address', out.at === '/m/media' && !out.view && out.chip === 'false', JSON.stringify(out));
    await page.click('[data-youtube-home-key]');
    await sleep(800);
    const back = await page.evaluate(() => ({ at: location.pathname + location.search, view: document.querySelector('[data-youtube-home]') !== null }));
    ok('YOUR YOUTUBE: pressed once more, the view and ?home=youtube are back', back.at === '/m/media?home=youtube' && back.view, JSON.stringify(back));
    await searchFor(page, 'moon');
    const searched = await page.evaluate(() => ({ at: location.pathname + location.search, view: document.querySelector('[data-youtube-home]') !== null }));
    ok('YOUR YOUTUBE: a search leaves the view, and the address is the search', searched.at === '/m/media?q=moon' && !searched.view, JSON.stringify(searched));
  } catch (error) {
    ok('YOUR YOUTUBE: the run reached its end', false, String(error.message).split(String.fromCharCode(10))[0]);
  } finally {
    await close(session);
  }
}

async function run() {
  if (process.argv.includes('--fold-only')) {
    await foldOrder();
    const failed = results.filter((r) => !r.pass);
    console.log(`drive-phone-media: ${results.length - failed.length}/${results.length} passed`);
    return failed.length === 0 ? 0 : 1;
  }
  if (process.argv.includes('--youtube-only')) {
    await leftOutRun();
    await youtubeRun();
    const failed = results.filter((r) => !r.pass);
    console.log(`drive-phone-media: ${results.length - failed.length}/${results.length} passed`);
    return failed.length === 0 ? 0 : 1;
  }
  if (process.argv.includes('--left-out-only') || process.argv.includes('--screen-only')) {
    if (process.argv.includes('--screen-only')) {
      await screenRun([390, 700]);
      await screenRun([360, 640]);
    } else {
      await leftOutRun();
    }
    const failed = results.filter((r) => !r.pass);
    console.log(`drive-phone-media: ${results.length - failed.length}/${results.length} passed`);
    return failed.length === 0 ? 0 : 1;
  }
  await sameOrder();
  await foldOrder();
  if (!orderOnly) {
    await screenRun([390, 700]);
    await screenRun([360, 640]);
    await soundRun();
    await leftOutRun();
  }
  const failed = results.filter((r) => !r.pass);
  console.log(`\ndrive-phone-media: ${results.length - failed.length}/${results.length} passed`);
  return failed.length === 0 ? 0 : 1;
}

(async () => {
  const server = SERVE ? startServer() : null;
  let code = 1;
  try {
    if (!(await waitForServer())) throw new Error(`no dev server at ${base}`);
    code = await run();
  } catch (error) {
    console.error(error);
    code = 1;
  } finally {
    stopServer(server);
  }
  process.exit(code);
})();
