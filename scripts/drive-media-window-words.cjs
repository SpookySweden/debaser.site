/*
 * The dock MEDIA WINDOW's cards say what they are, as the page's cards do (MEDIA redesign phase 6, l2-mediawindow-1). Mock data:
 *   node Temp/run-mock-drive.cjs scripts/drive-media-window-words.cjs [--shots]
 *   1. every card's words line is the shared rule (app/lib/web/card-words.ts): the kind word first where the picture does not say it, no word
 *      twice (PODCAST PODCAST), no made-up words (undefined, NaN, null), an age like "2 yr" or ● LIVE at the end;
 *   2. a search that finds nothing says so with what to do (role=status), the window stays whole;
 *   3. keyboard: Tab reaches a card's title key, an arrow moves to the next card, Enter-free (nothing is played);
 *   4. at the normal size and narrow: nothing scrolls sideways, the words line stays one line (it truncates, it does not wrap).
 * `--shots` keeps pictures in Temp/l2/shots/ (mediawindow-words-<state>-<normal|narrow>.png). Narrow = the window dragged in by its left edge.
 */
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { close, goto, open } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const BASE = opt('--base', 'http://localhost:3362');
const SHOTS = args.includes('--shots') ? join('Temp', 'l2', 'shots') : null;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const WIN = '[data-dock-window="media-medium"]';

let failed = 0;
const check = (ok, what) => {
  if (!ok) failed += 1;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}`);
};
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const cards = (page) =>
  page.$$eval(`${WIN} [data-media-card]`, (list) =>
    list.map((li) => ({
      id: li.getAttribute('data-media-card'),
      words: (() => { const w = li.querySelector('[data-media-card-words]'); return w === null ? null : [...w.children].map((c) => c.textContent.replace(/^· /, '').trim()).join(' · '); })(),
      lines: (() => {
        const w = li.querySelector('[data-media-card-words]');
        return w === null ? 0 : Math.round(w.getBoundingClientRect().height / parseFloat(getComputedStyle(w).lineHeight || '16'));
      })(),
    })),
  );

(async () => {
  await fetch(`${BASE}/forum`, { signal: AbortSignal.timeout(300_000) }).then((answer) => answer.text());
  for (const width of ['normal', 'narrow']) {
    console.log(`${width}:`);
    const session = await open({ size: [1366, 900], reducedMotion: true });
    const { page } = session;
    await page.addInitScript(() => {
      try {
        window.localStorage.setItem('debaser.lost-account.never.v1', '1');
        window.localStorage.setItem('debaser.tour.v2', 'skipped');
      } catch {}
    });
    await page.route((url) => url.hostname !== 'localhost', (route) => route.abort().catch(() => {}));
    await goto(page, `${BASE}/forum`, { settle: 3000, timeout: 90000 });
    await page.waitForSelector('[data-dock-key][aria-label^="MEDIA"]', { timeout: 90000 });
    // The first dev compile of the window can take a while: press the dock key again until the window is there, then wait for its cards.
    for (let attempt = 0; attempt < 10 && (await page.$(WIN)) === null; attempt += 1) {
      await page.click('[data-dock-key][aria-label^="MEDIA"]').catch(() => {});
      await sleep(3000);
    }
    await page.waitForSelector(`${WIN} [data-media-card]`, { timeout: 120000 }).catch(() => {});
    await sleep(2500);
    if (width === 'narrow') {
      // The window narrowed by its left edge, as a person does (about 260 px in): the cards narrow inside it.
      const box = await page.$eval(WIN, (node) => node.getBoundingClientRect().toJSON());
      const y = box.top + box.height / 2;
      await page.mouse.move(box.left + 1, y);
      await page.mouse.down();
      await page.mouse.move(box.left + 130, y, { steps: 4 });
      await page.mouse.move(box.left + 260, y, { steps: 4 });
      await page.mouse.up();
      await sleep(1500);
    }
    const list = await cards(page);
    console.log(`  -- ${list.length} cards`);
    check(list.length >= 6, `the window draws cards (${list.length})`);
    const KINDS = ['BOOK', 'PAPER', 'NEWS', 'LONG READ', 'TECH', 'ARTICLE'];
    const withWords = list.filter((c) => c.words !== null);
    check(withWords.length === list.length, 'every card has its words line');
    check(withWords.every((c) => !/undefined|NaN|null|Infinity/.test(c.words)), 'no made-up words in any line');
    check(withWords.every((c) => { const p = c.words.split(' · ').map((x) => x.toUpperCase()); return new Set(p).size === p.length; }), 'no word is said twice in a line (PODCAST PODCAST)');
    check(withWords.every((c) => { const p = c.words.split(' · '); const at = p.findIndex((x) => KINDS.includes(x)); return at === -1 || at === 0; }), 'a kind word, where there is one, leads the line');
    check(withWords.every((c) => /(\d+ (min|h|d|mo|yr)|● LIVE)$/.test(c.words) || !/\d/.test(c.words.split(' · ').pop())), 'the age, where it is said, is short ("2 yr") or LIVE');
    check(withWords.every((c) => c.lines <= 1), 'the words stay on one line (they truncate)');
    // Fits inside its card: the line's right edge is never past the card's, and its parts truncate (an ellipsis) rather than wrap or overflow.
    const fit = await page.$$eval(`${WIN} [data-media-card]`, (all) => all.map((li) => {
      const w = li.querySelector('[data-media-card-words]');
      if (w === null) return true;
      const a = w.getBoundingClientRect(); const b = li.getBoundingClientRect();
      return a.right <= b.right + 1 && w.scrollWidth <= w.clientWidth + 1;
    }));
    check(fit.every(Boolean), 'the words line fits inside its card at this size (no overflow)');
    // What keeps its whole width (the kind word, the age, LIVE: data-words-whole) is never cut at this size, however narrow the window is dragged.
    const wholeCut = await page.$$eval(`${WIN} [data-words-whole]`, (spans) => spans.filter((span) => span.scrollWidth > span.clientWidth + 1 || span.getBoundingClientRect().width < 8).length);
    const wholeCount = await page.$$eval(`${WIN} [data-words-whole]`, (spans) => spans.length);
    check(wholeCount > 0 && wholeCut === 0, `the kind word, the age and LIVE keep their whole width (${wholeCount} of them, ${wholeCut} cut)`);
    const sideways = await page.evaluate((win) => { const f = document.querySelector(win); const s = f?.querySelector('[data-media-window-scroll]'); return s ? s.scrollWidth > s.clientWidth + 1 : false; }, WIN);
    check(!sideways, 'nothing in the window scrolls sideways');
    if (SHOTS) await page.screenshot({ path: join(SHOTS, `mediawindow-words-cards-${width}.png`) });
    // keyboard: Tab reaches a title key; an arrow moves to the next card
    await page.focus(`${WIN} [data-media-window-search] input`);
    let reached = false;
    for (let i = 0; i < 40 && !reached; i += 1) {
      await page.keyboard.press('Tab');
      reached = await page.evaluate(() => document.activeElement?.hasAttribute('data-media-card-title-key') === true);
    }
    check(reached, "Tab reaches a card's title key");
    const first = await page.evaluate(() => document.activeElement?.closest('[data-media-card]')?.getAttribute('data-media-card') ?? null);
    await page.keyboard.press('ArrowRight');
    await sleep(300);
    const next = await page.evaluate(() => document.activeElement?.closest('[data-media-card]')?.getAttribute('data-media-card') ?? null);
    check(first !== null && next !== null && next !== first, 'an arrow key moves to the next card');
    // the empty state
    await page.fill(`${WIN} [data-media-window-search] input`, 'zzqxjvkw');
    await page.press(`${WIN} [data-media-window-search] input`, 'Enter');
    await page.waitForFunction((win) => /NOTHING FOUND/.test(document.querySelector(win)?.textContent ?? ''), WIN, { timeout: 40000 }).catch(() => {});
    const empty = await page.evaluate((win) => { const n = document.querySelector(`${win} [data-media-window-line]`); return n ? { text: n.textContent, role: n.getAttribute('role') } : null; }, WIN);
    check(empty !== null && /NOTHING FOUND/.test(empty.text) && /TRY OTHER WORDS/.test(empty.text) && empty.role === 'status', `a search that finds nothing says what to do, as a status (${empty?.text})`);
    if (SHOTS) await page.screenshot({ path: join(SHOTS, `mediawindow-words-empty-${width}.png`) });
    await close(session);
  }
  console.log(failed === 0 ? 'all held' : `${failed} FAILED`);
  process.exit(failed === 0 ? 0 : 1);
})().catch((error) => {
  console.error(`DRIVE FAILED: ${error.message}`);
  process.exit(1);
});
