/*
 * AUTO EVERYWHERE in a real browser: the page, its thread, its canvas. A screen so big (3840 x 2160) that this machine is slow, OMEGA, rolled in to a star.
 *   node Temp/run-mock-drive.cjs Temp/AUTO-EVERYWHERE/drive.cjs [--detail high] [--cell 5] [--wide 1280] [--stay 45]
 * Prints, once a second, where it is, the frame's time, whether bigger dots are asked for, and the canvas's own dot; then out to the web again.
 */
const { chromium } = require('playwright-core');
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; };
const own = { ...(arg('detail') ? { detail: arg('detail') } : {}), ...(arg('cell') ? { cell: Number(arg('cell')) } : {}) };
const wide = Number(arg('wide', 3840)); const tall = Math.round((wide * 9) / 16); const stay = Number(arg('stay', 45));
const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
(async () => {
  const browser = await chromium.launch({ ...(process.platform === 'win32' ? { channel: 'chrome' } : { executablePath: '/opt/pw-browsers/chromium' }), headless: true, args: ['--no-sandbox'] });
  const context = await browser.newContext({ viewport: { width: wide, height: tall } });
  await context.addInitScript((knobs) => {
    localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
    if (Object.keys(knobs).length) localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify(knobs));
    window.__m = {}; window.__inits = 0;
    const Real = window.Worker;
    window.Worker = class extends Real { constructor(...a) { super(...a); this.addEventListener('message', (e) => { window.__drawn = (window.__drawn ?? 0) + (e.data?.type === 'drawn' ? 1 : 0); if (e.data?.type === 'failed') window.__failed = e.data.message; if (e.data?.meters) window.__m = Object.fromEntries(e.data.meters.map((r) => [r.id, r.value])); }); const post = this.postMessage; this.postMessage = (m, ...r) => { if (m?.type === 'init') window.__inits += 1; return post.call(this, m, ...r); }; } };
  }, own);
  // The universe a third of the way through its hour, whatever the real one: late on there are few galaxies left to go in to.
  const { loader } = require('../SPLIT-OMEGA/same-sky.cjs'); const RealNow0 = Date.now; const RealNow = Date.now(); const C = loader(`${__dirname}/../..`).of('cyclical/cycle.ts');
  const by = C.CYCLE_EPOCH + (C.cycleAt(RealNow, 60).n + 1.33) * 3_600_000 - RealNow;
  const shift = (ms) => { const real = Date.now.bind(Date); Date.now = () => real() + ms; };
  await context.addInitScript(shift, by);
  const page = await context.newPage(); page.on('worker', (w) => w.evaluate(shift, by).catch(() => {})); const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`${arg('base')}/forum`, { waitUntil: 'load', timeout: 180000 });
  await page.waitForSelector('.backdrop-canvas', { timeout: 60000 });
  await page.waitForFunction(() => document.documentElement.getAttribute('data-gate') !== 'up', null, { timeout: 60000 }).catch(() => {});
  await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on'));
  await sleep(3000);
  // Aimed at a galaxy near the middle of the web, worked out by the engine's own code at the same moment and the same size.
  const L = loader(`${__dirname}/../..`); const S = L.of('cyclical/sim.ts'); S.CYCLICAL_CLOCK.now = () => RealNow0() + by;
  // (AUTO's own steps on the web change which dots there are: aimed at one of those there are once they are taken.)
  const aim = async () => { if (!own.detail) await sleep(14000); const has = await page.evaluate(() => window.__m.detail); const v = { ...L.of('cyclical/def.ts').CYCLICAL_DEF.defaults, ...own, detail: ['low', 'medium', 'high'][has - 1] }; const cell = v.cell; const e = { w: Math.ceil(wide / cell), h: Math.ceil(tall / cell), pointer: null, solids: [], random: Math.random }; const st = S.cyclicalEngine.init(e, v); S.cyclicalEngine.step(st, v, e); let best = null; for (let i = 0; i < st.cycle.matter.n; i += 1) { if (st.rails.matterIn[i] === 1) continue; const at = S.dotAt(st, i, e); const far = Math.hypot(at.x - e.w / 2, at.y - e.h / 2); if (best === null || far < best.far) best = { far, x: at.x * cell, y: at.y * cell }; } return best; };
  const to = await aim(); await page.mouse.move(to.x, to.y); await sleep(500);
  const read = () => page.evaluate(() => ({ cell: Number(document.querySelector('.backdrop-canvas').dataset.cell), asks: window.__m['auto-dot'] ?? 0, ms: +(window.__m['frame-ms'] ?? 0).toFixed(1), scale: window.__m.scale, detail: window.__m.detail, inits: window.__inits, drawn: window.__drawn, failed: window.__failed, all: JSON.stringify(window.__m), knob: localStorage.getItem('debaser.site.backdrop.cyclical.v1') }));
  const SCALE = ['web', 'galaxy', 'system', 'planet'];
  const from = Date.now(); const seen = []; let last = '';
  const say = async () => { const r = await read(); r.t = Math.round((Date.now() - from) / 1000); seen.push(r); const key = `${r.scale}${r.asks}${r.cell}${r.detail}`; if (key !== last || r.t % 10 === 0) console.log(`${r.t} s ${SCALE[r.scale]} frame ${r.ms} ms, web's detail ${r.detail}, asks ${r.asks}, dots ${r.cell}, grids made ${r.inits}, pictures ${r.drawn}${r.failed ? ', THREAD FAILED: ' + r.failed : ''}`); last = key; return r; };
  await say();
  for (let n = 0; n < 160 && (await read()).scale !== 2; n += 1) { if (n % 30 === 29 && (await read()).scale === 0) { /* nothing to go in to here: out, and in somewhere else */ await page.keyboard.press('Escape'); await sleep(1500); await page.mouse.move(wide * (0.2 + 0.6 * ((n * 0.618) % 1)), tall * (0.2 + 0.6 * ((n * 0.382) % 1))); } await page.mouse.wheel(0, -100); await sleep(350); if (n % 4 === 0) await say(); }
  for (let n = 0; n < stay; n += 1) { await sleep(1000); await say(); }
  const at = await say();
  await page.screenshot({ path: `${__dirname}/drive-${wide}-${arg('detail', 'auto')}-${arg('cell', 4)}.png` });
  await page.keyboard.press('Escape'); await sleep(500);
  for (let n = 0; n < 60 && (await read()).scale !== 0; n += 1) { await page.keyboard.press('Escape'); await sleep(700); if (n % 3 === 0) await say(); }
  await sleep(1500); const out = await say();
  console.log(JSON.stringify({ at, out, errors: errors.slice(0, 3) }));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
