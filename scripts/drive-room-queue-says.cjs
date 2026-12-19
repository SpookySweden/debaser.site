/*
 * What is queued is what the bar and the room say is queued (card R1206-11; Luke, 2026-12-19: "i want to open the site and
 * see what ive asked for"), in a real browser on a mock server, drawn as Luke has it: 2400 x 1290 at scale 0.8, signed in,
 * theme signal, his own private room. Nothing reaches a database; no outside address is loaded.
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-room-queue-says.cjs --old <commit>      (through heavy-step)
 *
 * The same presses on this folder's code, then (with --old) on that commit's: the files that differ are put back as they were
 * there, the dev server builds them, and this folder's own are put back at the end whatever happens. New must say what is
 * queued at every way in; old must not (or the drive proves nothing).
 *
 *   SHELF     a fresh profile: PLAY on a playlist of four songs, one at an address no queue takes; then the room is opened
 *   OWN ROOM  a fresh profile with your own private room open and a song on in it (Luke's setup): the shelf's PLAY, which puts
 *             the playlist in your room's queue and starts its first song there, then + QUEUE; both say YOUR ROOM'S QUEUE.
 *             Its picture is own-room-shelf.png (f65a33d3 had no PLAY there, and said THE LIVE ROOM'S QUEUE)
 *   ROW       a MEDIA row's + QUEUE
 *   DRAG      a FILES song dragged to the bar with the mouse, + QUEUE in the prompt
 *   PLAYLISTS the QUEUE window's PLAYLISTS tab, + QUEUE
 *   HISTORY   a line brought in from YouTube, + QUEUE
 *   ROOM      the room opened after those four: what it says is next, against what its store holds
 */
const { chromium } = require('playwright-core');
const { execFileSync } = require('node:child_process');
const { existsSync, mkdirSync, readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const BASE = opt('--base', 'http://localhost:3362').replace(/\/$/, '');
if (!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(BASE)) throw new Error('Local mock servers only.');
const OLD = opt('--old', null);
const ROOT = join(__dirname, '..');
const SHOTS = join(ROOT, 'Temp', 'browse', 'room-queue-says');
mkdirSync(SHOTS, { recursive: true });

/** The files this card changed. `queue-says.ts` is new: the old code never asks for it. */
const CHANGED = ['app/components/HistoryWindow.tsx', 'app/components/MusicPlayer.tsx', 'app/components/QueuePlaylists.tsx', 'app/components/WatchRoom.tsx', 'app/lib/watch/own-room.ts'];
/** A function only the new MusicPlayer.tsx has: which code the server is giving is read from this, never guessed. */
const NEW_CODE = 'useQueueWaiting';
const VIEW = { viewport: { width: 2400, height: 1290 }, deviceScaleFactor: 0.8 };
const OWNER = { id: 'room-queue-owner', name: 'ROOM QUEUE OWNER' };
const PROMPT = '[data-bar-prompt]';

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
async function until(look, ms = 30000) {
  const end = Date.now() + ms;
  for (;;) {
    const value = await look().catch(() => null);
    if (value) return value;
    if (Date.now() > end) return value;
    await sleep(200);
  }
}

/** A minute of quiet, so a song stays on while the words are read. */
function quiet() {
  const samples = 8000 * 60;
  const wav = Buffer.alloc(44 + samples, 128);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(36 + samples, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(8000, 24);
  wav.writeUInt32LE(8000, 28);
  wav.writeUInt16LE(1, 32);
  wav.writeUInt16LE(8, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(samples, 40);
  return wav;
}
const WAV = quiet();

/** Runs in the page before anything else: the mock stores, filled once. */
function seed({ owner }) {
  if (!/^localhost$|^127\.0\.0\.1$/.test(window.location.hostname)) return;
  // The bar's one audio element is made outside the page's tree: kept in reach.
  const Made = window.Audio;
  window.__audios = [];
  window.Audio = function (...given) {
    const made = new Made(...given);
    window.__audios.push(made);
    return made;
  };
  window.Audio.prototype = Made.prototype;
  const put = (key, value) => {
    if (window.localStorage.getItem(key) === null) window.localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
  };
  const at = '2026-12-18T20:00:00.000Z';
  put('debaser.lost-account.never.v1', '1');
  put('debaser.tour.v2', 'skipped');
  put('debaser.site.theme.v3', 'signal');
  put('debaser.auth.mock.v1', { users: [{ id: owner.id, email: `${owner.id}@example.test`, displayName: owner.name, createdAt: at, salt: '', secretHash: '', hidden: true }], sessionUserId: owner.id, bannedIds: [] });
  put('debaser.profile.mock.v1', { version: 1, profiles: { [owner.id]: { userId: owner.id, displayName: owner.name, bio: '', visibility: { showTags: true, showProfileComments: true, showAvatarComments: true, showSongComments: true }, tags: [], comments: [], updatedAt: at, privacySeen: true } } });
  const song = (slug, title, url = `/drive-audio/${slug}.wav`) => ({ trackId: `song:${slug}`, addedAt: at, link: { url, kind: 'audio', title } });
  const list = (slug, name, items) => ({ id: `${owner.id}:${slug}`, ownerId: owner.id, name, createdAt: at, items, isPublic: false });
  put('debaser.audio.library.v1', {
    [owner.id]: {
      likes: [],
      playlists: [
        list('harbour', 'HARBOUR MIX', [song('walk', 'Harbour Walk'), song('old', 'Old Tune', 'http://old.example/tune.mp3'), song('pier', 'Pier Song'), song('tide', 'Tide Song')]),
        list('morning', 'MORNING', [song('early', 'Early Light')]),
      ],
    },
  });
  const file = (id, title) => ({ id, kind: 'audio', bucket: 'x', path: 'x', src: `https://files.example.test/${id}.wav`, sha256: `x${id}`, bytes: 1000, mime: 'audio/wav', length: '1:00', title, credit: '', tags: [], source: 'upload', uploadedBy: owner.id, uploadedByLabel: owner.name, createdAt: at });
  put('debaser.media.items.v1', [file('drive-sound', 'Driven Sound')]);
  put('debaser.visits.mock.v1', { visits: [{ id: '1', source: 'youtube', browser: '', address: 'https://www.youtube.com/watch?v=abcdefghijk', site: 'youtube.com', title: 'Lathe Part Restored', maker: 'Bench Notes', visitedAt: at, dayOnly: false }], rules: [] });
}

const pageErrors = [];
async function fresh(browser) {
  const context = await browser.newContext(VIEW);
  await context.addInitScript(seed, { owner: OWNER });
  await context.route((url) => !['localhost', '127.0.0.1'].includes(url.hostname), (route) =>
    new URL(route.request().url()).hostname === 'files.example.test' ? route.fulfill({ status: 200, contentType: 'audio/wav', headers: { 'access-control-allow-origin': '*' }, body: WAV }) : route.abort(),
  );
  await context.route('**/drive-audio/**', (route) => route.fulfill({ status: 200, contentType: 'audio/wav', body: WAV }));
  const page = await context.newPage();
  page.setDefaultNavigationTimeout(180000);
  page.on('pageerror', (error) => pageErrors.push(error.message.split('\n')[0]));
  return { context, page };
}

/** Which code the server gave this page: read from the scripts it loaded. */
const isNewCode = (page) =>
  page.evaluate(async (mark) => {
    const all = [...new Set([...document.scripts].map((one) => one.src).concat(performance.getEntriesByType('resource').map((one) => one.name)).filter((one) => one.startsWith(location.origin) && /\.js/.test(one)))];
    for (const one of all) if ((await (await fetch(one)).text()).includes(mark)) return true;
    return false;
  }, NEW_CODE);

/** The bar's black screen, as it reads. */
const barWords = (page) => page.evaluate(() => (document.querySelector('[data-bar-drop="music"] [data-bar-led]')?.textContent ?? '').replace(/\s+/g, ' ').trim());
/** What the bar says waits, as one whole line of it: NOTHING QUEUED, N QUEUED, or neither. */
const barSays = async (page) =>
  (await page.evaluate(() => {
    const led = document.querySelector('[data-bar-drop="music"] [data-bar-led]');
    const walk = led === null ? null : document.createTreeWalker(led, NodeFilter.SHOW_TEXT);
    while (walk !== null && walk.nextNode()) if (/^(NOTHING|\d+) QUEUED$/.test(walk.currentNode.data.trim())) return walk.currentNode.data.trim();
    return null;
  })) ?? `(no such words: ${(await barWords(page)).slice(0, 60)})`;
const barCount = (page) => page.evaluate(() => Number(document.querySelector('[data-bar-queue]')?.getAttribute('data-bar-queue') ?? NaN));
/** The room as its store holds it: the truth the words are held against. */
const held = (page) =>
  page.evaluate((hostId) => {
    const kept = JSON.parse(localStorage.getItem('debaser.watch.v1') ?? '{"rooms":[],"queue":[]}');
    const room = kept.rooms.find((one) => one.origin === 'music' && one.hostId === hostId && one.endedAt === null);
    const rows = room === undefined ? [] : kept.queue.filter((one) => one.roomId === room.id);
    return { waiting: rows.filter((one) => one.playedAt === null).sort((a, b) => a.position - b.position).map((one) => one.link?.title ?? one.mediaItemId), on: rows.find((one) => one.id === room?.currentEntryId)?.link?.title ?? null };
  }, OWNER.id);
/** What the open room says is next: its strip, and the bar's own line. */
const roomSays = (page) =>
  page.evaluate(() => {
    const strip = [...document.querySelectorAll('[data-dock-window="stream"] [data-watch-crawl="next"]')][0]?.textContent ?? '';
    return strip.replace(/^.*NEXT VIDEO:/, '').replace(/\s+/g, ' ').trim();
  });
const sounding = (page) => page.evaluate(() => (window.__audios ?? []).some((one) => !one.paused && one.currentTime > 0));

/** In the middle of the screen, clear of the bar at its foot. */
async function middle(thing) {
  await thing.evaluate((node) => node.scrollIntoView({ block: 'center' }));
  await sleep(300);
}

async function go(page, path) {
  await page.goto(`${BASE}${path}`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-bar-drop="music"] [data-bar-led]', { timeout: 120000 });
  // Your room is found a moment after the page: no press before it is there.
  await until(() => page.evaluate(() => !/READING THE SHELF/.test(document.querySelector('[data-bar-drop="music"]')?.textContent ?? 'READING THE SHELF')));
  await sleep(800);
  for (const words of ['NOT NOW', '[ KEEP THESE SETTINGS ]']) {
    const key = page.getByText(words, { exact: false });
    if (await key.count()) await key.first().click().catch(() => undefined);
  }
}

/** The words once the count has moved to `count` (or has had the time to), held against the room's store. */
async function answer(page, count) {
  await until(async () => (await barCount(page)) === count, 15000);
  // The store's answer to the write is what used to take it away again.
  await until(async () => (await held(page)).waiting.length >= count, 3000);
  return { says: await barSays(page), count: await barCount(page), held: (await held(page)).waiting };
}

/**
 * Every way in, once. Hands back a line for each: what was said, and whether that is the truth. `ran` is false when the way
 * could not be pressed at all: that proves nothing either way, and the run says so.
 */
async function ways(browser, tag) {
  const lines = [];
  const attempt = async (way, press) => {
    let line;
    try {
      line = { way, ran: true, ...(await press()) };
    } catch (error) {
      line = { way, ran: false, ok: false, words: `NOT PRESSED: ${String(error.message ?? error).split('\n').slice(0, 3).join(' ')}` };
    }
    lines.push(line);
    console.log(`  ${tag} ${way}: ${line.words}${line.ran && !line.ok ? '   << not what is queued' : ''}`);
  };
  const picture = (page, name) => page.screenshot({ path: join(SHOTS, `${tag}-${name}.png`) });

  /* SHELF, on a fresh profile, and the room opened after it. */
  {
    const { context, page } = await fresh(browser);
    await attempt('SHELF PLAY', async () => {
      await go(page, `/profile/${OWNER.id}`);
      const before = await barSays(page);
      const mix = page.locator('[data-profile-playlists] [data-playlist="HARBOUR MIX"]');
      await mix.locator('[data-playlist-play]').click({ timeout: 60000 });
      await mix.locator('[data-playlist-said]').waitFor({ timeout: 30000 });
      const said = ((await mix.locator('[data-playlist-said]').textContent()) ?? '').trim();
      const now = await answer(page, 2);
      const plays = await until(() => sounding(page), 8000);
      await middle(mix);
      await picture(page, 'shelf');
      return {
        words: `bar before "${before}"; the shelf says "${said}"; [ QUEUE ${now.count} ], the room holds ${JSON.stringify(now.held)}; ${plays ? 'its first song plays' : 'nothing plays'}`,
        ok: now.held.join() === 'Pier Song,Tide Song' && now.count === 2 && /3 THINGS/.test(said) && /1 CAN'T BE QUEUED/.test(said) && plays === true,
      };
    });
    await attempt('SHELF, THE ROOM OPENED', async () => {
      await page.locator('[data-own-room-door] button, [data-dock-key="room"]').first().click();
      await page.locator('[data-dock-window="stream"]').waitFor({ timeout: 60000 });
      const next = await until(() => roomSays(page), 20000);
      const truth = (await held(page)).waiting;
      await picture(page, 'shelf-room');
      return { words: `NEXT VIDEO: ${next}; the room holds ${JSON.stringify(truth)}`, ok: truth.length > 0 && next.startsWith(truth[0]) };
    });
    await context.close();
  }

  /* OWN ROOM: your own private room open with a song on in it, and the profile's shelf beside it. */
  {
    const { context, page } = await fresh(browser);
    await attempt('OWN ROOM OPEN, SHELF PLAY AND + QUEUE', async () => {
      await go(page, `/profile/${OWNER.id}`);
      const shelf = page.locator('[data-profile-playlists]');
      // A song on in the room first, played with the room shut: MORNING's one.
      await shelf.locator('[data-playlist="MORNING"] [data-playlist-play]').click({ timeout: 60000 });
      await until(async () => (await held(page)).on === 'Early Light', 15000);
      await page.locator('[data-own-room-door] button, [data-dock-key="room"]').first().click();
      await page.locator('[data-dock-window="stream"]').waitFor({ timeout: 60000 });
      const mix = shelf.locator('[data-playlist="HARBOUR MIX"]');
      // The room binds itself to the bar once it has been read: the shelf is drawn again then.
      if (!(await until(async () => (await mix.locator('[data-playlist-play]').count()) > 0, 15000))) {
        await middle(mix);
        await picture(page, 'own-room-shelf');
        const queueSaid = await mix.locator('[data-playlist-queue]').getAttribute('title');
        return { words: `with your room open the shelf has no PLAY (its + QUEUE's tip: "${queueSaid}")`, ok: false };
      }
      await mix.locator('[data-playlist-play]').click();
      await mix.locator('[data-playlist-said]').waitFor({ timeout: 30000 });
      const said = ((await mix.locator('[data-playlist-said]').textContent()) ?? '').trim();
      const started = (await until(async () => ((await held(page)).on === 'Harbour Walk' ? await held(page) : null), 15000)) ?? (await held(page));
      // Its own file, sounding: the room plays the song it started.
      const sound = await until(() => page.evaluate(() => [...(window.__audios ?? []), ...document.querySelectorAll('audio, video')].some((one) => !one.paused && one.currentTime > 0 && /\/drive-audio\/walk\.wav/.test(one.currentSrc || one.src))), 10000);
      const morning = shelf.locator('[data-playlist="MORNING"]');
      await morning.locator('[data-playlist-queue]').click();
      await morning.locator('[data-playlist-said]').waitFor({ timeout: 30000 });
      const queued = ((await morning.locator('[data-playlist-said]').textContent()) ?? '').trim();
      const after = (await until(async () => ((await held(page)).waiting.length === 3 ? await held(page) : null), 10000)) ?? (await held(page));
      await middle(mix);
      await picture(page, 'own-room-shelf');
      return {
        words: `PLAY says "${said}", the room has ${started.on} on${sound ? ' (sounding)' : ', silent'} and holds ${JSON.stringify(started.waiting)}; MORNING's + QUEUE says "${queued}", the room then holds ${JSON.stringify(after.waiting)}`,
        ok:
          /^HARBOUR MIX IS YOUR ROOM'S QUEUE NOW: 3 THINGS\. 1 CAN'T BE QUEUED/.test(said) &&
          started.on === 'Harbour Walk' &&
          started.waiting.join() === 'Pier Song,Tide Song' &&
          sound === true &&
          queued === "1 ADDED TO YOUR ROOM'S QUEUE." &&
          after.waiting.join() === 'Pier Song,Tide Song,Early Light',
      };
    });
    await context.close();
  }

  /* The four other ways, one after another on one profile with the bar empty, then the room. */
  const { context, page } = await fresh(browser);
  /** One more than waited before the press: in the room's store, and in the bar's words. */
  const oneMore = async (way, name, path, press) =>
    attempt(way, async () => {
      await go(page, path);
      const before = (await held(page)).waiting.length;
      await press();
      const now = await answer(page, before + 1);
      await picture(page, name);
      return { words: `bar "${now.says}", the room holds ${now.held.length} (${before} before)`, ok: now.held.length === before + 1 && now.says === `${before + 1} QUEUED` };
    });

  await oneMore("A MEDIA ROW'S + QUEUE", 'row', '/media', async () => {
    // The card's keys wait behind its three dots; a reading card has no QUEUE, so the next card is asked.
    const dots = page.locator('[data-card-dots]:visible');
    await dots.first().waitFor({ timeout: 120000 });
    const key = page.locator('[data-row-more] [data-split-half="own"]:visible').first();
    for (let n = 0; n < 12 && (await key.count()) === 0; n += 1) {
      await middle(dots.nth(n));
      await dots.nth(n).click();
      await sleep(400);
      if ((await key.count()) === 0) await dots.nth(n).click();
    }
    await key.click({ timeout: 10000 });
  });

  await oneMore('DRAGGED TO THE BAR, + QUEUE', 'drag', '/files?kind=audio', async () => {
    const send = page.locator('li.rule-pixel [data-bar-send]');
    const shut = page.locator('main button', { hasText: '[+]' }).first();
    for (let n = 0; n < 5 && (await send.count()) === 0; n += 1) {
      if (await until(async () => (await shut.count()) > 0 || (await send.count()) > 0, 20000)) if ((await send.count()) === 0) await shut.click({ timeout: 3000 }).catch(() => undefined);
      await sleep(400);
    }
    const file = page.locator('li.rule-pixel', { has: page.locator('[data-bar-send]') }).first();
    await file.waitFor({ timeout: 60000 });
    await middle(file);
    const from = await file.boundingBox();
    const bar = await page.locator('[data-bar-drop="music"]').boundingBox();
    const start = { x: from.x + Math.min(from.width / 2, 40), y: from.y + from.height / 2 };
    const end = { x: bar.x + bar.width * 0.7, y: bar.y + bar.height / 2 };
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    for (let step = 1; step <= 12; step += 1) await page.mouse.move(start.x + ((end.x - start.x) * step) / 12, start.y + ((end.y - start.y) * step) / 12);
    await page.mouse.up();
    await page.locator(`${PROMPT} [data-bar-prompt-key="queue"]`).click({ timeout: 15000 });
  });

  await oneMore('PLAYLISTS, + QUEUE', 'playlists', '/forum?queues=playlists', () => page.locator('[data-dock-window="queue"] [data-playlist="MORNING"] [data-playlist-queue]').click({ timeout: 60000 }));

  await oneMore('HISTORY, + QUEUE', 'history', '/forum?history=1', () => page.locator('[data-history-visit-queue]').first().click({ timeout: 60000 }));

  // Opened with nothing on, the room starts the first of them; the next is the one it names.
  await attempt('THE ROOM OPENED AFTER THOSE', async () => {
    await go(page, '/forum');
    // The count on the bar is the room read: the ROOM key opens it from then on.
    await until(async () => (await barCount(page)) > 0, 20000);
    await page.locator('[data-dock-key="room"]').click();
    await page.locator('[data-dock-window="stream"]').waitFor({ timeout: 60000 });
    await until(async () => (await held(page)).on !== null, 20000);
    const next = await until(async () => {
      const said = await roomSays(page);
      return said.startsWith((await held(page)).waiting[0] ?? ' ') ? said : null;
    }, 10000);
    const truth = (await held(page)).waiting;
    await picture(page, 'room');
    return { words: `NEXT VIDEO: ${next ?? (await roomSays(page))}; the room holds ${JSON.stringify(truth)}`, ok: truth.length > 0 && next !== null };
  });
  await context.close();
  return lines;
}

/** Opens pages until the server gives the code asked for (the dev server builds a changed file on the next ask). */
async function served(browser, wanted) {
  const { context, page } = await fresh(browser);
  const there = await until(async () => {
    await page.goto(`${BASE}/forum`, { waitUntil: 'load' });
    await page.waitForSelector('[data-bar-drop="music"]', { timeout: 120000 });
    return (await isNewCode(page)) === wanted;
  }, 120000);
  await context.close();
  if (there !== true) throw new Error(`the server never gave ${wanted ? 'this' : 'the old'} code`);
}

(async () => {
  const kept = new Map(CHANGED.map((file) => [file, readFileSync(join(ROOT, file))]));
  const browser = await chromium.launch({ executablePath: findChrome(), args: ['--no-first-run', '--mute-audio'] });
  let bad = 0;
  const check = (ok, words) => {
    if (!ok) bad += 1;
    console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${words}`);
  };
  try {
    console.log('THIS FOLDER');
    await served(browser, true);
    const now = await ways(browser, 'new');
    for (const line of now) check(line.ran && line.ok, `new: ${line.way}`);
    check(pageErrors.length === 0, `new: no page errors${pageErrors.length > 0 ? ` (${pageErrors.slice(0, 3).join(' | ')})` : ''}`);
    if (OLD !== null) {
      console.log(`\n${OLD}`);
      for (const file of CHANGED) writeFileSync(join(ROOT, file), execFileSync('git', ['show', `${OLD}:${file}`], { cwd: ROOT, maxBuffer: 1 << 26 }));
      await served(browser, false);
      const before = await ways(browser, 'old');
      // The last line follows from the four before it: with those queued the old room named a video or a song well.
      for (const line of before.slice(0, -1)) check(line.ran && !line.ok, `old: ${line.way} is wrong there, as the card says`);
      console.log('\nBEFORE AND AFTER');
      for (const [index, line] of now.entries()) console.log(`  ${line.way}\n    before: ${before[index]?.words}\n    after:  ${line.words}`);
    }
  } catch (error) {
    bad += 1;
    console.log(`  STOPPED ${String(error.stack ?? error).slice(0, 1500)}`);
  } finally {
    for (const [file, bytes] of kept) if (!existsSync(join(ROOT, file)) || !readFileSync(join(ROOT, file)).equals(bytes)) writeFileSync(join(ROOT, file), bytes);
    await browser.close();
  }
  console.log(`\n${bad === 0 ? 'ALL GOOD' : `${bad} FAILED`}. Pictures in Temp/browse/room-queue-says/`);
  process.exit(bad === 0 ? 0 : 1);
})();
