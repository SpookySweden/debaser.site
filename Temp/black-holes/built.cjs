// THE BUILT PAGE with the holes as they are in this tree: builds, starts, opens OMEGA in a browser at a chosen universe and minute, takes the whole map, rolls in with the wheel on a hole and takes that. Only on GitHub (it builds in the folder it stands in).
//   node Temp/black-holes/built.cjs <universe> <minute> <feeding | meeting> [wheel steps]
'use strict';
const { spawn, spawnSync } = require('node:child_process');
const fs = require('node:fs'), path = require('node:path');
const [N, M, what, steps = '11'] = process.argv.slice(2);
if (process.env.FLEET !== '1') { console.log('only on GitHub'); process.exit(1); }
const { page: sky, pairAt, png } = require('./kit.cjs');
void png;
const p = sky(true, Number(N), Number(M) - 0.05);
p.go(Number(M), null);
const { cycle, rails } = p.state.cosmos;
const near = (d, span) => d - span * Math.round(d / span);
/** Where it is on the map at a share of the cycle. */
let spot;
if (what === 'meeting') {
  const u = p.map.bodiesOf(cycle).unions.reduce((a, b) => (Math.abs(a.at - M / 60) < Math.abs(b.at - M / 60) ? a : b));
  spot = (f) => pairAt(p.map, cycle, u, f);
} else {
  let best = [-1, -1];
  for (let k = 0; k < cycle.holes.length; k += 1) {
    let fed = 0;
    for (let i = 0; i < cycle.matter.n; i += 1) if (cycle.owner[i] === k && cycle.swallow[i] <= rails.f && cycle.swallow[i] > rails.f - 0.045) fed += 1;
    const alone = cycle.holes.every((_, q) => q === k || !(rails.holeMass[q] > 0) || Math.hypot(near(rails.holeX[q] - rails.holeX[k], 1), near(rails.holeY[q] - rails.holeY[k], 0.5)) > 0.04);
    if (alone && rails.holeMass[k] > 2 && fed > best[1]) best = [k, fed];
  }
  spot = () => ({ x: rails.holeX[best[0]], y: rails.holeY[best[0]] });
}
const { refocus, LIFT } = p.own.lib('cyclical/lift.ts');
const env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_ANON_KEY: '', NEXT_PUBLIC_AUTH_BACKEND: 'mock' };
for (const one of 'AQUARIUM BEATBOX BOOKS COMIC COMMS DOCS FORUM GAMES HISTORY LEAGUEBOT LETTERS LORE MEDIA MUSIC NOTIFICATIONS PROFILE_CHARACTER PROFILE RECOMMENDATIONS SEEING WATCH WEB WINDOWS'.split(' ')) env[`NEXT_PUBLIC_${one}_DATA_SOURCE`] = 'mock';
const next = path.join('node_modules', 'next', 'dist', 'bin', 'next');
const built = spawnSync(process.execPath, [next, 'build'], { env, encoding: 'utf8', maxBuffer: 1e9 });
if (built.status !== 0) { console.log((built.stdout + built.stderr).slice(-3000)); process.exit(1); }
const site = spawn(process.execPath, [next, 'start', '-p', '4577'], { env, stdio: 'ignore' });
(async () => {
  for (let n = 0; n < 60; n += 1) { try { if ((await fetch('http://localhost:4577/forum')).ok) break; } catch { /* not up yet */ } await new Promise((r) => setTimeout(r, 1000)); }
  const { chromium } = require('playwright-core');
  const browser = await chromium.launch({ executablePath: ['/usr/bin/google-chrome', '/usr/bin/chromium'].find((c) => fs.existsSync(c)), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars'] });
  const [W, H] = [1200, 646];
  const context = await browser.newContext({ viewport: { width: W, height: H } });
  const errors = [];
  const length = 3_600_000, epoch = Date.UTC(2026, 11, 5), by = epoch + (Number(N) + Number(M) / 60) * length - Date.now() - 12_000;
  const shift = (ms) => { const real = Date.now.bind(Date); Date.now = () => real() + ms; };
  await context.addInitScript(shift, by);
  await context.addInitScript(() => {
    localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
    localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ _d: 4, minutes: 60, detail: 'high', cell: 2, colours: 'true' }));
    const Real = window.Worker;
    window.Worker = class extends Real {
      constructor(...args) {
        super(...args);
        this.addEventListener('message', (e) => { if (e.data?.type === 'drawn') window.__drawn = (window.__drawn ?? 0) + 1; if (e.data?.type === 'failed') console.error(`THE SKY FAILED: ${e.data.message}`); });
        const kept = [];
        this.postMessage = (message, ...rest) => (window.__clockSet === true ? Real.prototype.postMessage.call(this, message, ...rest) : void kept.push([message, ...rest]));
        const go = setInterval(() => { if (window.__clockSet !== true) return; clearInterval(go); for (const each of kept.splice(0)) Real.prototype.postMessage.call(this, ...each); }, 10);
        setTimeout(() => (window.__clockSet = true), 15_000);
      }
    };
  });
  await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && /SKY FAILED|SyntaxError|ChunkLoad/.test(m.text()) && errors.push(m.text()));
  page.on('worker', (w) => w.evaluate(shift, by).then(() => w.evaluate(() => void (globalThis.__debaserDriveSeen = {}))).catch(() => {}).then(() => page.evaluate(() => void (window.__clockSet = true)).catch(() => {})));
  await page.goto('http://localhost:4577/forum', { waitUntil: 'load', timeout: 120_000 }).catch((e) => errors.push(e.message));
  await page.waitForSelector('.backdrop-canvas', { timeout: 40_000 }).catch(() => errors.push('no sky on the page'));
  await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on')).catch(() => {});
  await page.waitForFunction(() => (window.__drawn ?? 0) >= 60, null, { timeout: 90_000 }).catch(() => errors.push('no sixty pictures'));
  const seen = async () => { for (const w of page.workers()) { const v = await w.evaluate(() => globalThis.__debaserDriveSeen?.cyclical ?? null).catch(() => null); if (v !== null) return v; } return null; };
  fs.mkdirSync('Temp/bh-out', { recursive: true });
  await page.screenshot({ path: `Temp/bh-out/built-${what}-map.png` });
  const aim = async () => {
    const v = await seen();
    if (v === null) { errors.push('the sky says nothing of itself'); return null; }
    const at = spot(v.f);
    const z = refocus(v.cam.z, v.cam.lift ?? 0, LIFT.floor) ?? v.cam.z;
    const s = Math.max(W, H / 0.5) * z * p.own.spreadAt(v.f);
    return { v, x: W / 2 + near(at.x - v.cam.x, 1) * s, y: H / 2 + near(at.y - v.cam.y, 0.5) * s };
  };
  for (let n = 0; n < Number(steps); n += 1) {
    const to = await aim();
    if (to === null) break;
    await page.mouse.move(Math.min(W - 5, Math.max(5, to.x)), Math.min(H - 5, Math.max(5, to.y)));
    await page.mouse.wheel(0, -120);
    await page.waitForTimeout(700);
  }
  await page.waitForTimeout(1500);
  const end = await aim();
  await page.screenshot({ path: `Temp/bh-out/built-${what}-near.png` });
  console.log(`FLOWS built ${what}: universe ${end?.v.n} at ${(end?.v.f * 60).toFixed(2)}, zoom ${end?.v.cam.z.toFixed(2)}, the hole at ${end?.x.toFixed(0)}, ${end?.y.toFixed(0)} of ${W} x ${H}; ${await page.evaluate(() => window.__drawn)} pictures; errors: ${errors.join(' | ') || 'none'}`);
  await browser.close();
  site.kill();
  process.exit(errors.length > 0 ? 1 : 0);
})().catch((e) => { site.kill(); console.log(e.stack); process.exit(1); });
