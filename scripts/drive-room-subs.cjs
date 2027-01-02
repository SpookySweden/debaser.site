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
const { mkdirSync, readFileSync } = require('node:fs');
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

/*
 * LUKE'S SERVER with the new bridge: its films, as its player lists their subtitles. Each page is a stand-in for Jellyfin's:
 * the room's remote (as far as these need it), a `<video>`, its bottom bar, a stand-in for its webpack bundle holding the
 * playback manager, and the real `scripts/host/jellyfin-subs.js` as the bridge serves it.
 */
const stream = (Index, Language, more = {}) => ({ Type: 'Subtitle', Index, Language, IsTextSubtitleStream: true, ...more });
const FILMS = {
  // Two episodes of one show, spoken in Japanese.
  21: { series: 'aa11', audio: 'jpn', on: -1, subs: [stream(5, 'jpn', { IsTextSubtitleStream: false }), stream(4, 'eng', { IsForced: true }), stream(3, 'eng', { IsHearingImpaired: true }), stream(2, 'eng'), stream(6, 'fre')] },
  22: { series: 'aa11', audio: 'jpn', on: -1, subs: [stream(11, 'fre'), stream(12, 'eng')] },
  // No subtitles at all.
  23: { series: null, audio: 'jpn', on: -1, subs: [] },
  // Spoken in English, the server has the forced lines on.
  25: { series: null, audio: 'eng', on: 2, subs: [stream(2, 'eng', { IsForced: true }), stream(3, 'eng')] },
  // Foreign, with English only as pictures of words.
  26: { series: null, audio: 'kor', on: -1, subs: [stream(2, 'eng', { IsTextSubtitleStream: false })] },
  // The server does not know the audio's language, and has subtitles on.
  27: { series: null, audio: 'und', on: 2, subs: [stream(2, 'eng'), stream(3, 'fre')] },
};
/** 24 is the old bridge's page for the same film: no subtitles script. */
const filmPage = (number) => {
  const film = FILMS[number] ?? FILMS[21];
  return `<!doctype html><html><head></head><body style="margin:0;background:#101820;color:#ddd;font:16px sans-serif">
<p style="padding:8px">STAND-IN SERVER FILM ${number}</p>
<video src="/debaser/tone.wav" muted preload="auto"></video>
<div class="videoOsdBottom" style="position:fixed;left:0;right:0;bottom:0;background:#333;padding:12px">THE SERVER'S OWN BAR</div>
<script>
  var playing = false;
  function post(event) { parent.postMessage({ debaser: 'debaser-jellyfin', event: event, ready: true, time: 1, duration: 60, paused: !playing, ended: false }, '*'); }
  addEventListener('message', function (e) {
    var m = e.data;
    if (!m || m.debaser !== 'debaser-jellyfin') return;
    if (m.cmd === 'play' && !playing) { playing = true; post('playing'); }
    else if (m.cmd === 'pause' && playing) { playing = false; post('pause'); }
    else post('state');
  });
  window.__start = function () { playing = true; post('playing'); };
  setInterval(function () { if (playing) post('timeupdate'); }, 250);
  post('hello');

  window.__picks = [];
  window.__on = ${film.on};
  var source = { MediaStreams: ${JSON.stringify([{ Type: 'Audio', Index: 1, Language: film.audio }, ...film.subs])} };
  var modules = {
    7: function (module, exports) {
      var o = {};
      o.setSubtitleStreamIndex=function (index) { window.__picks.push(index); window.__on = index; };
      o.getSubtitleStreamIndex = function () { return window.__on; };
      o.getAudioStreamIndex = function () { return 1; };
      o.getCurrentPlayer = function () { return { isLocalPlayer: true }; };
      o.currentMediaSource = function () { return source; };
      o.subtitleTracks = function () { return source.MediaStreams.filter(function (s) { return s.Type === 'Subtitle'; }); };
      o.currentItem = function () { return { SeriesId: ${JSON.stringify(film.series)} }; };
      exports.f = o;
    },
  };
  var loaded = {};
  function load(id) { if (!loaded[id]) { loaded[id] = { exports: {} }; modules[id](loaded[id], loaded[id].exports, load); } return loaded[id].exports; }
  load.m = modules;
  window.webpackChunk = [];
  window.webpackChunk.push = function (chunk) { chunk[2](load); };
</script>
${number === 24 ? '' : '<script src="/debaser/subs.js"></script>'}
</body></html>`;
};
const server = (number) => ({ url: `https://media.debaser.site/debaser/play/movie/${number}`, kind: 'embed', title: `DRIVE EPISODE ${number}` });

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let passed = 0;
const pass = (what) => {
  passed += 1;
  console.log(`  ok  ${what}`);
};

const SEED = `(() => {
  try {
    // [ KEYS IN THE PICTURE ] on, so the drive sees which players get our strip along the picture's foot.
    localStorage.setItem('debaser.room.keys-in-picture.v1', '1');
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
  ['embed.su, one of the fallback sources', 'embedsu', { url: 'https://embed.su/embed/movie/550', kind: 'embed', title: 'DRIVE EMBEDSU FILM' }, 'in-player'],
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

/** The script as the bridge serves it: the sites allowed to frame the server made the drive's own. */
const SUBS_SCRIPT = readFileSync(join(__dirname, 'host', 'jellyfin-subs.js'), 'utf8').replace('__ALLOWED__', JSON.stringify([BASE]));
const serverAsked = [];

const frameOf = (page, number) => page.frames().find((frame) => frame.url().endsWith(`/movie/${number}`));
/** What the stand-in film's player has: the orders it got, the track on, and whether its own bar shows. */
const filmSays = (page, number) => frameOf(page, number).evaluate(() => ({ picks: window.__picks, on: window.__on, bar: getComputedStyle(document.querySelector('.videoOsdBottom')).display !== 'none' }));
/** Waits for the film's player to satisfy `want`, then says what it has. */
async function filmUntil(page, number, what, want) {
  const until = Date.now() + 20000;
  let said = null;
  while (Date.now() < until) {
    said = frameOf(page, number) === undefined ? null : await filmSays(page, number).catch(() => null);
    if (said !== null && want(said)) return said;
    await sleep(250);
  }
  assert.fail(`${what}: ${JSON.stringify(said)}`);
}
const BAR = '[data-stream-bar] [data-watch-bar="music"]';
const subsKey = (page) => page.locator(`${BAR} [data-watch-subs]`).first();
/** Opens the SUBS list and says its rows. */
async function subsList(page) {
  await subsKey(page).click();
  await page.waitForSelector('[data-watch-subs-menu]', { timeout: 10000 });
  return page.evaluate(() => [...document.querySelectorAll('[data-watch-subs-menu] [data-subs-choice]')].map((row) => `${row.getAttribute('data-subs-choice')} ${[...row.querySelectorAll(':scope > span:not(.align-middle)')].map((span) => span.textContent.trim()).filter(Boolean).join(' ') || row.textContent.trim()}`));
}
async function pick(page, choice) {
  if ((await page.locator('[data-watch-subs-menu]').count()) === 0) await subsList(page);
  await page.locator(`[data-watch-subs-menu] [data-subs-choice="${choice}"]`).click();
  await sleep(600);
}
/** Puts `first` on and `second` waiting behind it. */
async function putBoth(page, first, second) {
  await putOn(page, first);
  await page.evaluate((wanted) => {
    const tables = JSON.parse(localStorage.getItem('debaser.watch.v1'));
    const room = tables.rooms.find((held) => held.origin === 'music' && held.endedAt === null);
    tables.queue.push({ id: crypto.randomUUID(), roomId: room.id, position: 100, inQueue: true, mediaItemId: null, link: wanted, series: null, addedBy: room.hostId, addedAt: new Date().toISOString(), playedAt: null, playIndex: null });
    localStorage.setItem('debaser.watch.v1', JSON.stringify(tables));
  }, second);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector(BAR, { timeout: 60000 });
  await sleep(2000);
}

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
  await context.route(/^https:\/\/embed\.su\//, (route) => html(route, plainPage('STAND-IN EMBED.SU PLAYER')));
  await context.route(/^https:\/\/framatube\.org\//, (route) => html(route, plainPage('STAND-IN PEERTUBE PLAYER')));
  await context.route(/^https:\/\/archive\.org\/embed\//, (route) => html(route, plainPage('STAND-IN ARCHIVE PLAYER')));
  await context.route(/^https:\/\/media\.debaser\.site\//, (route) => {
    const url = route.request().url();
    const film = /\/movie\/(2[1-7])$/.exec(url);
    if (film !== null) return html(route, filmPage(Number(film[1])));
    if (url.endsWith('/debaser/subs.js')) return route.fulfill({ status: 200, contentType: 'text/javascript', body: SUBS_SCRIPT });
    if (url.endsWith('/debaser/tone.wav')) return media(route);
    // Anything else asked of the server is noted: a pick must never go to it.
    if (!/\/movie\/(2|10378)$/.test(url)) serverAsked.push(url);
    return html(route, url.endsWith('/movie/2') ? oldRemotePage : plainPage('STAND-IN SERVER PAGE (NO REMOTE)'));
  });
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
      console.log(`  FAIL ${what}: ${error.message.split('\n').slice(0, 14).join(' | ')}`);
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

    console.log('KEYS IN THE PICTURE');
    const strip = () => page.locator('[data-room-picture-keys]').count();
    await step("no strip of ours over a player that keeps its own bar", async () => {
      for (const [what, , link, expected] of CASES) {
        await putOn(page, link);
        const want = expected === null ? 1 : 0;
        assert.equal(await strip(), want, `${what}: ${want === 1 ? 'our strip is on the picture' : 'no strip over its own bar'}`);
      }
      pass('the strip is on our players and the driven sites, and on no player that keeps its own bar');
    });
    await step("LUKE'S SERVER: the strip once its bar is away, none while it shows", async () => {
      await alone(page);
      await putOn(page, server(21));
      await filmUntil(page, 21, 'the rule', (now) => now.on === 2);
      assert.equal(await strip(), 0, 'its bar still there: no strip');
      await frameOf(page, 21).evaluate(() => window.__start());
      await filmUntil(page, 21, 'its bar hidden', (now) => now.bar === false);
      await page.waitForSelector('[data-room-picture-keys]', { state: 'attached', timeout: 10000 });
      const barKey = page.locator(`${BAR} [data-room-server-bar]`);
      await barKey.click();
      await filmUntil(page, 21, 'its bar back', (now) => now.bar);
      await page.waitForSelector('[data-room-picture-keys]', { state: 'detached', timeout: 10000 });
      await barKey.click();
      await filmUntil(page, 21, 'its bar hidden again', (now) => now.bar === false);
      await page.waitForSelector('[data-room-picture-keys]', { state: 'attached', timeout: 10000 });
      pass("LUKE'S SERVER: our strip while its bar is away, none while its bar shows");
    });

    console.log("LUKE'S SERVER'S SUBTITLES ON OUR KEY");
    // The two-bar foot with its "..." list shut: the key is not drawn, and the video still starts on English.
    await step('the English rule, the list shut', async () => {
      await halves(page);
      await page.keyboard.press('Escape');
      await putOn(page, server(21));
      assert.equal(await page.locator('[data-bar-more-panel]').count(), 0, 'the list is shut');
      const said = await filmUntil(page, 21, 'foreign audio starts on the full English text track', (now) => now.on === 2);
      assert.deepEqual(said.picks, [2], 'one order, not the SDH, forced or picture one');
      pass('foreign audio, the "..." list shut: the full English track comes on');
    });

    await step("its own bar goes once the film plays, and our key lists the tracks", async () => {
      await alone(page);
      await putOn(page, server(21));
      await filmUntil(page, 21, 'the rule', (now) => now.on === 2);
      assert.ok((await filmSays(page, 21)).bar, "before the film plays, the server's own bar is there");
      await frameOf(page, 21).evaluate(() => window.__start());
      await filmUntil(page, 21, "the server's bar hidden", (now) => now.bar === false);
      pass("the film plays: the server's own bar is hidden");
      const rows = await subsList(page);
      // Every row can really be pressed: nothing (the dock) lies over the list.
      const covered = await page.evaluate(() => [...document.querySelectorAll('[data-watch-subs-menu] [data-subs-choice]')].filter((row) => {
        const box = row.getBoundingClientRect();
        return !row.contains(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2));
      }).map((row) => row.getAttribute('data-subs-choice')));
      assert.deepEqual(covered, [], 'no row of the list is under anything');
      assert.deepEqual(rows.map((row) => row.replace(/\s+/g, ' ')), ['off OFF', '2 ENGLISH', '3 ENGLISH SDH', '4 ENGLISH FORCED', '6 FRENCH', '5 JAPANESE PICTURE']);
      await page.screenshot({ path: join(SHOTS, 'server-list.png') });
      await page.keyboard.press('Escape');
      pass('the SUBS key lists OFF and every track, the same-language ones told apart');
      await pick(page, 'off');
      await filmUntil(page, 21, 'OFF', (now) => now.on === -1);
      assert.equal(await subsKey(page).getAttribute('data-watch-subs'), 'off');
      await pick(page, '6');
      await filmUntil(page, 21, 'French', (now) => now.on === 6);
      assert.equal(await subsKey(page).getAttribute('data-watch-subs'), '6');
      pass('OFF and a language picked on our key switch the film');

      const barKey = page.locator(`${BAR} [data-room-server-bar]`);
      await barKey.click();
      await filmUntil(page, 21, "the server's bar back", (now) => now.bar);
      await sleep(1500);
      assert.ok((await filmSays(page, 21)).bar, 'and it stays while asked for');
      await barKey.click();
      await filmUntil(page, 21, "the server's bar hidden again", (now) => now.bar === false);
      pass("[ SERVER BAR ] brings the server's own bar back and hides it again");
      await page.screenshot({ path: join(SHOTS, 'server-driven.png') });
    });

    await step('two viewers', async () => {
      await alone(page);
      await putOn(page, server(21));
      await filmUntil(page, 21, 'the first viewer', (now) => now.on === 2);
      const other = await context.newPage();
      other.on('pageerror', (error) => errors.push(error.message));
      await other.goto(page.url(), { waitUntil: 'domcontentloaded' });
      await other.waitForSelector('[data-dock-window="stream"] iframe[data-watch-embed="server"]', { timeout: 60000 });
      await filmUntil(other, 21, 'the second viewer', (now) => now.on === 2);
      await page.bringToFront();
      const before = serverAsked.length;
      await pick(page, '6');
      await filmUntil(page, 21, 'the first viewer picks French', (now) => now.on === 6);
      await sleep(2500);
      const theirs = await filmSays(other, 21);
      assert.deepEqual([theirs.on, theirs.picks], [2, [2]], "the second viewer's player never heard of it");
      assert.equal(serverAsked.length, before, `nothing was asked of the server (${serverAsked.slice(before).join(' ')})`);
      await other.close();
      pass("one viewer's pick changes their own player only, and nothing goes to the server");
    });

    await step('the next episode carries the pick', async () => {
      await alone(page);
      await putBoth(page, server(21), server(22));
      await filmUntil(page, 21, 'episode one', (now) => now.on === 2);
      await pick(page, '6');
      await filmUntil(page, 21, 'French', (now) => now.on === 6);
      await page.locator(`${BAR} button[aria-label="Skip to the next video"]`).click();
      const said = await filmUntil(page, 22, 'episode two starts on French, not on the rule', (now) => now.on === 11);
      assert.deepEqual(said.picks, [11]);
      pass('French picked on one episode comes on in the next');
    });

    await step('no subtitles; forced lines; pictures of words', async () => {
      await alone(page);
      await putOn(page, server(23));
      await page.waitForSelector(`${BAR} [data-room-server-bar]`, { timeout: 20000 });
      await frameOf(page, 23).evaluate(() => window.__start());
      await filmUntil(page, 23, 'no subtitles: the bar still goes', (now) => now.bar === false);
      await page.waitForSelector(`${BAR} [data-watch-subs="none"]`, { timeout: 20000 });
      assert.equal((await page.locator(`${BAR} [data-watch-subs]`).first().textContent()).trim(), 'SUBS: NONE');
      assert.equal(await page.locator(`${BAR} [data-watch-subs] button`).count(), 0, 'nothing to press');
      pass('a film with no subtitles: the bar says so, the server bar hidden');

      await putOn(page, server(25));
      await page.waitForSelector(`${BAR} [data-watch-subs]`, { timeout: 20000 });
      await sleep(1500);
      assert.deepEqual([(await filmSays(page, 25)).on, (await filmSays(page, 25)).picks], [2, []]);
      pass("English audio: the forced lines the server put on stay");

      await putOn(page, server(27));
      await page.waitForSelector(`${BAR} [data-watch-subs]`, { timeout: 20000 });
      await sleep(1500);
      assert.deepEqual([(await filmSays(page, 27)).on, (await filmSays(page, 27)).picks], [2, []]);
      pass("audio nobody can name: what the server put on stays");

      await putOn(page, server(26));
      await page.waitForSelector(`${BAR} [data-watch-subs]`, { timeout: 20000 });
      await sleep(1500);
      assert.deepEqual([(await filmSays(page, 26)).on, (await filmSays(page, 26)).picks], [-1, []]);
      await pick(page, '2');
      await filmUntil(page, 26, 'picked by hand', (now) => now.on === 2);
      pass('English only as pictures: never started by itself, picked by hand');
    });

    await step('the old bridge changes nothing', async () => {
      await alone(page);
      await putOn(page, server(24));
      await page.waitForSelector('[data-server-remote="on"]', { timeout: 20000 });
      await frameOf(page, 24).evaluate(() => window.__start());
      await sleep(2500);
      assert.ok((await filmSays(page, 24)).bar, "the server's bar stays");
      assert.deepEqual((await filmSays(page, 24)).picks, []);
      assert.equal(await page.locator(`${BAR} [data-room-server-bar]`).count(), 0, 'no SERVER BAR key');
      assert.equal(await subsKey(page).getAttribute('data-watch-subs'), 'in-player');
      pass('the old bridge: the bar stays, ours says SUBS: IN THE PLAYER');
    });

    await step('phone width', async () => {
      await alone(page);
      await putOn(page, server(21));
      await filmUntil(page, 21, 'the rule', (now) => now.on === 2);
      await page.setViewportSize({ width: 390, height: 844 });
      await sleep(1500);
      const wide = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
      assert.ok(wide[0] <= wide[1], `no sideways scroll at 390 wide (${wide.join(' of ')})`);
      await page.screenshot({ path: join(SHOTS, 'phone.png') });
      await page.setViewportSize({ width: 1440, height: 900 });
      pass('390 wide: no sideways scroll');
    });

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
