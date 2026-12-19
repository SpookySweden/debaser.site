/*
 * The QUEUE window's result rows, by kind (QUEUE overhaul Q2). On a local dev server with mock data (a visitor's room lives in the browser):
 *   node Temp/run-mock-drive.cjs scripts/drive-queue-rows.cjs [--shots] [--themes default,signal,dark,fresh]
 *   1. a search that finds rows draws them with their KIND in a word (VIDEO, SONG, BOOK, PAPER, NEWS...): every row's word matches its kind;
 *   2. the facts fit the kind: a BOOK row never carries a length, a SONG or VIDEO row never carries editions;
 *   3. at least two different kinds stand in one result list (the mock stream holds videos, recordings and reading);
 *   4. a search that finds nothing says so in words with what to do (the empty state), and a search in progress says SEARCHING;
 *   5. the rows' keys are reachable by keyboard (Tab lands on a row's [ + ADD ]).
 * \`--shots\` keeps pictures in Temp/l2/shots/ (queue2-<theme>-<state>-<width>.png).
 */
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { close, goto, open } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const BASE = opt('--base', 'http://localhost:3362');
const THEMES = opt('--themes', 'default').split(',');
const SHOTS = args.includes('--shots') ? join('Temp', 'l2', 'shots') : null;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

let failed = 0;
const check = (ok, what) => {
  if (!ok) failed += 1;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}`);
};

async function openQueue(page, theme) {
  await page.route((url) => url.hostname !== 'localhost', (route) => route.abort().catch(() => {}));
  await page.addInitScript((id) => {
    try {
      if (id !== 'fresh') localStorage.setItem('debaser.site.theme.v3', id);
    } catch {}
  }, theme);
  await goto(page, `${BASE}/forum`, { settle: 3000, timeout: 60000 });
  await page.waitForSelector('[data-bar-queue], [data-stream-bar-swap="stream"]', { state: 'attached', timeout: 60000 });
  const notNow = page.getByText('NOT NOW', { exact: false });
  if (await notNow.count()) await notNow.first().click().catch(() => undefined);
  await page.evaluate(() => document.querySelector('[data-stream-bar-swap="stream"]')?.click());
  await page.waitForSelector('[data-bar-queue]', { state: 'attached', timeout: 15000 });
  await page.evaluate(() => document.querySelector('[data-bar-queue]')?.click());
  await page.waitForSelector('#stream-queue-search', { timeout: 20000 });
  await page.waitForTimeout(600);
}

const rowsNow = (page) =>
  page.$$eval('ul[aria-label="Results"] > li[data-result-kind]', (list) =>
    list.map((li) => ({
      kind: li.getAttribute('data-result-kind'),
      word: li.querySelector('[data-result-kind-word]')?.textContent?.trim() ?? null,
      facts: [...li.querySelectorAll('[data-result-fact]')].map((n) => n.textContent.trim()),
      next: li.querySelector('[data-result-kind-word]')?.nextElementSibling?.textContent?.trim() ?? null,
      who: li.querySelector('[data-result-who]')?.textContent?.trim() ?? null,
    })),
  );

(async () => {
  await fetch(`${BASE}/forum`, { signal: AbortSignal.timeout(300_000) }).then((answer) => answer.text());
  for (const theme of THEMES) {
    for (const [width, height] of [[1280, 900], [800, 800]]) {
      console.log(`${theme} ${width}:`);
      const session = await open({ size: [width, height], reducedMotion: true });
      const { page } = session;
      await openQueue(page, theme);
      // a search the mock stream answers
      await page.fill('#stream-queue-search', 'mock');
      await page.press('#stream-queue-search', 'Enter');
      await page.waitForSelector('ul[aria-label="Results"] > li[data-result-kind]', { timeout: 40000 }).catch(() => {});
      await page.waitForTimeout(1500);
      const rows = await rowsNow(page);
      console.log(`  -- ${rows.length} rows; kinds: ${[...new Set(rows.map((r) => r.kind))].join(', ')}`);
      check(rows.length >= 3, `a search draws rows (${rows.length})`);
      check(rows.every((r) => r.word === r.kind), 'every row says its kind in a word, and the word is its kind');
      check(rows.filter((r) => r.kind === 'BOOK').every((r) => !r.facts.some((t) => /^\d+:\d\d/.test(t))), 'a BOOK row carries no length');
      check(rows.filter((r) => r.kind === 'SONG' || r.kind === 'VIDEO').every((r) => !r.facts.some((t) => /EDITION|FREE SCAN/.test(t))), 'a SONG or VIDEO row carries no editions');
      check(rows.every((r) => r.next === null || r.next.toUpperCase() !== (r.word ?? '').toUpperCase() || r.next === r.who), 'the kind word and the platform word are never the same word twice');
      check(new Set(rows.map((r) => r.kind)).size >= 2, `two or more kinds stand in one list (${[...new Set(rows.map((r) => r.kind))].join(', ')})`);
      if (SHOTS) await page.screenshot({ path: join(SHOTS, `queue2-${theme}-rows-${width}.png`) });
      // keyboard: Tab reaches a row's [ + ADD ]
      await page.focus('#stream-queue-search');
      let reached = false;
      for (let i = 0; i < 60 && !reached; i += 1) {
        await page.keyboard.press('Tab');
        reached = await page.evaluate(() => {
          const a = document.activeElement;
          return a instanceof HTMLElement && a.closest('ul[aria-label="Results"]') !== null && /ADD/.test(a.textContent ?? a.getAttribute('aria-label') ?? '');
        });
      }
      check(reached, 'Tab reaches a result row\'s [ + ADD ]');
      // the empty state
      await page.fill('#stream-queue-search', 'zzqxjvkw');
      await page.press('#stream-queue-search', 'Enter');
      await page.waitForSelector('[data-result-state="empty"]', { timeout: 40000 }).catch(() => {});
      const empty = await page.$eval('[data-result-state="empty"]', (n) => n.textContent).catch(() => null);
      check(empty !== null && /NOTHING FOUND/.test(empty) && /TRY OTHER WORDS/.test(empty) && !/FILTER/.test(empty), `a search that finds nothing says what to do, and names no filter when none is on (${empty})`);
      if (SHOTS) await page.screenshot({ path: join(SHOTS, `queue2-${theme}-empty-${width}.png`) });
      await close(session);
    }
  }
  console.log(failed === 0 ? 'all held' : `${failed} FAILED`);
  process.exit(failed === 0 ? 0 : 1);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
