#!/usr/bin/env node
/**
 * CYCLICAL OMEGA's drive (SPEC-starfield-2.md). It says where the one shared universe is right now on the real clock
 * (Luke: "Real clock, same for all (Recommended)"): which cycle, which phase (his words), the meters, and its black holes.
 *
 *   node scripts/drive-cyclical.cjs [--at <ISO time>] [--minutes <cycle length, 10 to 180>] [--detail high|medium|low]
 *   node Temp/run-mock-drive.cjs scripts/drive-cyclical.cjs [--shots]     (the browser drive, push 2 on)
 *
 * With `--base` (a local dev server on mock data only: it signs nobody in, and nothing may reach the live database) it also
 * drives the picture in a real browser, at 1366 x 768:
 *   1. CYCLICAL OMEGA is drawn on the background thread (its canvas handed over), with no page errors;
 *   2. what is on the screen is the engine's own picture of this moment: the lit squares read off the screen against the
 *      same moment drawn here in Node at the same grid (the screen can't see the darkest goo tones in a dark theme, so it is
 *      held to at least a quarter and at most a little over all of them);
 *   3. what it costs the page: frames a second (held at 30 or more) and the main thread's busy share, against TILE;
 *   4. reduced motion: the still frame is drawn (on the page);
 *   5. 390 wide: no sideways scroll;
 *   6. (push 3) a whole cycle on a fast clock, the drive's own (`Date.now` 40 times quicker on the page and the sky's thread,
 *      about a minute and a half): the corner readout names every phase in order in his words, the cycle counts on by one
 *      at the turn, the clock reads `TIME —` from POINT B to the turn, the strips hold still at POINT B with ENTROPY empty,
 *      and the frames hold 30 a second through the zoom. The readout it reads is app/components/backdrops/CyclicalReadout.tsx
 *      (rendered alone, with no browser, by Temp/check-cyclical-readout.cjs).
 *   7. (push 4) PARALLEL 4: the four panes' picture, the frames, and a line at each pane after the first;
 *   8. (push 4b) the corner label: two lines, on top of the board window, clicks through to it, clear of the music bar, the
 *      dock row and FULLSCREEN, under the dock row (layer 99, mounted after it), gone with READOUT OFF; and at 390 wide not
 *      shown. `--plant under`, `--plant clickable` or `--plant over` shows step 8 red.
 * The drive needs the hookup (the registry, the list row, the component, the thread and the readout's mount), which
 * STARFIELDPLUS-4 lands at push 3. Without it the drive says so and stops.
 *
 * The frame's cost alone is timed by `scripts/cyclical-frame.cjs` (not a drive: a speed reading the PC may take).
 *
 * It compiles the cyclical files into Temp/cyclical-out first (the same compile as Temp/check-cyclical.cjs). Without
 * `--base` it is light: one cycle is made, well under a second. It stops itself after 10 minutes, whatever it is doing.
 */
const { execFileSync } = require('node:child_process');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'Temp', 'cyclical-out');
const arg = (name, fallback) => {
  const at = process.argv.indexOf(name);
  return at >= 0 && process.argv[at + 1] !== undefined ? process.argv[at + 1] : fallback;
};
// Its own time limit (docs/sessions.md, "The heavy-step turn", the card's line 9): never holds a machine past 10 minutes.
setTimeout(() => {
  console.error('drive-cyclical: stopped at its 10-minute limit');
  process.exit(3);
}, 10 * 60_000).unref();

const TSC = path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc');
execFileSync(
  process.execPath,
  [TSC, '--strictNullChecks', 'app/lib/backdrops/cyclical/rails.ts', 'app/lib/backdrops/cyclical/cycle.ts', 'app/lib/backdrops/cyclical/sim.ts', 'app/lib/backdrops/cyclical/def.ts', 'app/lib/backdrops/cyclical/readout.ts', '--outDir', OUT, '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop'],
  { cwd: ROOT, stdio: 'inherit' },
);
const R = require(path.join(OUT, 'cyclical', 'rails.js'));
const C = require(path.join(OUT, 'cyclical', 'cycle.js'));

const when = arg('--at', null);
const now = when === null ? Date.now() : Date.parse(when);
if (!Number.isFinite(now)) {
  console.error(`drive-cyclical: --at ${when} is not a time`);
  process.exit(2);
}
const minutes = Number(arg('--minutes', C.CYCLE_MINUTES.default));
const detail = arg('--detail', 'high');
if (!['high', 'medium', 'low'].includes(detail)) {
  console.error(`drive-cyclical: --detail must be high, medium or low`);
  process.exit(2);
}

const { n, f } = C.cycleAt(now, minutes);
const phase = C.phaseAt(f);
const started = performance.now();
const cycle = R.makeCycle(0, n, { detail });
const built = performance.now() - started;
const state = R.stateAt(cycle, f);
const inside = state.matterIn.reduce((a, b) => a + b, 0);
const gooInside = state.gooIn.reduce((a, b) => a + b, 0);
const born = Array.from(state.holeMass).filter((m) => m > 0).length;
const bar = (v) => `${'#'.repeat(Math.round(v * 20)).padEnd(20, '.')} ${(v * 100).toFixed(0)}%`;

console.log(`CYCLICAL OMEGA · CYCLE ${n} · ${phase.word}`);
console.log(`  ${new Date(now).toISOString()}, ${(f * 100).toFixed(1)}% through a ${Math.max(C.CYCLE_MINUTES.least, Math.min(C.CYCLE_MINUTES.most, minutes))}-minute cycle`);
console.log(`  ENTROPY   ${bar(state.entropy)}`);
console.log(`  POTENTIAL ${bar(state.potentialLeft)}`);
console.log(`  FRICTION  ${bar(state.frictionNow)}`);
console.log(`  black holes: ${born} of ${cycle.holes.length} born (${cycle.holes.filter((h) => h.inherited).length} carried from earlier cycles)`);
console.log(`  inside them: ${inside} of ${cycle.matter.n} matter, ${gooInside} of ${cycle.goo.n} goo (the goo at POINT B: '${cycle.gooAtPointB}')`);
console.log(`  constants: gravity ${cycle.constants.gravity.toFixed(3)}, burn ${cycle.constants.burn.toFixed(3)}; made in ${built.toFixed(0)} ms at ${detail.toUpperCase()}`);

const BASE = arg('--base', null);
if (BASE !== null) {
  browserDrive(BASE).catch((error) => {
    console.error(`drive-cyclical: FAILED: ${error && error.message ? error.message : error}`);
    process.exit(1);
  });
}

/** The browser drive (push 2 on): see the header. */
async function browserDrive(base) {
  const assert = require('node:assert/strict');
  const fs = require('node:fs');
  const { chromium } = require('playwright-core');
  const { findChrome } = require('./browser.cjs');
  const { backdropCells } = require('./backdrop-pixels.cjs');
  const S = require(path.join(OUT, 'cyclical', 'sim.js'));
  const E = require(path.join(OUT, 'engine.js'));
  const SHOTS = path.join(ROOT, 'Temp', 'browse', 'cyclical');
  fs.mkdirSync(SHOTS, { recursive: true });
  const keepShots = process.argv.includes('--shots');
  const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
  let passed = 0;
  const pass = (what) => {
    passed += 1;
    console.log(`  ok  ${what}`);
  };

  /** The same moment drawn here, at the screen's grid: how many squares show something. */
  const drawnHere = (w, h, knobs = {}) => {
    const env = { w, h, pointer: null, solids: [], random: Math.random, ground: 0 };
    const values = { minutes, detail: 'auto', cell: 3, ...knobs };
    const hex = (value) => E.pixelFromHex(value);
    const palette = { 'light-blue': hex('#8ecae6'), white: hex('#ffffff'), daffodil: hex('#ffe135'), tangerine: hex('#f28500'), salmon: hex('#fa8072'), 'deep-red': hex('#8b0000'), ash: hex('#9a9a9a'), 'moon-ink': hex('#c8d0e0') };
    const state = S.cyclicalEngine.init(env, values);
    const pixels = new Uint32Array(w * h);
    S.cyclicalEngine.render(state, values, pixels, palette, env);
    return pixels.reduce((sum, p) => sum + (p === 0 ? 0 : 1), 0);
  };

  /** Frames a second and the main thread's busy share over a few seconds (Chrome's own counters), as STARFIELDPLUS's drive. */
  const cost = async (page, seconds = 4) => {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Performance.enable');
    const metric = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));
    const before = await metric();
    const gaps = await page.evaluate(
      (ms) =>
        new Promise((resolve) => {
          const seen = [];
          let last = performance.now();
          const end = last + ms;
          const tick = (now) => {
            seen.push(now - last);
            last = now;
            if (now < end) requestAnimationFrame(tick);
            else resolve(seen);
          };
          requestAnimationFrame(tick);
        }),
      seconds * 1000,
    );
    const after = await metric();
    await cdp.detach();
    const mean = gaps.reduce((sum, gap) => sum + gap, 0) / gaps.length;
    return { fps: 1000 / mean, busy: ((after.TaskDuration - before.TaskDuration) / (after.Timestamp - before.Timestamp)) * 1000 };
  };

  // `knobs`: CYCLICAL OMEGA's settings as this browser keeps them (the store's own copy, `debaser.site.backdrop.cyclical.v1`).
  const open = async (browser, { width = 1366, height = 768, backdrop = 'cyclical', motion, knobs } = {}) => {
    const context = await browser.newContext({ viewport: { width, height }, reducedMotion: motion });
    await context.addInitScript(
      ([id, held]) => {
        try {
          localStorage.setItem('debaser.site.backdrop.v3', id);
          if (held !== null) localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify(held));
        } catch {
          // No storage: the run fails on what it expects next.
        }
      },
      [backdrop, knobs ?? null],
    );
    // Nothing may reach the live database from here.
    await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(String(error)));
    await page.goto(`${base}/forum`, { waitUntil: 'load', timeout: 180000 });
    if (backdrop !== 'tile') await page.waitForSelector('.backdrop-canvas', { timeout: 60000 });
    await sleep(3000);
    return { context, page, errors };
  };

  const whole = async (page, name) => {
    const size = page.viewportSize();
    const file = path.join(SHOTS, `${name}.png`);
    const seen = await backdropCells(page, { x: 0, y: 0, width: size.width, height: size.height }, file);
    if (!keepShots) fs.rmSync(file, { force: true });
    return seen;
  };

  console.log(`BROWSER DRIVE on ${base}`);
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--no-first-run'] });
  try {
    {
      const { context, page, errors } = await open(browser);
      const chosen = await page.evaluate(() => localStorage.getItem('debaser.site.backdrop.v3'));
      const offered = await page.evaluate(() => document.querySelector('.backdrop-canvas') !== null);
      if (!offered || chosen !== 'cyclical') {
        console.error('drive-cyclical: CYCLICAL OMEGA is not offered on this site (its hookup ships at push 3); nothing to drive');
        process.exit(2);
      }
      // 1. Who draws it: a canvas handed to the thread gives the page no context of its own.
      const threaded = await page.evaluate(() => {
        try {
          return document.querySelector('.backdrop-canvas').getContext('2d') === null;
        } catch {
          return true;
        }
      });
      assert.ok(threaded, 'CYCLICAL OMEGA is drawn on the background thread (its canvas handed over)');
      pass('drawn on the background thread, off the page');

      // 2. The engine's own picture of this moment.
      // The grid as the page makes it (`CanvasBackdrop`'s build): a canvas handed to a thread no longer says its own size.
      const grid = await page.evaluate(() => {
        const cell = Number(document.querySelector('.backdrop-canvas').dataset.cell);
        return { cell, w: Math.ceil(window.innerWidth / cell), h: Math.ceil(window.innerHeight / cell) };
      });
      const seen = await whole(page, 'cyclical-1366');
      const here = drawnHere(grid.w, grid.h);
      console.log(`      ${phase.word}: ${seen.count} squares lit on the screen of ${seen.cells}; ${here} drawn here at ${grid.w} x ${grid.h}`);
      assert.equal(grid.cell, 3, 'the grid is 3 pixels a square (GRID\'s default)');
      assert.ok(seen.count >= here * 0.25 && seen.count <= here * 1.1 + 50, `the screen shows this moment's picture (${seen.count} lit against ${here} drawn here)`);
      pass(`the screen shows this moment's picture: ${seen.count} squares lit, ${here} in the engine's own`);

      // 3. What it costs the page.
      const sky = await cost(page);
      console.log(`      CYCLICAL OMEGA: ${sky.fps.toFixed(1)} frames a second; main thread busy ${sky.busy.toFixed(0)} ms a second`);
      assert.ok(sky.fps >= 30, `at least 30 frames a second (${sky.fps.toFixed(1)})`);
      pass(`${sky.fps.toFixed(1)} frames a second`);
      assert.deepEqual(errors, [], 'no page errors');
      await context.close();
    }
    {
      // 7. PARALLEL 4 (push 4): four sibling universes side by side, spread through the cycle, on one budget: the screen shows
      // the engine's own picture of them, the frames hold, and the readout gives the title once and a line at each pane.
      const knobs = { parallel: '4' };
      const { context, page, errors } = await open(browser, { knobs });
      const grid = await page.evaluate(() => {
        const cell = Number(document.querySelector('.backdrop-canvas').dataset.cell);
        return { cell, w: Math.ceil(window.innerWidth / cell), h: Math.ceil(window.innerHeight / cell) };
      });
      const seen = await whole(page, 'cyclical-parallel4');
      const here = drawnHere(grid.w, grid.h, knobs);
      console.log(`      PARALLEL 4: ${seen.count} squares lit on the screen of ${seen.cells}; ${here} drawn here`);
      assert.ok(seen.count >= here * 0.25 && seen.count <= here * 1.1 + 50, `PARALLEL 4: the screen shows the four panes' picture (${seen.count} lit against ${here} drawn here)`);
      const readout = await page.evaluate(() => ({
        title: document.querySelector('[data-cyclical-readout]')?.innerText.split('\n')[0] ?? null,
        panes: [...document.querySelectorAll('[data-cyclical-pane]')].map((el) => ({ text: el.innerText, left: el.getBoundingClientRect().left })),
      }));
      console.log(`      readout: ${readout.title} / ${readout.panes.map((p) => `${p.text} at ${Math.round(p.left)}px`).join(' / ')}`);
      // Push 4b: the corner label names the main timeline (the first pane); panes 2 to 4 have their lines in the sky.
      assert.match(readout.title ?? '', /^CYCLICAL OMEGA · CYCLE \d+ · .+$/, 'PARALLEL 4: the label names the main timeline');
      assert.equal(readout.panes.length, 3, 'PARALLEL 4: a line for each pane after the first');
      assert.ok(readout.panes.every((p) => /^CYCLE \d+ · .+$/.test(p.text)), 'PARALLEL 4: each line names its cycle and phase');
      readout.panes.forEach((p, j) => assert.ok(Math.abs(p.left - ((j + 1) * 1366) / 4 - 12) < 6, `PARALLEL 4: pane ${j + 1}'s line at its own corner (${Math.round(p.left)}px)`));
      if (keepShots) await page.screenshot({ path: path.join(SHOTS, 'cyclical-parallel4-page.png') });
      const four = await cost(page);
      console.log(`      PARALLEL 4: ${four.fps.toFixed(1)} frames a second; main thread busy ${four.busy.toFixed(0)} ms a second`);
      assert.ok(four.fps >= 30, `PARALLEL 4: at least 30 frames a second (${four.fps.toFixed(1)})`);
      assert.deepEqual(errors, [], 'no page errors (PARALLEL 4)');
      pass(`PARALLEL 4: four panes drawn (${seen.count} squares lit), the label naming the main timeline and a line at each other pane, ${four.fps.toFixed(1)} frames a second`);
      await context.close();
    }
    {
      // 8. The corner label (push 4b; Luke: "3b", a small label above the windows). Over the board window and on top of it,
      // clicks through to the window under it, clear of the music bar, the dock row and FULLSCREEN, under the layer-99 things
      // mounted after it (the dock row here; the floating video is the same layer, mounted after it too), gone with READOUT
      // OFF. elementFromPoint skips a pointer-events:none element, so the label takes pointer events for each of those reads
      // only, and gives them back (coordinator-1206).
      // --plant under|clickable|over plants a fault in the page first, to show this step red (the label under the windows,
      // taking clicks, or lifted over the dock row).
      const planted = process.argv.indexOf('--plant');
      const plant = planted >= 0 ? (process.argv[planted + 1] ?? '') : '';
      const { context, page, errors } = await open(browser);
      if (plant === 'under') await page.addStyleTag({ content: '[data-cyclical-readout] { z-index: -1 !important; }' });
      if (plant === 'clickable') await page.addStyleTag({ content: '[data-cyclical-readout] { pointer-events: auto !important; }' });
      if (plant === 'over') await page.addStyleTag({ content: '[data-cyclical-readout] { z-index: 100 !important; }' });
      const place = await page.evaluate(() => {
        const label = document.querySelector('[data-cyclical-readout]');
        const box = (el) => {
          if (el === null) return null;
          const r = el.getBoundingClientRect();
          return { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
        };
        const r = box(label);
        const at = { x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2 };
        const was = label.style.pointerEvents;
        label.style.pointerEvents = 'auto';
        const top = document.elementFromPoint(at.x, at.y);
        label.style.pointerEvents = was;
        const hidden = label.style.visibility;
        label.style.visibility = 'hidden';
        const under = document.elementFromPoint(at.x, at.y);
        label.style.visibility = hidden;
        return {
          label: r,
          at,
          onTop: label.contains(top),
          underWindow: under?.closest('[data-site-window="frame"]') !== null && under?.closest('[data-site-window="frame"]') !== undefined,
          clicksThrough: getComputedStyle(label).pointerEvents === 'none',
          lines: label.innerText.split('\n'),
          music: box(document.querySelector('[data-tour="music"]')),
          dock: box(document.querySelector('.dock')),
          fullscreen: box(document.querySelector('[data-site-fullscreen-key]')),
        };
      });
      const overlap = (a, b) => b !== null && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
      const px = (b) => `${Math.round(b.left)},${Math.round(b.top)} to ${Math.round(b.right)},${Math.round(b.bottom)}`;
      console.log(`      label: ${place.lines.join(' / ')}; at ${px(place.label)} (${Math.round(place.label.right - place.label.left)} x ${Math.round(place.label.bottom - place.label.top)} px)`);
      assert.equal(place.lines.length, 2, 'the label is two lines');
      assert.match(place.lines[1], /^TIME (—|\d+:\d\d) · E [■·]{5} P [■·]{5} F [■·]{5}$/, `its second line: the clock and the five-cell strips (${place.lines[1]})`);
      assert.ok(place.label.left >= 0 && place.label.left < 40 && place.label.bottom <= 768, `in the bottom-left corner, on screen (${px(place.label)})`);
      assert.ok(place.underWindow, 'the board window is under it');
      assert.ok(place.onTop, 'it is on top of the board window (elementFromPoint at its centre, with pointer events for that read)');
      for (const [name, b] of [['the music bar', place.music], ['the dock row', place.dock], ['FULLSCREEN', place.fullscreen]]) {
        assert.ok(!overlap(place.label, b), `clear of ${name} (${b === null ? 'none' : px(b)})`);
      }
      // A real click at its centre reaches the window under it: the window's own listener hears it, with its target in the window.
      await page.evaluate(() => {
        window.__heard = null;
        document.querySelector('[data-site-window="frame"]').addEventListener('click', (event) => {
          window.__heard = event.target instanceof Element && event.target.closest('[data-cyclical-readout]') === null ? 'window' : 'label';
        });
      });
      await page.mouse.click(place.at.x, place.at.y);
      const heard = await page.evaluate(() => window.__heard);
      assert.equal(heard, 'window', `a click at the label's centre reaches the window under it (${heard})`);
      assert.ok(place.clicksThrough, 'it lets clicks through (pointer-events: none)');
      // Under what is mounted after it on the same layer (99): moved over the dock row, the dock row is on top. Under 800 px
      // tall (this drive's 768) the dock is tucked into a thin lip until pointed at (globals.css, "THE DOCK, short screens"),
      // so it is unfolded first, as pointing at it does; else its keys are cut away and nothing of it is there to be on top.
      const underDock = await page.evaluate(() => {
        const label = document.querySelector('[data-cyclical-readout]');
        const dock = document.querySelector('.dock');
        if (dock === null) return 'no dock row';
        const savedDock = dock.getAttribute('style');
        dock.style.setProperty('--dock-fold', '0');
        dock.style.animation = 'none';
        // A real key of the row, at its centre (the row's own gaps let the pointer through).
        const key = dock.querySelector('button, a');
        const d = key?.getBoundingClientRect();
        const at = d === undefined ? null : { x: (d.left + d.right) / 2, y: (d.top + d.bottom) / 2 };
        const bare = at === null ? null : document.elementFromPoint(at.x, at.y);
        let top = null;
        if (at !== null && dock.contains(bare)) {
          const saved = label.getAttribute('style');
          label.style.left = `${d.left - 8}px`;
          label.style.bottom = `${window.innerHeight - d.bottom - 8}px`;
          label.style.pointerEvents = 'auto';
          top = document.elementFromPoint(at.x, at.y);
          if (saved === null) label.removeAttribute('style');
          else label.setAttribute('style', saved);
        }
        if (savedDock === null) dock.removeAttribute('style');
        else dock.setAttribute('style', savedDock);
        if (at === null) return 'no key in the dock row';
        if (!dock.contains(bare)) return `the unfolded key is not on top even alone (${bare?.tagName})`;
        return dock.contains(top) ? 'dock' : label.contains(top) ? 'label' : String(top?.tagName);
      });
      assert.equal(underDock, 'dock', `moved over the dock row (layer 99, mounted after it), the dock row stays on top (${underDock})`);
      if (keepShots) await page.screenshot({ path: path.join(SHOTS, 'cyclical-label-page.png') });
      assert.deepEqual(errors, [], 'no page errors (the label)');
      await context.close();
      // READOUT OFF: no label at all.
      const off = await open(browser, { knobs: { readout: 'off' } });
      const none = await off.page.evaluate(() => document.querySelector('[data-cyclical-readout]') === null && document.querySelector('[data-cyclical-pane]') === null);
      assert.ok(none, 'READOUT OFF: no label and no pane lines');
      await off.context.close();
      pass(`the corner label: two lines at ${px(place.label)}, on top of the board window, clicks through to it, clear of the music bar, the dock row and FULLSCREEN, under the dock row's layer; READOUT OFF hides it`);
    }
    {
      const { context, page } = await open(browser, { backdrop: 'tile' });
      const tile = await cost(page);
      console.log(`      TILE: ${tile.fps.toFixed(1)} frames a second; main thread busy ${tile.busy.toFixed(0)} ms a second (the page's own, to set CYCLICAL OMEGA's against)`);
      await context.close();
    }
    {
      // 4. Reduced motion: the still frame, drawn on the page.
      const { context, page, errors } = await open(browser, { motion: 'reduce' });
      const still = await whole(page, 'cyclical-still');
      assert.ok(still.count > 0, `reduced motion: the still frame is drawn (${still.count} squares lit)`);
      pass(`reduced motion: the still frame is drawn (${still.count} squares lit)`);
      assert.deepEqual(errors, [], 'no page errors (reduced motion)');
      await context.close();
    }
    {
      // 6. A whole cycle on a fast clock (push 3): `Date.now` runs FAST times quicker on the page and on the sky's thread (the
      // drive's own, nothing on the site; the frames are paced by `performance.now`, which keeps its speed), from late in
      // EVENT HORIZON through POINT B, the zoom and the turn, round to EVENT HORIZON again. The corner readout is read
      // every quarter second: every phase passes in order in his words, the cycle counts on by one at the turn, the clock
      // reads `TIME —` from POINT B to the turn and runs otherwise, the strips hold still at POINT B with ENTROPY empty,
      // and the frames hold 30 a second through the zoom.
      const FAST = 40;
      const length = 60 * 60_000;
      const { n: nowN } = C.cycleAt(Date.now(), 60);
      const from = C.CYCLE_EPOCH + (nowN + 1 + 0.8) * length;
      // The clock runs true until the drive sets it going (`globalThis.__fastClock`), once the page and its thread are up.
      const speed = () => {
        const real = Date.now.bind(Date);
        Date.now = () => {
          const c = globalThis.__fastClock;
          const t = real();
          return c === undefined ? t : c.from + (t - c.realStart) * c.fast;
        };
      };
      const go = (c) => {
        globalThis.__fastClock = c;
      };
      const context = await browser.newContext({ viewport: { width: 1366, height: 768 } });
      await context.addInitScript(() => {
        try {
          localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
        } catch {
          // No storage: the run fails on what it expects next.
        }
      });
      await context.addInitScript(speed);
      await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', (error) => errors.push(String(error)));
      const workers = [];
      page.on('worker', (worker) => {
        workers.push({ worker, ready: worker.evaluate(speed).then(() => true, () => false) });
      });
      await page.goto(`${base}/forum`, { waitUntil: 'load', timeout: 180000 });
      await page.waitForSelector('[data-cyclical-readout]', { timeout: 60000 });
      const ready = await Promise.all(workers.map((w) => w.ready));
      assert.ok(ready.some(Boolean), 'the sky\'s thread took the fast clock');
      const clock = { from, realStart: Date.now() + 1000, fast: FAST };
      await page.evaluate(go, clock);
      for (let i = 0; i < workers.length; i += 1) if (ready[i]) await workers[i].worker.evaluate(go, clock).catch(() => {});
      await sleep(1000);
      const seen = [];
      let zoomCost = null;
      const end = Date.now() + (length / FAST) * 1.04;
      while (Date.now() < end) {
        const text = await page.evaluate(() => document.querySelector('[data-cyclical-readout]')?.innerText ?? null);
        if (text !== null) {
          // Push 4b: two lines, the title, then `TIME 22:54 · E ■■■·· P ■■··· F ■■■■·`.
          const [title, status = ''] = text.split('\n');
          const [time, strips = ''] = status.split(' · ');
          const found = /^CYCLICAL OMEGA · CYCLE (\d+) · (.+)$/.exec(title);
          assert.ok(found, `the readout's title line reads as the SPEC's (${title})`);
          seen.push({ n: Number(found[1]), word: found[2], time, strips });
          // With --shots: the whole screen once in FRICTION and once well into POINT B, readout and all.
          const shot = { FRICTION: 'cyclical-readout-friction', 'POINT B': 'cyclical-readout-pointb' }[found[2]];
          if (keepShots && shot !== undefined && seen.filter((s) => s.word === found[2]).length === 6) await page.screenshot({ path: path.join(SHOTS, `${shot}.png`) });
          if (zoomCost === null && found[2] === 'THAT IS THIS AND THIS IS THAT') zoomCost = await cost(page, 2);
        }
        await sleep(250);
      }
      const words = C.PHASES.map((p) => p.word);
      const order = seen.map((s) => s.word).filter((w, i, all) => i === 0 || all[i - 1] !== w);
      console.log(`      fast clock (${FAST}x): ${seen.length} readings; phases in turn: ${order.join(' > ')}`);
      for (const word of words) assert.ok(order.includes(word), `the readout named ${word} as it passed`);
      for (let i = 1; i < order.length; i += 1) {
        const a = words.indexOf(order[i - 1]);
        const b = words.indexOf(order[i]);
        assert.ok(b === (a + 1) % words.length, `the phases come in order (${order[i - 1]} then ${order[i]})`);
      }
      const cycles = [...new Set(seen.map((s) => s.n))];
      assert.ok(cycles.length === 2 && cycles[1] === cycles[0] + 1, `the cycle counts on by one at the turn (${cycles.join(' then ')})`);
      const stillWords = ['POINT B', 'THAT IS THIS AND THIS IS THAT'];
      for (const s of seen) assert.equal(s.time === 'TIME —', stillWords.includes(s.word), `the clock ${stillWords.includes(s.word) ? 'stops' : 'runs'} in ${s.word} (${s.time})`);
      // The strips come from the sky's meters (twice a second); a reading or two into POINT B may still carry the last of EVENT HORIZON.
      const atB = seen.filter((s) => s.word === 'POINT B').slice(3);
      assert.ok(atB.length >= 3, `POINT B read long enough to judge its strips (${atB.length} readings)`);
      assert.ok(atB.every((s) => s.strips === atB[0].strips), `at POINT B the strips hold still (${atB[0].strips})`);
      assert.ok(/^E ·{5} /.test(atB[0].strips), `at POINT B ENTROPY is empty (${atB[0].strips})`);
      pass(`a whole cycle at ${FAST}x: every phase in his words, in order; CYCLE ${cycles[0]} to ${cycles[1]}; TIME — from POINT B to the turn; the strips still at POINT B`);
      console.log(`      the zoom: ${zoomCost.fps.toFixed(1)} frames a second; main thread busy ${zoomCost.busy.toFixed(0)} ms a second`);
      assert.ok(zoomCost.fps >= 30, `at least 30 frames a second through the zoom (${zoomCost.fps.toFixed(1)})`);
      pass(`${zoomCost.fps.toFixed(1)} frames a second through the zoom`);
      assert.deepEqual(errors, [], 'no page errors (fast clock)');
      await context.close();
    }
    {
      // 5. 390 wide: no sideways scroll.
      const { context, page, errors } = await open(browser, { width: 390, height: 844 });
      const wide = await page.evaluate(() => {
        const label = document.querySelector('[data-cyclical-readout]');
        return { scroll: document.documentElement.scrollWidth, view: window.innerWidth, label: label === null ? 'none' : getComputedStyle(label).display };
      });
      await page.screenshot({ path: path.join(SHOTS, 'cyclical-390.png') });
      assert.ok(wide.scroll <= wide.view, `390 wide: no sideways scroll (${wide.scroll} against ${wide.view})`);
      // Push 4b: under 640 wide the corner label is not shown (the phone's layout comes in its own pass).
      assert.ok(wide.label === 'none', `390 wide: the corner label is not shown (display ${wide.label})`);
      pass(`390 wide: no sideways scroll, no corner label (the picture is Temp/browse/cyclical/cyclical-390.png)`);
      assert.deepEqual(errors, [], 'no page errors (390 wide)');
      await context.close();
    }
  } finally {
    await browser.close();
  }
  console.log(`drive-cyclical: OK (${passed} held)`);
}
