/*
 * MEDIA's card at 390 wide (L2-CARD-390, 2026-12-19), on a local dev server with mock data:
 *   node Temp/run-mock-drive.cjs scripts/drive-card-390.cjs [--shots] [--themes default,signal,dark,fresh]
 * The house rule: at 390 wide nothing scrolls sideways. /media scrolls inside the page's own pane ([data-scroll-pane="page"]), so a
 * sideways scroll shows there and not on the document. For GRID at CALM and at DENSE (the narrow window steps to CALM by itself,
 * but a press wins, so both are asked for in the address), with the cards drawn:
 *   1. the pane has no sideways scroll;
 *   2. no card's words line (channel, source, age) reaches past its card, and its age is whole (never cut or broken) inside the card.
 * `--shots` keeps pictures in Temp/l2/shots/ (card390-<theme>-<setting>.png).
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
const PICTURE = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="270"><rect width="100%" height="100%" fill="#557"/></svg>`;

(async () => {
  await fetch(`${BASE}/media`, { signal: AbortSignal.timeout(300_000) }).then((answer) => answer.text());
  for (const theme of THEMES) {
    for (const setting of ['calm', 'dense']) {
      console.log(`${theme} ${setting}:`);
      const session = await open({ size: [390, 844], reducedMotion: true });
      const { page } = session;
      await page.route((url) => url.hostname !== 'localhost', (route) => (route.request().resourceType() === 'image' ? route.fulfill({ status: 200, contentType: 'image/svg+xml', body: PICTURE }).catch(() => {}) : route.abort().catch(() => {})));
      await page.addInitScript((id) => {
        try {
          if (id !== 'fresh') localStorage.setItem('debaser.site.theme.v3', id);
        } catch {}
      }, theme);
      await goto(page, `${BASE}/media?view=grid&density=${setting}`, { settle: 5000, timeout: 60000 });
      await page.waitForSelector('li[data-view="grid"] [data-card-words]', { timeout: 60000 }).catch(() => {});
      await page.waitForTimeout(1500);
      const over = await page.evaluate(() => {
        const pane = document.querySelector('[data-scroll-pane="page"]');
        const edge = pane === null ? 0 : pane.getBoundingClientRect().right;
        const cards = [...document.querySelectorAll('li[data-view="grid"]')].filter((li) => li.getClientRects().length > 0);
        const past = [];
        for (const li of cards) {
          const box = li.getBoundingClientRect();
          const words = li.querySelector('[data-card-words]');
          const time = words?.querySelector('time');
          const wordsBox = words?.getBoundingClientRect();
          const timeBox = time?.getBoundingClientRect();
          const cut = time !== null && time !== undefined && time.scrollWidth > time.clientWidth + 1;
          if ((timeBox && timeBox.right > box.right + 1) || (wordsBox && wordsBox.right > box.right + 1) || cut) past.push(`${(li.querySelector('p[id^="web-row-"]')?.textContent ?? '').slice(0, 18)} time +${timeBox ? Math.round(timeBox.right - box.right) : '?'}`);
        }
        return { pane: pane === null ? null : pane.scrollWidth - pane.clientWidth, cards: cards.length, past, edge: Math.round(edge) };
      });
      check(over.cards >= 4, `the grid draws cards at 390 (${over.cards})`);
      check(over.pane !== null && over.pane <= 1, `the page pane does not scroll sideways at 390 (${over.pane}px over)`);
      check(over.past.length === 0, `no card's words line or age reaches past its card (${over.past.slice(0, 3).join(' | ') || 'none'})`);
      if (SHOTS) {
        // the cards with a kind word (an article, a paper, a book) are the longest words lines: bring the first into view
        await page.evaluate(() => document.querySelector('li[data-view="grid"] [data-card-kind]')?.closest('li')?.scrollIntoView({ block: 'center' }));
        await page.waitForTimeout(500);
        await page.screenshot({ path: join(SHOTS, `card390-${theme}-${setting}.png`) });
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
