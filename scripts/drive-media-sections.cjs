/*
 * MEDIA's ranked feed as NAMED SECTIONS with a switch of the feed's assumption (SPEC-media-redesign.md, phase 4: DISCOVERY; l2-discovery-1),
 * in a real browser on a local mock server (run through Temp/run-mock-drive.cjs):
 *   node Temp/run-mock-drive.cjs scripts/drive-media-sections.cjs [--theme dark] [--shots <dir>]
 *   S1. the keys are there: ALL and the sections that hold rows, each with a count that matches what is drawn, and the assumption keys
 *   S2. a section key shows only its rows (every row's lane belongs to the section), ALL shows everything again; the pressed key says so
 *   S3. the assumption: SOMETHING NEW shows more new rows than BALANCED does; it survives a reload; BALANCED puts it back
 *   S4. at 390 wide the page does not scroll sideways and the keys are all reachable (pictures at 1280 and 390)
 */
const { chromium } = require('playwright-core');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const BASE = opt('--base', 'http://localhost:3362');
const THEME = opt('--theme', null);
const SHOTS = opt('--shots', null);
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

let passed = 0;
let failed = 0;
const check = (ok, what, detail = '') => {
  if (ok) passed += 1;
  else failed += 1;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}${detail === '' ? '' : ` :: ${detail}`}`);
};
const shot = async (page, name) => {
  if (SHOTS) await page.screenshot({ path: join(SHOTS, `${THEME ?? 'fresh'}-${name}`) });
};

const PERSON = 'mock-test-account';
const PLAYED = 'internet_archive:principlesofscientificmanagement_2610_librivox';
const TURNED_DOWN = 'peertube:75458950-1377-42fb-be1c-34a2c5b9f98c';
function seedSignedIn({ person, played, turnedDown, now }) {
  (window.localStorage.setItem('debaser.lost-account.never.v1', '1'), window.localStorage.setItem('debaser.tour.v2', 'skipped'));
  window.localStorage.setItem(
    'debaser.auth.mock.v1',
    JSON.stringify({ users: [{ id: person, email: 'test-mock@debaser.site', displayName: 'TEST ACCOUNT (MOCK)', createdAt: '2026-11-14T00:00:00.000Z', salt: '', secretHash: '', hidden: true }], sessionUserId: person, bannedIds: [] }),
  );
  const at = (days) => new Date(now - days * 86_400_000).toISOString();
  window.localStorage.setItem(
    'debaser.history.mock.v1',
    JSON.stringify([
      { kind: 'media', ref: played, title: 'The Principles of Scientific Management', maker: 'Mock Creator', words: ['management', 'audiobook'], action: 'played', firstAt: at(1), lastAt: at(1) },
      { kind: 'media', ref: turnedDown, title: 'A turned down video', maker: 'Mock PeerTube Maker', words: [], action: 'not_for_me', firstAt: at(1), lastAt: at(1) },
      { kind: 'media', ref: 'youtube:drive-quantum', title: 'Why quantum mechanics is strange', maker: 'Mock Channel', words: [], action: 'finished', firstAt: at(3), lastAt: at(2) },
    ]),
  );
}

const ROWS = 'ul[aria-label="Items picked for you"] > li';
const lanes = (page) => page.$$eval(ROWS, (items) => items.map((li) => li.getAttribute('data-feed-lane')));
const keyCounts = (page) =>
  page.$$eval('[data-feed-section]', (keys) => keys.map((key) => ({ id: key.getAttribute('data-feed-section'), pressed: key.getAttribute('aria-pressed') === 'true', count: Number(/\s(\d+)\s*\]/.exec(key.textContent ?? '')?.[1] ?? '-1') })));
const OF_LANE = { you: 'picked', new: 'new', youtube: 'youtube', people: 'community', reading: 'reading', live: 'live', browsed: 'continue', kept: 'continue' };

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true });
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await context.route(/supabase\.(co|in)\//, (route) => route.abort());
  // Signed in as the mock's hidden test person with a seeded history, and the catalogue counted as ready so NEW TO YOU rows draw.
  await context.addInitScript(seedSignedIn, { person: PERSON, played: PLAYED, turnedDown: TURNED_DOWN, now: Date.now() });
  await context.route(/\/api\/tag-station\/graph/, async (route) => {
    const response = await route.fetch();
    const graph = await response.json();
    await route.fulfill({ response, json: { ...graph, tagged: Math.max(graph.tagged ?? 0, 10_000) } });
  });
  await context.addInitScript((theme) => {
    window.localStorage.setItem('debaser.tour.v2', 'skipped');
    if (theme !== null) window.localStorage.setItem('debaser.site.theme.v3', theme);
  }, THEME);
  const page = await context.newPage();
  const problems = [];
  page.on('pageerror', (error) => problems.push(String(error).split('\n')[0]));

  await page.goto(`${BASE}/media`, { waitUntil: 'domcontentloaded', timeout: 180_000 });
  await page.waitForSelector('[data-feed-sections]', { timeout: 180_000 });
  await sleep(2500);
  // The first-visit PRIVACY window stands over the page in a fresh browser: kept as it stands, so the page can be seen.
  await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => /KEEP THESE SETTINGS/.test(b.textContent ?? ''))?.click());
  await sleep(800);

  console.log('S1. the keys');
  let counts = await keyCounts(page);
  const ids = counts.map((one) => one.id);
  check(ids[0] === 'all' && ids.length >= 2, 'ALL and at least one section hold a key', JSON.stringify(ids));
  const drawn = await lanes(page);
  const all = counts.find((one) => one.id === 'all');
  check(all !== undefined && all.pressed && all.count === drawn.length, 'ALL is pressed and its number is how many rows are drawn', JSON.stringify({ all, drawn: drawn.length }));
  const perSection = {};
  for (const lane of drawn) perSection[OF_LANE[lane] ?? lane] = (perSection[OF_LANE[lane] ?? lane] ?? 0) + 1;
  // A row draws its lane's mark (data-feed-lane) only in some cards, so a key may count more than the marked rows, never fewer; and the keys add up to ALL.
  check(
    counts.filter((one) => one.id !== 'all').every((one) => one.count >= (perSection[one.id] ?? 0)) && counts.filter((one) => one.id !== 'all').reduce((sum, one) => sum + one.count, 0) === all.count,
    'each section key counts at least the marked rows of its lane, and the keys add up to ALL',
    JSON.stringify({ counts: counts.map((one) => `${one.id}:${one.count}`), perSection }),
  );
  const assumptionKeys = await page.$$eval('[data-feed-assumption]', (keys) => keys.map((key) => ({ id: key.getAttribute('data-feed-assumption'), pressed: key.getAttribute('aria-pressed') === 'true' })));
  check(assumptionKeys.map((one) => one.id).join() === 'balanced,familiar,new' && assumptionKeys[0].pressed, 'the three assumption keys are there, BALANCED pressed', JSON.stringify(assumptionKeys));
  await shot(page, 'sections-1280.png');

  console.log('S2. a section shows only its rows');
  const target = counts.find((one) => one.id !== 'all' && one.count > 0 && one.count < all.count);
  if (target === undefined) check(false, 'there is a section with some but not all of the rows to press', JSON.stringify(counts));
  else {
    await page.click(`[data-feed-section="${target.id}"]`);
    await sleep(600);
    const shown = await lanes(page);
    check(shown.length === target.count && shown.every((lane) => lane === null || (OF_LANE[lane] ?? lane) === target.id), `${target.id}: only its ${target.count} rows are drawn`, JSON.stringify(shown));
    check((await keyCounts(page)).find((one) => one.id === target.id)?.pressed === true, 'its key says it is pressed');
    await shot(page, `section-${target.id}-1280.png`);
    await page.click('[data-feed-section="all"]');
    await sleep(600);
    check((await lanes(page)).length === all.count, 'ALL shows every row again');
  }

  // Every key: pressed, it draws exactly as many rows as its number says (the keys only filter what is drawn); ALL puts every row back.
  for (const key of counts.filter((one) => one.id !== 'all')) {
    await page.click(`[data-feed-section="${key.id}"]`);
    await sleep(400);
    const n = (await lanes(page)).length;
    check(n === key.count, `${key.id}: pressed, it draws ${key.count} rows`, String(n));
  }
  await page.click('[data-feed-section="all"]');
  await sleep(500);
  check((await lanes(page)).length === all.count, 'and after them all, ALL draws every row: none left the feed');

  console.log('S3. the assumption');
  const newRows = async () => (await lanes(page)).filter((lane) => lane === 'new').length;
  const before = await newRows();
  await page.click('[data-feed-assumption="new"]');
  await sleep(1800);
  const afterNew = await newRows();
  check(afterNew > before, 'SOMETHING NEW shows more new rows than BALANCED did', JSON.stringify({ balanced: before, somethingNew: afterNew }));
  check((await page.getAttribute('[data-feed-assumption="new"]', 'aria-pressed')) === 'true', 'its key is pressed');
  await shot(page, 'something-new-1280.png');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-feed-sections]', { timeout: 180_000 });
  await sleep(2500);
  check((await page.getAttribute('[data-feed-assumption="new"]', 'aria-pressed')) === 'true', 'the choice is kept after a reload');
  await page.click('[data-feed-assumption="balanced"]');
  await sleep(1800);
  check((await page.getAttribute('[data-feed-assumption="balanced"]', 'aria-pressed')) === 'true' && (await newRows()) === before, 'BALANCED puts the feed back as it was', JSON.stringify({ now: await newRows(), before }));

  console.log('S3b. a reader with nothing played');
  {
    const fresh = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    await fresh.route(/supabase\.(co|in)\//, (route) => route.abort());
    await fresh.addInitScript(() => window.localStorage.setItem('debaser.tour.v2', 'skipped'));
    const visitor = await fresh.newPage();
    await visitor.goto(`${BASE}/media`, { waitUntil: 'domcontentloaded', timeout: 180000 });
    await visitor.waitForSelector('[data-feed-sections]', { timeout: 180000 }).catch(() => undefined);
    await sleep(2500);
    const keysThere = (await visitor.locator('[data-feed-section]').count()) > 0;
    check(keysThere, 'with nothing played the section keys are still there');
    check((await visitor.locator('[data-feed-assumption]').count()) === 0, 'but THE FEED ASSUMES keys are not (there is nothing played for it to assume from)');
    await fresh.close();
  }

  console.log('S4. 390 wide');
  await page.setViewportSize({ width: 390, height: 844 });
  await sleep(1500);
  const wide = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
  check(!wide, 'no sideways scroll at 390 wide');
  check((await page.locator('[data-feed-sections]').count()) === 1, 'the keys are on the page at 390 wide');
  await page.locator('[data-feed-sections]').scrollIntoViewIfNeeded().catch(() => undefined);
  await sleep(400);
  await shot(page, 'sections-390.png');

  check(problems.length === 0, 'no page errors', JSON.stringify(problems.slice(0, 3)));
  console.log(`\n${passed} passed, ${failed} failed`);
  await browser.close();
  process.exit(failed === 0 ? 0 : 1);
})().catch((error) => {
  console.error('DRIVE FAILED:', error.message);
  process.exit(1);
});
