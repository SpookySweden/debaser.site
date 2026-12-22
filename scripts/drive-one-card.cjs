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

/** What is true of every card of a list: MEDIA's own, whole, with its why-line. */
const readCards = (page, list) =>
  page.$$eval(`${list} li`, (rows) => rows.map((row) => ({
    card: row.matches('li.media-card[data-view="grid"]') && ['[data-card-thumb]', '[data-card-title]', '[data-card-words]'].every((part) => row.querySelector(part) !== null),
    dots: row.querySelector('[data-card-dots]') !== null,
    title: row.querySelector('[data-card-title]')?.textContent ?? '',
    why: row.querySelector('p[data-why]')?.textContent.trim() ?? '',
    whyTall: Math.round(row.querySelector('p[data-why]')?.getBoundingClientRect().height ?? 0),
    whyShown: (row.querySelector('p[data-why]')?.getBoundingClientRect().height ?? 0) > 10,
    height: Math.round(row.getBoundingClientRect().height),
    left: Math.round(row.getBoundingClientRect().left),
    shape: (() => { const box = row.querySelector('[data-card-thumb]')?.getBoundingClientRect(); return box ? box.width / box.height : 0; })(),
  })));
const cardIn = (page, lane, at = 0) => page.locator(`${laneAt(LANES[lane])} li`).nth(at);
const sideways = (page) => page.evaluate(() => Math.max(...[document.documentElement, ...document.querySelectorAll('[data-scroll-pane], [data-seeing-tray]')].map((box) => box.scrollWidth - box.clientWidth)));
const menuKeys = (card) => card.locator('[data-row-more] :is(a, button)').evaluateAll((keys) => keys.map((key) => key.getAttribute('aria-label')));
/** Keys too small to press, by name. The picture's own press is the whole picture. */
const small = (page, root) => page.$$eval(`${root} li.media-card :is(button, a):not([data-thumb-play])`, (keys) => keys.filter((key) => key.getClientRects().length > 0).map((key) => [key.getAttribute('aria-label') ?? key.textContent, key.getBoundingClientRect()]).filter(([, r]) => r.height < 43.5 || r.width < 43.5).map(([name, r]) => `${name} ${Math.round(r.width)}x${Math.round(r.height)}`));
/** Whatever a request carried of what is private: `names`, looked for in its address and its body. */
const leaks = (asked, names, but = () => false) => asked.filter((one) => !but(one) && names.some((name) => one.url.includes(name) || decodeURIComponent(one.body).includes(name))).map((one) => `${one.type} ${one.url}`);

const PARTS = {
  async lanes(browser) {
    // MEDIA is kept in its one-line view: these are the uniform card all the same.
    const { context, page } = await open(browser, { view: 'dense' });
    await forYou(page);
    for (const [name, id] of Object.entries(LANES)) {
      const cards = await readCards(page, laneAt(id));
      await step(`lanes: ${name}: four picks, each the uniform card, its dots and its why-line drawn`, () => {
        assert.equal(cards.length, 4);
        assert.deepEqual(cards.filter((one) => !one.card || !one.dots || one.why === '' || !one.whyShown || Math.abs(one.shape - 16 / 9) > 0.03), []);
      });
      await step(`lanes: ${name}: two across at least, and every card one height after MORE`, async () => {
        assert.ok(new Set(cards.map((one) => one.left)).size >= 2, JSON.stringify(cards.map((one) => one.left)));
        await page.locator(`${laneAt(id)} > button`).click();
        const more = await readCards(page, laneAt(id));
        assert.ok(more.length > 4 && more.length <= 8, `${more.length}`);
        assert.ok(more.every((one) => one.card));
        assert.ok(Math.max(...more.map((one) => one.height)) - Math.min(...more.map((one) => one.height)) <= 1, JSON.stringify(more.map((one) => one.height)));
        // A short reason keeps the room of a long one, so this holds whatever the reasons are.
        assert.equal(new Set(more.map((one) => one.whyTall)).size, 1, JSON.stringify(more.map((one) => one.whyTall)));
      });
    }
    await step('lanes: SONGS is still a list of rows', async () => {
      assert.ok((await page.locator('[data-for-you-lane="for-you-songs"] li').count()) >= 4);
      assert.equal(await page.locator('[data-for-you-lane="for-you-songs"] li.media-card').count(), 0);
    });
    await step('lanes: a live says LIVE, a book says BOOK and its author', async () => {
      assert.match(await cardIn(page, 'live').locator('[data-card-words]').innerText(), /● LIVE/);
      assert.match(await cardIn(page, 'books').locator('[data-card-words]').innerText(), /BOOK[^]*A Mock Author/);
    });
    await step('lanes: a channel of ordinary length, its source and the reason are read whole', async () => {
      const cut = await page.$$eval('[data-for-you-lane="for-you-media"] li, [data-for-you-lane="for-you-youtube"] li', (rows) => rows.filter((row) => /^(Roots Archive|Night Bus Films)/.test(row.querySelector('[data-card-creator]')?.textContent ?? '')).flatMap((row) => [...row.querySelectorAll('[data-card-creator], [data-card-source], p[data-why]')]).filter((part) => part.scrollWidth > part.clientWidth + 1 || part.scrollHeight > part.clientHeight + 1).map((part) => part.textContent));
      assert.deepEqual(cut, []);
      assert.ok(await page.$$eval('[data-for-you-lane="for-you-youtube"] [data-card-source]', (all) => all.length > 0 && all.every((one) => one.textContent === 'YOUTUBE' && one.scrollWidth <= one.clientWidth + 1)));
    });
    await step('lanes: no name is given to two things on the page', async () => {
      const twice = await page.evaluate(() => { const ids = [...document.querySelectorAll('[id^="web-row-"]')].map((node) => node.id); return ids.filter((id, at) => ids.indexOf(id) !== at); });
      assert.deepEqual(twice, []);
    });
    await context.close();
  },

  async presses(browser) {
    const { context, page } = await open(browser);
    const title = (card) => card.locator('[data-card-press]');
    const picture = (card) => card.locator('[data-thumb-play]');
    for (const [how, press] of [['title', title], ['picture', picture]]) {
      await forYou(page);
      await step(`presses: MEDIA: the ${how} goes to the thing on the map`, async () => {
        const card = cardIn(page, 'media');
        const words = await card.locator('[data-card-title]').innerText();
        assert.equal(await title(card).getAttribute('aria-label'), `Go to ${words}`);
        await press(card).click();
        await page.waitForURL(/item=/, { timeout: 10_000 });
        assert.match(await page.locator('section[aria-labelledby="ts-input"]').innerText(), new RegExp(words.slice(0, 12)));
      });
      await step(`presses: FROM YOUR YOUTUBE: the ${how} opens YouTube in a new tab, and nothing of this page goes along`, async () => {
        const key = press(cardIn(page, 'youtube'));
        assert.match(await key.getAttribute('href'), /^https:\/\/youtu\.be\/oneCard03\d\d$/);
        assert.equal(await key.getAttribute('target'), '_blank');
        assert.equal(await key.getAttribute('rel'), 'noopener noreferrer nofollow');
        const [tab] = await Promise.all([context.waitForEvent('page', { timeout: 10_000 }), key.click()]);
        await tab.close();
      });
      await step(`presses: LIVE NOW: the ${how} puts it on in your room`, async () => {
        const card = cardIn(page, 'live');
        assert.match(await title(card).getAttribute('aria-label'), /^Watch .* in your room$/);
        const words = await card.locator('[data-card-title]').innerText();
        await press(card).click();
        await page.waitForFunction((text) => document.body.innerText.includes(`CURRENT VIDEO: ${text}`), words, { timeout: 20_000 });
      });
      await forYou(page);
      await step(`presses: BOOKS: the ${how} goes to the book's page`, async () => {
        const key = press(cardIn(page, 'books'));
        const to = await key.getAttribute('href');
        assert.match(to, /^\/media\/book\/books:OL90\dW$/);
        await key.click();
        await page.waitForURL(`**${to}`, { timeout: 60_000 });
      });
      await forYou(page);
      await step(`presses: FROM YOUR BROWSING: the ${how} opens it in BROWSER, in this tab`, async () => {
        await press(cardIn(page, 'browsed')).click();
        await page.waitForURL(/\/browser/, { timeout: 60_000 });
        await page.waitForFunction((id) => document.querySelector('[data-seeing-address]')?.value.includes(id), PRIVATE[0], { timeout: 30_000 });
        // Behind the #, which no request carries.
        assert.ok(!page.url().split('#')[0].includes(PRIVATE[0]), page.url());
        assert.equal(context.pages().length, 1);
      });
    }
    await context.close();
  },

  async feedback(browser) {
    const { context, page } = await open(browser);
    await forYou(page);
    const list = page.locator('[data-feedback-menu]');
    const openList = async (card) => {
      if ((await card.locator('[data-row-more]').count()) === 0) await card.locator('[data-card-dots]').click();
      await card.locator('[data-row-more] [data-feedback-key] > button').click();
      await list.waitFor();
    };
    for (const name of Object.keys(LANES)) {
      const card = cardIn(page, name);
      const title = await card.locator('[data-card-title]').innerText();
      const channel = name === 'books' ? ['SHOW LESS FROM THIS MAKER'] : name === 'browsed' ? [] : ['SHOW LESS FROM THIS CHANNEL'];
      await step(`feedback: ${name}: behind the dots, everything the key had`, async () => {
        await openList(card);
        assert.deepEqual(await list.locator('[role^="menuitem"]').allInnerTexts(), ['NOT FOR ME', ...channel, 'MORE LIKE THIS', 'WHY THIS']);
        await list.getByRole('menuitem', { name: 'WHY THIS' }).click();
        assert.equal((await list.locator('[data-why]').innerText()).trim(), (await card.locator('p[data-why][data-card-note]').textContent()).trim());
      });
      await step(`feedback: ${name}: NOT FOR ME takes that pick away, and it is kept`, async () => {
        await list.getByRole('menuitemcheckbox', { name: 'NOT FOR ME' }).click();
        await page.waitForFunction(([lane, words]) => ![...document.querySelectorAll(`${lane} li [data-card-title]`)].some((node) => node.innerText === words), [laneAt(LANES[name]), title], { timeout: 10_000 });
        const kept = await page.evaluate(() => JSON.parse(localStorage.getItem('debaser.history.mock.v1')).filter((row) => row.action === 'not_for_me').map((row) => row.title));
        assert.ok(kept.some((words) => words.slice(0, 40) === title.slice(0, 40)), JSON.stringify(kept));
        assert.equal(await cardIn(page, name).count(), 1);
      });
    }
    await step('feedback: MORE LIKE THIS is kept, and is taken back by a second press, the dots shut in between', async () => {
      const card = cardIn(page, 'books', 1);
      const title = await card.locator('[data-card-title]').innerText();
      await openList(card);
      await list.getByRole('menuitemcheckbox', { name: 'MORE LIKE THIS' }).click();
      const kept = (is) => page.waitForFunction(([words, want]) => JSON.parse(localStorage.getItem('debaser.history.mock.v1')).some((row) => row.action === 'more' && row.title === words) === want, [title, is], { timeout: 10_000 });
      await kept(true);
      // The dots shut and opened again: the press still shows, and pressing it again takes it back.
      await page.keyboard.press('Escape');
      await card.locator('[data-card-dots]').click();
      assert.equal(await card.locator('[data-row-more]').count(), 0);
      await openList(card);
      const more = list.getByRole('menuitemcheckbox', { name: 'MORE LIKE THIS' });
      assert.equal(await more.getAttribute('aria-checked'), 'true');
      await more.click();
      await kept(false);
    });
    await context.close();
  },

  async keys(browser) {
    const { context, page } = await open(browser);
    await forYou(page);
    const focused = () => page.evaluate(() => document.activeElement?.getAttribute('aria-label'));
    for (const name of Object.keys(LANES)) {
      const card = cardIn(page, name, 1);
      const title = await card.locator('[data-card-title]').innerText();
      await step(`keys: ${name}: Tab goes from the title to its dots, Enter opens them on their first key, Esc shuts them`, async () => {
        const press = card.locator('[data-card-press]');
        await press.focus();
        assert.ok((await focused()).includes(title));
        await page.keyboard.press('Tab');
        assert.equal(await focused(), `More for "${title}"`);
        await page.keyboard.press('Enter');
        await card.locator('[data-row-more]').waitFor();
        assert.equal(await focused(), (await menuKeys(card))[0]);
        await page.keyboard.press('Escape');
        assert.equal(await card.locator('[data-row-more]').count(), 0);
        assert.equal(await focused(), `More for "${title}"`);
      });
      await card.locator('[data-card-dots]').click();
      await step(`keys: ${name}: every key behind the dots has a name and is reached by a press at its corners`, async () => {
        const names = await menuKeys(card);
        assert.ok(names.length >= 2 && names.every((one) => one), JSON.stringify(names));
        const covered = await card.locator('[data-row-more]').evaluate((box) => [...box.querySelectorAll('a, button')].filter((key) => { const r = key.getBoundingClientRect(); return [[r.left + 2, r.top + 2], [r.right - 2, r.bottom - 2]].some(([x, y]) => !key.contains(document.elementFromPoint(x, y))); }).map((key) => key.textContent));
        assert.deepEqual(covered, []);
      });
    }
    await step('keys: every key on the cards and behind their dots is 44 px or more', async () => assert.deepEqual(await small(page, '[data-for-you]'), []));
    await step('keys: a key that goes nowhere is never drawn', async () => {
      const dead = await page.$$eval('[data-for-you] li.media-card :is(button, a)', (keys) => keys.filter((key) => key.matches('a') ? !key.getAttribute('href') : key.disabled).map((key) => key.outerHTML.slice(0, 120)));
      assert.deepEqual(dead, []);
    });
    await context.close();
  },

  async browsed(browser) {
    const { context, page, asked } = await open(browser);
    await forYou(page);
    const card = cardIn(page, 'browsed');
    const key = card.locator('[data-card-thumb] [data-browsed-room]');
    await step('browsed: + QUEUE stands on the picture, and one press queues it and says so on the card', async () => {
      assert.equal((await key.innerText()).trim(), '+ QUEUE');
      const height = (await card.boundingBox()).height;
      await key.click();
      await card.locator('[data-browsed-said="queue"]').waitFor({ timeout: 15_000 });
      assert.match(await card.locator('[data-browsed-said]').innerText(), /QUEUE ✓/);
      assert.equal(await card.locator('[role="status"]').count(), 1);
      assert.equal((await card.boundingBox()).height, height);
    });
    await step('browsed: ... and the key behind the dots does it too, shutting them so the answer is seen', async () => {
      const second = cardIn(page, 'browsed', 1);
      await second.locator('[data-card-dots]').click();
      assert.deepEqual((await menuKeys(second)).slice(0, 2), [`Open ${await second.locator('[data-card-title]').innerText()} in BROWSER`, `Add to your queue: ${await second.locator('[data-card-title]').innerText()}`]);
      await second.locator('[data-row-more]').getByRole('button', { name: /^Add to your queue/ }).click();
      await second.locator('[data-browsed-said]').waitFor({ timeout: 15_000 });
      assert.equal(await second.locator('[data-row-more]').count(), 0);
    });
    await step('browsed: nothing of what was browsed is in any request, but its own picture', () => {
      const titles = BROWSED.map((row) => row.title.replace(' - YouTube', ''));
      assert.ok(asked.length > 20);
      assert.deepEqual(leaks(asked, [...PRIVATE, ...titles], (one) => one.type === 'image' && one.url.startsWith('https://i.ytimg.com/')), []);
    });
    await step('browsed: nor of the reader\'s own YouTube', () => assert.deepEqual(leaks(asked, MINE.map((item) => item.externalId), (one) => one.type === 'image' && one.url.startsWith('https://i.ytimg.com/')), []));
    await context.close();
    const play = await open(browser, { place: 'play' });
    await forYou(play.page);
    await step('browsed: with ▶ PLAY the last place used in BROWSER, the key is ▶ PLAY and plays it in your room', async () => {
      const first = cardIn(play.page, 'browsed');
      assert.equal((await first.locator('[data-card-thumb] [data-browsed-room="play"]').innerText()).trim(), '▶ PLAY');
      await first.locator('[data-card-thumb] [data-browsed-room]').click();
      await first.locator('[data-browsed-said="play"]').waitFor({ timeout: 15_000 });
      assert.match(await first.locator('[data-browsed-said]').innerText(), /ON IN YOUR ROOM/);
    });
    await play.context.close();
  },

  async narrow(browser) {
    await Promise.all([1440, 1000, 390].map(async (width) => {
      const { context, page } = await open(browser, { width });
      await forYou(page);
      await step(`narrow: FOR YOU at ${width}: nothing scrolls sideways${width === 1440 ? ', four across' : ''}`, async () => {
        assert.ok((await sideways(page)) <= 0, `${await sideways(page)} px`);
        const across = new Set((await readCards(page, laneAt(LANES.media))).map((one) => one.left)).size;
        assert.ok(across >= (width === 1440 ? 4 : width === 1000 ? 2 : 1), `${across} across`);
      });
      await context.close();
    }));
  },

  async tray(browser) {
    const { context, page, asked } = await open(browser);
    await tray(page);
    const box = '[data-seeing-tray]';
    const cards = await readCards(page, box);
    await step('tray: six finds first, each the uniform card, all one size, in the tray\'s order', () => {
      assert.equal(cards.length, 6);
      assert.ok(cards.every((one) => one.card && one.dots && Math.abs(one.shape - 16 / 9) < 0.03), JSON.stringify(cards));
      assert.equal(new Set(cards.map((one) => one.height)).size, 1, JSON.stringify(cards.map((one) => one.height)));
      assert.deepEqual(cards.map((one) => one.title), FINDS.slice(0, 6).map((one) => one.title));
    });
    await step('tray: the length, the site and the kind are on the card, and a find with no picture has its kind\'s mark', async () => {
      const first = page.locator(`${box} li`).first();
      assert.equal(await first.locator('[data-length-badge]').innerText(), '10:35');
      assert.match(await first.locator('[data-card-words]').innerText(), /youtube\.com[^]*YOUTUBE/);
      assert.equal(await page.locator(`${box} li[data-tray-picture="none"] [data-media-mark]`).count(), 1);
      assert.equal(await first.locator('img').getAttribute('src'), FINDS[0].picture);
    });
    await step('tray: every key is 44 px or more, PLAY and QUEUE both on every picture, and nothing is wider than the tray', async () => {
      assert.deepEqual(await small(page, box), []);
      assert.equal(await page.locator(`${box} li [data-card-thumb] [data-tray-key="play"]`).count(), 6);
      assert.equal(await page.locator(`${box} li [data-card-thumb] [data-tray-key="queue"]`).count(), 6);
      assert.equal(Math.round((await page.locator(box).boundingBox()).width), 320);
      assert.ok((await sideways(page)) <= 0);
    });
    await step('tray: MORE (2) shows the rest, FEWER the first six again', async () => {
      const more = page.locator('[data-tray-more]');
      assert.equal(await more.innerText(), 'MORE (2)');
      await more.click();
      assert.equal(await page.locator(`${box} li`).count(), 8);
      assert.equal(await more.innerText(), 'FEWER');
      await more.click();
      assert.equal(await page.locator(`${box} li`).count(), 6);
      await more.click();
    });
    await step('tray: a find that can\'t be sent is the same card, one size with the rest, its reason said and no key at all', async () => {
      const last = page.locator(`${box} li`).filter({ hasText: 'A find that can not be sent' });
      assert.match(await last.locator('[data-tray-reason]').innerText(), /ONLY HTTPS LINKS/);
      assert.equal(await last.locator('button, a').count(), 0);
      const heights = (await readCards(page, box)).map((one) => one.height);
      assert.equal(new Set(heights).size, 1, JSON.stringify(heights));
      assert.equal(await last.locator('[role="status"]').count(), 0);
    });
    await step('tray: by keyboard, PLAY, QUEUE, the title, the dots; Esc shuts them', async () => {
      const names = [];
      await page.locator(`${box} li`).first().locator('[data-tray-key="play"]').focus();
      for (let at = 0; at < 4; at += 1) {
        names.push(await page.evaluate(() => document.activeElement.getAttribute('aria-label')));
        if (at < 3) await page.keyboard.press('Tab');
      }
      assert.deepEqual(names, ['Play in room: The first find', 'Queue: The first find', 'Add "The first find" to the queue', 'More for "The first find"']);
      await page.keyboard.press('Enter');
      assert.deepEqual(await menuKeys(page.locator(`${box} li`).first()), ['Play in room: The first find', 'Queue: The first find', 'Send "The first find" to the bar: queue it or play it now']);
      assert.deepEqual(await small(page, box), []);
      await page.keyboard.press('Escape');
      assert.equal(await page.locator('[data-row-more]').count(), 0);
      assert.equal(await page.evaluate(() => document.activeElement.getAttribute('aria-label')), 'More for "The first find"');
    });
    await step('tray: nothing of what the page holds is in any request, but the pictures and the page itself being opened', () => {
      const secret = [...FINDS.map((one) => one.address), ...FINDS.map((one) => one.title), 'trayVideo'];
      assert.deepEqual(leaks(asked, [...secret, 'private-page'], (one) => (one.type === 'image' && one.url.startsWith('https://pictures.example.org/')) || one.url.endsWith('/api/see/open')), []);
    });
    await context.close();
  },

  async sends(browser) {
    const { context, page } = await open(browser);
    await tray(page);
    const row = (at) => page.locator('[data-seeing-tray] li').nth(at);
    const place = () => page.locator('[data-tray-place]').getAttribute('data-tray-place');
    const queued = () => page.evaluate(() => Object.entries(localStorage).filter(([key]) => /queue|room|watch/i.test(key)).map(([, value]) => value).join('\n'));
    /** Folds away the room's window, which PLAY opens over the page. */
    const foldRoom = async () => {
      const room = page.locator('[data-dock-window="stream"]');
      if ((await room.count()) > 0) await room.getByRole('button', { name: /^Fold / }).click();
    };
    await step('sends: a press on the picture queues to begin with, says so on the card, and moves nothing', async () => {
      assert.equal(await place(), 'queue');
      const before = await row(1).boundingBox();
      await row(0).locator('[data-tray-picture-press]').click();
      await row(0).locator('[data-tray-said="queue"]').waitFor();
      assert.match(await row(0).locator('[data-tray-said]').innerText(), /QUEUE ✓/);
      assert.equal(await row(0).locator('[role="status"]').count(), 1);
      assert.deepEqual(await row(1).boundingBox(), before);
      assert.match(await queued(), /trayVideo01/);
    });
    await step('sends: the title does the same as the picture', async () => {
      await row(1).locator('[data-card-press]').click();
      await row(1).locator('[data-tray-said="queue"]').waitFor();
      assert.equal(await place(), 'queue');
      assert.match(await queued(), /trayVideo02/);
    });
    await step('sends: ▶ PLAY plays it in your room and is the place from now on, said at the top and by every title', async () => {
      await row(3).locator('[data-tray-key="play"]').click();
      await row(3).locator('[data-tray-said="play"]').waitFor();
      assert.match(await row(3).locator('[data-tray-said]').innerText(), /ON IN YOUR ROOM/);
      assert.equal(await place(), 'play');
      assert.match(await page.locator('[data-tray-place]').innerText(), /A PICTURE PRESS: ▶ PLAY/);
      await foldRoom();
      assert.equal(await row(2).locator('[data-card-press]').getAttribute('aria-label'), 'Play "No picture on this one" in your room');
    });
    await step('sends: ... so a picture now plays', async () => {
      await row(2).locator('[data-tray-picture-press]').click();
      await row(2).locator('[data-tray-said="play"]').waitFor();
      await foldRoom();
    });
    await step('sends: + QUEUE makes that the place again, and + QUEUE behind the dots says its answer where it is seen', async () => {
      await row(4).locator('[data-card-dots]').click();
      await row(4).locator('[data-row-more]').getByRole('button', { name: /^Queue: / }).click();
      await row(4).locator('[data-tray-said="queue"]').waitFor();
      assert.equal(await row(4).locator('[data-row-more]').count(), 0);
      assert.equal(await place(), 'queue');
    });
    await step('sends: a file that will not load is refused on its own card, in words', async () => {
      await row(5).locator('[data-tray-key="play"]').click();
      await row(5).locator('[data-tray-said="play"]').waitFor({ timeout: 25_000 });
      assert.match(await row(5).locator('[data-tray-said]').innerText(), /WOULDN.T LOAD/i);
    });
    await step('sends: the place outlives a reload', async () => {
      assert.equal(await place(), 'play');
      await tray(page);
      assert.equal(await place(), 'play');
    });
    await context.close();
  },

  async drag(browser) {
    const { context, page } = await open(browser);
    await tray(page);
    const first = page.locator('[data-seeing-tray] li').first();
    const prompt = page.locator('[data-bar-prompt]');
    const dragOut = async (card, bar) => {
      const picture = card.locator('[data-card-thumb]');
      await picture.evaluate((node) => node.scrollIntoView({ block: 'center' }));
      const from = await picture.boundingBox();
      const [x, y] = [from.x + from.width / 2, from.y + from.height / 2];
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + 20, y + 30, { steps: 4 });
      assert.match(await page.locator('[data-bar-drag-ghost]').innerText(), /The first find/);
      // While a card is carried the foot is two halves, the music bar and the stream bar.
      const to = await page.locator(`[data-bar-drop="${bar}"]`).first().boundingBox();
      await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 12 });
      await page.mouse.up();
      await prompt.waitFor({ timeout: 5000 });
    };
    await step('drag: a find dragged to the music bar is told it takes sound only', async () => {
      await dragOut(first, 'music');
      assert.match(await prompt.innerText(), /THE MUSIC BAR PLAYS SOUND ONLY/);
      await page.keyboard.press('Escape');
    });
    await step('drag: dragged to the stream bar it offers QUEUE and PLAY NOW, and QUEUE queues it', async () => {
      await dragOut(first, 'stream');
      assert.deepEqual(await prompt.locator('[data-bar-prompt-key]').evaluateAll((keys) => keys.map((key) => key.dataset.barPromptKey)), ['queue', 'play-now', 'cancel']);
      await prompt.locator('[data-bar-prompt-key="queue"]').click();
      await first.locator('[data-tray-said="queue"]').waitFor();
    });
    await step('drag: TO BAR behind the dots is the keyboard\'s way to the same', async () => {
      await first.locator('[data-card-dots]').click();
      await first.locator('[data-bar-send]').click();
      await prompt.waitFor();
      assert.match(await prompt.innerText(), /The first find/);
      await page.keyboard.press('Escape');
    });
    await step('drag: an answer that comes while the dots are open is still seen', async () => {
      assert.equal(await first.locator('[data-row-more]').count(), 1);
      // The picture's foot, where the answer stands: what is drawn on top there. (It lets presses through, so for this look it takes them.)
      const top = await first.locator('[data-tray-said]').evaluate((node) => { node.style.pointerEvents = 'auto'; const r = node.getBoundingClientRect(); return node.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)); });
      assert.equal(top, true);
    });
    await context.close();
  },
};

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
