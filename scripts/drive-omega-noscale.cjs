#!/usr/bin/env node
/**
 * CYCLICAL OMEGA, NO SCALE (2026-12-22): the corner readout and SANDBOX's strip through the end of a cycle and the start of
 * one, as the page shows them, on a local dev server on mock data only (it signs nobody in, and nothing may reach the live
 * database).
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-omega-noscale.cjs
 *
 * SANDBOX at x1, scrubbed to ten moments from POINT B round to THE DARK AGES: at each the corner's clock line, distance line,
 * width line and time scale, and the strip's own words, hold what `measuresAt` (`cosmology.ts`) says there is to give; the
 * title names the act. The corner and the strip at each moment, one under another, go to Temp/browse/noscale/corner.png.
 * (The words at every moment: Temp/check-omega-cosmology.cjs and Temp/check-cyclical-readout.cjs.) It stops itself after 6 minutes.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'Temp', 'omega-noscale-drive');
const SHOTS = path.join(ROOT, 'Temp', 'browse', 'noscale');
const at = process.argv.indexOf('--base');
const BASE = at >= 0 ? process.argv[at + 1] : null;
if (!BASE) {
  console.error('drive-omega-noscale: needs --base (run it through Temp/run-mock-drive.cjs)');
  process.exit(2);
}
setTimeout(() => {
  console.error('drive-omega-noscale: stopped at its 6-minute limit');
  process.exit(3);
}, 6 * 60_000).unref();
execFileSync(process.execPath, [path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc'), '--strictNullChecks', 'app/lib/backdrops/cyclical/cosmology.ts', '--outDir', OUT, '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop'], { cwd: ROOT, stdio: 'inherit' });
const K = require(path.join(OUT, 'cyclical', 'cosmology.js'));
fs.mkdirSync(SHOTS, { recursive: true });

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const MOMENTS = [0.88, 0.94, 0.985, 0.0003, 0.0015, 0.0025, 0.012, 0.0205, 0.075, 0.12];

(async () => {
  const { chromium } = require('playwright-core');
  const { findChrome } = require('./browser.cjs');
  const sharp = require('sharp');
  console.log(`BROWSER DRIVE on ${BASE}`);
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--no-first-run'] });
  try {
    const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
    await context.addInitScript(() => localStorage.setItem('debaser.site.backdrop.v3', 'cyclical'));
    await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(String(error)));
    await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 180000 });
    await page.waitForSelector('[data-cyclical-readout]', { timeout: 60000 });
    await page.addStyleTag({ content: 'nextjs-portal { display: none !important; }' });
    await sleep(3000);
    const SETTINGS = '[data-dock-window="aquarium"]';
    if ((await page.locator(SETTINGS).count()) === 0) await page.evaluate(() => document.querySelector('[data-backdrop-key]').click());
    await page.locator(`${SETTINGS} [data-backdrop-knob="sandbox"]`).click();
    await page.waitForSelector('[data-sandbox-strip]', { timeout: 10000 });
    // x1: the slider at LIVE's tick. (Paused, the time scale and RUNNING say so instead.)
    const slider = page.locator('[data-sandbox-pace]');
    await slider.fill(Number(await slider.getAttribute('data-live-at')).toFixed(4));
    const cells = await page.evaluate(() => {
      const r = document.querySelector('[data-sandbox-cycle]').getBoundingClientRect();
      return { x: r.left, y: r.top, width: r.width, height: r.height };
    });
    const pictures = [];
    for (const f of MOMENTS) {
      const k = K.ACT_SPANS.findIndex((a) => f >= a.from && f < a.to);
      const act = K.ACT_SPANS[k];
      await page.mouse.click(Math.round(cells.x + (cells.width * (k + (f - act.from) / (act.to - act.from))) / K.ACT_SPANS.length), Math.round(cells.y + cells.height / 2));
      await page.waitForFunction((name) => document.querySelector('[data-cyclical-title]')?.textContent.includes(` · ${name}`), act.name, { timeout: 10000 });
      await sleep(700);
      const now = await page.evaluate(() => {
        const text = (s) => document.querySelector(s)?.textContent ?? null;
        const box = (s) => {
          const r = document.querySelector(s).getBoundingClientRect();
          return { x: r.left, y: r.top, width: r.width, height: r.height };
        };
        return { line: text('[data-cyclical-line]'), title: text('[data-cyclical-title]'), clock: text('[data-cyclical-clock]'), where: text('[data-cyclical-where]'), width: text('[data-cyclical-width]'), scale: text('[data-time-scale]'), running: text('[data-sandbox-running]'), behind: text('[data-sandbox-behind]'), corner: box('[data-cyclical-readout]'), strip: box('[data-sandbox-strip]') };
      });
      const m = K.measuresAt(f);
      const what = `f ${f}: ${now.title} | ${now.clock} | ${now.where} | ${now.width} | ${now.scale} | ${now.running} | ${now.behind}`;
      console.log(`      ${what}`);
      const [time, age] = now.clock.split(' · ');
      assert.equal(time !== 'TIME —', m.time, `the time: ${what}`);
      assert.equal(age !== 'AGE —', m.age, `the age: ${what}`);
      assert.equal(now.clock.includes('NO SCALE'), m.noScale, `NO SCALE: ${what}`);
      if (now.width !== null) assert.equal(now.width !== 'WIDTH —', m.size, `the width: ${what}`);
      if (now.where !== null && !now.where.includes('HOME IN VIEW')) assert.equal(/\d LY|N LY/.test(now.where), m.size, `the distances: ${what}`);
      assert.equal(now.scale !== '1 S = —', m.rate, `what a second is worth: ${what}`);
      assert.equal(now.running !== 'RUNNING —', m.rate, `the strip's RUNNING: ${what}`);
      // One line for the view and the width: zoomed out on a 16 by 9 screen the sides are cut off, so 8 ninths of it.
      if (m.size && now.width !== null && K.spreadAt(f) === 1) assert.match(now.width, /^(IN VIEW .* OF|WIDTH) .* · /, `the view and the width: ${what}`);
      // A scrub takes the last act's line down with its title.
      if (now.line !== null) assert.equal(now.line.split(':')[0], act.name, `the line under another act's title: ${now.line} (${what})`);
      if (m.noScale) assert.equal(now.behind, 'NO SCALE', `the strip: ${what}`);
      const shot = await page.screenshot();
      for (const [name, r] of [['corner', now.corner], ['strip', now.strip]]) {
        const clip = { left: Math.max(0, Math.floor(r.x)), top: Math.max(0, Math.floor(r.y)), width: Math.min(name === 'corner' ? 900 : 1920, Math.ceil(r.width)), height: Math.ceil(r.height) };
        pictures.push({ name, height: clip.height, input: await sharp(shot).extract(clip).png().toBuffer() });
      }
    }
    for (const name of ['corner', 'strip']) {
      const rows = pictures.filter((p) => p.name === name);
      let top = 0;
      const composite = rows.map((row) => {
        const placed = { input: row.input, left: 0, top };
        top += row.height + 14;
        return placed;
      });
      await sharp({ create: { width: name === 'corner' ? 900 : 1920, height: top, channels: 3, background: '#556' } }).composite(composite).png().toFile(path.join(SHOTS, `${name}.png`));
    }
    assert.deepEqual(errors, [], 'no page errors');
  } finally {
    await browser.close();
  }
  console.log(`drive-omega-noscale: OK (${MOMENTS.length} moments; Temp/browse/noscale/corner.png and strip.png)`);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
