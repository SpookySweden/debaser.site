/*
 * Series mends, in a real browser on mock data (SPEC-stream-series.md): a VidLink episode that isn't there is said in the
 * room with its two keys, as is one that says `play` and stays at 0:00; a signed-out visitor's own room never says NO SUCH
 * STREAM; and fullscreen, the room's bar never lies on a player that has a bar of its own.
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-series-mends.cjs
 *
 * VidLink and VidSrc are stand-ins: a working frame sends the message types their players were seen to send, a missing one
 * sends nothing. It proves what the site does with that, never that the services still behave so. Nothing leaves the machine.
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
const SAID = '[data-room-silent]';
const BOX = 'input[placeholder="SEARCH MEDIA OR PASTE A VIDEO OR PICTURE LINK"]';

let passed = 0;
let failed = 0;
const check = (ok, what, detail = '') => {
  if (ok) passed += 1;
  else failed += 1;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}${detail ? ` :: ${detail}` : ''}`);
};

const AT = '2027-01-01T00:00:00.000Z';
const SHOW = {
  id: 'media:tmdb-tv-900001', platform: 'kino', externalId: 'tv-900001', kind: 'video', url: 'https://www.themoviedb.org/tv/900001', canonicalUrl: 'https://www.themoviedb.org/tv/900001',
  title: 'Playon Show', creator: 'Drive', publishedAt: AT, fetchedAt: AT, description: 'A drive show.',
  media: { type: 'tv', tmdbId: 900001, copies: [], details: { title: 'Playon Show', date: '2020-01-01', genres: ['Drama'], seasons: [{ season: 1, episodes: 5 }], lastAired: [1, 5] } },
};

/** A working player, unless `missing` (says it hasn't the episode, sends nothing) or `stalled` (says play, stays at 0:00). */
const fake = (missing, stalled = false) => `<!doctype html><title>player</title><body style="margin:0;background:#123;color:#fff"><p>${missing ? "We couldn't find this content" : 'a film'}</p><script>
const host = location.hostname;
const send = (seconds, done) => {
  if (host === 'vidlink.pro') parent.postMessage(JSON.stringify({ type: 'PLAYER_EVENT', data: { event: 'timeupdate', currentTime: seconds, duration: 100 } }), '*');
  if (host === 'vidsrc.sh') parent.postMessage({ type: 'PLAYER_EVENT', data: { player_status: done ? 'completed' : 'playing', player_progress: seconds, player_duration: 100 } }, '*');
};
const kept = () => { if (host === 'vidlink.pro') parent.postMessage(JSON.stringify({ type: 'MEDIA_DATA', data: {} }), '*'); };
const event = (name, at) => parent.postMessage(JSON.stringify({ type: 'PLAYER_EVENT', data: { event: name, currentTime: at, duration: 100 } }), '*');
window.speak = () => { event('timeupdate', 1); event('timeupdate', 2); };
window.pause = () => event('pause', 0);
window.playThrough = async () => { for (let t = 78; t <= 100; t += 2) { send(t, t === 100); await new Promise((r) => setTimeout(r, 40)); } };
${missing ? '' : 'setInterval(kept, 1000);'}
${stalled ? "setTimeout(() => event('play', 0), 500); setInterval(() => event('timeupdate', 0), 1000);" : ''}
</script>`;

const user = () => {
  if (window.top !== window) return;
  window.localStorage.setItem('debaser.lost-account.never.v1', '1');
  window.localStorage.setItem('debaser.tour.v2', 'skipped');
};
const account = () => {
  if (window.top !== window || window.localStorage.getItem('sm-seeded') !== null) return;
  window.localStorage.setItem('sm-seeded', '1');
  window.localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ users: [{ id: 'drive-sm-a', email: 'drive-sm-a@debaser.site', displayName: 'DRIVE SM', createdAt: new Date().toISOString(), salt: '', secretHash: '', hidden: false }], bannedIds: [], sessionUserId: 'drive-sm-a' }));
};

/** `missing` names the VidLink episodes ("1/2") that aren't there. */
async function open(browser, { signedIn, missing, stalled = [] }) {
  const context = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  await context.addInitScript(user);
  if (signedIn) await context.addInitScript(account);
  const json = (route, body) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  await context.route((url) => url.hostname !== 'localhost', (route) => route.abort().catch(() => {}));
  await context.route(/^https:\/\/(vidlink\.pro|vidsrc\.sh)\//, (route) => {
    const url = new URL(route.request().url());
    const gone = url.hostname === 'vidlink.pro' && missing.some((episode) => url.pathname.endsWith(`/900001/${episode}`));
    const stuckAtZero = url.hostname === 'vidlink.pro' && stalled.some((episode) => url.pathname.endsWith(`/900001/${episode}`));
    return route.fulfill({ status: 200, contentType: 'text/html', body: fake(gone, stuckAtZero) });
  });
  await context.route('**/api/web/search?*', (route) => {
    const url = new URL(route.request().url());
    if (!(url.searchParams.get('q') ?? '').toLowerCase().includes('playon')) return route.continue();
    return json(route, { items: url.searchParams.get('provider') === 'kino' ? [SHOW] : [], statuses: [], nextCursor: null });
  });
  await context.route('**/api/web/kino/sources?*', (route) => json(route, { sources: {} }));
  await context.route('**/api/web/series?*', (route) => json(route, { counts: {}, subs: {} }));
  const page = await context.newPage();
  await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 180000 });
  await page.waitForSelector('[data-dock-key][aria-label^="MEDIA"]', { timeout: 120000 });
  return { context, page };
}

const kept = (page) =>
  page.evaluate(() => {
    const store = JSON.parse(localStorage.getItem('debaser.watch.v1') ?? '{"rooms":[],"queue":[]}');
    for (const room of store.rooms.filter((each) => each.origin === 'music')) {
      const entry = store.queue.find((each) => each.id === room.currentEntryId);
      if (entry?.link) return { room: room.id, on: entry.link.url, series: entry.series?.title ?? null };
    }
    return { room: store.rooms.find((each) => each.origin === 'music')?.id ?? null, on: null, series: null };
  });
const short = (url) => (url === null ? null : url.replace(/^https:\/\/(www\.)?/, '').replace(/\/(embed\/)?tv\/\d+\//, ' '));
async function waitOn(page, want) {
  let now = null;
  for (let i = 0; i < 60; i += 1) {
    now = short((await kept(page)).on);
    if (now === want) return { ok: true, now };
    await sleep(250);
  }
  return { ok: false, now };
}
async function frameOf(page, url) {
  for (let i = 0; i < 60; i += 1) {
    const frame = page.frames().find((each) => each.url().startsWith(url));
    if (frame && (await frame.evaluate(() => typeof window.playThrough === 'function').catch(() => false))) {
      await sleep(700);
      return frame;
    }
    await sleep(250);
  }
  return null;
}
async function playThrough(page) {
  const url = (await kept(page)).on;
  const frame = url === null ? null : await frameOf(page, url);
  if (frame === null) return check(false, `a player is on the screen for ${short(url)}`);
  await frame.evaluate(() => {
    void window.playThrough();
  });
  await sleep(1500);
}
const saidWithin = (page, ms) => page.waitForSelector(SAID, { timeout: ms }).then(() => true, () => false);

/** Your room with a season on VidLink, queued from the room's QUEUE window (signed in or not). */
async function queueSeason(page) {
  for (let i = 0; i < 8 && (await page.$(ROOM)) === null; i += 1) {
    await page.click('[data-dock-key][aria-label^="ROOM"]').catch(() => undefined);
    await sleep(2000);
  }
  await sleep(3000);
  const blank = await page.textContent('body');
  await page.locator('[data-own-room-queue-key], [data-stream-bar-queue]').filter({ visible: true }).first().click();
  await page.fill(BOX, 'in:kino playon');
  await page.press(BOX, 'Enter');
  const picker = page.locator('[data-kino-series]').first();
  await picker.waitFor({ timeout: 60000 });
  await picker.locator('[data-kino-series-season]').selectOption('1');
  await picker.locator('[data-kino-series-source]').selectOption('vidlink');
  const keys = picker.getByRole('button');
  await keys.nth((await keys.count()) - 1).click();
  await sleep(2500);
  await page.keyboard.press('Escape');
  return blank;
}

async function stuck(browser) {
  console.log('1. an episode VidLink does not have, in the middle of a season');
  const { context, page } = await open(browser, { signedIn: true, missing: ['1/2', '1/3'] });
  await queueSeason(page);
  let now = await waitOn(page, 'vidlink.pro 1/1');
  check(now.ok, 'season 1 starts', now.now);
  await playThrough(page);
  now = await waitOn(page, 'vidlink.pro 1/2');
  check(now.ok, 'S1E2, which is not there, comes on', now.now);
  check(!(await saidWithin(page, 25000)), 'nothing is said in the first 25 seconds');
  check(await saidWithin(page, 40000), 'then the room says so');
  const said = await page.evaluate((SAID) => {
    const node = document.querySelector(SAID);
    return node === null ? null : { words: node.textContent, keys: [...node.querySelectorAll('button')].map((key) => Math.round(key.getBoundingClientRect().height)) };
  }, SAID);
  check(said !== null && /VIDLINK MAY NOT HAVE THIS EPISODE/.test(said.words) && said.keys.length === 2 && said.keys.every((height) => height >= 44), 'in plain words, with two keys at least 44 high', JSON.stringify(said));
  await page.screenshot({ path: `${SHOTS}/mends-1-silent.png` });
  await sleep(3000);
  now = await waitOn(page, 'vidlink.pro 1/2');
  check(now.ok, 'it does not move on by itself', now.now);
  await page.getByRole('button', { name: /TRY IT ON VIDSRC/ }).click();
  now = await waitOn(page, 'vidsrc.sh 1/2');
  check(now.ok && (await kept(page)).series === 'Playon Show S1', 'TRY IT ON VIDSRC: the same episode, still of its series', now.now);
  check((await page.$(SAID)) === null, 'and the words are gone');
  await playThrough(page);
  now = await waitOn(page, 'vidlink.pro 1/3');
  check(now.ok, 'at its end the series goes on', now.now);
  check(await saidWithin(page, 65000), 'S1E3 is not there either, and is said');
  await page.getByRole('button', { name: /NEXT EPISODE/ }).click();
  now = await waitOn(page, 'vidlink.pro 1/4');
  check(now.ok, 'NEXT EPISODE goes on', now.now);
  check(!(await saidWithin(page, 55000)), 'a working episode nobody pressed is never called silent');
  await context.close();
}

async function unpressed(browser) {
  console.log('2. the first episode missing, and nobody has pressed anything');
  const { context, page } = await open(browser, { signedIn: true, missing: ['1/1'] });
  await queueSeason(page);
  const now = await waitOn(page, 'vidlink.pro 1/1');
  check(now.ok, 'season 1 starts', now.now);
  check(!(await saidWithin(page, 55000)), 'a viewer who has not pressed is told nothing');
  await page.locator('iframe[data-watch-embed="embed"]').first().click();
  check(await saidWithin(page, 65000), 'after a press inside the player and a wait, it is said');
  const frame = await frameOf(page, 'https://vidlink.pro/tv/900001/1/1');
  await frame?.evaluate(() => window.speak());
  await sleep(1000);
  check((await page.$(SAID)) === null, 'a player that speaks after all takes the words back');
  await context.close();
}

async function fromTheRow(browser) {
  console.log("5. signed out, a season queued from the show's row on MEDIA");
  const { context, page } = await open(browser, { signedIn: false, missing: [] });
  await page.goto(`${BASE}/media?q=in%3Akino+playon&layout=desktop`, { waitUntil: 'load', timeout: 180000 });
  const picker = page.locator('[data-kino-series]').first();
  await picker.waitFor({ timeout: 120000 });
  await sleep(3000);
  await picker.locator('[data-kino-series-season]').selectOption('1');
  await picker.locator('[data-kino-series-source]').selectOption('vidlink');
  await picker.getByRole('button', { name: /^Queue 5 episodes/ }).dispatchEvent('click');
  const now = await waitOn(page, 'vidlink.pro 1/1');
  check(now.ok && (await kept(page)).series === 'Playon Show S1', 'the season is in their own room and plays', now.now);
  check(!(await page.textContent('body')).includes('LOG IN TO QUEUE'), 'nothing asks them to log in');
  await context.close();
}

async function stalled(browser) {
  console.log('4. an episode that says play and stays at 0:00');
  const { context, page } = await open(browser, { signedIn: true, missing: [], stalled: ['1/1'] });
  await queueSeason(page);
  const now = await waitOn(page, 'vidlink.pro 1/1');
  check(now.ok, 'season 1 starts', now.now);
  check(await saidWithin(page, 65000), 'nobody pressed, and it is still said');
  const frame = await frameOf(page, 'https://vidlink.pro/tv/900001/1/1');
  await frame?.evaluate(() => window.pause());
  await sleep(1000);
  check((await page.$(SAID)) === null, 'a pause takes the words back');
  await page.locator('iframe[data-watch-embed="embed"]').first().click();
  check(!(await saidWithin(page, 55000)), 'and a viewer who paused never sees them again');
  await context.close();
}

async function visitor(browser) {
  console.log("3. a signed-out visitor's own room");
  const { context, page } = await open(browser, { signedIn: false, missing: [] });
  const blank = await queueSeason(page);
  check(!blank.includes('NO SUCH STREAM'), 'the blank room does not say NO SUCH STREAM');
  const now = await waitOn(page, 'vidlink.pro 1/1');
  check(now.ok, 'a season queued from it plays', now.now);
  await sleep(3000);
  check(!(await page.textContent('body')).includes('NO SUCH STREAM'), 'and nothing says NO SUCH STREAM while it plays');
  await page.screenshot({ path: `${SHOTS}/mends-2-visitor.png` });
  await page.locator('[data-room-full="enter"]').first().click();
  await page.waitForFunction(() => document.fullscreenElement !== null, null, { timeout: 8000 });
  await page.mouse.move(700, 880);
  await sleep(700);
  const laid = await page.evaluate(() => {
    const player = document.fullscreenElement.querySelector('iframe[data-watch-embed="embed"]').getBoundingClientRect();
    const bar = document.fullscreenElement.querySelector('[data-watch-bar="shown"]').getBoundingClientRect();
    return { playerFoot: Math.round(player.bottom), barTop: Math.round(bar.top), barFoot: Math.round(bar.bottom), screen: window.innerHeight };
  });
  check(laid.barTop >= laid.playerFoot - 1 && laid.barFoot <= laid.screen + 1, "fullscreen: the room's bar stands under the player, not on its own bar", JSON.stringify(laid));
  await page.screenshot({ path: `${SHOTS}/mends-4-fullscreen.png` });
  await page.evaluate(() => document.exitFullscreen());
  await sleep(1000);
  const { room } = await kept(page);
  await page.goto(`${BASE}/forum?watch=${encodeURIComponent(String(room))}`, { waitUntil: 'load', timeout: 180000 });
  await page.waitForSelector(ROOM, { timeout: 60000 }).catch(() => undefined);
  const frame = await frameOf(page, 'https://vidlink.pro/tv/900001/1/1');
  await sleep(6000);
  check(frame !== null, 'their own room opened by its link has its player');
  check(!(await page.textContent('body')).includes('NO SUCH STREAM'), 'and does not say NO SUCH STREAM');
  await page.screenshot({ path: `${SHOTS}/mends-3-by-link.png` });
  await context.close();
}

(async () => {
  mkdirSync(SHOTS, { recursive: true });
  const browser = await chromium.launch({ executablePath: findChrome(), args: ['--autoplay-policy=no-user-gesture-required'] });
  try {
    // The visitor's first: it is short, and says the most where the change is not there.
    for (const part of [visitor, stuck, unpressed, stalled, fromTheRow]) {
      try {
        await part(browser);
      } catch (error) {
        check(false, part.name, String(error.message ?? error).split('\n')[0]);
      }
    }
  } finally {
    await browser.close();
  }
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed === 0 ? 0 : 1);
})();
