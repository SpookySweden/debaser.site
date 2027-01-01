/*
 * Series play on with the REAL players, by hand (never part of `checks`): for each source, two episodes in a row in your
 * own room on mock data, each watched to its change after a jump near the end. Needs the outside world; it says what it saw
 * and what it could not try. Only the show's search answer is made up.
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-series-real.cjs [--only vidlink,vidsrc,nontongo,youtube,archive]
 */
const { chromium } = require('playwright-core');
const { mkdirSync } = require('node:fs');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const PORT = 3362;
const BASE = args.includes('--base') ? args[args.indexOf('--base') + 1] : `http://localhost:${PORT}`;
const ONLY = args.includes('--only') ? new Set(args[args.indexOf('--only') + 1].split(',')) : null;
const SHOTS = 'Temp/shots';
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const WIN = '[data-dock-window="media-medium"]';
const ROOM = '[data-dock-window="stream"]';
const say = (source, what) => console.log(`  [${source}] ${what}`);

const AT = '2027-01-01T00:00:00.000Z';
/** Breaking Bad as TMDB lists it: season 1 has seven episodes, so episode seven to season 2 is a real season's edge. */
const SHOW = {
  id: 'media:tmdb-tv-1396', platform: 'kino', externalId: 'tv-1396', kind: 'video', url: 'https://www.themoviedb.org/tv/1396', canonicalUrl: 'https://www.themoviedb.org/tv/1396',
  title: 'Breaking Bad', creator: 'Drive', publishedAt: AT, fetchedAt: AT, description: 'A drive show.',
  media: { type: 'tv', tmdbId: 1396, copies: [], details: { title: 'Breaking Bad', date: '2008-01-20', genres: ['Drama'], seasons: [{ season: 1, episodes: 7 }, { season: 2, episodes: 13 }], lastAired: [2, 13] } },
};
const YOUTUBE = ['https://www.youtube.com/watch?v=aqz-KE-bpKQ', 'https://www.youtube.com/watch?v=eRsGyueVLvQ'];
const ARCHIVE_ITEM = 'the-honeymooners-DVD';

function seed() {
  if (window.top !== window) return;
  // What the players post to the site, kept for the report.
  window.__heard = [];
  window.addEventListener('message', (event) => {
    let data = event.data;
    if (typeof data === 'string') {
      try {
        data = JSON.parse(data);
      } catch {
        return;
      }
    }
    if (!data || typeof data !== 'object') return;
    const inner = data.data && typeof data.data === 'object' ? data.data : {};
    window.__heard.push({ origin: event.origin, type: data.type ?? data.event, status: inner.player_status ?? inner.event, at: Math.round(inner.player_progress ?? inner.currentTime ?? -1), long: Math.round(inner.player_duration ?? inner.duration ?? -1), episode: `${inner.season ?? inner.player_info?.season ?? '?'}/${inner.episode ?? inner.player_info?.episode ?? '?'}` });
  });
  if (window.localStorage.getItem('spr-seeded') !== null) return;
  window.localStorage.setItem('spr-seeded', '1');
  window.localStorage.setItem('debaser.lost-account.never.v1', '1');
  window.localStorage.setItem('debaser.tour.v2', 'skipped');
  const at = new Date().toISOString();
  window.localStorage.setItem(
    'debaser.auth.mock.v1',
    JSON.stringify({ users: [{ id: 'drive-spr-a', email: 'drive-spr-a@debaser.site', displayName: 'DRIVE SPR', createdAt: at, salt: '', secretHash: '', hidden: false }], bannedIds: [], sessionUserId: 'drive-spr-a' }),
  );
}

const room = (page) =>
  page.evaluate(() => {
    const kept = JSON.parse(localStorage.getItem('debaser.watch.v1') ?? '{"rooms":[],"queue":[]}');
    const mine = kept.rooms.find((each) => each.origin === 'music' && each.originalHostId === 'drive-spr-a');
    const on = mine ? kept.queue.find((entry) => entry.id === mine.currentEntryId) : undefined;
    return on?.link?.url ?? null;
  });
const short = (url) => (url === null ? 'nothing' : url.replace(/^https:\/\/(www\.)?/, '').slice(0, 70));

async function start(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  await ctx.addInitScript(seed);
  const page = await ctx.newPage();
  // Pop-up ads are closed as they open.
  let popups = 0;
  ctx.on('page', (other) => {
    popups += 1;
    void other.close().catch(() => undefined);
  });
  const json = (route, body) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  await ctx.route('**/api/web/search?*', (route) => {
    const url = new URL(route.request().url());
    if (!(url.searchParams.get('q') ?? '').toLowerCase().includes('playon')) return route.continue();
    return json(route, { items: url.searchParams.get('provider') === 'kino' ? [SHOW] : [], statuses: [], nextCursor: null });
  });
  await ctx.route('**/api/web/kino/sources?*', (route) => json(route, { sources: {} }));
  return { ctx, page, popups: () => popups };
}

async function openRoomWithShow(page, source) {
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
  await page.selectOption('[data-kino-series-season]', '-1');
  await page.selectOption('[data-kino-series-source]', source);
  await page.locator('[data-kino-series]').getByRole('button', { name: /^Queue / }).click();
  await page.waitForSelector(ROOM, { timeout: 30000 });
}

const pressNext = (page) =>
  page.evaluate((ROOM) => {
    const all = [...document.querySelectorAll('button')].filter((button) => button.textContent.replace(/\s/g, '') === '[▶▶]');
    (all.find((button) => button.closest(ROOM) !== null) ?? all[0])?.click();
  }, ROOM);

/** The film's own <video>, wherever it sits: the room's, or inside the player's frames. */
async function film(page) {
  for (const frame of page.frames()) {
    const found = await frame
      .evaluate(() => {
        const video = [...document.querySelectorAll('video')].find((each) => each.duration > 60 && Number.isFinite(each.duration));
        return video ? { time: video.currentTime, duration: video.duration, paused: video.paused } : null;
      })
      .catch(() => null);
    if (found !== null) return { frame, ...found };
  }
  return null;
}

/** Waits for a film to be running, pressing the middle of the player when it wants a press. Says which it took. */
async function running(page, source) {
  let presses = 0;
  let last = null;
  for (let i = 0; i < 45; i += 1) {
    const now = await film(page);
    if (now !== null && !now.paused && last !== null && now.time > last) return { ...now, presses };
    last = now === null ? null : now.time;
    await sleep(2000);
    // After eight seconds with nothing moving, a person would press play.
    if (i >= 4 && i % 3 === 1) {
      const box = await page.locator(`${ROOM} iframe`).first().boundingBox().catch(() => null);
      if (box !== null) {
        presses += 1;
        await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      }
    }
  }
  say(source, `no film ran: ${last === null ? 'no video with a length was found' : 'its video never moved'}`);
  return null;
}

/** The room says what is on a moment after its window opens: waited for, so that the first answer is not read as a change. */
async function onSomething(page) {
  for (let i = 0; i < 40 && (await room(page)) === null; i += 1) await sleep(500);
}

/** One episode watched to its change: jump to 20 seconds before the end and wait. */
async function toTheChange(page, source, shot) {
  await onSomething(page);
  const before = await room(page);
  const playing = await running(page, source);
  if (playing === null) {
    await page.screenshot({ path: `${SHOTS}/${shot}-stuck.png` });
    return false;
  }
  say(source, `${short(before)} is playing (${Math.round(playing.duration)} s long${playing.presses === 0 ? ', started by itself' : `, needed ${playing.presses} press(es)`})`);
  await playing.frame.evaluate(() => {
    const video = [...document.querySelectorAll('video')].find((each) => each.duration > 60);
    video.currentTime = video.duration - 20;
    void video.play().catch(() => undefined);
  });
  for (let i = 0; i < 50; i += 1) {
    await sleep(1000);
    const now = await room(page);
    if (now !== before) {
      say(source, `CHANGED by itself after ${i + 1} s: now ${short(now)}`);
      await sleep(2000);
      await page.screenshot({ path: `${SHOTS}/${shot}.png` });
      return true;
    }
  }
  const end = await film(page);
  say(source, `did not change in 50 s (video at ${end === null ? '?' : `${Math.round(end.time)} of ${Math.round(end.duration)}`})`);
  await page.screenshot({ path: `${SHOTS}/${shot}-stuck.png` });
  return false;
}

async function told(page, source) {
  const heard = await page.evaluate(() => window.__heard.filter((each) => !location.href.startsWith(each.origin)));
  const kinds = {};
  for (const each of heard) {
    const key = `${each.origin} ${each.type ?? '-'} ${each.status ?? ''}`.trim();
    kinds[key] = (kinds[key] ?? 0) + 1;
  }
  say(source, `messages heard: ${Object.keys(kinds).length === 0 ? 'NONE' : Object.entries(kinds).map(([key, count]) => `${key} x${count}`).join('; ').slice(0, 600)}`);
  const last = heard.filter((each) => each.long > 0).at(-1);
  if (last) say(source, `last time said: ${last.at} of ${last.long}, episode ${last.episode}`);
}

async function kino(browser, source) {
  const { ctx, page, popups } = await start(browser);
  try {
    await openRoomWithShow(page, source);
    await sleep(3000);
    if (source === 'vidlink') {
      // Across a season's edge: on to episode seven with the skip key.
      for (let i = 0; i < 6; i += 1) {
        await pressNext(page);
        await sleep(1200);
      }
    }
    await onSomething(page);
    say(source, `starting on ${short(await room(page))}`);
    const first = await toTheChange(page, source, `${source}-1`);
    if (first) await toTheChange(page, source, `${source}-2`);
    // Does the player move on by itself, inside itself, when the site holds still?
    await page.evaluate(() => document.querySelector('[data-bar-key="play-on"]')?.click());
    const on = await room(page);
    const playing = await running(page, source);
    if (playing !== null) {
      await playing.frame.evaluate(() => {
        const video = [...document.querySelectorAll('video')].find((each) => each.duration > 60);
        video.currentTime = video.duration - 8;
        void video.play().catch(() => undefined);
      });
      await sleep(30000);
      const end = await film(page);
      say(source, `PLAY ON off, 30 s past the end: room ${(await room(page)) === on ? 'stayed' : 'MOVED'}; player ${end === null ? 'shows no long video' : `at ${Math.round(end.time)} of ${Math.round(end.duration)}${end.paused ? ', stopped' : ', playing'}`}`);
      await page.screenshot({ path: `${SHOTS}/${source}-held.png` });
    }
  } catch (error) {
    say(source, `could not run: ${String(error.message ?? error).split('\n')[0]}`);
    await page.screenshot({ path: `${SHOTS}/${source}-error.png` }).catch(() => undefined);
  } finally {
    await told(page, source).catch(() => undefined);
    say(source, `pop-up windows closed: ${popups()}`);
    await ctx.close();
  }
}

/** YouTube and the Internet Archive: a pasted series in your room, as it was already built; two changes watched. */
async function pasted(browser, source, address) {
  const { ctx, page } = await start(browser);
  try {
    if (source === 'youtube') {
      await ctx.route('**/api/web/series?*', (route) => {
        const url = new URL(route.request().url());
        if (url.searchParams.get('counts') !== null) return route.continue();
        const episodes = YOUTUBE.map((watch, n) => ({ title: `FILM ${n + 1}`, url: watch, kind: 'youtube', seconds: 600 }));
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ title: 'TWO FILMS', episodes, partial: false }) });
      });
    }
    // Your room opens with anything queued; NontonGo says nothing, so it sits still while the series is pasted in.
    await openRoomWithShow(page, 'nontongo');
    await sleep(2000);
    await page.locator('[data-stream-bar-queue]').filter({ visible: true }).first().click();
    const box = 'input[placeholder="SEARCH MEDIA OR PASTE A VIDEO OR PICTURE LINK"]';
    await page.fill(box, address);
    await page.press(box, 'Enter');
    const dialog = page.getByRole('dialog').filter({ has: page.getByRole('button', { name: /TICK ALL/ }) }).last();
    await dialog.waitFor({ timeout: 60000 });
    await dialog.getByRole('button', { name: /straight|queue/i }).first().click();
    await sleep(2000);
    await page.evaluate(() => document.querySelector('[data-bar-key="queue"]')?.click());
    // Past the twenty queued KINO episodes: they are taken out of the mock's queue, which is quicker than skipping.
    await page.evaluate(() => {
      const kept = JSON.parse(localStorage.getItem('debaser.watch.v1'));
      kept.queue = kept.queue.filter((entry) => !entry.link?.url.includes('nontongo') || kept.rooms.some((each) => each.currentEntryId === entry.id));
      localStorage.setItem('debaser.watch.v1', JSON.stringify(kept));
    });
    await page.reload({ waitUntil: 'load' });
    await sleep(6000);
    for (let i = 0; i < 20 && ((await room(page)) ?? '').includes('nontongo'); i += 1) {
      if ((await page.$(ROOM)) === null) await page.evaluate(() => document.querySelector('[data-dock-key][aria-label^="STREAM"]')?.click());
      await sleep(1000);
      await pressNext(page);
      await sleep(1500);
    }
    await onSomething(page);
    say(source, `starting on ${short(await room(page))}`);
    if ((await page.$(ROOM)) === null) say(source, 'your room window is not open after the reload: the floating player is what plays');
    const first = await toTheChange(page, source, `${source}-1`);
    if (first) await toTheChange(page, source, `${source}-2`);
  } catch (error) {
    say(source, `could not run: ${String(error.message ?? error).split('\n')[0]}`);
    await page.screenshot({ path: `${SHOTS}/${source}-error.png` }).catch(() => undefined);
  } finally {
    await ctx.close();
  }
}

(async () => {
  mkdirSync(SHOTS, { recursive: true });
  const browser = await chromium.launch({ executablePath: findChrome(), args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
  try {
    for (const source of ['vidlink', 'vidsrc', 'nontongo']) if (ONLY === null || ONLY.has(source)) await kino(browser, source);
    if (ONLY === null || ONLY.has('youtube')) await pasted(browser, 'youtube', 'https://www.youtube.com/playlist?list=PLplayonTwoFilms00');
    if (ONLY === null || ONLY.has('archive')) await pasted(browser, 'archive', `https://archive.org/details/${ARCHIVE_ITEM}`);
  } finally {
    await browser.close();
  }
})();
