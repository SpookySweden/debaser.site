/*
 * `scripts/host/jellyfin-subs.js` against a REAL Jellyfin of SERVER's version (12.4, the official Docker image), with a
 * made-up film that has two subtitle tracks: that Jellyfin's own player is found in its built page, that it lists the
 * tracks and the audio, that a pick switches the words on screen, that its bottom bar goes and comes back, and that one
 * viewer's pick never reaches another signed in as the same account. Run it again after a Jellyfin update:
 *
 *   node scripts/fleet.cjs <WHO> -- "node scripts/drive-jellyfin-subs.cjs"     (GitHub's Linux computers: Docker and Chrome)
 *
 * It never touches SERVER's Jellyfin: the account, the film and the server are made for the run and thrown away.
 */
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { mkdirSync, mkdtempSync, readFileSync, writeFileSync, chmodSync } = require('node:fs');
const http = require('node:http');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const IMAGE = 'jellyfin/jellyfin:12.4';
const JF = 'http://localhost:8096';
const PARENT_PORT = 3401;
const PARENT = `http://127.0.0.1:${PARENT_PORT}`;
const NS = 'debaser-jellyfin-subs';
const SHOTS = join('Temp', 'shots', 'jellyfin-subs');
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const docker = (...args) => execFileSync('docker', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
let passed = 0;
const pass = (what) => {
  passed += 1;
  console.log(`  ok  ${what}`);
};

const AUTH = 'MediaBrowser Client="Drive", Device="Drive", DeviceId="drive-setup", Version="1"';
let token = '';
async function api(path, body, method = body === undefined ? 'GET' : 'POST') {
  const headers = { Authorization: token ? `${AUTH}, Token="${token}"` : AUTH, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) };
  const response = await fetch(`${JF}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  if (!response.ok) throw new Error(`${method} ${path}: ${response.status} ${(await response.text()).slice(0, 200)}`);
  const text = await response.text();
  return text.length === 0 ? null : JSON.parse(text);
}
async function until(what, run, seconds = 90) {
  const end = Date.now() + seconds * 1000;
  let last = null;
  while (Date.now() < end) {
    try {
      const got = await run();
      if (got) return got;
    } catch (error) {
      last = error;
    }
    await sleep(500);
  }
  throw new Error(`timed out: ${what}${last ? ` (${last.message})` : ''}`);
}

/** A film of 90 seconds: a test picture, a tone said to be Japanese, English and French text subtitles. */
function makeFilm(media) {
  const folder = join(media, 'movies', 'Drive Film (2001)');
  mkdirSync(folder, { recursive: true });
  const srt = (words) => Array.from({ length: 45 }, (_, i) => `${i + 1}\n00:${String(Math.floor((i * 2) / 60)).padStart(2, '0')}:${String((i * 2) % 60).padStart(2, '0')},000 --> 00:${String(Math.floor((i * 2 + 2) / 60)).padStart(2, '0')}:${String((i * 2 + 2) % 60).padStart(2, '0')},000\n${words}\n`).join('\n');
  writeFileSync(join(media, 'en.srt'), srt('THE ENGLISH WORDS'));
  writeFileSync(join(media, 'fr.srt'), srt('LES MOTS FRANCAIS'));
  for (const path of [media, join(media, 'movies'), folder]) chmodSync(path, 0o777);
  docker('exec', 'jf', '/usr/lib/jellyfin-ffmpeg/ffmpeg', '-loglevel', 'error', '-f', 'lavfi', '-i', 'testsrc=size=640x360:rate=25', '-f', 'lavfi', '-i', 'sine=frequency=330', '-i', '/media/en.srt', '-i', '/media/fr.srt', '-t', '90', '-map', '0:v', '-map', '1:a', '-map', '2', '-map', '3', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-c:s', 'mov_text', '-metadata:s:a:0', 'language=jpn', '-metadata:s:s:0', 'language=eng', '-metadata:s:s:1', 'language=fre', '-disposition:s:0', '0', '-disposition:s:1', '0', '/media/movies/Drive Film (2001)/Drive Film (2001).mp4');
}

/** The wizard, an account, the library; the film's id and the server's. */
async function setUp() {
  await api('/Startup/Configuration', { UICulture: 'en-US', MetadataCountryCode: 'US', PreferredMetadataLanguage: 'en' });
  await until('the first user', () => api('/Startup/User'), 30);
  await api('/Startup/User', { Name: 'drive', Password: 'drive-only' });
  await api('/Startup/RemoteAccess', { EnableRemoteAccess: true, EnableAutomaticPortMapping: false });
  await api('/Startup/Complete', {});
  const signedIn = await api('/Users/AuthenticateByName', { Username: 'drive', Pw: 'drive-only' });
  token = signedIn.AccessToken;
  await api('/Library/VirtualFolders?name=Movies&collectionType=movies&refreshLibrary=true', { LibraryOptions: { PathInfos: [{ Path: '/media/movies' }] } });
  // The first scan sometimes ends before the library it was asked for is there (2026-12-25, twice on the fleet), so it is asked again
  // every 20 seconds; what the library held is said if the film never comes.
  let held = 'nothing';
  let asked = Date.now();
  const film = await until('the film in the library', async () => {
    const found = await api(`/Items?Recursive=true&IncludeItemTypes=Movie&userId=${signedIn.User.Id}&Fields=MediaStreams`);
    const one = found.Items[0];
    held = one ? `${one.Name}: ${(one.MediaStreams ?? []).map((stream) => stream.Type).join(', ')}` : 'nothing';
    if (one && (one.MediaStreams ?? []).filter((stream) => stream.Type === 'Subtitle').length === 2) return one;
    if (Date.now() - asked > 20_000) {
      asked = Date.now();
      await api('/Library/Refresh', {});
    }
    return null;
  }, 180).catch((error) => {
    throw new Error(`${error.message}; the library held: ${held}`);
  });
  const server = await api('/System/Info/Public');
  return { itemId: film.Id, serverId: server.Id, userId: signedIn.User.Id, version: server.Version };
}

/** The page that frames Jellyfin, as a room does: it keeps what the frame says and passes orders in. */
const parentPage = (src) => `<!doctype html><html><body style="margin:0"><iframe id="f" src="${src}" allow="autoplay" style="width:1000px;height:600px;border:0"></iframe>
<script>window.__got = []; addEventListener('message', (e) => { if (e.data && e.data.debaser === '${NS}') window.__got.push(e.data); });
window.order = (o) => document.getElementById('f').contentWindow.postMessage(Object.assign({ debaser: '${NS}' }, o), '${JF}');</script></body></html>`;

/** One viewer: its own browser, its own device id, the same account. */
async function viewer(browser, ids, who) {
  const signIn = await fetch(`${JF}/Users/AuthenticateByName`, {
    method: 'POST',
    headers: { Authorization: `MediaBrowser Client="Jellyfin Web", Device="Chrome", DeviceId="drive-${who}", Version="${ids.version}"`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ Username: 'drive', Pw: 'drive-only' }),
  }).then((response) => response.json());
  const context = await browser.newContext({ viewport: { width: 1100, height: 700 }, serviceWorkers: 'block' });
  await context.addInitScript(
    ({ origin, record, device }) => {
      if (location.origin !== origin) return;
      localStorage.setItem('_deviceId2', device);
      localStorage.setItem('jellyfin_credentials', record);
      localStorage.setItem('enableAutoLogin', 'true');
    },
    {
      origin: JF,
      device: `drive-${who}`,
      record: JSON.stringify({ Servers: [{ Id: ids.serverId, Name: 'drive', ManualAddress: JF, LocalAddress: JF, LastConnectionMode: 2, DateLastAccessed: Date.now(), UserId: ids.userId, AccessToken: signIn.AccessToken }] }),
    },
  );
  // As the bridge does it: the script added to Jellyfin's own page, allowed to be spoken to by the framing page only.
  const script = readFileSync(join(__dirname, 'host', 'jellyfin-subs.js'), 'utf8').replace('__ALLOWED__', () => JSON.stringify([PARENT]));
  await context.route(`${JF}/debaser/subs.js`, (route) => route.fulfill({ status: 200, contentType: 'text/javascript', body: script }));
  await context.route(/:8096\/web\/(index\.html)?(\?.*)?$/, async (route) => {
    const answer = await route.fetch();
    const body = (await answer.text()).replace('</head>', '<script src="/debaser/subs.js" defer></script></head>');
    await route.fulfill({ response: answer, body });
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && console.log(`    [${who} console] ${message.text().slice(0, 200)}`));
  await page.goto(`${PARENT}/?src=${encodeURIComponent(`${JF}/web/#/details?id=${ids.itemId}&serverId=${ids.serverId}`)}`);
  const frame = await until(`${who}: Jellyfin's page`, () => page.frames().find((each) => each.url().startsWith(JF)) ?? null);
  await frame.locator('.mainDetailButtons .btnPlay, .detailPagePrimaryContainer .btnPlay, button.btnPlay, button[data-action="resume"], button[data-action="play"]').locator('visible=true').first().click({ timeout: 60000 });
  await until(`${who}: the film playing`, () => frame.evaluate(() => (document.querySelector('video')?.currentTime ?? 0) > 1), 60);
  const said = () => page.evaluate(() => window.__got[window.__got.length - 1] ?? null);
  const order = (o) => page.evaluate((wanted) => window.order(wanted), o);
  return { context, page, frame, said, order, errors };
}

/** The subtitle words on screen: Jellyfin draws them itself, or the video does. */
const words = (frame) => frame.evaluate(() => {
  const drawn = [...document.querySelectorAll('.videoSubtitlesInner, .videoSecondarySubtitlesInner')].filter((el) => el.getClientRects().length > 0).map((el) => el.textContent).join(' ');
  const video = document.querySelector('video');
  const native = video ? [...video.textTracks].filter((t) => t.mode === 'showing').flatMap((t) => [...(t.activeCues ?? [])].map((c) => c.text)).join(' ') : '';
  return `${drawn} ${native}`.trim();
});
const barShows = (frame) => frame.evaluate(() => {
  const bar = document.querySelector('.videoOsdBottom');
  return bar === null ? null : getComputedStyle(bar).display !== 'none';
});

(async () => {
  mkdirSync(SHOTS, { recursive: true });
  const media = mkdtempSync(join(tmpdir(), 'jf-media-'));
  docker('rm', '-f', 'jf');
  docker('run', '-d', '--name', 'jf', '-p', '8096:8096', '-v', `${media}:/media`, IMAGE);
  const parent = http.createServer((req, res) => {
    const src = new URL(req.url, PARENT).searchParams.get('src') ?? 'about:blank';
    res.writeHead(200, { 'content-type': 'text/html' });
    res.end(parentPage(src));
  });
  await new Promise((done) => parent.listen(PARENT_PORT, '127.0.0.1', done));
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio', '--disable-features=LocalNetworkAccessChecks'] });
  try {
    await until('Jellyfin answering', () => api('/System/Info/Public'), 120);
    makeFilm(media);
    const ids = await setUp();
    console.log(`REAL JELLYFIN ${ids.version}`);
    const one = await viewer(browser, ids, 'one');

    await one.order({ cmd: 'state' });
    const list = await until('the tracks said', async () => {
      const now = await one.said();
      return now && now.tracks.length > 0 ? now : null;
    }, 30);
    // French comes as `fra` from Jellyfin; the site reads either.
    assert.deepEqual(list.tracks.map((track) => [track.language === 'fre' ? 'fra' : track.language, track.text]).sort(), [['eng', true], ['fra', true]]);
    assert.equal(list.audio, 'jpn');
    pass(`its player is found: two text tracks, audio ${list.audio}, showing ${list.current}`);
    const english = list.tracks.find((track) => track.language === 'eng').index;
    const french = list.tracks.find((track) => track.language !== 'eng').index;

    await one.order({ cmd: 'subtitle', index: english });
    await until('English words on screen', async () => (await words(one.frame)).includes('THE ENGLISH WORDS'), 30);
    await until('English said', async () => (await one.said()).current === english, 10);
    pass('English picked: its words are on screen');
    await one.order({ cmd: 'subtitle', index: french });
    await until('French words', async () => (await words(one.frame)).includes('LES MOTS FRANCAIS'), 30);
    pass('French picked: its words are on screen');
    await one.page.screenshot({ path: join(SHOTS, 'french.png') });

    await one.frame.locator('video').hover({ force: true }).catch(() => undefined);
    assert.equal(await barShows(one.frame), true, "Jellyfin's bar is there to start with");
    await one.order({ cmd: 'bar', hidden: true });
    await until('the bar hidden', async () => (await barShows(one.frame)) === false, 10);
    await one.page.mouse.move(300, 300);
    await one.page.mouse.move(500, 500);
    await sleep(1000);
    assert.equal(await barShows(one.frame), false, 'and stays hidden while the pointer moves');
    await one.page.screenshot({ path: join(SHOTS, 'bar-hidden.png') });
    await one.order({ cmd: 'bar', hidden: false });
    await until('the bar back', async () => (await barShows(one.frame)) === true, 10);
    pass("Jellyfin's bottom bar is hidden on the order, stays hidden, and comes back");

    const two = await viewer(browser, ids, 'two');
    await two.order({ cmd: 'state' });
    await until('the second viewer asked', async () => {
      const now = await two.said();
      return now && now.tracks.length > 0 ? now : null;
    }, 30);
    // The second viewer takes French; then the first switches off, on again in English, and theirs must not move.
    await two.order({ cmd: 'subtitle', index: french });
    await until('the second viewer on French', async () => (await words(two.frame)).includes('LES MOTS FRANCAIS'), 30);
    await one.order({ cmd: 'subtitle', index: -1 });
    await until('the first viewer off', async () => (await words(one.frame)) === '', 30);
    await one.order({ cmd: 'subtitle', index: english });
    await until('the first viewer English', async () => (await words(one.frame)).includes('THE ENGLISH WORDS'), 30);
    await sleep(3000);
    await two.order({ cmd: 'state' });
    await sleep(1000);
    assert.equal((await two.said()).current, french, "the second viewer's pick is where it was");
    const theirWords = await words(two.frame);
    assert.ok(theirWords.includes('LES MOTS FRANCAIS') && !theirWords.includes('THE ENGLISH WORDS'), `and their screen still says it in French (${theirWords})`);
    pass("two viewers on one account: one viewer's pick never reaches the other");

    assert.deepEqual([...one.errors, ...two.errors].filter((message) => /debaser/i.test(message)), [], 'no error from our script');
  } finally {
    await browser.close();
    parent.close();
    try {
      docker('rm', '-f', 'jf');
    } catch {}
  }
  console.log(`\nPASSED ${passed}`);
})().catch((error) => {
  console.error(error);
  try {
    console.log(docker('logs', '--tail', '40', 'jf'));
  } catch {}
  process.exit(1);
});
