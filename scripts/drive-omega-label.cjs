#!/usr/bin/env node
/**
 * CYCLICAL OMEGA's pointer label, in a real browser: whole on the screen wherever the pointer rests (coordinator-1211,
 * 2026-12-11: "it should stay fully on screen at 1366 and 1920 wide, near every edge"), and not under the corner label.
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-omega-label.cjs
 *
 * At each size: rolled in until galaxies are named, then the pointer rests on one near each edge and corner, and over the
 * corner label (which lets the pointer through). Nothing reaches the live database.
 */
const { execFileSync } = require('node:child_process');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'Temp', 'omega-label-out');
const at = process.argv.indexOf('--base');
const BASE = at >= 0 ? process.argv[at + 1] : null;
if (BASE === null) {
  console.error('drive-omega-label: run it as `node Temp/run-mock-drive.cjs scripts/drive-omega-label.cjs`');
  process.exit(2);
}
setTimeout(() => {
  console.error('drive-omega-label: stopped at its 8-minute limit');
  process.exit(3);
}, 8 * 60_000).unref();

execFileSync(
  process.execPath,
  [
    path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc'), 'app/lib/backdrops/cyclical/dive.ts', 'app/lib/backdrops/cyclical/def.ts', 'app/lib/backdrops/engine.ts',
    '--outDir', OUT, '--rootDir', 'app/lib', '--module', 'commonjs', '--target', 'es2020', '--lib', 'es2023,dom,dom.iterable', '--skipLibCheck', '--strict', '--types', 'node',
  ],
  { cwd: ROOT, stdio: 'inherit' },
);
const mod = (file) => require(path.join(OUT, 'backdrops', 'cyclical', `${file}.js`));
const S = mod('sim');
const C = mod('cycle');
const { CYCLICAL_DEF } = mod('def');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const VALUES = { ...CYCLICAL_DEF.defaults, detail: 'high' };
const CELL = 3;
const NOTCHES = 7;
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const shiftClock = (by) => {
  const real = Date.now.bind(Date);
  Date.now = () => real() + by;
};
// The next cycle, 42% of the way through: the web formed, its galaxies of every stage.
const clockBy = C.CYCLE_EPOCH + (C.cycleAt(Date.now(), 60).n + 1.42) * 60 * 60_000 - Date.now();
S.CYCLICAL_CLOCK.now = () => Date.now() + clockBy;

let bad = 0;
const say = (right, text) => {
  if (!right) bad += 1;
  console.log(`  ${right ? 'ok  ' : 'BAD '} ${text}`);
};

async function go(browser, wide, tall) {
  console.log(`\n${wide} x ${tall}`);
  const context = await browser.newContext({ viewport: { width: wide, height: tall } });
  await context.addInitScript(() => {
    localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
    localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ detail: 'high' }));
  });
  await context.addInitScript(shiftClock, clockBy);
  await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  page.on('worker', (worker) => worker.evaluate(shiftClock, clockBy).catch(() => {}));
  await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 180000 });
  await page.waitForSelector('.backdrop-canvas', { timeout: 60000 });
  await page.waitForFunction(() => document.documentElement.getAttribute('data-gate') !== 'up', null, { timeout: 60000 }).catch(() => {});
  await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on'));
  await page.mouse.move(wide / 2, tall / 2);
  await sleep(4000);

  // The cosmos as the page has it, rolled in as the page is: where it names something, and what.
  const env = { w: Math.ceil(wide / CELL), h: Math.ceil(tall / CELL), pointer: null, solids: [], random: Math.random };
  const state = S.cyclicalEngine.init(env, VALUES);
  const middle = { x: wide / 2 / CELL, y: tall / 2 / CELL, down: false };
  for (let n = 0; n < NOTCHES; n += 1) {
    await page.mouse.wheel(0, -100);
    S.cyclicalEngine.action(state, 'wheel-in', VALUES, { ...env, pointer: middle });
    await sleep(80);
  }
  await sleep(2500);
  S.cyclicalEngine.step(state, VALUES, env);
  state.root.cam = { ...state.root.camTo };
  console.log(`  zoom ${state.root.cam.z.toFixed(1)}`);

  const rect = (selector) =>
    page.evaluate((s) => {
      const el = document.querySelector(s);
      if (el === null) return null;
      const r = el.getBoundingClientRect();
      return { x0: r.left, y0: r.top, x1: r.right, y1: r.bottom, text: el.textContent };
    }, selector);
  const corner = await rect('[data-cyclical-readout]');
  const bar = await page.evaluate(() => parseFloat(document.documentElement.style.getPropertyValue('--bottom-bar')) || 0);
  const foot = tall - bar;
  console.log(`  the corner label ${corner === null ? 'not shown' : `${corner.x0.toFixed(0)}, ${corner.y0.toFixed(0)} to ${corner.x1.toFixed(0)}, ${corner.y1.toFixed(0)}`}; the bar at the foot ${bar}`);
  const top = await page.evaluate(() => {
    for (let y = 0; y < 200; y += 3) if (!document.elementFromPoint(innerWidth * 0.8, y)?.closest('button, a, [role]')) return y;
    return 60;
  });
  const places = {
    'the right edge': [wide - 120, 200, wide, foot - 100],
    'the left edge': [0, 150, 60, foot - 250],
    'the top': [wide * 0.3, top, wide * 0.7, top + 70],
    'the bottom': [wide * 0.4, foot - 40, wide * 0.8, foot],
    'the top right corner': [wide - 220, top, wide, top + 120],
    'the bottom right corner': [wide - 220, foot - 60, wide, foot],
    'the bottom left corner': [0, foot - 120, 150, foot],
    ...(corner === null ? {} : { 'the corner label': [corner.x0, corner.y0, corner.x1, corner.y1] }),
  };
  for (const [name, [x0, y0, x1, y1]] of Object.entries(places)) {
    const named = [];
    for (let y = y0 + 2; y < y1 - 1; y += CELL) {
      for (let x = x0 + 2; x < x1 - 1; x += CELL) {
        const text = S.cyclicalEngine.probe(state, x / CELL, y / CELL, VALUES, env);
        if (text !== null) named.push({ x, y, text });
      }
    }
    // The longest words first, spread out.
    named.sort((a, b) => b.text.length - a.text.length);
    let shown = null;
    let tried = 0;
    for (let k = 0; k < named.length && tried < 12 && shown === null; k += Math.max(1, Math.floor(named.length / 12))) {
      tried += 1;
      const p = named[k];
      await page.mouse.move(p.x - 1, p.y);
      await page.mouse.move(p.x, p.y);
      await page.waitForSelector('[data-cyclical-label]', { timeout: 2000 }).catch(() => {});
      const label = await rect('[data-cyclical-label]');
      if (label !== null) shown = { p, label };
    }
    if (shown === null) {
      say(false, `${name}: no label came (${named.length} places named, ${tried} tried)`);
      continue;
    }
    const { p, label } = shown;
    const whole = label.x0 >= 0 && label.y0 >= 0 && label.x1 <= wide && label.y1 <= foot;
    const clear = corner === null || label.x0 >= corner.x1 || label.x1 <= corner.x0 || label.y0 >= corner.y1 || label.y1 <= corner.y0;
    const where = `pointer ${p.x.toFixed(0)}, ${p.y.toFixed(0)}; label ${label.x0.toFixed(0)}, ${label.y0.toFixed(0)} to ${label.x1.toFixed(0)}, ${label.y1.toFixed(0)}: ${label.text}`;
    say(whole && clear, `${name}: ${whole ? 'whole' : 'CUT'}${clear ? '' : ', UNDER THE CORNER LABEL'} (${where})`);
    say(!/SPENT/.test(p.text) || /SPENT/.test(label.text), `${name}: the words are the engine's`);
  }
  say(errors.length === 0, `no page errors${errors.length > 0 ? `: ${errors[0]}` : ''}`);
  await context.close();
}

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--no-first-run', '--hide-scrollbars'] });
  try {
    await go(browser, 1366, 768);
    await go(browser, 1920, 1080);
  } finally {
    await browser.close();
  }
  console.log(bad === 0 ? '\ndrive-omega-label: ok, the label is whole on the screen near every edge' : `\ndrive-omega-label: ${bad} BAD`);
  process.exit(bad === 0 ? 0 : 1);
})().catch((error) => {
  console.error(`drive-omega-label: FAILED: ${error && error.stack ? error.stack : error}`);
  process.exit(1);
});
