/*
 * Series play on, in a real browser on mock data (SPEC-stream-series.md): a KINO show's season or whole series as one block,
 * and the next episode by itself.
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-series-play-on.cjs
 *
 * VidLink, VidSrc and NontonGo are stand-ins here: each frame is answered by this drive with a page that sends the same
 * messages their players were seen to send. So it proves what the site does with those messages, never that the services
 * still send them. Nothing leaves the machine.
 */
const { chromium } = require('playwright-core');
const { mkdirSync } = require('node:fs');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const PORT = 3362;
const BASE = args.includes('--base') ? args[args.indexOf('--base') + 1] : `http://localhost:${PORT}`;
const SHOTS = 'Temp/shots';
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const WIN = '[data-dock-window="media-medium"]';
const ROOM = '[data-dock-window="stream"]';

/** The page in hand, pictured when a part stops short. */
let seen = null;
let passed = 0;
let failed = 0;
const check = (ok, what, detail = '') => {
  if (ok) passed += 1;
  else failed += 1;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}${detail ? ` :: ${detail}` : ''}`);
};

const AT = '2027-01-01T00:00:00.000Z';
const show = (tmdbId, title) => ({
  id: `media:tmdb-tv-${tmdbId}`, platform: 'kino', externalId: `tv-${tmdbId}`, kind: 'video', url: `https://www.themoviedb.org/tv/${tmdbId}`, canonicalUrl: `https://www.themoviedb.org/tv/${tmdbId}`,
  title, creator: 'Drive Maker', publishedAt: AT, fetchedAt: AT, description: 'A drive show.',
  // Specials, two seasons, and a third episode of season 2 still to come.
  media: { type: 'tv', tmdbId, copies: [], details: { title, date: '2020-01-01', genres: ['Drama'], seasons: [{ season: 0, episodes: 1 }, { season: 1, episodes: 2 }, { season: 2, episodes: 3 }], lastAired: [2, 2] } },
});
const SHOW = show(900001, 'Playon Show');

/** The stand-in player: VidLink's messages are a JSON string, VidSrc's an object with a status. NontonGo says nothing. */
const FAKE_PLAYER = `<!doctype html><title>player</title><body style="margin:0;background:#123"><script>
const host = location.hostname;
const send = (seconds, done) => {
  if (host === 'vidlink.pro') parent.postMessage(JSON.stringify({ type: 'PLAYER_EVENT', data: { event: 'timeupdate', currentTime: seconds, duration: 100 } }), '*');
  if (host === 'vidsrc.sh') parent.postMessage({ type: 'PLAYER_EVENT', data: { player_status: done ? 'completed' : 'playing', player_progress: seconds, player_duration: 100 } }, '*');
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
window.playThrough = async () => { for (let t = 78; t <= 100; t += 2) { send(t, t === 100); await wait(40); } for (let i = 0; i < 3; i++) { send(100, true); await wait(100); } };
window.openedAtItsEnd = async () => { for (let i = 0; i < 6; i++) { send(100, true); await wait(150); } };
</script>`;

function seed() {
  if (window.localStorage.getItem('spo-seeded') !== null) return;
  window.localStorage.setItem('spo-seeded', '1');
  window.localStorage.setItem('debaser.lost-account.never.v1', '1');
  window.localStorage.setItem('debaser.tour.v2', 'skipped');
  const at = new Date().toISOString();
  window.localStorage.setItem(
    'debaser.auth.mock.v1',
    JSON.stringify({ users: [{ id: 'drive-spo-a', email: 'drive-spo-a@debaser.site', displayName: 'DRIVE SPO', createdAt: at, salt: '', secretHash: '', hidden: false }], bannedIds: [], sessionUserId: 'drive-spo-a' }),
  );
}

async function context(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  await ctx.addInitScript(seed);
  const json = (route, body) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  // Registered first, so the routes below win over it: nothing else leaves the machine.
  await ctx.route((url) => url.hostname !== 'localhost', (route) => route.abort().catch(() => {}));
  await ctx.route(/^https:\/\/(vidlink\.pro|vidsrc\.sh|www\.nontongo\.win)\//, (route) => route.fulfill({ status: 200, contentType: 'text/html', body: FAKE_PLAYER }));
  await ctx.route('**/api/web/search?*', (route) => {
    const url = new URL(route.request().url());
    if (!(url.searchParams.get('q') ?? '').toLowerCase().includes('playon')) return route.continue();
    return json(route, { items: url.searchParams.get('provider') === 'kino' ? [SHOW] : [], statuses: [], nextCursor: null });
  });
  await ctx.route('**/api/web/kino/sources?*', (route) => json(route, { sources: {} }));
  await ctx.route('**/api/web/series?*', (route) => {
    const url = new URL(route.request().url());
    if (url.searchParams.get('counts') !== null) return json(route, { counts: {}, subs: {} });
    const episode = (n) => ({ title: `BROKEN ${n}`, url: `https://archive.org/download/playon-broken/e${n}.mp4`, kind: 'file', seconds: 60 });
    return json(route, { title: 'PLAYON BROKEN', episodes: [1, 2, 3, 4].map(episode), partial: false });
  });
  // Its files are not there.
  await ctx.route(/^https:\/\/archive\.org\//, (route) => route.fulfill({ status: 404, body: '' }));
  return ctx;
}

/** What the mock store says your room has: the address that is on, and every row. */
const room = (page) =>
  page.evaluate(() => {
    const kept = JSON.parse(localStorage.getItem('debaser.watch.v1') ?? '{"rooms":[],"queue":[]}');
    const mine = kept.rooms.find((each) => each.origin === 'music' && each.originalHostId === 'drive-spo-a');
    const rows = mine ? kept.queue.filter((entry) => entry.roomId === mine.id) : [];
    const on = mine ? rows.find((entry) => entry.id === mine.currentEntryId) : undefined;
    return { on: on?.link?.url ?? null, onTitle: on?.link?.title ?? null, rows: rows.map((entry) => ({ url: entry.link?.url, title: entry.link?.title, series: entry.series, played: entry.playedAt !== null })) };
  });
/** `vidlink.pro 1/2` of an address. */
const short = (url) => (url === null ? null : url.replace(/^https:\/\/(www\.)?/, '').replace(/\/(embed\/)?tv\/\d+\//, ' '));

async function waitOn(page, want, tries = 60) {
  let now = null;
  for (let i = 0; i < tries; i += 1) {
    now = short((await room(page)).on);
    if (now === want) return { ok: true, now };
    await sleep(250);
  }
  return { ok: false, now };
}

/** The stand-in frame that holds `url`, once it is there. */
async function player(page, url) {
  for (let i = 0; i < 60; i += 1) {
    for (const frame of page.frames()) {
      if (!frame.url().startsWith(url)) continue;
      const ready = await frame.evaluate(() => typeof window.playThrough === 'function').catch(() => false);
      // The site starts listening just after the frame is there.
      if (ready) {
        await sleep(500);
        return frame;
      }
    }
    await sleep(250);
  }
  return null;
}

async function playThrough(page) {
  const url = (await room(page)).on;
  const frame = url === null ? null : await player(page, url);
  if (frame === null) return check(false, `a player is on the screen for ${short(url)}`);
  // Not waited for: the room moving on takes this frame away while it is still talking.
  await frame.evaluate(() => {
    void window.playThrough();
  });
  await sleep(1500);
}

async function openShow(page) {
  await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 180000 });
  await page.waitForSelector('[data-dock-key][aria-label^="MEDIA"]', { timeout: 120000 });
  for (let attempt = 0; attempt < 8 && (await page.$(WIN)) === null; attempt += 1) {
    await page.click('[data-dock-key][aria-label^="MEDIA"]').catch(() => undefined);
    await sleep(1500);
  }
  const privacy = page.locator('[data-dock-window="privacy-first-look"]').getByRole('button', { name: /^Close / });
  if ((await privacy.count()) > 0) await privacy.first().click().catch(() => undefined);
  await page.fill(`${WIN} [data-media-window-search] input`, 'in:kino playon');
  await page.press(`${WIN} [data-media-window-search] input`, 'Enter');
  await page.waitForSelector(`${WIN} [data-media-card="${SHOW.id}"]`, { timeout: 60000 });
  await page.click(`${WIN} [data-media-card="${SHOW.id}"] [data-media-card-press]`);
  await page.waitForSelector('[data-kino-series]', { timeout: 30000 });
}

async function queueFromRow(page, season, source) {
  await page.selectOption('[data-kino-series-season]', String(season));
  await page.selectOption('[data-kino-series-source]', source);
  await page.locator('[data-kino-series]').getByRole('button', { name: /^Queue / }).click();
  await page.waitForSelector(ROOM, { timeout: 30000 });
}

/** A key of the room's bar, pressed in the page: the dev server's corner badge can sit over the bar. */
const barKey = (page, name) => page.evaluate((name) => document.querySelector(`[data-bar-key="${name}"]`)?.click(), name);
const pressNext = (page) =>
  page.evaluate((ROOM) => {
    const all = [...document.querySelectorAll('button')].filter((button) => button.textContent.replace(/\s/g, '') === '[▶▶]');
    (all.find((button) => button.closest(ROOM) !== null) ?? all[0])?.click();
  }, ROOM);

async function kino(browser) {
  const ctx = await context(browser);
  const page = await ctx.newPage();
  seen = page;
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message.split('\n')[0]));

  console.log('1. the picker on a KINO show');
  await openShow(page);
  const picker = await page.evaluate(() => ({
    seasons: [...document.querySelector('[data-kino-series-season]').options].map((o) => o.textContent),
    sources: [...document.querySelector('[data-kino-series-source]').options].map((o) => o.textContent),
    said: document.querySelector('[data-kino-series]').textContent,
  }));
  check(picker.seasons.join() === 'SEASON 1,SEASON 2,SPECIALS,THE WHOLE SERIES', 'seasons, then the specials, then the whole series', picker.seasons.join());
  await page.selectOption('[data-kino-series-season]', '-1');
  const whole = await page.textContent('[data-kino-series]');
  check(whole.includes('4 EPISODES'), 'the whole series: 4 episodes (no specials, nothing still to come)', whole);
  await page.screenshot({ path: `${SHOTS}/series-1-picker.png` });
  // The new controls, as a person meets them: named, and a full tap high.
  const controls = await page.evaluate(() => [...document.querySelectorAll('[data-kino-series] select, [data-kino-series] button')].map((node) => ({ name: node.getAttribute('aria-label') ?? '', height: Math.round(node.getBoundingClientRect().height) })));
  check(controls.length === 3 && controls.every((each) => each.name.length > 0 && each.height >= 44), 'the two pickers and the key are named and at least 44 high', JSON.stringify(controls));
  // One look at phone width: nothing scrolls sideways.
  await page.setViewportSize({ width: 390, height: 844 });
  await sleep(1500);
  const narrow = await page.evaluate(() => {
    const box = document.querySelector('[data-kino-series]')?.getBoundingClientRect();
    return { page: document.documentElement.scrollWidth, left: box ? Math.round(box.left) : null, right: box ? Math.round(box.right) : null };
  });
  check(narrow.page <= 390 && (narrow.right === null || narrow.right <= 390), 'at 390 wide nothing scrolls sideways', JSON.stringify(narrow));
  await page.screenshot({ path: `${SHOTS}/series-4-narrow.png` });
  await page.setViewportSize({ width: 1366, height: 900 });
  await sleep(1500);
  if ((await page.$('[data-kino-series]')) === null) await openShow(page);
  await page.selectOption('[data-kino-series-season]', '-1');

  console.log('2. the whole series on VidLink, as one block');
  await queueFromRow(page, -1, 'vidlink');
  let now = await waitOn(page, 'vidlink.pro 1/1');
  check(now.ok, 'your room starts on S1E1', now.now);
  const rows = (await room(page)).rows;
  check(rows.length === 4 && new Set(rows.map((row) => row.series?.id)).size === 1 && rows[0].series !== null, 'four rows, one series block', rows.map((row) => row.title).join());
  const notInStep = () => page.evaluate((ROOM) => (document.querySelector(ROOM)?.textContent.match(/NOT IN STEP/g) ?? []).length, ROOM);

  console.log('3. the next one by itself');
  const first = await player(page, 'https://vidlink.pro/tv/900001/1/1');
  await first.evaluate(() => window.openedAtItsEnd());
  await sleep(1500);
  now = await waitOn(page, 'vidlink.pro 1/1', 1);
  check(now.ok, 'an episode that opens at its end (watched before) does not move on', now.now);
  await playThrough(page);
  now = await waitOn(page, 'vidlink.pro 1/2');
  check(now.ok, 'S1E1 plays to its end: S1E2 starts', now.now);
  await playThrough(page);
  now = await waitOn(page, 'vidlink.pro 2/1');
  check(now.ok, "S1E2 ends: S2E1 starts, over the season's edge", now.now);
  await sleep(500);
  const said = await notInStep();
  check(said === 1, 'the chat says NOT IN STEP once for the block, not once an episode', String(said));
  await page.screenshot({ path: `${SHOTS}/series-2-room.png` });

  console.log('4. PLAY ON, and the skip key');
  const key = await page.$('[data-bar-key="play-on"]');
  check(key !== null && (await key.getAttribute('aria-pressed')) === 'true', 'PLAY ON is in the room, and on');
  await barKey(page, 'play-on');
  await playThrough(page);
  await sleep(2500);
  now = await waitOn(page, 'vidlink.pro 2/1', 1);
  check(now.ok, 'PLAY ON off: the room stays on the episode that ended', now.now);
  await pressNext(page);
  now = await waitOn(page, 'vidlink.pro 2/2');
  check(now.ok, 'the skip key still goes to the next episode', now.now);
  await barKey(page, 'play-on');
  await playThrough(page);
  await sleep(2500);
  now = await waitOn(page, 'vidlink.pro 2/2', 1);
  const after = await room(page);
  check(after.on === null && after.rows.every((row) => row.played), "the series' last episode ends: nothing after it, the room is left as after any last file", now.now);

  console.log('5. one season on VidSrc');
  await openShow(page);
  await queueFromRow(page, 1, 'vidsrc');
  now = await waitOn(page, 'vidsrc.sh 1/1');
  check(now.ok, 'season 1 on VidSrc starts', now.now);
  await playThrough(page);
  now = await waitOn(page, 'vidsrc.sh 1/2');
  check(now.ok, '"completed" starts the next one', now.now);
  await playThrough(page);
  await sleep(2000);

  console.log('6. NontonGo says nothing');
  await openShow(page);
  await queueFromRow(page, 2, 'nontongo');
  now = await waitOn(page, 'nontongo.win 2/1');
  check(now.ok, 'season 2 on NontonGo starts', now.now);
  await sleep(4000);
  now = await waitOn(page, 'nontongo.win 2/1', 1);
  check(now.ok, 'it stays until somebody presses', now.now);
  await pressNext(page);
  now = await waitOn(page, 'nontongo.win 2/2');
  check(now.ok, 'the skip key starts the next one', now.now);
  check(errors.length === 0, 'no page errors', errors.join(' | ').slice(0, 400));
  await ctx.close();
}

async function broken(browser) {
  console.log('7. two episodes in a row that will not play');
  const ctx = await context(browser);
  const page = await ctx.newPage();
  seen = page;
  await openShow(page);
  // Your room, with its window open: a series of four files that are not there, pasted as a link.
  await queueFromRow(page, 1, 'nontongo');
  await waitOn(page, 'nontongo.win 1/1');
  await page.locator('[data-stream-bar-queue]').filter({ visible: true }).first().click();
  await page.fill('input[placeholder="SEARCH MEDIA OR PASTE A VIDEO OR PICTURE LINK"]', 'https://archive.org/details/playon-broken');
  await page.press('input[placeholder="SEARCH MEDIA OR PASTE A VIDEO OR PICTURE LINK"]', 'Enter');
  const dialog = page.getByRole('dialog').filter({ hasText: 'PLAYON BROKEN' }).last();
  await dialog.waitFor({ timeout: 20000 });
  await dialog.getByRole('button', { name: /straight|queue/i }).first().click();
  await sleep(1000);
  // Past the NontonGo episodes to the broken series.
  for (let i = 0; i < 2; i += 1) {
    await pressNext(page);
    await sleep(1500);
  }
  const onBroken = async () => ((await room(page)).onTitle ?? '');
  let title = await onBroken();
  for (let i = 0; i < 40 && !title.startsWith('BROKEN'); i += 1) {
    await sleep(250);
    title = await onBroken();
  }
  check(title.startsWith('BROKEN'), 'the broken series is on', title);
  await sleep(25000);
  title = await onBroken();
  const notice = await page.evaluate(() => [...document.querySelectorAll('[role="status"]')].map((node) => node.textContent).join(' | '));
  check(title === 'BROKEN 2', 'it stops on the second failure instead of running through the series', title);
  check(/TWO EPISODES IN A ROW/.test(notice), 'and says so', notice.slice(0, 200));
  await page.screenshot({ path: `${SHOTS}/series-3-stopped.png` });
  await ctx.close();
}

(async () => {
  mkdirSync(SHOTS, { recursive: true });
  const browser = await chromium.launch({ executablePath: findChrome(), args: ['--autoplay-policy=no-user-gesture-required'] });
  try {
    for (const part of [kino, broken]) {
      try {
        await part(browser);
      } catch (error) {
        check(false, part.name, String(error.message ?? error).split('\n')[0]);
        await seen?.screenshot({ path: `${SHOTS}/series-stopped-short-${part.name}.png` }).catch(() => undefined);
      }
    }
  } finally {
    await browser.close();
  }
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed === 0 ? 0 : 1);
})();
