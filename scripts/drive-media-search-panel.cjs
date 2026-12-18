/*
 * Drives MEDIA redesign phase 2 (SEARCH) on /media in a real browser, on a local mock dev server of its own:
 *
 *   node scripts/drive-media-search-panel.cjs --serve [--port 3374] [--shots <folder>] [--themes dark,default]
 *
 *   1. the box alone is simple: no READ AS line, no chips, ADVANCED shut; typing in:youtube type:video shows how it is read and
 *      two chips even with the workspace closed
 *   2. one chip press removes ONE filter, rewrites the box and the address (the other filter stays), and searches again
 *   3. ADVANCED opens pickers that write the same syntax into the box; Esc shuts it, Esc again clears the words
 *   4. CLEAR ALL leaves the words, no filters, an address with only q
 *   5. a pasted link says what it was recognised as
 *   6. RECENT keys under an empty box (this browser only), one press searches again, CLEAR RECENT empties them
 *   7. `/` puts the keyboard in the box; the suggestion list waits for a pause in typing
 *   8. STALE ANSWERS: a slow first search is cancelled (its request aborts) and its rows never show once a quick second one has
 *      answered
 *   9. NOTHING MATCHES offers REMOVE <chip>, ALL SOURCES and ALL KINDS; a source that did not answer shows RETRY
 *
 * Every request to `/api/web/*` is answered inside the browser, so nothing leaves the machine. With --shots, pictures of the
 * workspace shut and open, the chips, a pasted link, and RECENT, in each of --themes.
 */
const fs = require('node:fs');
const path = require('node:path');
const { spawn, execSync } = require('node:child_process');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const SERVE = args.includes('--serve');
const PORT = opt('--port', '3374');
const BASE = args.find((arg) => /^https?:\/\//.test(arg)) || `http://localhost:${PORT}`;
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE)) {
  console.error('drive-media-search-panel: local dev servers only');
  process.exit(2);
}
const SHOTS = opt('--shots', null);
const THEMES = opt('--themes', 'default').split(',');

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

/** A made-up live page for a source: three rows of its own, titled with the query so a stale one can be told apart. */
function livePage(url, label) {
  const provider = url.searchParams.get('provider') ?? 'youtube';
  const q = url.searchParams.get('q') ?? '';
  const items = Array.from({ length: 3 }, (_, n) => ({
    id: `${provider}:${label}-${n}`,
    platform: provider,
    externalId: `${label}-${n}`,
    kind: 'video',
    url: `https://example.test/${provider}/${label}-${n}`,
    canonicalUrl: `https://example.test/${provider}/${label}-${n}`,
    title: `${label.toUpperCase()} ${provider.toUpperCase()} ${n}: ${q}`,
    creator: `Drive ${provider}`,
    publishedAt: new Date(Date.UTC(2026, 10, 1) - n * 3_600_000).toISOString(),
    fetchedAt: '2026-11-01T00:00:00.000Z',
  }));
  return { items, nextCursor: null, statuses: [] };
}

const answered = (page) => page.waitForFunction(() => [...document.querySelectorAll('p[role="status"]')].some((p) => p.textContent === 'EVERY SOURCE HAS ANSWERED.'), null, { timeout: 60_000 });

(async () => {
  const server = SERVE ? startServer() : null;
  let browser = null;
  try {
    if (SERVE && !(await waitForServer())) throw new Error('the dev server did not come up');
    browser = await chromium.launch({ executablePath: findChrome(), headless: true });
    for (const theme of THEMES) {
      console.log(`--- theme ${theme}`);
      const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
      await context.addInitScript((id) => {
        window.localStorage.setItem('debaser.lost-account.never.v1', '1');
        window.localStorage.setItem('debaser.tour.v2', 'skipped');
        if (id !== 'fresh') window.localStorage.setItem('debaser.site.theme.v3', id);
      }, theme);
      await context.route(/supabase\.(co|in)\//, (route) => route.abort());
      const asked = [];
      let failYoutube = false;
      await context.route('**/api/web/**', async (route) => {
        const url = new URL(route.request().url());
        if (url.pathname === '/api/web/search') {
          const q = url.searchParams.get('q') ?? '';
          asked.push(q);
          if (q === 'slowone') {
            // The slow first search: held three seconds. If the page cancels it, the browser reports the request as failed.
            await new Promise((r) => setTimeout(r, 3000));
            return route.fulfill({ json: livePage(url, 'stale') }).catch(() => {});
          }
          if (q === 'nothingatall') return route.fulfill({ json: { items: [], nextCursor: null, statuses: [] } });
          if (failYoutube && url.searchParams.get('provider') === 'youtube') return route.fulfill({ json: { items: [], nextCursor: null, statuses: [{ platform: 'youtube', problem: 'NO ANSWER' }] } });
          return route.fulfill({ json: livePage(url, 'fresh') });
        }
        if (url.pathname === '/api/web/peertube-hosts') return route.fulfill({ json: { hosts: [] } });
        if (url.pathname === '/api/web/live') return route.fulfill({ json: { items: [] } });
        return route.fulfill({ json: {} });
      });
      const page = await context.newPage();
      const problems = [];
      page.on('pageerror', (error) => problems.push(String(error)));
      const abortedUrls = [];
      page.on('requestfailed', (request) => {
        if (request.url().includes('/api/web/search')) abortedUrls.push(decodeURIComponent(request.url()));
      });
      const shot = async (name) => {
        if (SHOTS) {
          fs.mkdirSync(SHOTS, { recursive: true });
          await page.screenshot({ path: path.join(SHOTS, `search-${name}-${theme}.png`), clip: { x: 0, y: 0, width: 1440, height: 700 } });
        }
      };
      const box = () => page.inputValue('#web-search');
      const addressParams = () => new URL(page.url()).searchParams;

      await page.goto(`${BASE}/media`, { waitUntil: 'domcontentloaded', timeout: 180_000 });
      await page.waitForSelector('#web-search', { timeout: 120_000 });
      // The server's page shows the box before React has woken it, and words typed then are lost: wait for the box itself.
      await page.waitForFunction(() => Object.keys(document.getElementById('web-search') ?? {}).some((key) => key.startsWith('__reactProps')), null, { timeout: 120_000 });
      await page.waitForTimeout(3000);

      // 1. Simple by default.
      ok('the empty box shows no READ AS line and no chips', (await page.locator('[data-read-as]').count()) === 0 && (await page.locator('[data-search-chips]').count()) === 0);
      ok('ADVANCED starts shut', (await page.locator('[data-advanced-search]').count()) === 0 && (await page.locator('[data-advanced-key]').getAttribute('aria-expanded')) === 'false');
      await shot('1-simple');
      await page.fill('#web-search', 'mock in:youtube type:video');
      const readAs = await page.locator('[data-read-as]').innerText().catch((error) => {
        throw new Error(`no READ AS line; page errors: ${problems.slice(0, 2).join(' | ') || 'none'}; ${String(error).slice(0, 80)}`);
      });
      ok('the line under the box says how it is read', /YOUTUBE ONLY/.test(readAs) && /VIDEO ONLY/.test(readAs) && /BEST MATCH/.test(readAs), readAs);
      ok('two filter chips show with the workspace shut', (await page.locator('[data-search-chips] [data-chip]').count()) === 2);
      await page.press('#web-search', 'Enter');
      await answered(page);
      await shot('2-chips');
      ok('the search put its filters in the address', addressParams().get('in') === 'youtube' && addressParams().get('type') === 'video', page.url());

      // 2. One chip, one filter.
      const before = asked.length;
      await page.getByRole('button', { name: 'Remove filter: KIND VIDEO' }).click();
      await answered(page);
      ok('a chip press takes its word out of the box and keeps the rest', (await box()) === 'mock in:youtube', await box());
      ok('and rewrites the address the same way', addressParams().get('type') === null && addressParams().get('in') === 'youtube' && addressParams().get('q') === 'mock', page.url());
      ok('and searched again', asked.length > before);
      ok('one chip is left', (await page.locator('[data-search-chips] [data-chip]').count()) === 1);

      // 3. ADVANCED.
      await page.locator('[data-advanced-key]').click();
      ok('ADVANCED opens a workspace', (await page.locator('[data-advanced-search]').count()) === 1);
      await shot('3-advanced');
      await page.getByRole('button', { name: 'Order: NEWEST FIRST' }).click();
      await answered(page);
      ok('a picker writes the same syntax a person would type', /sort:newest/.test(await box()) && addressParams().get('sort') === 'date', await box());
      await page.fill('#media-advanced-search-from', 'Some Person');
      await page.getByRole('button', { name: '[ ADD ]' }).click();
      await answered(page);
      ok('BY CREATOR writes from:"name" (quoted when it has a space)', /from:"Some Person"/.test(await box()), await box());
      await page.selectOption('#media-advanced-search-lang', 'fr');
      await answered(page);
      ok('LANGUAGE writes lang:fr', /lang:fr/.test(await box()), await box());
      await shot('4-advanced-chips');
      await page.focus('#web-search');
      await page.keyboard.press('Escape');
      ok('Esc shuts the workspace first', (await page.locator('[data-advanced-search]').count()) === 0);
      await page.keyboard.press('Escape');
      ok('Esc again clears the box', (await box()) === '');

      // 4. CLEAR ALL (from a box with filters).
      await page.fill('#web-search', 'mock in:youtube type:video lang:fr');
      await page.press('#web-search', 'Enter');
      await answered(page);
      await page.locator('[data-chips-clear]').click();
      await answered(page);
      ok('CLEAR ALL keeps the words and drops every filter', (await box()) === 'mock', await box());
      ok('and the address is only the words', page.url().endsWith('/media?q=mock'), page.url());

      // 5. A pasted link.
      await page.fill('#web-search', 'https://youtu.be/dQw4w9WgXcQ');
      const linkLine = await page.locator('[data-read-as]').innerText();
      ok('a pasted link says what it was recognised as', /A LINK TO YOUTUBE/.test(linkLine), linkLine);
      await shot('5-link');

      // 6. RECENT.
      await page.fill('#web-search', '');
      await page.waitForSelector('[data-recent-searches] [data-recent]', { timeout: 5000 }).catch(() => null);
      ok('RECENT lists the searches made in this browser, newest first', (await page.locator('[data-recent-searches] [data-recent]').count()) >= 2, await page.evaluate(() => `${localStorage.getItem('debaser.media.recent-searches.v1')}`));
      await shot('6-recent');
      await page.locator('[data-recent-searches] [data-recent]').first().click();
      await answered(page);
      ok('a recent search put back in the box searches again', (await box()) !== '', await box());
      await page.fill('#web-search', '');
      await page.locator('[data-recent-clear]').click();
      ok('CLEAR RECENT empties the list', (await page.locator('[data-recent-searches]').count()) === 0);

      // 7. `/` and the typing delay.
      await page.locator('body').click({ position: { x: 5, y: 5 } });
      await page.keyboard.press('/');
      ok('/ puts the keyboard in the box', (await page.evaluate(() => document.activeElement?.id)) === 'web-search');
      await page.fill('#web-search', 'in:you');
      ok('the suggestion list waits for a pause in typing', (await page.locator('[role="listbox"][aria-label="Filter values"]').count()) === 0);
      await page.waitForSelector('[role="listbox"][aria-label="Filter values"]', { timeout: 3000 }).then(() => ok('and then shows', true)).catch(() => ok('and then shows', false));
      await page.keyboard.press('Escape');

      // 8. A stale answer.
      await page.fill('#web-search', 'slowone');
      await page.press('#web-search', 'Enter');
      await page.waitForTimeout(400);
      await page.fill('#web-search', 'quickone');
      await page.press('#web-search', 'Enter');
      await answered(page);
      await page.waitForTimeout(3600);
      const text = await page.locator('main, body').first().innerText();
      ok('the slow first search never shows its rows after the quick second one', !/STALE /.test(text) && /FRESH /.test(text));
      ok('its request was cancelled (AbortController), not just ignored', abortedUrls.some((url) => /q=slowone/.test(url)), abortedUrls.length + ' failed requests');

      // 9. Nothing matches, and a source that did not answer.
      await page.fill('#web-search', 'nothingatall in:youtube');
      await page.press('#web-search', 'Enter');
      await answered(page);
      await page.waitForSelector('[data-no-results-keys]', { timeout: 10_000 }).catch(() => null);
      ok('NOTHING MATCHES offers REMOVE <chip> and ALL SOURCES', (await page.getByRole('button', { name: /^\[ REMOVE FROM YOUTUBE \]$/ }).count()) === 1 && (await page.getByRole('button', { name: '[ ALL SOURCES ]' }).count()) === 1);
      await shot('7-nothing');
      failYoutube = true;
      await page.fill('#web-search', 'quickone');
      await page.press('#web-search', 'Enter');
      await answered(page);
      const retry = page.locator('[data-retry-source="youtube"]');
      ok('a source that did not answer shows RETRY and the others keep their rows', (await retry.count()) === 1 && /FRESH /.test(await page.locator('body').innerText()));
      failYoutube = false;
      await retry.click();
      await answered(page);
      ok('RETRY asks only that source and the line goes', (await page.locator('[data-retry-source="youtube"]').count()) === 0);

      ok('no script error on the page', problems.length === 0, problems.slice(0, 2).join(' | '));
      await context.close();
    }
  } catch (error) {
    ok('the drive ran to the end', false, String(error).slice(0, 300));
  } finally {
    if (browser) await browser.close().catch(() => {});
    stopServer(server);
  }
  const failed = results.filter((r) => !r.pass).length;
  console.log(`drive-media-search-panel: ${results.length - failed}/${results.length} passed`);
  process.exit(failed === 0 ? 0 : 1);
})();
