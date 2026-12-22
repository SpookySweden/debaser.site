/*
 * The QUEUE window, slice Q1 (SPEC-media-redesign.md Phase Q): search first, SOURCE / TYPE / VIBE / SORT behind [ + ADVANCED ], what is on shown as
 * removable chips, the last searches while the bar is empty. On a local dev server with mock data (a visitor's room lives in the browser):
 *   node Temp/run-mock-drive.cjs scripts/drive-queue-chips.cjs [--shots] [--themes default,signal,dark,fresh]
 *   1. the window opens with the search bar and [ + ADVANCED ], the filter rows hidden and no chip;
 *   2. typing \`cats type:music in:youtube\` makes two chips (FROM YOUTUBE, KIND MUSIC); one press takes one off, the words and the other stay;
 *   3. [ + ADVANCED ] opens the rows (and says [ - ADVANCED ]); pressing TYPE: BOOKS there adds a KIND BOOKS chip; CLEAR ALL leaves the words;
 *   4. an emptied bar offers RECENT (seeded here), and a press fills the bar and searches;
 *   5. at 800 wide (the narrowest desktop layout: the music bar, and so this window, is not drawn at phone width) the window holds the search, the chips and the ADVANCED rows inside its edge.
 * \`--shots\` keeps pictures in Temp/l2/shots/ (queue-<theme>-<state>-<width>.png).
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
      // Two lists, one per screen: the queue's words (type:books, in:your-youtube) are not MEDIA's and the reverse (type:image, in:openverse).
      localStorage.setItem('debaser.media.recent-searches.v1', JSON.stringify(['cats type:image', 'trains in:youtube']));
      localStorage.setItem('debaser.queue.recent-searches.v1', JSON.stringify(['dracula type:books', 'my videos in:your-youtube']));
    } catch {}
  }, theme);
  await goto(page, `${BASE}/forum`, { settle: 3000, timeout: 60000 });
  // At phone width the bar may be drawn but folded away: it is reached by what is in the page, not by what is in view.
  await page.waitForSelector('[data-bar-queue], [data-stream-bar-swap="stream"]', { state: 'attached', timeout: 60000 });
  const notNow = page.getByText('NOT NOW', { exact: false });
  if (await notNow.count()) await notNow.first().click().catch(() => undefined);
  await page.evaluate(() => document.querySelector('[data-stream-bar-swap="stream"]')?.click());
  await page.waitForSelector('[data-bar-queue]', { state: 'attached', timeout: 15000 });
  await page.evaluate(() => document.querySelector('[data-bar-queue]')?.click());
  await page.waitForSelector('#stream-queue-search', { timeout: 20000 });
  await page.waitForTimeout(600);
}

const chipLabels = (page) => page.$$eval('[data-search-chips] [data-chip]', (n) => n.map((b) => b.textContent.trim()));
const bar = (page) => page.$eval('#stream-queue-search', (n) => n.value);

(async () => {
  await fetch(`${BASE}/forum`, { signal: AbortSignal.timeout(300_000) }).then((answer) => answer.text());
  for (const theme of THEMES) {
    // The music bar (and so this window) is not drawn at phone width: the phone has its own screens. The narrow case is the narrowest desktop layout, 800.
    for (const [width, height] of [[1280, 900], [800, 800]]) {
      console.log(`${theme} ${width}:`);
      const session = await open({ size: [width, height], reducedMotion: true });
      const { page } = session;
      await openQueue(page, theme);
      // 1. search first
      check((await page.$('[data-queue-advanced-key]')) !== null, 'the window has [ + ADVANCED ]');
      check(await page.$eval('#stream-queue-advanced', (n) => n.hidden), 'the SOURCE, TYPE, VIBE and SORT rows are tucked behind it');
      check((await chipLabels(page)).length === 0, 'no chip while nothing is on');
      // 4. RECENT while empty
      const recent = await page.$$eval('[data-recent-searches] button', (n) => n.map((b) => b.textContent.trim()));
      check(recent.some((t) => /DRACULA/.test(t)) && recent.some((t) => /YOUR-YOUTUBE/i.test(t)), `an empty bar offers the QUEUE's own RECENT (${recent.slice(0, 3).join(' ')})`);
      check(!recent.some((t) => /CATS|TRAINS|TYPE:IMAGE/.test(t)), 'and none of MEDIA\'s (type:image is not a queue word)');
      if (SHOTS) await page.screenshot({ path: join(SHOTS, `queue-${theme}-shut-${width}.png`) });
      // 2. chips
      await page.fill('#stream-queue-search', 'cats type:music in:youtube');
      await page.waitForTimeout(500);
      const two = await chipLabels(page);
      check(two.length === 2 && two.some((t) => /FROM YOUTUBE/.test(t)) && two.some((t) => /KIND MUSIC/.test(t)), `two chips for two filters (${two.join(' | ')})`);
      await page.click('[data-search-chips] [data-chip="type"]');
      await page.waitForTimeout(800);
      const after = await bar(page);
      check(!/type:/i.test(after) && /cats/.test(after) && /in:youtube/.test(after), `one press takes KIND off, the words and the source stay (${after})`);
      check((await chipLabels(page)).length === 1, 'one chip is left');
      // 3. ADVANCED
      await page.click('[data-queue-advanced-key]');
      await page.waitForTimeout(300);
      check(!(await page.$eval('#stream-queue-advanced', (n) => n.hidden)) && (await page.$eval('[data-queue-advanced-key]', (n) => n.textContent)).includes('−'), '[ + ADVANCED ] opens the rows and reads [ − ADVANCED ]');
      await page.click('#stream-queue-advanced button[aria-label="Type: BOOKS"]');
      await page.waitForTimeout(800);
      const books = await chipLabels(page);
      check(books.some((t) => /KIND BOOKS/.test(t)), `TYPE: BOOKS in the rows adds a KIND BOOKS chip (${books.join(' | ')})`);
      if (SHOTS) await page.screenshot({ path: join(SHOTS, `queue-${theme}-open-${width}.png`) });
      check((await page.$('[data-chips-clear]')) !== null, 'CLEAR ALL is offered with two chips on');
      await page.click('[data-chips-clear]');
      await page.waitForTimeout(600);
      check((await bar(page)).trim() === 'cats' && (await chipLabels(page)).length === 0, `CLEAR ALL leaves the words (${await bar(page)})`);
      // 4b. a RECENT press fills the bar
      await page.fill('#stream-queue-search', '');
      await page.waitForTimeout(400);
      await page.click('[data-recent-searches] button >> nth=0');
      await page.waitForTimeout(800);
      check(/dracula/.test(await bar(page)) && (await chipLabels(page)).some((t) => /KIND BOOKS/.test(t)), `a RECENT press fills the bar and its chip shows (${await bar(page)})`);
      // A search made here is remembered here, in the queue's own list, and never in MEDIA's.
      await page.fill('#stream-queue-search', 'poirot type:books');
      await page.press('#stream-queue-search', 'Enter');
      await page.waitForTimeout(900);
      const kept = await page.evaluate(() => ({ queue: localStorage.getItem('debaser.queue.recent-searches.v1') ?? '', media: localStorage.getItem('debaser.media.recent-searches.v1') ?? '' }));
      check(/poirot type:books/.test(kept.queue) && !/poirot/.test(kept.media), 'Enter keeps the search in the queue\'s list only (MEDIA\'s list is untouched)');
      // 5. inside its edge at 390
      if (width === 800) {
        const reach = await page.evaluate(() => {
          const win = document.querySelector('#stream-queue-search')?.closest('[data-dock-window]') ?? document.body;
          const edge = win.getBoundingClientRect().right;
          const past = [...win.querySelectorAll('#stream-queue-advanced *, [data-search-chips] *, [data-recent-searches] *')].filter((n) => n.getClientRects().length > 0 && n.getBoundingClientRect().right > edge + 1).length;
          return { past, edge: Math.round(edge) };
        });
        check(reach.past === 0, `at 800 the chips, RECENT and the ADVANCED rows stay inside the window's edge (${reach.past} past ${reach.edge}px)`);
      }
      await close(session);
    }
  }
  console.log(failed === 0 ? 'all held' : `${failed} FAILED`);
  process.exit(failed === 0 ? 0 : 1);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
