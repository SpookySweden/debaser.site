/* THE NEW EVENING ON THE BUILT PAGE, in a real browser on mock data: over the second world of EN DANKOR (two suns) and of EN RHEEN (one, deep air), the site's own clock running, a picture every few seconds for a minute, toward the sun and with one's back to it.
     node Temp/SECOND-SUNS/page-door.cjs && node Temp/run-mock-drive.cjs Temp/SECOND-SUNS/page-evening.cjs --built --place 0|1 --out <folder>      (GitHub only: the door is a throwaway) */
'use strict';
const fs = require('node:fs'), path = require('node:path'), { chromium } = require('playwright-core'), sharp = require('sharp'), { findChrome } = require('../../scripts/browser.cjs');
const opt = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; }, BASE = opt('base'), OUT = opt('out', 'Temp/page-evening'), place = Number(opt('place', 0)), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const P = [{ name: 'two-suns', sys: 180, world: 1, ups: [9, 7], toward: 1, within: 60 }, { name: 'one-sun', sys: 264, world: 1, ups: [9], toward: 0, within: 0 }][place];
const [WIDE, TALL] = [1920, 1080], shift = (by) => { const real = Date.now.bind(Date); Date.now = () => real() + by; };
setTimeout(() => { console.error('PAGE stopped at its limit'); process.exit(3); }, 9 * 60_000).unref(); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const epoch = Number(eval(/CYCLE_EPOCH = ([^;]+);/.exec(fs.readFileSync('app/lib/backdrops/cyclical/cycle.ts', 'utf8'))[1])), by = epoch + 200.3 * 3_600_000 - Date.now(), errors = [];
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--no-first-run', '--hide-scrollbars', '--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const context = await browser.newContext({ viewport: { width: WIDE, height: TALL } });
  // (The page's opening as SHIPPER's rides have it: what is said to a thread is kept till its clock is set.)
  await context.addInitScript(() => { localStorage.setItem('debaser.site.theme.v3', 'signal'); localStorage.setItem('debaser.site.backdrop.v3', 'cyclical'); localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ _d: 4, minutes: 60, detail: 'high', cell: 4, colours: 'true' }));
    const Real = window.Worker; window.Worker = class extends Real { constructor(...a) { super(...a); this.addEventListener('message', (ev) => { if (ev.data?.type === 'failed') window.__failed = String(ev.data.message); if (ev.data?.type === 'drawn') window.__drawn = (window.__drawn ?? 0) + 1; }); const kept = [];
      this.postMessage = (...all) => (window.__clockSet === true ? Real.prototype.postMessage.apply(this, all) : void kept.push(all)); const go = setInterval(() => { if (window.__clockSet !== true) return; clearInterval(go); for (const all of kept.splice(0)) Real.prototype.postMessage.apply(this, all); }, 10); setTimeout(() => (window.__clockSet = true), 15_000); } }; });
  await context.addInitScript(shift, by); await context.route(/supabase\.co|api\.debaser\.site/, (r) => r.abort());
  const page = await context.newPage(); page.on('pageerror', (e) => errors.push(String(e)));
  let stage = { dot: 11, sys: P.sys, world: P.world, ups: P.ups, toward: P.toward, within: P.within, away: false, tilt: 0.12, serial: 0 };
  const give = (w) => w.evaluate((s) => void (globalThis.__debaserStage = s), stage).catch(() => {});
  page.on('console', (m) => { if (m.type() === 'error') console.log(`PAGE console: ${m.text().slice(0, 300)}`); });
  page.on('worker', (w) => w.evaluate(shift, by).then(() => give(w)).catch(() => {}).then(() => page.evaluate(() => void (window.__clockSet = true)).catch(() => {})));
  const says = async () => { for (const w of [...page.workers(), page]) { const v = await w.evaluate(() => globalThis.__debaserStageSays ?? null).catch(() => null); if (v?.rung !== undefined) return v; } return null; };
  await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 180_000 }); await page.waitForSelector('.backdrop-canvas', { timeout: 60_000 });
  await page.waitForFunction(() => document.documentElement.getAttribute('data-gate') !== 'up', null, { timeout: 60_000 }).catch(() => {});
  await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on')); await page.addStyleTag({ content: '.bars-foot, .dock { visibility: hidden !important }' }); await page.mouse.move(WIDE - 30, TALL / 2);
  for (let k = 0; k < 6; k += 1) { await sleep(2500); console.log(`PAGE ${(k + 1) * 2.5} s: ${page.workers().length} threads, ${JSON.stringify(await page.evaluate(() => ({ drawn: window.__drawn ?? 0, failed: window.__failed ?? null, set: window.__clockSet ?? false })))}, ${JSON.stringify(await says())}`); }
  const until = async (ok, what, sec) => { for (let k = 0; k < sec * 4; k += 1) { const s = await says(); if (s !== null && ok(s)) return s; await sleep(250); } await page.screenshot({ path: path.join(OUT, `${P.name}-stuck.png`) }); throw new Error(`${what}: ${JSON.stringify(await says())}`); };
  await until((s) => s.serial === 0, 'never stood on the world', 150);
  // (The ground and its clouds are made in the first seconds.)
  await sleep(12_000);
  for (const [turn, away] of [['toward', false], ['away', true]]) {
    stage = { ...stage, away, serial: stage.serial + 1 }; for (const w of [...page.workers(), page]) await give(w);
    const began = await until((s) => s.serial === stage.serial, 'never turned', 30); await sleep(1500);
    const from = Date.now(), all = [];
    for (let k = 0; k < 16; k += 1) {
      while (Date.now() < from + k * 4000) await sleep(50);
      const s = await says(), file = path.join(OUT, `${P.name}-${turn}-${String(k).padStart(2, '0')}.png`), shot = await page.screenshot(); fs.writeFileSync(file, shot);
      // (The light of the sky: the top fifth, the middle one, and the strip over the land, of 255.)
      const light = async (a, b) => { const { data } = await sharp(shot).extract({ left: 0, top: Math.round(TALL * a), width: WIDE, height: Math.round(TALL * (b - a)) }).removeAlpha().resize(1, 1, { fit: 'fill', kernel: 'lanczos3' }).raw().toBuffer({ resolveWithObject: true }); return [...data].join('/'); };
      console.log(`PAGE ${P.name} ${turn} ${k * 4} s, ${s.name}: suns ${s.suns.map((x) => x.toFixed(1)).join(' and ')} up; top ${await light(0.04, 0.2)}, middle ${await light(0.35, 0.5)}, low ${await light(0.6, 0.7)}`); all.push({ file, s });
    }
    void began;
    const tiles = await Promise.all(all.map(({ file }) => sharp(file).resize(640, 360, { kernel: 'nearest' }).toBuffer()));
    await sharp({ create: { width: 4 * 648 - 8, height: 4 * 368 - 8, channels: 3, background: '#0a0b0d' } }).composite(tiles.map((input, k) => ({ input, left: (k % 4) * 648, top: Math.floor(k / 4) * 368 }))).png().toFile(path.join(OUT, `sheet-${P.name}-${turn}.png`));
  }
  console.log(`PAGE errors on the page: ${errors.length === 0 ? 'none' : errors.join(' | ')}`); await browser.close(); process.exit(errors.length === 0 ? 0 : 1);
})().catch((e) => { console.error(`PAGE stopped: ${e?.stack ?? e}`); process.exit(1); });
