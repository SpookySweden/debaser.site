/*
 * ONE CARD (Luke, 2026-12-16: "i like the uniformity as a rule where possible for media presentation for ease of clicking and mouse
 * movement"): FOR YOU's picks on DISCOVER and the finds in BROWSER's MEDIA tray are MEDIA's own card. Mock data only, nothing live:
 *
 *   NEXT_PUBLIC_GOOGLE_VIDEOS_LINK=on node Temp/run-mock-drive.cjs scripts/drive-one-card.cjs
 *   node scripts/drive-one-card.cjs --base http://localhost:3350 [--only lanes,presses,feedback,keys,browsed,narrow,tray,sends,drag] [--jobs 3]
 *
 * (The switch turns on FROM YOUR YOUTUBE, which draws nothing without it; its videos are a copy put in this browser, never Google's.)
 *
 *   lanes      every pick of the five lanes is the uniform card with its why-line; four first, MORE four more; one height; SONGS stays rows
 *   presses    the title and the picture do what the row's title did: the map, YouTube in a tab, BROWSER, the room, the book's page
 *   feedback   behind the dots: all four choices, NOT FOR ME takes the pick away, no channel key where there is no maker
 *   keys       Tab reaches the title and the dots, Esc shuts them and gives the focus back; keys are 44 px; no dead key; no id twice
 *   browsed    PLAY or QUEUE by the remembered place, the answer on the card, nothing private asked of anybody
 *   narrow     no sideways scroll at 1440, 1000 and 390
 *   tray       the first six, then MORE; one size; a find that can't be sent; 44 px; nothing wider than the tray; nothing private asked
 *   sends      PLAY, QUEUE, the remembered place, and the answer moving nothing
 *   drag       a find dragged to the bar, and its TO BAR key
 *
 * `--pictures <folder> --name before|after` only takes the pictures, on older code too.
 */
const assert = require('node:assert/strict');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const BASE = opt('--base', 'http://localhost:3350');
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE)) throw new Error('mock site only: --base must be a local address');
const ONLY = opt('--only', null)?.split(',') ?? null;
const JOBS = Number(opt('--jobs', '3'));
const PICTURES = opt('--pictures', null);
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

let passed = 0;
const failed = [];
async function step(what, run) {
  try {
    await run();
    passed += 1;
    console.log(`  ok   ${what}`);
  } catch (error) {
    failed.push(what);
    console.log(`  FAIL ${what}\n       ${String(error.message).split('\n').slice(0, 10).join('\n       ')}`);
  }
}

/* --- what the mock site is given ------------------------------------------------------------------------------ */

const ME = { id: '33333333-3333-4333-8333-333333333333', name: 'ONE CARD' };
const LONG = 'A very long title that goes on well past two lines of any card, with a wordthatneverbreaksbecauseithasnospacesanywhereinit, and then on again';
const HOUR = 3600000;
const youtube = (n, more = {}) => {
  const externalId = `oneCard${String(n).padStart(4, '0')}`;
  return { id: `youtube:${externalId}`, platform: 'youtube', externalId, kind: 'video', url: `https://youtu.be/${externalId}`, canonicalUrl: `https://youtu.be/${externalId}`, title: `VIDEO ${n}`, creator: `Mock Channel ${n % 5}`, publishedAt: new Date(Date.now() - n * 9 * HOUR).toISOString(), fetchedAt: '2026-10-31T12:00:00.000Z', thumbnailUrl: `https://i.ytimg.com/vi/${externalId}/hqdefault.jpg`, durationSeconds: 200 + n * 61, ...more };
};
const words = (...list) => list.map((word) => ({ word, claude: true, platform: false }));
const TITLES = ['King Tubby in the studio, 1976', LONG, 'Bristol after dark: a night with the sound systems', 'Building a spring reverb from a garden gate', 'Bass weight', 'The dub plate cutters of Forest Hill', 'How the echo chamber was made', 'Scientist meets the space invaders, side two', 'Roots radio, the lost tapes', 'A day at the pressing plant'];
const STATION = TITLES.map((title, n) => youtube(n + 100, { title, creator: ['Roots Archive', 'A Mock Channel With A Name Too Long For One Line Of Any Card', 'Night Bus Films'][n % 3], words: words('dub', 'bass', n % 2 ? 'bristol' : 'reggae') }));
const LIVES = Array.from({ length: 6 }, (_, n) => ({ id: `twitch:mocklive${n}`, platform: 'twitch', externalId: `mocklive${n}`, kind: 'video', url: `https://www.twitch.tv/mocklive${n}`, canonicalUrl: `https://www.twitch.tv/mocklive${n}`, title: ['Dub all night, requests open', 'Mixing desk repair, live', 'Bass practice and tea', 'Sunday selectors', 'Tape loops until I fall asleep', 'Soundcheck'][n], creator: `MockLive${n}`, publishedAt: new Date(Date.now() - n * HOUR).toISOString(), fetchedAt: new Date().toISOString(), thumbnailUrl: `https://static-cdn.jtvnw.net/previews-ttv/live_user_mocklive${n}-640x360.jpg`, live: true, tags: ['dub'], alsoOn: [] }));
const BOOKS = Array.from({ length: 6 }, (_, n) => ({ id: `books:OL${900 + n}W`, platform: 'books', externalId: `OL${900 + n}W`, kind: 'text', url: `https://openlibrary.org/works/OL${900 + n}W`, canonicalUrl: `https://openlibrary.org/works/OL${900 + n}W`, title: ['Bass Culture', 'Dub: Soundscapes and Shattered Songs', 'The Sound System Reader', 'Wires and Echoes', 'A History of Reverb', 'Night Music'][n], creator: 'A Mock Author', publishedAt: '1999-01-01T00:00:00.000Z', fetchedAt: '2026-10-31T12:00:00.000Z', thumbnailUrl: `https://covers.openlibrary.org/b/id/${1000 + n}-M.jpg`, tags: ['dub'], alsoOn: [] }));
const MINE = Array.from({ length: 7 }, (_, n) => youtube(n + 300, { title: ['New this week: the plate reverb', 'Studio tour, part four', 'Why old speakers sound warm', 'I rebuilt a jukebox', 'Three chords and a delay', 'The last vinyl lathe in town', 'Field recording in the rain'][n], creator: `Followed Channel ${n % 3}` }));
/** Private: what this person looked at. None of it may ever be in a request the lane or the tray makes. */
const PRIVATE = ['privateVid0', 'privateVid1', 'privateVid2', 'privateVid3', 'privateVid4', 'privateVid5'];
const BROWSED = PRIVATE.map((id, n) => ({ address: `https://www.youtube.com/watch?v=${id}`, title: `${['The film I was watching', 'Second film, half seen', 'A talk about bridges', 'Trains at night', 'Making a table', 'Old adverts'][n]} - YouTube`, at: Date.now() - n * 60000, from: null }));

/** The page BROWSER opens: eight things the room can have, then one it can't. The room's own reading of each decides, as on the site. */
const PAGE_AT = 'https://private-page.example.org/watching';
const FINDS = [
  { address: 'https://www.youtube.com/watch?v=trayVideo01', title: 'The first find', from: 'player', seconds: 635, picture: 'https://pictures.example.org/tray1.jpg' },
  { address: 'https://www.youtube.com/watch?v=trayVideo02', title: LONG, from: 'player', seconds: 61, picture: 'https://pictures.example.org/tray2.jpg' },
  { address: 'https://www.youtube.com/watch?v=trayVideo03', title: 'No picture on this one', from: 'player', seconds: null, picture: null },
  { address: 'https://www.youtube.com/watch?v=trayVideo04', title: 'The fourth find', from: 'player', seconds: 3723, picture: 'https://pictures.example.org/tray4.jpg' },
  { address: 'https://vimeo.com/76979871', title: 'A film on Vimeo', from: 'player', seconds: 90, picture: 'https://pictures.example.org/tray5.jpg' },
  { address: 'https://media.example.org/none.mp4', title: 'A file that is not there', from: 'video', seconds: 12, picture: 'https://pictures.example.org/tray6.jpg' },
  { address: 'https://media.example.org/two.mp4', title: 'The seventh find', from: 'video', seconds: 14, picture: null },
  { address: 'http://media.example.org/plain.mp4', title: 'A find that can not be sent', from: 'video', seconds: 30, picture: 'https://pictures.example.org/tray8.jpg' },
];
const seenPage = (media) => ({ ok: true, document: { address: PAGE_AT, title: 'A page with films', eye: 'SERVER EYE', html: '<!doctype html><title>x</title><h1>A page with films</h1><p>Words.</p>', reading: null, watchers: [], media, files: 0, refused: 0, status: 200, signIn: false, refresh: null, assets: null, scripts: false } });

/** Runs before the page's own code: signed in, a history to pick from, a YouTube copy, a browsing history. */
function seed({ me, theme, view, place, mine, browsed }) {
  if (window.top !== window || !/^localhost$|^127\.0\.0\.1$/.test(window.location.hostname)) return;
  if (window.sessionStorage.getItem('one-card-seeded') !== null) return;
  window.sessionStorage.setItem('one-card-seeded', '1');
  const at = new Date(Date.now() - 3600000).toISOString();
  const put = (key, value) => window.localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
  put('debaser.lost-account.never.v1', '1');
  put('debaser.tour.v2', 'skipped');
  put('debaser.moderation.blocked.v1', '[]');
  put('debaser.media.view.v1', view);
  put('debaser-modules-v2', { on: { browser: true }, colours: {} });
  put('debaser-seeing-new-pages-v1', 'standard');
  if (theme !== null) put('debaser.site.theme.v3', theme);
  if (place !== null) put('debaser.seeing.tray-place.v1', place);
  window.sessionStorage.setItem('debaser.audio.love-buzz.v1', 'skipped');
  put('debaser.auth.mock.v1', { users: [{ id: me.id, email: 'test-mock@debaser.site', displayName: me.name, createdAt: at, salt: '', secretHash: '', hidden: false }], sessionUserId: me.id, bannedIds: [] });
  put('debaser.profile.mock.v1', { version: 1, profiles: { [me.id]: { userId: me.id, displayName: me.name, bio: '', tags: [], comments: [], updatedAt: at, privacySeen: true } } });
  const row = (kind, ref, title, maker, list) => ({ kind, ref, title, maker, words: list, action: 'played', firstAt: at, lastAt: at });
  put('debaser.history.mock.v1', [row('media', 'youtube:playedbefor', 'A DUB MIX I PLAYED', 'Roots Archive', ['dub', 'bass', 'reggae']), row('book', 'books:OL1W', 'A BOOK I READ', 'A Mock Author', ['dub'])]);
  put('debaser.audio.mock.v1', { version: 1, tracks: Array.from({ length: 6 }, (_, n) => ({ id: `song-${n}`, title: `SONG ${n}`, credit: `BAND ${n}`, kind: 'upload', src: `/drive-audio/one-card-${n}.mp3`, length: '0:06', tags: [] })) });
  put('debaser.youtube-mine.v1', { user: me.id, at: Date.now(), uploads: mine, liked: [], likedAt: {}, channels: [], topics: [], playlists: [], evidence: [0, 1, 2].map((n) => ({ id: `UC${n}`, name: `Followed Channel ${n}`, subscribed: true, liked: [new Date().toISOString()], saved: [] })) });
  put(`debaser-seeing-history-v1:${me.id}`, browsed);
}

/** A plain test card in the picture's place, the same for the same address: a stand-in in the test only, never on the site. */
const testCard = (url) => {
  let sum = 0;
  for (const letter of url) sum = (sum * 31 + letter.charCodeAt(0)) % 360;
  const [w, h] = /covers\.openlibrary/.test(url) ? [180, 270] : [480, 270];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="hsl(${sum} 45% 45%)"/><rect y="70%" width="100%" height="30%" fill="hsl(${sum} 45% 28%)"/></svg>`;
};

let outside = 0;
async function open(browser, { width = 1440, height = 900, theme = null, view = 'grid', place = null, scale = 1, finds = FINDS, browsed = BROWSED } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, reducedMotion: 'reduce' });
  /** Every request, with what it carried. */
  const asked = [];
  context.on('request', (request) => asked.push({ url: request.url(), body: request.postData() ?? '', type: request.resourceType() }));
  await context.route((url) => !['localhost', '127.0.0.1'].includes(url.hostname), (route) => {
    const url = route.request().url();
    if (/supabase|api\.debaser/.test(url)) outside += 1;
    if (route.request().resourceType() !== 'image') return route.abort().catch(() => undefined);
    return route.fulfill({ status: 200, contentType: 'image/svg+xml', body: testCard(url) }).catch(() => undefined);
  });
  await context.route('**/api/tag-station/graph', async (route) => {
    const graph = await (await route.fetch()).json();
    graph.items = [...STATION, ...graph.items];
    return route.fulfill({ json: graph });
  });
  await context.route('**/api/web/live**', (route) => route.fulfill({ json: { items: LIVES } }));
  await context.route('**/api/web/search**', (route) => route.fulfill({ json: { items: BOOKS, statuses: [], nextCursor: null, link: null } }));
  await context.route('**/api/see/open', (route) => route.fulfill({ json: seenPage(finds) }));
  await context.addInitScript(seed, { me: ME, theme, view, place, mine: MINE, browsed });
  const page = await context.newPage();
  page.setDefaultTimeout(20_000);
  page.setDefaultNavigationTimeout(120_000);
  return { context, page, asked };
}

const LANES = { media: 'for-you-media', youtube: 'for-you-youtube', browsed: 'from-your-browsing', live: 'for-you-live', books: 'for-you-books' };
const laneAt = (id) => `[data-for-you-lane="${id}"]`;
async function forYou(page) {
  await page.goto(`${BASE}/discover?view=list`, { waitUntil: 'domcontentloaded' });
  for (const id of Object.values(LANES)) await page.locator(`${laneAt(id)} li`).first().waitFor({ timeout: 60_000 }).catch(() => { throw new Error(`the ${id} lane never came (FROM YOUR YOUTUBE needs NEXT_PUBLIC_GOOGLE_VIDEOS_LINK=on)`); });
  await sleep(500);
}
async function tray(page) {
  await page.goto(`${BASE}/browser`, { waitUntil: 'domcontentloaded' });
  const box = page.locator('[data-seeing-address]');
  await box.waitFor({ timeout: 60_000 });
  await box.fill(PAGE_AT);
  await box.press('Enter');
  const key = page.locator('[data-seeing-media-key]');
  await key.waitFor();
  await page.waitForFunction(() => /MEDIA \(\d+\)/.test(document.querySelector('[data-seeing-media-key]')?.textContent ?? ''));
  await key.click();
  await page.locator('[data-seeing-tray] li').first().waitFor();
  await sleep(300);
}

async function takePictures(browser) {
  mkdirSync(PICTURES, { recursive: true });
  const name = opt('--name', 'after');
  await Promise.all(
    [['default', 'default'], ['signal', 'signal']].flatMap(([theme, as]) => [
      (async () => {
        const { context, page } = await open(browser, { theme, height: 1000 });
        await forYou(page);
        // Every picture is asked for only when it is near the screen.
        for (const lane of await page.locator('[data-for-you-lane] li img').all()) await lane.scrollIntoViewIfNeeded().catch(() => undefined);
        const top = page.locator('[data-for-you]');
        await top.evaluate((node) => node.scrollIntoView({ block: 'start' }));
        await sleep(600);
        await page.screenshot({ path: join(PICTURES, `${name}-for-you-${as}.png`) });
        await page.locator(laneAt(LANES.live)).evaluate((node) => node.scrollIntoView({ block: 'end' }));
        await sleep(500);
        await page.screenshot({ path: join(PICTURES, `${name}-for-you-lower-${as}.png`) });
        const dots = page.locator(`${laneAt(LANES.media)} [data-card-dots]`);
        if ((await dots.count()) > 0) {
          await dots.first().evaluate((node) => node.scrollIntoView({ block: 'center' }));
          await dots.first().click();
          await sleep(300);
          await page.screenshot({ path: join(PICTURES, `${name}-for-you-dots-${as}.png`) });
        }
        await context.close();
      })(),
      (async () => {
        const { context, page } = await open(browser, { theme, height: 1300 });
        await tray(page);
        for (const name of ['[ UNDERSTOOD ]', '[ NOT NOW ]']) await page.getByRole('button', { name, exact: true }).click({ timeout: 4000 }).catch(() => undefined);
        await page.mouse.move(400, 700);
        await sleep(600);
        await page.screenshot({ path: join(PICTURES, `${name}-tray-${as}.png`) });
        await context.close();
      })(),
    ]),
  );
}

const PARTS = {};

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true });
  try {
    if (PICTURES !== null) return await takePictures(browser);
    const names = Object.keys(PARTS).filter((name) => ONLY === null || ONLY.includes(name));
    if (names.length === 0) throw new Error(`no such part: ${ONLY}`);
    // Each part is its own signed-in browser, so they run side by side.
    await Promise.all(Array.from({ length: Math.max(1, JOBS) }, async () => {
      for (let name = names.shift(); name !== undefined; name = names.shift()) {
        try {
          await PARTS[name](browser);
        } catch (error) {
          failed.push(name);
          console.log(`  FAIL ${name}: it stopped\n       ${String(error.stack).split('\n').slice(0, 6).join('\n       ')}`);
        }
      }
    }));
    await step('no request tried to reach the database', () => assert.equal(outside, 0));
  } finally {
    await browser.close();
  }
  console.log(failed.length > 0 ? `FAILED: ${failed.length} failed, ${passed} passed` : `ok: ${passed} passed`);
  process.exitCode = failed.length > 0 ? 1 : 0;
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
