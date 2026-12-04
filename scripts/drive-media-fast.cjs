/*
 * How long MEDIA's first screen takes (R1130-64, "MEDIA opens fast"), timed in a real browser on a local dev server with
 * mock data only, every mock read slowed to one round trip of NEXT_PUBLIC_MOCK_DELAY_MS (app/lib/mock-wait.ts) and the
 * saved stream served one row a page (NEXT_PUBLIC_WEB_MOCK_PAGE=1, so the whole-stream read is ~23 reads one after
 * another, as the live site's 20 pages of 50 are). Luke, 2026-11-30: "Store history locally and have it cached ready for
 * quick results before someone clicks media. Find other unique solutions too and make sure it all hooks up".
 *
 * For a visitor and for a signed-in member (the mock's hidden test person, with a seeded history), each timed `--runs`
 * times (the median is printed):
 *   FRESH   a browser that has never been here: /media opened by its address, to the first ranked feed row;
 *   REPEAT  the same browser opening /media again later (what a kept copy can serve);
 *   DESKTOP the same browser on /forum first, left idle `--idle` ms, then MEDIA pressed on the top bar (what a warm-up
 *           before the press can serve), from the press to the first ranked feed row;
 *   FIRSTDESK a browser that has never been here, on /forum first, idle, then MEDIA pressed (what step 3's warm-up,
 *           app/components/MediaWarm.tsx, serves on a first visit), from the press.
 * `--without-warm` takes `<MediaWarm />` out of app/layout.tsx for the run (restored after), for the before numbers.
 * `/api/web/live` (lives come from outside sites) answers no lives after `--live-ms`, so runs compare. Nothing reaches
 * Supabase (any try is aborted and fails the run). It asserts only that each first screen came: the numbers are the
 * point, before and after each R1130-64 push (`--json <file>` keeps them).
 *
 *   node scripts/drive-media-fast.cjs [--runs 2] [--idle 8000] [--live-ms 1500] [--trip-ms 300] [--json Temp/media-fast.json] [--without-warm]
 *
 * With no --base it starts its own mock server on 3351 (every data source on mock, the Supabase address and key empty,
 * NEXT_PUBLIC_MOCK_DELAY_MS = --trip-ms, NEXT_PUBLIC_WEB_MOCK_PAGE=1) and stops it after. `--base <address>` times a
 * server already started that way instead.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { spawn, execSync } = require('node:child_process');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const PORT = '3351';
const OWN_SERVER = !args.includes('--base');
const BASE = opt('--base', `http://localhost:${PORT}`);
const TRIP_MS = String(Number(opt('--trip-ms', '300')) || 300);
const RUNS = Math.max(1, Number(opt('--runs', '2')) || 2);
const IDLE_MS = Number(opt('--idle', '8000')) || 8000;
const LIVE_MS = Number(opt('--live-ms', '1500')) || 1500;
const JSON_OUT = opt('--json', null);
const WITHOUT_WARM = args.includes('--without-warm');
const LAYOUT = require('node:path').join(__dirname, '..', 'app', 'layout.tsx');
const WARM_LINE = '<MediaWarm />';
let layoutBefore = null;

const ROW = 'ul[aria-label="Items picked for you"] > li[data-feed-lane]';
const PERSON = 'mock-test-account';

/** Notes when the first ranked feed row is in the page (performance.now(), this document's clock). */
function watchFirstRow(row) {
  window.__firstRowAt = null;
  const look = () => {
    if (window.__firstRowAt === null && document.querySelector(row) !== null) window.__firstRowAt = performance.now();
  };
  new MutationObserver(look).observe(document, { childList: true, subtree: true });
}

function seed({ person, now }) {
  window.localStorage.setItem('debaser.lost-account.never.v1', '1');
  window.localStorage.setItem('debaser.tour.v2', 'skipped');
  if (person === null) return;
  window.localStorage.setItem(
    'debaser.auth.mock.v1',
    JSON.stringify({ users: [{ id: person, email: 'test-mock@debaser.site', displayName: 'TEST ACCOUNT (MOCK)', createdAt: '2026-11-14T00:00:00.000Z', salt: '', secretHash: '', hidden: true }], sessionUserId: person, bannedIds: [] }),
  );
  if (window.localStorage.getItem('debaser.history.mock.v1') !== null) return;
  const at = (days) => new Date(now - days * 86_400_000).toISOString();
  window.localStorage.setItem(
    'debaser.history.mock.v1',
    JSON.stringify(
      Array.from({ length: 40 }, (_, n) => ({ kind: 'media', ref: `youtube:drive-fast-${n}`, title: `A video watched ${n}`, maker: `Mock Channel ${n % 5}`, words: ['science', 'music', 'history'].slice(0, 1 + (n % 3)), action: n % 4 === 0 ? 'finished' : 'played', firstAt: at(1 + n), lastAt: at(1 + n) })),
    ),
  );
}

function startServer() {
  const switches = 'AQUARIUM BEATBOX BOOKS COMMS DOCS FORUM GAMES HISTORY LEAGUEBOT LETTERS LORE MEDIA MUSIC NOTIFICATIONS PROFILE_CHARACTER PROFILE RECOMMENDATIONS WATCH WEB WINDOWS'.split(' ');
  const env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_ANON_KEY: '', NEXT_PUBLIC_AUTH_BACKEND: 'mock', NEXT_PUBLIC_MOCK_DELAY_MS: TRIP_MS, NEXT_PUBLIC_WEB_MOCK_PAGE: '1' };
  for (const s of switches) env[`NEXT_PUBLIC_${s}_DATA_SOURCE`] = 'mock';
  const child = spawn('npx', ['next', 'dev', '-p', PORT], { env, stdio: ['ignore', 'pipe', 'pipe'], shell: true });
  child.stdout.on('data', () => {});
  child.stderr.on('data', () => {});
  return child;
}

function stopServer(child) {
  if (!child) return;
  try {
    if (process.platform === 'win32') execSync(`taskkill /pid ${child.pid} /T /F`, { stdio: 'ignore' });
    else child.kill('SIGTERM');
  } catch {
    // already gone
  }
}

async function waitForServer() {
  for (let i = 0; i < 180; i += 1) {
    try {
      const response = await fetch(`${BASE}/forum`);
      if (response.ok) return true;
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 2000));
  }
  return false;
}

const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor((sorted.length - 1) / 2)];
};

let server = null;
(async () => {
  if (WITHOUT_WARM) {
    assert.ok(OWN_SERVER, '--without-warm needs the drive\'s own server');
    layoutBefore = fs.readFileSync(LAYOUT, 'utf8');
    assert.equal(layoutBefore.split(WARM_LINE).length, 2, `${WARM_LINE} once in app/layout.tsx`);
    fs.writeFileSync(LAYOUT, layoutBefore.replace(WARM_LINE, '{null}'));
  }
  if (OWN_SERVER) {
    server = startServer();
    if (!(await waitForServer())) throw new Error(`the mock server on ${PORT} never answered`);
  }
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true });
  let supabaseTried = 0;
  const problems = [];
  const results = {};

  const contextFor = async (person) => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    await context.route(/supabase\.(co|in)\//, (route) => {
      supabaseTried += 1;
      return route.abort();
    });
    await context.route(/\/api\/web\/live(\?|$)/, async (route) => {
      await new Promise((resolve) => setTimeout(resolve, LIVE_MS));
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ items: [] }) });
    });
    await context.addInitScript(seed, { person, now: Date.now() });
    await context.addInitScript(watchFirstRow, ROW);
    return context;
  };

  /** /media opened by its address: from the navigation's start to the first ranked row. */
  const byAddress = async (page) => {
    await page.goto(`${BASE}/media`, { waitUntil: 'commit', timeout: 180_000 });
    await page.waitForSelector(ROW, { timeout: 120_000 });
    return page.evaluate(() => window.__firstRowAt);
  };

  /** /forum first, idle, then MEDIA pressed on the top bar: from the press to the first ranked row. */
  const byPress = async (page) => {
    await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 180_000 });
    await page.waitForTimeout(IDLE_MS);
    const link = page.locator('a[href="/media"]').first();
    await link.waitFor({ timeout: 30_000 });
    const pressedAt = await page.evaluate(() => {
      window.__firstRowAt = null;
      return performance.now();
    });
    await link.click();
    await page.waitForSelector(ROW, { timeout: 120_000 });
    await page.waitForFunction(() => window.__firstRowAt !== null, null, { timeout: 5000 });
    return (await page.evaluate(() => window.__firstRowAt)) - pressedAt;
  };

  // A first page load compiles the routes: done once, outside the timings.
  {
    const warmup = await contextFor(null);
    const page = await warmup.newPage();
    await byAddress(page);
    await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 180_000 });
    // ...and the warm-up's own code, loaded only once FORUM's read is in and the browser is idle.
    await page.waitForTimeout(IDLE_MS);
    await warmup.close();
  }

  for (const [who, person] of [
    ['visitor', null],
    ['member', PERSON],
  ]) {
    const timings = { fresh: [], repeat: [], desktop: [], firstdesk: [] };
    for (let run = 0; run < RUNS; run += 1) {
      {
        const first = await contextFor(person);
        const page = await first.newPage();
        page.on('pageerror', (error) => problems.push(`${who}: ${String(error)}`));
        timings.firstdesk.push(await byPress(page));
        await first.close();
      }
      const context = await contextFor(person);
      const page = await context.newPage();
      page.on('pageerror', (error) => problems.push(`${who}: ${String(error)}`));
      timings.fresh.push(await byAddress(page));
      await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 180_000 });
      timings.repeat.push(await byAddress(page));
      timings.desktop.push(await byPress(page));
      await context.close();
    }
    results[who] = Object.fromEntries(Object.entries(timings).map(([name, values]) => [name, { median: Math.round(median(values)), runs: values.map(Math.round) }]));
    for (const [name, { median: ms, runs }] of Object.entries(results[who])) console.log(`  ${who.padEnd(7)} ${name.toUpperCase().padEnd(9)} first ranked row after ${String(ms).padStart(6)} ms  (runs: ${runs.join(', ')})`);
  }

  await browser.close();
  assert.equal(supabaseTried, 0, 'nothing tried to reach Supabase');
  assert.deepEqual(problems, [], 'no page errors');
  const out = { at: new Date().toISOString(), base: BASE, tripMs: OWN_SERVER ? Number(TRIP_MS) : null, runs: RUNS, idleMs: IDLE_MS, liveMs: LIVE_MS, results };
  if (JSON_OUT !== null) fs.writeFileSync(JSON_OUT, JSON.stringify(out, null, 2));
  console.log(`\ndrive-media-fast: every first screen came (${RUNS} run${RUNS === 1 ? '' : 's'} each, one round trip ${OWN_SERVER ? TRIP_MS : '?'} ms); medians above`);
})()
  .catch((error) => {
    console.error(`DRIVE MEDIA FAST FAILED: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(() => {
    stopServer(server);
    if (layoutBefore !== null) fs.writeFileSync(LAYOUT, layoutBefore);
  });
