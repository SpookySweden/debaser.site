/*
 * The picture helper seen at Luke's own setup: MEDIA's feed on main (the "before" copy) and on this branch, on local dev servers, one
 * after the other. The reading is the real feeds; the saved rows are the public ones, from a stand-in database on this machine
 * (saved.json, read once by fetch-saved.mjs), so nothing here touches the live site or its database.
 *   node Temp/mediapics/see.cjs [--only after]
 *   1. how many of the first 60 cards, and of all the reading, show a symbol: before and after (red on main: no story gets a picture);
 *   2. a first visit, nothing found yet: pictures turn up inside their boxes, and no card moves or changes place;
 *   3. sounds with no cover show a wave, a podcast's logo says SHOW'S PICTURE;
 *   4. with the helper answering nothing, the page is whole and shows its symbols; the feed's answer is no slower.
 */
const { spawn, spawnSync } = require('node:child_process');
const { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } = require('node:fs');
const { createServer } = require('node:http');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');
const { chromium } = require('playwright-core');

const HERE = resolve(__dirname, '..', '..');
const BEFORE = `${HERE}-before`;
const SHOTS = join(HERE, 'Temp', 'mediapics', 'shots');
mkdirSync(SHOTS, { recursive: true });
const EDGE = ['C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', 'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'].find(existsSync);
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : null;

const SAVED = JSON.parse(readFileSync(join(__dirname, 'saved.json'), 'utf8')).map((row) => ({ ...row, dedupe_key: null }));
let rows = SAVED;
const stub = createServer((request, response) => {
  const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*', 'Access-Control-Expose-Headers': 'Content-Range' };
  if (request.method === 'OPTIONS') return response.writeHead(204, cors).end();
  const answer = request.method === 'GET' && /^\/rest\/v1\/web_items\?/.test(request.url) ? rows : [];
  response.writeHead(200, { ...cors, 'Content-Type': 'application/json', 'Content-Range': `${answer.length ? `0-${answer.length - 1}` : '*'}/${answer.length}` }).end(JSON.stringify(answer));
});

let failed = 0;
const check = (ok, what) => {
  if (!ok) failed += 1;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}`);
};

async function serve(root, port, stubPort, pictures) {
  const env = { ...process.env, NEXT_PUBLIC_AUTH_BACKEND: 'mock', NEXT_PUBLIC_SUPABASE_URL: `http://127.0.0.1:${stubPort}`, NEXT_PUBLIC_SUPABASE_ANON_KEY: 'stand-in', MEDIA_PICTURES_DIR: pictures };
  for (const name of 'AQUARIUM BEATBOX BOOKS COMIC COMMS DOCS FORUM GAMES HISTORY LEAGUEBOT LETTERS LORE MEDIA MUSIC NOTIFICATIONS PROFILE_CHARACTER PROFILE RECOMMENDATIONS SEEING WATCH WINDOWS'.split(' ')) env[`NEXT_PUBLIC_${name}_DATA_SOURCE`] = 'mock';
  env.NEXT_PUBLIC_WEB_DATA_SOURCE = 'supabase';
  const child = spawn(process.execPath, [join(root, 'node_modules/next/dist/bin/next'), 'dev', '-p', String(port)], { cwd: root, env, stdio: 'ignore', windowsHide: true });
  const stop = () => spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
  for (let tries = 0; tries < 150; tries += 1) {
    if (await fetch(`http://localhost:${port}/media`, { signal: AbortSignal.timeout(120_000) }).then((answer) => answer.ok, () => false)) return stop;
    await sleep(2000);
  }
  stop();
  throw new Error(`no answer from ${root}`);
}

const brief = async (base) => {
  const started = Date.now();
  const body = await (await fetch(`${base}/api/web/brief`, { signal: AbortSignal.timeout(120_000) })).json();
  return { rows: body.rows, ms: Date.now() - started };
};
const ARTICLES = new Set(['paper', 'news', 'longread', 'tech']);
const gaps = (list) => {
  const out = {};
  for (const { item } of list) if (ARTICLES.has(item.platform) && !item.thumbnailUrl) out[item.outlet] = (out[item.outlet] ?? 0) + 1;
  return { none: Object.values(out).reduce((a, b) => a + b, 0), of: list.length, by: JSON.stringify(out) };
};

const visitor = async (browser) => {
  const context = await browser.newContext({ viewport: { width: 2400, height: 1290 }, deviceScaleFactor: 0.8 });
  await context.addInitScript(() => {
    localStorage.setItem('debaser.site.theme.v3', 'signal');
    localStorage.setItem('debaser.lost-account.never.v1', '1');
    localStorage.setItem('debaser.tour.v2', 'skipped');
    localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ users: [{ id: 'mock-test-account', email: 'test-mock@debaser.site', displayName: 'TEST ACCOUNT (MOCK)', createdAt: '2026-11-14T00:00:00.000Z', salt: '', secretHash: '', hidden: true }], sessionUserId: 'mock-test-account', bannedIds: [] }));
  });
  const page = await context.newPage();
  page.problems = [];
  page.on('pageerror', (error) => page.problems.push(String(error)));
  return page;
};
const cards = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('li[data-view]')].filter((li) => li.querySelector('[data-card-thumb]') && li.getClientRects().length > 0).map((li) => {
      const box = li.getBoundingClientRect();
      const thumb = li.querySelector('[data-card-thumb]');
      const picture = thumb.getBoundingClientRect();
      return {
        id: li.querySelector('[id^="web-row-"]')?.id ?? '',
        reading: li.getAttribute('data-reading'),
        state: thumb.querySelector('.media-frame')?.getAttribute('data-media-state') ?? 'picture',
        src: thumb.querySelector('img')?.getAttribute('src') ?? '',
        label: thumb.querySelector('[data-picture-label]')?.textContent ?? '',
        box: [box.left, box.top + scrollY, box.width, box.height, picture.width, picture.height].map((n) => Math.round(n)).join(','),
      };
    }),
  );
const openMedia = async (page, base, more = 4) => {
  await page.goto(`${base}/media`, { waitUntil: 'domcontentloaded', timeout: 180_000 });
  await page.waitForFunction(() => document.querySelectorAll('li[data-view] [data-card-thumb]').length >= 12 && document.querySelector('li[data-reading]') !== null, null, { timeout: 120_000 });
  for (let n = 0; n < more; n += 1) {
    const key = page.getByRole('button', { name: '[ LOAD MORE ]' });
    if ((await key.count()) === 0) break;
    const had = (await cards(page)).length;
    await key.click();
    await page.waitForFunction((count) => document.querySelectorAll('li[data-view] [data-card-thumb]').length > count, had, { timeout: 15_000 }).catch(() => undefined);
  }
};
/** Every picture is asked for only when its card comes near the screen, so the page is walked down once, then back. */
const walk = async (page) => {
  const tall = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < tall; y += 900) {
    await page.evaluate((to) => window.scrollTo(0, to), y);
    await page.waitForTimeout(350);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForFunction(() => document.querySelectorAll('li[data-view] .media-frame[data-media-state="loading"]').length < 3, null, { timeout: 20_000 }).catch(() => undefined);
};
const symbols = (list) => ({ symbols: list.filter((card) => card.state === 'missing' || card.state === 'failed').length, of: list.length, reading: list.filter((card) => card.reading && card.state === 'missing').length, ofReading: list.filter((card) => card.reading).length });

(async () => {
  await new Promise((done) => stub.listen(0, '127.0.0.1', done));
  const stubPort = stub.address().port;
  const pictures = mkdtempSync(join(tmpdir(), 'pictures-see-'));
  const browser = await chromium.launch({ executablePath: EDGE, headless: true });
  let stop = null;
  try {
    let was = null;
    if (only !== 'after') {
      console.log('main, f3dbc642:');
      stop = await serve(BEFORE, 3471, stubPort, pictures);
      const read = await brief('http://localhost:3471');
      console.log(`  -- reading rows with no picture: ${JSON.stringify(gaps(read.rows))}; first answer ${read.ms} ms, the next ${(await brief('http://localhost:3471')).ms} ms`);
      const page = await visitor(browser);
      await openMedia(page, 'http://localhost:3471');
      await walk(page);
      const seen = await cards(page);
      was = symbols(seen);
      console.log(`  -- cards: ${JSON.stringify(was)}`);
      console.log(`  -- (red on main) stories showing a picture found for them: ${seen.filter((card) => card.src.startsWith('/api/web/picture/')).length}; labels: ${seen.filter((card) => card.label).length}`);
      await page.screenshot({ path: join(SHOTS, 'before-luke.png') });
      await page.context().close();
      stop();
      stop = null;
    }

    console.log('this branch:');
    const base = 'http://localhost:3472';
    stop = await serve(HERE, 3472, stubPort, pictures);
    let page = await visitor(browser);
    await openMedia(page, base, 0);
    const first = await cards(page);
    const late = await page
      .waitForFunction(() => [...document.querySelectorAll('li[data-view] [data-card-thumb] img')].some((img) => img.getAttribute('src').startsWith('/api/web/picture/') && img.naturalWidth > 0), null, { timeout: 45_000 })
      .then(() => true, () => false);
    check(late, 'a first visit: a story with no picture gets one while the page is open');
    await page.waitForTimeout(30_000);
    const after = await cards(page);
    check(first.length > 0 && first.every((card, i) => after[i]?.id === card.id), 'no card changed place while the pictures came');
    check(first.every((card, i) => after[i]?.box === card.box), `no card moved or changed size (${first.filter((card, i) => after[i]?.box !== card.box).length} of ${first.length} did)`);
    console.log(`  -- first screen: ${JSON.stringify(symbols(first))} at first, ${JSON.stringify(symbols(after))} half a minute on`);
    await page.context().close();

    // The helper's line runs out: the gaps stop falling.
    let last = -1;
    let still = 0;
    for (let n = 0; n < 40 && still < 4; n += 1) {
      const { none } = gaps((await brief(base)).rows);
      still = none === last ? still + 1 : 0;
      last = none;
      await sleep(15_000);
    }
    const read = await brief(base);
    console.log(`  -- reading rows with no picture: ${JSON.stringify(gaps(read.rows))}; that answer ${read.ms} ms`);
    page = await visitor(browser);
    await openMedia(page, base);
    await walk(page);
    const seen = await cards(page);
    const is = symbols(seen);
    console.log(`  -- cards: ${JSON.stringify(is)}`);
    console.log(`  -- still a symbol: ${seen.filter((card) => card.state === 'missing' || card.state === 'failed').map((card) => `${card.id.slice(8, 40)}${card.state === 'failed' ? ' (failed)' : ''}`).join('  ')}`);
    if (was !== null) check(is.symbols < was.symbols, `fewer symbols on the first five screens: ${was.symbols} of ${was.of} before, ${is.symbols} of ${is.of} now`);
    check(page.problems.length === 0, `no errors in the page ${page.problems.slice(0, 2).join(' | ')}`);
    check((await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, 'no sideways scroll');
    await page.screenshot({ path: join(SHOTS, 'after-luke.png') });
    await page.context().close();

    console.log('the MEDIA window over FORUM:');
    page = await visitor(browser);
    await page.goto(`${base}/forum?mediawin=1`, { waitUntil: 'domcontentloaded', timeout: 180_000 });
    const inWindow = await page.waitForFunction(() => document.querySelector('[data-media-card] img[src^="/api/web/picture/"]') !== null, null, { timeout: 60_000 }).then(() => true, () => false);
    check(inWindow, 'its cards show the found pictures too');
    await page.context().close();

    console.log('sounds and podcasts alone:');
    rows = SAVED.filter((row) => (row.platform === 'openverse' && row.kind === 'audio') || row.platform === 'podcast');
    const bare = rows.filter((row) => row.platform === 'openverse' && row.thumbnail_url === null).length;
    page = await visitor(browser);
    await page.route('**/api/web/brief', (route) => route.fulfill({ json: { rows: [] } }));
    await page.goto(`${base}/media`, { waitUntil: 'domcontentloaded', timeout: 180_000 });
    await page.waitForFunction(() => document.querySelectorAll('li[data-view] [data-card-thumb]').length >= 12, null, { timeout: 60_000 });
    for (let n = 0; n < 4; n += 1) {
      const key = page.getByRole('button', { name: '[ LOAD MORE ]' });
      if ((await key.count()) === 0) break;
      await key.click();
      await page.waitForTimeout(1500);
    }
    await page.waitForTimeout(45_000);
    await walk(page);
    const heard = await cards(page);
    const waves = heard.filter((card) => card.src.startsWith('/api/web/picture/') && card.state === 'picture').length;
    check(waves >= bare - 1, `sounds with no cover show their wave: ${waves} (${bare} saved ones had none)`);
    const labelled = heard.filter((card) => card.label === "SHOW'S PICTURE").length;
    check(labelled > 0 && heard.filter((card) => card.src.includes('hpr_feed_small')).every((card) => card.label !== ''), `every podcast card says SHOW'S PICTURE (${labelled})`);
    const wave = page.locator('li[data-view]:has(img[src^="/api/web/picture/"])').first();
    if ((await wave.count()) > 0) {
      await wave.scrollIntoViewIfNeeded();
      await page.waitForTimeout(800);
      await page.screenshot({ path: join(SHOTS, 'sounds-luke.png') });
    }
    await page.context().close();
    rows = SAVED;

    console.log('the helper answering nothing:');
    page = await visitor(browser);
    await page.route('**/api/web/picture', (route) => route.abort());
    await page.route('**/api/web/brief', async (route) => {
      const response = await route.fetch();
      const body = await response.json();
      for (const { item } of body.rows) if (String(item.thumbnailUrl ?? '').startsWith('/api/')) delete item.thumbnailUrl;
      await route.fulfill({ json: body });
    });
    await openMedia(page, base, 0);
    await page.waitForTimeout(4000);
    const bareCards = await cards(page);
    check(bareCards.length >= 12 && bareCards.some((card) => card.reading && card.state === 'missing') && page.problems.length === 0, 'the page is whole and its symbols are as they were');
    await page.context().close();
    for (const name of ['before-luke.png', 'after-luke.png', 'sounds-luke.png']) if (existsSync(join(SHOTS, name))) copyFileSync(join(SHOTS, name), join('I:\\DEBASER\\sessions\\shots', `media-pictures-${name}`));
  } finally {
    await browser.close().catch(() => undefined);
    if (stop) stop();
    stub.closeAllConnections();
    stub.close();
    rmSync(pictures, { recursive: true, force: true });
  }
  console.log(failed === 0 ? 'ok: all of it' : `FAIL: ${failed}`);
  process.exit(failed === 0 ? 0 : 1);
})().catch((error) => {
  console.log(`FAIL ${error.stack ?? error}`);
  process.exit(1);
});
