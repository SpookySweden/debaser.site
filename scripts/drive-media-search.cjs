/*
 * Drives MEDIA's search on the desktop page (/media) in a real browser, on a local mock dev server of its own, and writes
 * what it saw at each step so a later run can be held to it (R1204-10: the search's state moved into one hook shared with
 * the phone; nothing on screen may change):
 *
 *   1. a search typed in the box: the rows, and the line that says every source has answered;
 *   2. LOAD MORE: rows join below and the rows already drawn stay where they were;
 *   3. a filter key (WHAT KIND, then ORDER NEWEST, which orders by date and tops up): the box gains the word and the list
 *      is searched again under it;
 *   4. M14 (media-keep.ts): leaving MEDIA for FORUM by the top bar and coming back by the MEDIA key shows the same rows at
 *      once and asks nothing again;
 *   5. a reload is a new search (M14 lives in the page's memory only): the sources are asked again.
 *
 *   node scripts/drive-media-search.cjs --serve [--port 3372] [--record <file> | --compare <file>]
 *
 * `--serve` starts a mock dev server (every data switch on mock, Supabase pointed at nothing, NEXT_PUBLIC_WEB_MOCK_PAGE=4
 * so the plain mock stream comes in pages of four) and stops it after. Every request to `/api/web/*` is answered inside
 * the browser, so nothing leaves the machine: a live source's search (`/api/web/search?provider=...`) gets three made-up
 * pages of five rows of its own platform (the kind the search asks for, dated so the sources interleave by date), the
 * rest an empty answer. The search word (`--word`, `mock` by default) is in every mock stream row's title, so the search
 * draws the mock stream's rows and the live pages together, and LOAD MORE, the by-date top-up and the live merge all have
 * work. `--record` writes the ids seen at each step; `--compare` fails on any difference from a recorded run (the proof
 * that a code move changed nothing on screen).
 */
const fs = require('node:fs');
const path = require('node:path');
const { spawn, execSync } = require('node:child_process');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const SERVE = args.includes('--serve');
const PORT = opt('--port', '3372');
const BASE = args.find((arg) => /^https?:\/\//.test(arg)) || `http://localhost:${PORT}`;
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE)) {
  console.error('drive-media-search: local dev servers only');
  process.exit(2);
}
const RECORD = opt('--record', null);
const COMPARE = opt('--compare', null);
const WORD = opt('--word', 'mock');

/** A live source's made-up page: five rows of its platform, three pages, dated so the sources interleave by date. */
const PAGES = 3;
const PER_PAGE = 5;
function livePage(url) {
  const provider = url.searchParams.get('provider') ?? 'youtube';
  const page = Number(url.searchParams.get('cursor') ?? '0');
  const type = url.searchParams.get('type') ?? 'all';
  const offset = [...provider].reduce((sum, char) => sum + char.charCodeAt(0), 0) % 7;
  const items = Array.from({ length: PER_PAGE }, (_, i) => {
    const n = page * PER_PAGE + i;
    const id = `${provider}:drive-${n}`;
    return {
      id,
      platform: provider,
      externalId: `drive-${n}`,
      kind: type !== 'all' ? type : n % 2 === 0 ? 'video' : 'audio',
      url: `https://example.test/${provider}/${n}`,
      canonicalUrl: `https://example.test/${provider}/${n}`,
      title: `DRIVE ${provider.toUpperCase()} ${n}: a made-up ${WORD} row`,
      creator: `Drive ${provider}`,
      publishedAt: new Date(Date.UTC(2026, 10, 1) - (n * 7 + offset) * 3_600_000).toISOString(),
      fetchedAt: '2026-11-01T00:00:00.000Z',
    };
  });
  return { items, nextCursor: page + 1 < PAGES ? String(page + 1) : null, statuses: [] };
}

function startServer() {
  const switches = 'AQUARIUM BEATBOX BOOKS COMIC COMMS DOCS FORUM GAMES HISTORY LEAGUEBOT LETTERS LORE MEDIA MUSIC NOTIFICATIONS PROFILE_CHARACTER PROFILE RECOMMENDATIONS SEEING WATCH WEB WINDOWS'.split(' ');
  const env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_ANON_KEY: '', NEXT_PUBLIC_AUTH_BACKEND: 'mock', NEXT_PUBLIC_WEB_MOCK_PAGE: '4' };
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
      if ((await fetch(`${BASE}/media`)).ok) return true;
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 2000));
  }
  return false;
}

const results = [];
const ok = (name, pass, detail = '') => {
  results.push({ name, pass });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? '  -- ' + detail : ''}`);
};
const seen = {};

const LIST = 'ul[aria-label^="Results"] > li, ul[aria-label^="Items"] > li';
const ids = (page) => page.$$eval(LIST, (items) => items.map((li) => li.querySelector('p[id^="web-row-"]')?.id ?? '').filter(Boolean));
const answered = (page) => page.waitForFunction(() => [...document.querySelectorAll('p[role="status"]')].some((p) => p.textContent === 'EVERY SOURCE HAS ANSWERED.'), null, { timeout: 60_000 });
const settle = (page) => page.waitForTimeout(800);

(async () => {
  const server = SERVE ? startServer() : null;
  let browser = null;
  try {
    if (SERVE && !(await waitForServer())) throw new Error('the dev server did not come up');
    browser = await chromium.launch({ executablePath: findChrome(), headless: true });
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    await context.addInitScript(() => {
      window.localStorage.setItem('debaser.lost-account.never.v1', '1');
      window.localStorage.setItem('debaser.tour.v2', 'skipped');
    });
    let supabase = 0;
    await context.route(/supabase\.(co|in)\//, (route) => {
      supabase += 1;
      return route.abort();
    });
    let searches = 0;
    // A press that searches again: wait until the new search has asked, so the old search's last line isn't read as its answer.
    const searchedAgain = async (before) => {
      for (let i = 0; i < 50 && searches <= before; i += 1) await new Promise((r) => setTimeout(r, 100));
    };
    await context.route('**/api/web/**', (route) => {
      const url = new URL(route.request().url());
      if (url.pathname === '/api/web/search') {
        searches += 1;
        return route.fulfill({ json: livePage(url) });
      }
      if (url.pathname === '/api/web/peertube-hosts') return route.fulfill({ json: { hosts: [] } });
      if (url.pathname === '/api/web/live') return route.fulfill({ json: { items: [] } });
      return route.fulfill({ json: {} });
    });
    const page = await context.newPage();
    const problems = [];
    page.on('pageerror', (error) => problems.push(String(error)));

    await page.goto(`${BASE}/media`, { waitUntil: 'domcontentloaded', timeout: 180_000 });
    await page.waitForSelector('#web-search', { timeout: 120_000 });
    await page.waitForTimeout(3000);

    // 1. A search typed in the box.
    const before = searches;
    await page.fill('#web-search', WORD);
    await page.press('#web-search', 'Enter');
    await answered(page);
    await settle(page);
    seen.search = await ids(page);
    ok('a search draws rows and says every source has answered', seen.search.length > 0, `${seen.search.length} rows for "${WORD}"`);
    ok('the live sources were asked for it', searches > before, `${searches - before} asks`);
    ok('the address says the search', new URL(page.url()).searchParams.get('q') === WORD, page.url());

    // 2. LOAD MORE.
    const more = page.getByRole('button', { name: new RegExp(`^\\[ (MORE FOR "${WORD.toUpperCase()}"|LOAD MORE) \\]$`) });
    ok('a search with more pages offers LOAD MORE', (await more.count()) > 0);
    if ((await more.count()) > 0) {
      const asks = searches;
      await more.first().click();
      await searchedAgain(asks);
      await answered(page);
      await page.waitForFunction((n) => document.querySelectorAll('ul[aria-label^="Results"] > li').length > n, seen.search.length, { timeout: 30_000 }).catch(() => null);
      await settle(page);
      seen.more = await ids(page);
      ok('LOAD MORE adds rows below', seen.more.length > seen.search.length, `${seen.search.length} -> ${seen.more.length}`);
      ok('the rows already drawn stay where they were', seen.search.every((id, i) => seen.more[i] === id));
    }

    // 3. A filter key: WHAT KIND, then ORDER NEWEST.
    const filters = page.locator('[data-filters-key]').first();
    if ((await filters.count()) > 0 && (await filters.getAttribute('aria-expanded')) === 'false') await filters.click();
    const kind = page.getByRole('button', { name: 'Type: AUDIO', exact: true }).first();
    ok('WHAT KIND offers AUDIO', (await kind.count()) > 0);
    if ((await kind.count()) > 0) {
      const asks = searches;
      await kind.click();
      await searchedAgain(asks);
      await answered(page);
      await settle(page);
      seen.kind = await ids(page);
      const box = await page.inputValue('#web-search');
      ok('a filter key writes its word into the box and searches again', /type:audio/.test(box) && searches > asks, `${box}; ${searches - asks} asks`);
    }
    const order = page.locator('[data-order-toggle]').first();
    if ((await order.count()) > 0 && (await order.getAttribute('aria-expanded')) === 'false') await order.click();
    const newest = page.getByRole('button', { name: 'Order: NEWEST FIRST', exact: true }).first();
    ok('ORDER offers NEWEST FIRST', (await newest.count()) > 0);
    if ((await newest.count()) > 0) {
      const asks = searches;
      await newest.click();
      await searchedAgain(asks);
      await answered(page);
      await settle(page);
      seen.newest = await ids(page);
      ok('ORDER NEWEST FIRST lists the search by date', seen.newest.length > 0 && /sort:newest/.test(await page.inputValue('#web-search')), `${seen.newest.length} rows; box ${await page.inputValue('#web-search')}`);
    }
    seen.address = new URL(page.url()).search;

    // 4. M14: away by the top bar, back by the MEDIA key.
    const kept = await ids(page);
    await page.locator('a[href="/forum"]').first().click();
    await page.waitForURL(/\/forum/, { timeout: 60_000 });
    await page.waitForTimeout(1500);
    const asksBeforeReturn = searches;
    await page.locator('a[href="/media"]').first().click();
    await page.waitForURL(/\/media/, { timeout: 60_000 });
    await page.waitForSelector(LIST, { timeout: 10_000 }).catch(() => null);
    await page.waitForTimeout(1500);
    seen.back = await ids(page);
    ok('coming back to MEDIA shows the same rows', JSON.stringify(seen.back) === JSON.stringify(kept), `${kept.length} kept, ${seen.back.length} shown`);
    ok('and asks nothing again', searches === asksBeforeReturn, `${searches - asksBeforeReturn} asks`);
    ok('at the address it left', new URL(page.url()).search === seen.address, `${new URL(page.url()).search} (left at ${seen.address})`);

    // 5. A reload is a new search.
    const asksBeforeReload = searches;
    await page.reload({ waitUntil: 'domcontentloaded' });
    await answered(page);
    await settle(page);
    seen.reload = await ids(page);
    ok('a reload asks the sources again (M14 is the page memory only)', searches > asksBeforeReload, `${searches - asksBeforeReload} asks`);
    const fresh = seen.newest ?? seen.kind ?? seen.search;
    ok('and, searched afresh at the same address, draws what that search drew', JSON.stringify(seen.reload) === JSON.stringify(fresh), `${seen.reload.length} rows (that search drew ${fresh.length})`);

    ok('no script error on the page', problems.length === 0, problems.slice(0, 2).join(' | '));
    ok('nothing asked of Supabase', supabase === 0, String(supabase));

    if (RECORD) {
      fs.mkdirSync(path.dirname(RECORD), { recursive: true });
      fs.writeFileSync(RECORD, JSON.stringify(seen, null, 2));
      console.log(`recorded ${RECORD}`);
    }
    if (COMPARE) {
      const then = JSON.parse(fs.readFileSync(COMPARE, 'utf8'));
      for (const step of Object.keys(then)) ok(`the same as the recorded run: ${step}`, JSON.stringify(then[step]) === JSON.stringify(seen[step]), JSON.stringify(seen[step]).slice(0, 160));
    }
  } catch (error) {
    ok('the drive ran to the end', false, String(error).slice(0, 300));
  } finally {
    if (browser) await browser.close().catch(() => {});
    stopServer(server);
  }
  const failed = results.filter((r) => !r.pass).length;
  console.log(`drive-media-search: ${results.length - failed}/${results.length} passed`);
  process.exit(failed === 0 ? 0 : 1);
})();
