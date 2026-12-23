#!/usr/bin/env node
/**
 * FOUR WAYS OF SEEING, the switch, in a real browser (OMEGA, nothing live):
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-seen-in.cjs
 *
 *   1. OMEGA opens in NATURAL: for somebody new, and for somebody whose copy from before moved other settings; rainbow picked stays rainbow.
 *   2. The corner's last line says what you look through; a press on it, and V, go on to the next, all the way round; each picture differs.
 *   3. V typed into a box of words changes nothing.
 *   4. The line is whole on the screen, and takes a press where the rest of the corner lets one through.
 *   5. What was chosen is there after a reload.
 *   6. No picture stalls while it passes over: the longest gap between two pictures, against the longest of the second before (said; judged at home).
 */
const path = require('node:path');
const { mkdirSync } = require('node:fs');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const at = process.argv.indexOf('--base');
const BASE = at >= 0 ? process.argv[at + 1] : null;
if (BASE === null) {
  console.error('drive-seen-in: run it as `node Temp/run-mock-drive.cjs scripts/drive-seen-in.cjs`');
  process.exit(2);
}
setTimeout(() => {
  console.error('drive-seen-in: stopped at its 6-minute limit');
  process.exit(3);
}, 6 * 60_000).unref();
const SHOTS = path.join(__dirname, '..', 'Temp', 'shots');
mkdirSync(SHOTS, { recursive: true });
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
let bad = 0;
const say = (right, text) => {
  if (!right) bad += 1;
  console.log(`  ${right ? 'ok  ' : 'BAD '} ${text}`);
};
const STORED = 'debaser.site.backdrop.cyclical.v1';

const HOUR = 3_600_000;
const CYCLE_EPOCH = (() => {
  const said = /export const CYCLE_EPOCH = ([^;]+);/.exec(require('node:fs').readFileSync(path.join(__dirname, '..', 'app/lib/backdrops/cyclical/cycle.ts'), 'utf8'));
  return Number(eval(said[1]));
})();

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), args: ['--use-angle=swiftshader'] });
  const errors = [];
  /** OMEGA with this stored copy of its settings (null: none), the page's own furniture away. */
  const open = async (stored, still = false) => {
    const context = await browser.newContext({ viewport: { width: 1366, height: 768 }, ...(still ? { reducedMotion: 'reduce' } : {}) });
    await context.addInitScript(([key, copy]) => {
      localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
      if (copy !== null && localStorage.getItem(key) === null) localStorage.setItem(key, copy);
    }, [STORED, stored === null ? null : JSON.stringify(stored)]);
    await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
    // (Motion off: at a third of a cycle, always. Near a cycle's end there is all but nothing on the screen to tell one picture from another by.)
    if (still) await context.clock.setFixedTime(CYCLE_EPOCH + (Math.floor((Date.now() - CYCLE_EPOCH) / HOUR) + 1 / 3) * HOUR);
    const page = await context.newPage();
    page.on('pageerror', (error) => errors.push(String(error)));
    await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 180000 });
    await page.waitForSelector('[data-seen-in]', { timeout: 90000 });
    await page.waitForFunction(() => document.documentElement.getAttribute('data-gate') !== 'up', null, { timeout: 60000 }).catch(() => {});
    await page.evaluate(() => { document.documentElement.setAttribute('data-site-hidden', 'on'); document.activeElement?.blur?.(); });
    await sleep(2500);
    return { context, page };
  };
  const words = (page) => page.evaluate(() => document.querySelector('[data-seen-in]')?.textContent ?? null);
  const way = (page) => page.evaluate(() => document.querySelector('[data-seen-in]')?.getAttribute('data-seen-in') ?? null);

  console.log('\nWho opens in what');
  for (const [who, stored, wants] of [
    ['somebody whose copy moved other settings', { _d: 3, stars: 120, sky: 70 }, 'SEEN IN NATURAL. RED IS HYDROGEN'],
    ['somebody who picked rainbow', { _d: 3, colours: 'rainbow' }, 'SEEN IN PICKED COLOURS'],
  ]) {
    const { context, page } = await open(stored);
    say((await words(page)) === wants, `${who}: ${await words(page)}`);
    await context.close();
  }

  const { context, page } = await open(null);
  console.log('\nThe switch');
  say((await words(page)) === 'SEEN IN NATURAL. RED IS HYDROGEN', `somebody new: ${await words(page)}`);
  const shot = (name) => page.screenshot({ path: path.join(SHOTS, `seen-in-${name}.png`) });
  const pictures = [await shot('natural')];
  // The longest wait between two pictures of the page over a stretch.
  const gaps = (ms) => page.evaluate((over) => new Promise((done) => { let last = performance.now(); let most = 0; const from = last; const tick = (now) => { most = Math.max(most, now - last); last = now; if (now - from < over) requestAnimationFrame(tick); else done(most); }; requestAnimationFrame(tick); }), ms);
  const calm = await gaps(1500);
  const box = await page.locator('[data-seen-in]').boundingBox();
  say(box !== null && box.x >= 0 && box.y >= 0 && box.x + box.width <= 1366 && box.y + box.height <= 768, `the line is whole on the screen (${JSON.stringify(box)})`);
  const under = await page.evaluate(({ x, y }) => { const key = document.elementFromPoint(x, y); const title = document.querySelector('[data-cyclical-title]').getBoundingClientRect(); const above = document.elementFromPoint(title.x + 4, title.y + 4); return [key?.hasAttribute('data-seen-in') ?? false, above?.closest('[data-cyclical-readout]') === null]; }, { x: box.x + box.width / 2, y: box.y + box.height / 2 });
  say(under[0] && under[1], 'it takes a press, and the words over it let one through');
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  const busy = await gaps(1200);
  say((await way(page)) === 'gases', `a press: ${await words(page)}`);
  console.log(`  note the longest gap between two pictures: ${calm.toFixed(0)} ms before, ${busy.toFixed(0)} ms as it passed over`);
  await sleep(800);
  pictures.push(await shot('gases'));
  say(await page.evaluate(() => document.activeElement === document.body), 'the press gives the page its keys back (ESC, the arrows, + and -)');
  await page.keyboard.press('v');
  await sleep(1500);
  say((await way(page)) === 'heat', `V: ${await words(page)}`);
  pictures.push(await shot('heat'));
  await page.keyboard.press('v');
  await sleep(1500);
  say((await way(page)) === 'weight', `V: ${await words(page)}`);
  pictures.push(await shot('weight'));
  say(new Set(pictures.map((p) => p.toString('base64'))).size === 4, 'four different pictures');

  console.log('\nWords typed are words');
  await page.evaluate(() => { const box = document.createElement('input'); box.id = 'typing'; document.body.append(box); box.focus(); });
  await page.keyboard.type('vvv');
  await sleep(300);
  say((await way(page)) === 'weight' && (await page.evaluate(() => document.getElementById('typing').value)) === 'vvv', 'V in a box of words changes nothing');
  await page.evaluate(() => document.getElementById('typing').remove());

  console.log('\nAfter a reload');
  await page.reload({ waitUntil: 'load', timeout: 180000 });
  await page.waitForSelector('[data-seen-in]', { timeout: 90000 });
  say((await way(page)) === 'weight', `still ${await words(page)}`);
  await page.evaluate(() => document.activeElement?.blur?.());
  await page.keyboard.press('v');
  await sleep(500);
  say((await way(page)) === 'natural', 'V from the last is the first again');
  await context.close();

  console.log('\nMotion off');
  {
    const { context: calmContext, page: calmPage } = await open(null, true);
    // (The one still picture itself, on the page and not in a thread.) W shows the WHOLE universe: every other way of seeing and home again is still that
    // same chart, where a world made afresh for each press would be back on the web.
    const grab = () => calmPage.evaluate(() => { const canvas = document.querySelector('[data-backdrop-scene="cyclical"] canvas'); return Array.from(new Uint32Array(canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data.buffer)); });
    const alike = (a, b) => a.filter((c, i) => c === b[i]).length / a.length;
    const web = await grab();
    await calmPage.keyboard.press('w');
    await sleep(1500);
    const first = await grab();
    let [ways, other] = [0, 1];
    do { await calmPage.keyboard.press('v'); await sleep(900); ways += 1; if (ways === 1) other = alike(first, await grab()); } while ((await way(calmPage)) !== 'natural' && ways < 9);
    const same = alike(first, await grab());
    const moved = alike(first, web);
    say(ways > 2 && moved < 0.97 && other < 0.995 && same > 0.99, `every way of seeing and home again keeps your place (${ways} presses; the chart ${moved.toFixed(3)} like the web, ${other.toFixed(3)} like itself in another way, ${same.toFixed(3)} home again)`);
    await calmContext.close();
  }
  await browser.close();
  say(errors.length === 0, `no errors on the page${errors.length > 0 ? `: ${errors.slice(0, 3).join(' | ')}` : ''}`);
  console.log(bad === 0 ? '\ndrive-seen-in: all held' : `\ndrive-seen-in: ${bad} BAD`);
  process.exit(bad === 0 ? 0 : 1);
})();
