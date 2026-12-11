// node Temp/run-mock-drive.cjs Temp/dark-matter/drive.cjs: one look at the dark matter unseen in a real browser, for somebody
// to look at: the widest view as the page opens, dragged; zoomed in, dragged; rolled right in; then a cycle's end and the next
// one's opening as they run (about four minutes). Pictures in Temp/browse/dark-matter, and the sky's own frame times.
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..', '..');
const OUT = path.join(ROOT, 'Temp', 'omega-journey-out');
const SHOTS = path.join(ROOT, 'Temp', 'browse', 'dark-matter');
const BASE = process.argv[process.argv.indexOf('--base') + 1];
const [WIDE, TALL] = [1920, 1080];
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
setTimeout(() => process.exit(3), 12 * 60_000).unref();
fs.mkdirSync(SHOTS, { recursive: true });
execFileSync(process.execPath, [path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc'), 'app/lib/backdrops/cyclical/cycle.ts', '--outDir', OUT, '--module', 'commonjs', '--target', 'es2020', '--skipLibCheck'], { cwd: ROOT, stdio: 'inherit' });
const C = require(path.join(OUT, 'cycle.js'));
const { chromium } = require('playwright-core');
const { findChrome } = require(path.join(ROOT, 'scripts', 'browser.cjs'));
const shiftClock = (by) => {
  const real = Date.now.bind(Date);
  Date.now = () => real() + by;
};
function overhear() {
  window.__gaps = [];
  const Real = window.Worker;
  window.Worker = class extends Real {
    constructor(...args) {
      super(...args);
      let last = 0;
      this.addEventListener('message', (event) => {
        if (event.data?.type !== 'drawn') return;
        const now = performance.now();
        if (last > 0) window.__gaps.push(now - last);
        last = now;
      });
    }
  };
}

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), args: ['--use-angle=d3d11'] });
  /** The page, its clock at point `f` of the next cycle. */
  const open = async (f) => {
    const n = C.cycleAt(Date.now(), 60).n + 1;
    const clockBy = C.CYCLE_EPOCH + (n + f) * 3_600_000 - Date.now();
    const context = await browser.newContext({ viewport: { width: WIDE, height: TALL } });
    await context.addInitScript(() => {
      localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
      localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ detail: 'high' }));
    });
    await context.addInitScript(shiftClock, clockBy);
    await context.addInitScript(overhear);
    await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(String(error)));
    page.on('worker', (worker) => worker.evaluate(shiftClock, clockBy).catch(() => {}));
    await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 180000 });
    await page.waitForSelector('.backdrop-canvas', { timeout: 60000 });
    await page.waitForFunction(() => document.documentElement.getAttribute('data-gate') !== 'up', null, { timeout: 60000 }).catch(() => {});
    await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on'));
    await page.mouse.move(WIDE / 2, TALL / 2);
    await sleep(4000);
    const at = () => C.cycleAt(Date.now() + clockBy, 60);
    const shot = async (name) => {
      const times = await page.evaluate(() => window.__gaps.splice(0));
      times.sort((a, b) => a - b);
      const label = await page.evaluate(() => ['title', 'galaxy', 'where'].map((x) => document.querySelector(`[data-cyclical-${x}]`)?.textContent).filter(Boolean).join(' | '));
      console.log(name.padEnd(14), `cycle ${at().n - n} at ${at().f.toFixed(4)}`, `frames ${times.length}, the middle ${(times[times.length >> 1] ?? 0).toFixed(1)} ms, 95th ${(times[Math.floor(times.length * 0.95)] ?? 0).toFixed(1)}`, '|', label);
      await page.screenshot({ path: path.join(SHOTS, `${name}.png`) });
    };
    const drag = async (dx, dy, name) => {
      await page.mouse.move(700, 420);
      await page.mouse.down();
      for (let k = 1; k <= 60; k += 1) {
        await page.mouse.move(700 + (dx * k) / 60, 420 + (dy * k) / 60);
        await sleep(16);
      }
      await shot(name);
      await page.mouse.up();
      await sleep(1200);
    };
    const roll = async (times, inward) => {
      for (let k = 0; k < times; k += 1) {
        await page.mouse.wheel(0, inward ? -100 : 100);
        await sleep(120);
      }
      await sleep(1500);
    };
    return { page, context, shot, drag, roll, at, errors, n };
  };

  const one = await open(0.4);
  await sleep(2000);
  await one.shot('1-widest');
  await one.drag(360, 120, '2-widest-dragged');
  await one.page.mouse.move(WIDE / 2, TALL / 2);
  await one.roll(8, true);
  await one.shot('3-near');
  await one.drag(500, 200, '4-near-dragged');
  await one.page.mouse.move(WIDE / 2, TALL / 2);
  await one.roll(6, true);
  await one.shot('5-nearer');
  await one.roll(4, true);
  await one.shot('6-last-of-web');
  await one.roll(40, false);
  await one.shot('7-widest-again');
  console.log('errors', one.errors.length, one.errors.slice(0, 2).join(' / '));
  await one.context.close();

  const two = await open(0.986);
  for (const [cycle, f, name] of [[0, 0.99, 'end-1'], [0, 0.9965, 'end-2'], [0, 0.9993, 'end-3-black'], [1, 0.0005, 'open-0-beat'], [1, 0.003, 'open-1'], [1, 0.008, 'open-2'], [1, 0.016, 'open-3'], [1, 0.026, 'open-4'], [1, 0.037, 'open-5'], [1, 0.047, 'open-6-sealed']]) {
    while (two.at().n - two.n + two.at().f < cycle + f) await sleep(100);
    await two.shot(name);
  }
  console.log('errors', two.errors.length, two.errors.slice(0, 2).join(' / '));
  await browser.close();
  process.exit(0);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
