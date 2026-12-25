/*
 * One bar in a room, ours (Luke, 2026-12-25: "sometimes both bottom bars appear, like for the media player and for our site,
 * sometimes the one from the actual media source is the only way to get the subtitles, find the answer to this").
 *
 * In a real browser, on your own room's window, it puts on in turn every kind of player the room has, and reads what the bar
 * says about subtitles in each shape the bar takes: the music bar standing alone, the music bar as one of the two halves (its
 * "..." list), and the bar under the picture in fullscreen. A player whose subtitles the room can't switch says
 * `SUBS: IN THE PLAYER` (or `IN PICTURE` where the title says they are burned in); the players the room drives do not.
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-room-subs.cjs
 *
 * Every data source on mock and Supabase EMPTY (`run-mock-drive.cjs` does that): nothing reaches the live database. It signs
 * nobody up, and asks no outside site for anything: players and files are answered, or left unanswered, by the drive itself.
 */
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const BASE = args.includes('--base') ? args[args.indexOf('--base') + 1] : 'http://localhost:3321';
const SHOTS = join('Temp', 'shots', 'room-subs');
mkdirSync(SHOTS, { recursive: true });

/** A quiet tone as a WAV file (8 kHz, 8-bit mono), long enough to still be playing while the drive looks. */
function tone(seconds) {
  const rate = 8000;
  const samples = rate * seconds;
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + samples, 4);
  header.write('WAVEfmt ', 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(rate, 24);
  header.writeUInt32LE(rate, 28);
  header.writeUInt16LE(1, 32);
  header.writeUInt16LE(8, 34);
  header.write('data', 36);
  header.writeUInt32LE(samples, 40);
  const body = Buffer.alloc(samples);
  for (let i = 0; i < samples; i += 1) body[i] = 128 + Math.round(6 * Math.sin((2 * Math.PI * 220 * i) / rate));
  return Buffer.concat([header, body]);
}
const LONG = tone(180);
const SOUND = 'https://drive-media.example.org/room-subs';

/** A stand-in player page: what another site's frame shows. */
const plainPage = (words) => `<!doctype html><html><body style="margin:0;background:#101820;color:#ddd;font:16px sans-serif"><p style="padding:8px">${words}</p></body></html>`;

/** LUKE'S SERVER's page with the old bridge's remote: it says hello and where it is, and knows nothing of subtitles. */
const oldRemotePage = `<!doctype html><html><body style="margin:0;background:#101820;color:#ddd;font:16px sans-serif">
<p style="padding:8px">STAND-IN SERVER PAGE (OLD REMOTE)</p>
<script>
const say = (event) => parent.postMessage({ debaser: 'debaser-jellyfin', event, ready: true, time: 1, duration: 60, paused: true, ended: false }, '*');
say('hello');
addEventListener('message', () => say('state'));
</script></body></html>`;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let passed = 0;
const pass = (what) => {
  passed += 1;
  console.log(`  ok  ${what}`);
};

const SEED = `(() => {
  try {
    const kept = JSON.parse(localStorage.getItem('debaser.auth.mock.v1') ?? '{"users":[],"bannedIds":[]}');
    if (!kept.sessionUserId) {
      const user = { id: 'drive-user', email: 'test-drive@debaser.site', displayName: 'TEST DRIVE', createdAt: new Date().toISOString(), salt: '', secretHash: '', hidden: true };
      localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ ...kept, users: [...(kept.users ?? []).filter((held) => held.id !== user.id), user], sessionUserId: user.id }));
    }
    const items = JSON.parse(localStorage.getItem('debaser.media.items.v1') ?? '[]').filter((held) => !String(held.id).startsWith('room-subs-'));
    items.push({ id: 'room-subs-1', kind: 'video', bucket: '', path: '', src: '${SOUND}/one.wav', sha256: 'room-subs-1', bytes: 1, mime: 'video/webm', length: '3:00', title: 'ROOM SUBS ONE', credit: 'THE DRIVE', tags: [], source: 'upload', uploadedBy: null, uploadedByLabel: 'THE DRIVE', createdAt: new Date().toISOString() });
    localStorage.setItem('debaser.media.items.v1', JSON.stringify(items));
  } catch {}
})()`;

async function open(page, path) {
  await page.goto(`${BASE}${path}`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-bar-queue], [data-stream-bar]', { timeout: 120000 });
  for (const words of ['NOT NOW', '[ KEEP THESE SETTINGS ]']) {
    const key = page.getByText(words, { exact: false });
    if (await key.count()) await key.first().click().catch(() => undefined);
  }
  await page.mouse.move(400, 300);
  await sleep(800);
}
async function pressPlay(page, title) {
  await page.waitForFunction((wanted) => {
    const play = document.querySelector(`button[aria-label='Play "${wanted}" here']`);
    if (play !== null) return true;
    const shut = [...document.querySelectorAll('button[aria-expanded="false"]')];
    (shut.find((button) => button.textContent.includes(wanted)) ?? shut.find((button) => button.textContent.includes('[+] VIDEOS')))?.click();
    return false;
  }, title, { timeout: 60000, polling: 500 });
  await page.evaluate((wanted) => document.querySelector(`button[aria-label='Play "${wanted}" here']`).click(), title);
}

/** Puts `link` on now in your room, as KINO's WATCH key or the queue would, then reloads. */
async function putOn(page, link) {
  await page.evaluate((wanted) => {
    const tables = JSON.parse(localStorage.getItem('debaser.watch.v1'));
    const room = tables.rooms.find((held) => held.origin === 'music' && held.endedAt === null);
    const at = new Date().toISOString();
    const id = crypto.randomUUID();
    for (const row of tables.queue) if (row.roomId === room.id) row.inQueue = false;
    tables.queue.push({ id, roomId: room.id, position: 99, inQueue: true, mediaItemId: null, link: wanted, series: null, addedBy: room.hostId, addedAt: at, playedAt: at, playIndex: 9 });
    Object.assign(room, { currentEntryId: id, positionSeconds: 0, isPlaying: false, updatedAt: at });
    localStorage.setItem('debaser.watch.v1', JSON.stringify(tables));
  }, link);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-dock-window="stream"]', { timeout: 60000 });
  await page.waitForSelector('[data-stream-bar] [data-watch-bar="music"]', { timeout: 60000 });
  await page.mouse.move(500, 300);
  await sleep(2000);
}

/** What the bar's SUBS place says, in every drawn copy of it under `root`. */
const subsIn = (page, root) => page.evaluate((selector) => [...document.querySelectorAll(`${selector} [data-watch-subs]`)].filter((each) => each.getClientRects().length > 0).map((each) => ({ state: each.getAttribute('data-watch-subs'), text: each.textContent.replace(/\s+/g, ' ').trim() })), root);
/** Whether the bar under `root` is really drawn (it has a FULL key): a "says nothing" means something only then. */
const drawn = async (page, root) => (await page.locator(`${root} [data-room-full]`).count()) > 0;

const floatKey = (page) => page.locator('[data-stream-bar] [data-bar-float-key]').first();
/** The music bar standing alone, its keys all out. */
async function alone(page) {
  if ((await page.locator('[data-stream-bar] [data-bar-halves]').count()) > 0) {
    await floatKey(page).click();
    await page.waitForSelector('[data-stream-bar] [data-bar-halves]', { state: 'detached', timeout: 15000 });
    await sleep(800);
  }
}
/** The music bar as one of the two halves (here: floating, which draws it the same way), its "..." list open. */
async function halves(page) {
  if ((await page.locator('[data-stream-bar] [data-bar-halves]').count()) === 0) {
    await floatKey(page).click();
    await page.waitForSelector('[data-stream-bar] [data-bar-halves]', { state: 'attached', timeout: 15000 });
    await sleep(800);
  }
  await page.locator('[data-stream-bar] [data-bar-more]').first().click();
  await page.waitForSelector('[data-bar-more-panel]', { timeout: 15000 });
}

/** Reads the bar in each of its three shapes. */
async function shapes(page, name) {
  const seen = {};
  await alone(page);
  seen['the music bar'] = { drawn: await drawn(page, '[data-watch-bar="music"]'), subs: await subsIn(page, '[data-watch-bar="music"]') };
  await halves(page);
  seen["the two-bar foot's ... list"] = { drawn: await drawn(page, '[data-bar-more-panel]'), subs: await subsIn(page, '[data-bar-more-panel]') };
  await page.screenshot({ path: join(SHOTS, `${name}-halves.png`) });
  await page.keyboard.press('Escape');
  await alone(page);
  await page.locator('[data-room-full="enter"]').first().click();
  await page.waitForSelector('[data-watch-bar="shown"]', { timeout: 15000 });
  await page.mouse.move(700, 700);
  await sleep(600);
  seen['the bar under the picture (fullscreen)'] = { drawn: await drawn(page, '[data-watch-bar="shown"]'), subs: await subsIn(page, '[data-watch-bar="shown"]') };
  await page.screenshot({ path: join(SHOTS, `${name}-full.png`) });
  await page.evaluate(() => document.fullscreenElement && document.exitFullscreen());
  await sleep(800);
  return seen;
}

const CASES = [
  ['VidSrc', 'vidsrc', { url: 'https://vidsrc.sh/embed/movie/550', kind: 'embed', title: 'DRIVE VIDSRC FILM' }, 'in-player'],
  ['VidSrc, subtitles burned into the picture', 'vidsrc-burned', { url: 'https://vidsrc.sh/embed/movie/551', kind: 'embed', title: 'DRIVE FILM ENG SUB' }, 'in-picture'],
  ['PeerTube', 'peertube', { url: 'https://framatube.org/videos/embed/9c9de5e8-0a1e-484a-b099-e80766180a6d', kind: 'embed', title: 'DRIVE PEERTUBE FILM' }, 'in-player'],
  ["the Archive's own player (no file ours can play)", 'archive-only', { url: 'https://archive.org/embed/drive-no-file', kind: 'embed', title: 'DRIVE ARCHIVE ONLY' }, 'in-player'],
  ["LUKE'S SERVER, not driven", 'server', { url: 'https://media.debaser.site/debaser/play/movie/10378', kind: 'embed', title: 'DRIVE SERVER FILM' }, 'in-player'],
  ["LUKE'S SERVER, driven by the old bridge (no subtitles)", 'server-old', { url: 'https://media.debaser.site/debaser/play/movie/2', kind: 'embed', title: 'DRIVE SERVER FILM TWO' }, 'in-player'],
  ['an Archive video in our player', 'archive-ours', { url: 'https://archive.org/embed/drive-has-file', kind: 'embed', title: 'DRIVE ARCHIVE FILM' }, null],
  ['a video file', 'file', { url: `${SOUND}/two.webm`, kind: 'file', title: 'DRIVE FILE' }, null],
  ['a stream', 'stream', { url: 'https://drive-media.example.org/live/index.m3u8', kind: 'hls', title: 'DRIVE STREAM' }, null],
  ['YouTube', 'youtube', { url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', kind: 'youtube', title: 'DRIVE YOUTUBE' }, null],
  ['Vimeo', 'vimeo', { url: 'https://vimeo.com/76979871', kind: 'vimeo', title: 'DRIVE VIMEO' }, null],
  ['Twitch', 'twitch', { url: 'https://www.twitch.tv/drivechannel', kind: 'twitch', title: 'DRIVE TWITCH' }, null],
];

/** Every outside address answered (or left waiting) by the drive; only the dev server itself is really asked. */
async function standIns(context) {
  const media = (route) => {
    const range = /bytes=(\d+)-(\d*)/.exec(route.request().headers().range ?? '');
    const headers = { 'Access-Control-Allow-Origin': '*', 'Accept-Ranges': 'bytes' };
    if (range === null) return route.fulfill({ status: 200, contentType: 'audio/wav', headers, body: LONG });
    const from = Number(range[1]);
    const to = range[2] === '' ? LONG.length - 1 : Math.min(Number(range[2]), LONG.length - 1);
    return route.fulfill({ status: 206, contentType: 'audio/wav', headers: { ...headers, 'Content-Range': `bytes ${from}-${to}/${LONG.length}` }, body: LONG.subarray(from, to + 1) });
  };
  const html = (route, body) => route.fulfill({ status: 200, contentType: 'text/html', body });
  // The last route added is asked first, so the catch-all goes in first.
  await context.route((url) => !url.href.startsWith(BASE), (route) => route.abort());
  // A stream and the other sites' player scripts are never answered: they stay loading, rather than failing and being skipped.
  await context.route(/youtube\.com|youtube-nocookie\.com|vimeo\.com|twitch\.tv|\.m3u8/, () => new Promise(() => undefined));
  await context.route(/drive-media\.example\.org\/room-subs\//, media);
  await context.route(/archive\.org\/download\//, media);
  await context.route(/^https:\/\/vidsrc\.sh\//, (route) => html(route, plainPage('STAND-IN VIDSRC PLAYER')));
  await context.route(/^https:\/\/framatube\.org\//, (route) => html(route, plainPage('STAND-IN PEERTUBE PLAYER')));
  await context.route(/^https:\/\/archive\.org\/embed\//, (route) => html(route, plainPage('STAND-IN ARCHIVE PLAYER')));
  await context.route(/^https:\/\/media\.debaser\.site\//, (route) => html(route, route.request().url().includes('/movie/2') ? oldRemotePage : plainPage('STAND-IN SERVER PAGE (NO REMOTE)')));
  await context.route(/\/api\/web\/series\?/, (route) => {
    const id = new URL(route.request().url()).searchParams.get('ia');
    if (id !== 'drive-has-file') return route.fulfill({ status: 404, contentType: 'application/json', body: '{}' });
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ title: 'DRIVE ARCHIVE FILM', episodes: [{ title: 'one.wav', url: 'https://archive.org/download/drive-has-file/one.wav', kind: 'file', seconds: 180 }] }) });
  });
  await context.route(/\/api\/web\/subtitles\?/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ language: null, videos: {} }) }));
}

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio', '--disable-audio-output'] });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await context.addInitScript(SEED);
  await standIns(context);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  let failed = 0;
  const step = async (what, run) => {
    try {
      await run();
    } catch (error) {
      failed += 1;
      console.log(`  FAIL ${what}: ${error.message.split('\n')[0]}`);
      await page.screenshot({ path: join(SHOTS, `fail-${failed}.png`) }).catch(() => undefined);
      await page.evaluate(() => document.fullscreenElement && document.exitFullscreen()).catch(() => undefined);
    }
  };

  try {
    console.log("WHAT THE ROOM'S BAR SAYS ABOUT SUBTITLES");
    await open(page, '/files?kind=video');
    await pressPlay(page, 'ROOM SUBS ONE');
    await page.waitForSelector('[data-dock-window="stream"] video[data-watch-video]', { timeout: 60000 });
    await sleep(2000);

    for (const [what, name, link, expected] of CASES) {
      await step(what, async () => {
        await putOn(page, link);
        const seen = await shapes(page, name);
        for (const [shape, { drawn: there, subs }] of Object.entries(seen)) {
          assert.ok(there, `${shape}: the bar is drawn`);
          if (expected === null) {
            assert.deepEqual(subs.filter((each) => each.state === 'in-player' || each.state === 'in-picture'), [], `${shape}: no pointer`);
          } else {
            assert.equal(subs.length, 1, `${shape}: one SUBS word, got ${JSON.stringify(subs)}`);
            assert.equal(subs[0].state, expected, `${shape}: ${JSON.stringify(subs[0])}`);
            assert.match(subs[0].text, expected === 'in-player' ? /^SUBS: IN THE PLAYER$/ : /^SUBS: .*IN PICTURE$/, shape);
          }
        }
        pass(`${what}: ${expected === null ? 'no pointer' : expected === 'in-player' ? 'SUBS: IN THE PLAYER' : 'SUBS: IN PICTURE'} on all three shapes of the bar`);
      });
    }

    assert.deepEqual(errors, [], `no errors on the page (${errors.join(' | ')})`);
  } finally {
    await browser.close();
  }
  console.log(`\nPASSED ${passed}${failed ? `, FAILED ${failed}` : ''}`);
  process.exit(failed ? 1 : 0);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
