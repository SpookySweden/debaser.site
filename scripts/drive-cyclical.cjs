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
 *      at the turn, the clock reads `TIME —` from POINT B to the turn, the strips hold still at POINT B with ENTROPY full,
 *      and the frames hold 30 a second through the zoom. The readout it reads is app/components/backdrops/CyclicalReadout.tsx
 *      (rendered alone, with no browser, by Temp/check-cyclical-readout.cjs).
 *   7. (push 4) PARALLEL 4: the four panes' picture, the frames, and a line at each pane after the first;
 *   8. (push 4b) the corner label: two lines (three from SPEC-starfield-3 push 1, the time scale), on top of the board window, clicks through to it, clear of the music bar, the
 *      dock row and FULLSCREEN, under the dock row (layer 99, mounted after it), gone with READOUT OFF; and at 390 wide not
 *      shown. `--plant under`, `--plant clickable` or `--plant over` shows step 8 red.
 *   9. (SPEC-starfield-3 push 1) SANDBOX from the settings window: the windows and the dock row away, the strip with every
 *      phase's words whole (no cell clipped), the corner label kept, the strip's keys, WATCH THE CYCLE stopped by a touch, the hover label after a rest and gone on a move, ESC
 *      (LOOK first, then out), the dock's OS button; and AUTO's ladder stepping DETAIL down six times slower. Run right after
 *      step 1; `--sandbox-only` stops there, `--plant esc` shows it red.
 *  10. (SPEC-starfield-3 push 2a) THE DIVE: = to the deepest zoom and once more dives into the dot in the middle (a galaxy,
 *      round a sun); FIND, FOLLOW, DESCENT into the air by STARFIELDPLUS's own keys in OMEGA's window; ESC up, out of the
 *      visit, out onto the web; in again (frames through the hand-over) and out with -. Push 3: the corner label's title
 *      names the scale (GALAXY; SYSTEM until the planet followed is reached, then PLANET; COSMOS) and a galaxy not home its own stage. Runs before step 9; `--dive-only`
 *      stops after it, `--cycles-on 2` (3...) dives in a later cycle than the next: another hour's web, now.
 * `--clock-only`: steps 6 (a whole cycle on a fast clock) and 5 (390 wide) alone.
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
  [TSC, '--strictNullChecks', 'app/lib/backdrops/cyclical/rails.ts', 'app/lib/backdrops/cyclical/cycle.ts', 'app/lib/backdrops/cyclical/sim.ts', 'app/lib/backdrops/cyclical/def.ts', 'app/lib/backdrops/cyclical/readout.ts', 'app/lib/backdrops/starfieldplus/flights.ts', '--outDir', OUT, '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop'],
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
  const { readPng } = require('./png-read.cjs');
  const S = require(path.join(OUT, 'cyclical', 'sim.js'));
  const F = require(path.join(OUT, 'starfieldplus', 'flights.js'));
  const E = require(path.join(OUT, 'engine.js'));
  const SHOTS = path.join(ROOT, 'Temp', 'browse', 'cyclical');
  fs.mkdirSync(SHOTS, { recursive: true });
  const keepShots = process.argv.includes('--shots');
  // The fast clock (step 6) and 390 wide (step 5) alone, so the other steps can run beside them.
  const clockOnly = process.argv.includes('--clock-only');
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
  // `throttle`: Chrome runs the page (and the sky's thread) that many times slower from the first frame (AUTO's ladder, step 9).
  // `at`: the page and the sky's thread see the clock moved to this moment (running at its own speed from there): a step that
  // needs the web formed does not depend on where the real cycle happens to be (at POINT B every dot is swallowed).
  const shift = (at) => {
    const real = Date.now.bind(Date);
    const by = at - real();
    Date.now = () => real() + by;
  };
  const open = async (browser, { width = 1366, height = 768, backdrop = 'cyclical', motion, knobs, throttle, at } = {}) => {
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
    if (at !== undefined) await context.addInitScript(shift, at);
    // Nothing may reach the live database from here.
    await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
    const page = await context.newPage();
    if (throttle !== undefined) await (await context.newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: throttle });
    const errors = [];
    page.on('pageerror', (error) => errors.push(String(error)));
    if (at !== undefined) page.on('worker', (worker) => worker.evaluate(shift, at).catch(() => {}));
    await page.goto(`${base}/forum`, { waitUntil: 'load', timeout: 180000 });
    if (backdrop !== 'tile') await page.waitForSelector('.backdrop-canvas', { timeout: 60000 });
    await sleep(3000);
    return { context, page, errors };
  };

  // Where a black hole's disc is in the background's own frame, as points to rest the pointer on: the label answers inside a
  // hole's disc (a knot or a galaxy too), and a disc is pure black on the ground, so the middles of the blackest blocks (5 by 5
  // cells all black) are tried first, each 60 pixels or more from the others, off the top and bottom bands. (The brightest
  // cells were the rings round the holes and the HOME marker, tens of pixels off any disc: diagnosed 2026-12-13.)
  const litSpots = async (page) => {
    const file = path.join(SHOTS, 'cyclical-hover-spots.png');
    const size = page.viewportSize();
    await backdropCells(page, { x: 0, y: 0, width: size.width, height: size.height }, file);
    const shot = readPng(file);
    fs.rmSync(file, { force: true });
    const black = (x, y) => {
      const at = (y * shot.width + x) * shot.channels;
      return shot.pixels[at] + shot.pixels[at + 1] + shot.pixels[at + 2] < 24;
    };
    const cells = [];
    for (let y = 120; y < shot.height - 120; y += 4) {
      for (let x = 40; x < shot.width - 40; x += 4) {
        let dark = 0;
        for (let oy = -16; oy <= 16; oy += 4) for (let ox = -16; ox <= 16; ox += 4) if (black(x + ox, y + oy)) dark += 1;
        let core = true;
        for (let oy = -8; oy <= 8 && core; oy += 4) for (let ox = -8; ox <= 8 && core; ox += 4) core = black(x + ox, y + oy);
        if (core) cells.push({ x, y, light: dark });
      }
    }
    cells.sort((a, b) => b.light - a.light);
    // Only where the page asks the sky (runtime.ts onBareBackground): the desk round the site window, or the page's body with
    // it put away. Asked a point at a time, of the brightest spaced ones.
    const bareAt = (x, y) => page.evaluate(([px, py]) => {
      const at = document.elementFromPoint(px, py);
      if (!(at instanceof Element) || at.closest('[data-site-window="frame"]') !== null) return false;
      return at.closest('[data-site-window="desk"]') !== null || at === document.body || at === document.documentElement;
    }, [x, y]);
    const picked = [];
    if (page.isClosed()) console.log('      (litSpots: the page is closed already)');
    let asked = 0;
    for (const c of cells) {
      if (!picked.every((p) => Math.hypot(p.x - c.x, p.y - c.y) >= 60)) continue;
      if ((asked += 1) > 400) break;
      if (await bareAt(c.x + 2, c.y + 2)) picked.push({ x: c.x + 2, y: c.y + 2 });
      if (picked.length >= 10) break;
    }
    return picked;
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
    if (!clockOnly) {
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
      // GRID 4 for someone with nothing saved (Luke, 2026-12-11: DOT SIZE comes at 4; cyclical/def.ts).
      assert.equal(grid.cell, 4, 'the grid is 4 pixels a square (GRID\'s default)');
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
    if (!clockOnly && !process.argv.includes('--sandbox-only')) {
      // 10. (SPEC-starfield-3 push 2a) THE DIVE: the = key down to the cosmos's deepest zoom and once more dives into the dot in
      // the middle: a galaxy, round a sun at the far end of the PULL-BACK, and from there STARFIELDPLUS's own keys in OMEGA's
      // window: FIND (NEAREST), FOLLOW, the = key on into the planet's air (DESCENT); then ESC up to SKYLINE, ESC out of the
      // visit, ESC out of the galaxy onto the web; in again with = (the hand-over's frames counted) and out with -. What is
      // drawn, dot for dot, and the same dot in and out are Temp/check-cyclical-dive.cjs's; here: the page and its thread do it.
      // On a moment with the web well formed: the next cycle, a little after the middle of DARK MATTER's stretch.
      const webbed = C.CYCLE_EPOCH + (C.cycleAt(Date.now(), 60).n + Number(arg('--cycles-on', '1')) + 0.3) * 60 * 60_000;
      const { context, page, errors } = await open(browser, { at: webbed });
      const SETTINGS = '[data-dock-window="aquarium"]';
      const sheet = async () => {
        if ((await page.locator(SETTINGS).count()) === 0) await page.evaluate(() => document.querySelector('[data-backdrop-key]').click());
        await page.locator(SETTINGS).waitFor({ timeout: 30000 });
      };
      const shut = async () => {
        await page.keyboard.press('Escape');
        await page.locator(SETTINGS).waitFor({ state: 'detached', timeout: 10000 });
        await sleep(300);
      };
      // The sky's keys are heard only with nothing in focus (the page itself).
      const sky = async (key) => {
        await page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur());
        await page.keyboard.press(key);
      };
      const meter = async () => {
        await sheet();
        const text = (await page.locator(`${SETTINGS} [data-backdrop-meters]`).innerText()).replace(/\s+/g, ' ');
        await shut();
        return text;
      };
      const inside = (text) => /SYSTEMS IN VIEW/.test(text);
      // Push 3: the corner label's title names the scale in view after the phase (COSMOS, GALAXY, SYSTEM, PLANET), and inside a
      // galaxy that is not home a line says the dot's own stage (`THIS GALAXY · BURNING · 2.1 BILLION YEARS IN`).
      const label = () =>
        page.evaluate(() => ({
          title: document.querySelector('[data-cyclical-title]')?.textContent ?? null,
          galaxy: document.querySelector('[data-cyclical-galaxy]')?.textContent ?? null,
        }));
      // SCALE-STRETCH M2: the ruler down the right edge, where its marker is and which family is lit.
      const ruler = () =>
        page.evaluate(() => {
          const el = document.querySelector('[data-cyclical-ruler]');
          const mark = el?.querySelector('[data-ruler-at]');
          const box = el?.getBoundingClientRect();
          return el === null || el === undefined ? null : { at: Number(mark?.getAttribute('data-ruler-at')), band: el.getAttribute('data-ruler-band'), right: box.right, width: window.innerWidth, names: el.querySelectorAll('.cyclical-ruler-name').length };
        });
      // FOLLOW, then the flight to the planet, waited for: the title's word changes as you arrive, not as you set off (`scaleOf`),
      // and planets stand at their true distances, so 4 seconds in it is often still on the way. Every word the title says from
      // the press on, and when: SYSTEM until it lands, no sooner than the site's shortest flight; PLANET by its longest and 2
      // seconds (the thread's first frame of it, and the readings' way to the page).
      const [SHORTEST, LONGEST] = [F.flightSeconds(0, true), F.flightSeconds(Infinity, true)];
      const followed = async () => {
        await page.evaluate(() => {
          const seen = [];
          const from = performance.now();
          const look = () => {
            const word = document.querySelector('[data-cyclical-title]')?.textContent?.split(' · ').pop() ?? 'no title';
            if (seen.at(-1)?.word !== word) seen.push({ word, s: (performance.now() - from) / 1000 });
          };
          look();
          const timer = setInterval(look, 50);
          window.__scales = { seen, stop: () => clearInterval(timer) };
        });
        await page.locator(`${SETTINGS} [data-backdrop-knob="follow"]`).click();
        await sleep(1000);
        // (Nothing to follow here: no flight set off, so there is no arrival to wait for.)
        if (!/, PLANET \d/.test(await page.locator(`${SETTINGS} [data-backdrop-meters]`).innerText())) return false;
        await page.waitForFunction(() => window.__scales.seen.at(-1).word === 'PLANET', null, { timeout: (LONGEST + 2) * 1000 }).catch(() => {});
        // (And it stays: no other word after it.)
        await sleep(1000);
        const seen = await page.evaluate(() => (window.__scales.stop(), window.__scales.seen));
        const said = seen.map((one) => `${one.word} at ${one.s.toFixed(1)} s`).join(', ');
        console.log(`      the title from FOLLOW on: ${said}`);
        assert.ok(seen.at(-1).word === 'PLANET', `the title says PLANET once the planet is reached, within the longest flight (${LONGEST} s) and 2 s (${said})`);
        assert.ok(seen.length === 2 && seen[0].word === 'SYSTEM' && seen[1].s >= SHORTEST, `until it is reached the title says SYSTEM, and no flight is shorter than ${SHORTEST} s (${said})`);
        return true;
      };
      // FIND (NEAREST), then FOLLOW. The nearest sun can be a dead one, whose worlds FOLLOW passes over, by the hour: then NEXT, the
      // tour, which goes to suns with worlds, and FOLLOW there. The page has no word for a dead sun, so that FOLLOW passes over
      // nothing else is held here first, on the engine: found by NEAREST or flown to, a living sun with a world clear of it has one
      // followed, the same sun dead has none.
      {
        // (A folder of its own: these reach out of `backdrops`, which would move where everything else is compiled to.)
        const SKY = path.join(ROOT, 'Temp', 'cyclical-follow-out');
        execFileSync(process.execPath, [TSC, 'app/lib/backdrops/starfieldplus/sim.ts', 'app/lib/backdrops/starfieldplus/def.ts', '--outDir', SKY, '--rootDir', 'app/lib', '--strict', '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop'], { cwd: ROOT, stdio: 'inherit' });
        const ST = require(path.join(SKY, 'backdrops', 'starfieldplus', 'sim.js'));
        const { STARFIELD_PLUS_DEF } = require(path.join(SKY, 'backdrops', 'starfieldplus', 'def.js'));
        const { parseValues } = require(path.join(SKY, 'backdrops', 'knobs.js'));
        const { WHOLE, DWARF } = require(path.join(SKY, 'backdrops', 'starfieldplus', 'powers.js'));
        const v = parseValues(STARFIELD_PLUS_DEF, {});
        const stars = ST.newStars(342, 192, { atlas: null });
        ST.starfieldplusEngine.step(stars, v, { w: 342, h: 192, pointer: null, solids: [], random: () => 0.5 }, 1 / 60);
        const follows = (how) => {
          const k = stars.visit.system;
          stars.sb.how[k] = how;
          ST.actOn(stars, 'follow', v);
          const planet = stars.visit.planet;
          stars.sb.how[k] = WHOLE;
          ST.goTo(stars, k, v);
          return planet >= 0;
        };
        const clear = (k) => stars.systems[k].planets.slice(0, v.planets).some((p) => p.a * (1 - p.e) > stars.systems[k].radius * 3 * 1.6);
        const wrong = [];
        let held = 0;
        const hold = (what) => {
          const k = stars.visit.system;
          if (!clear(k)) return;
          held += 1;
          if (!follows(WHOLE)) wrong.push(`${what} ${stars.systems[k].name}: alive, none followed`);
          if (follows(DWARF)) wrong.push(`${what} ${stars.systems[k].name}: dead, one followed`);
        };
        for (let n = 0; n < 12; n += 1) {
          ST.actOn(stars, 'nearest', v);
          hold('NEAREST');
        }
        for (let k = 0; k < v.systems; k += 1) {
          ST.goTo(stars, k, v);
          hold('AT');
        }
        assert.ok(held >= 50 && wrong.length === 0, `FOLLOW passes over no living sun's worlds (${held} suns; ${wrong.slice(0, 3).join('; ')})`);
        console.log(`      FOLLOW on the engine: a world followed at each of ${held} living suns, none at the same suns dead`);
      }
      const findAndFollow = async () => {
        await page.locator(`${SETTINGS} [data-backdrop-knob="nearest"]`).click();
        await sleep(10_000);
        let toured = 0;
        for (; !(await followed()) && toured < 4; toured += 1) {
          await page.locator(`${SETTINGS} [data-backdrop-knob="next"]`).click();
          await sleep(10_000);
        }
        if (toured > 0) console.log(`      no world to follow at the nearest sun: ${toured} on by NEXT`);
      };
      const rulers = [];
      const STAGE_LINE = /^THIS GALAXY · (UNLIT|YOUNG|BURNING|FADING|RED GLOW|SWALLOWED)( · [0-9.,]+ (BILLION |MILLION )?YEARS IN)?$/;
      const galaxyLines = [];
      // The pictures (--shots): every window put away by the site's own rule for SANDBOX (html[data-sandbox]: the windows, the
      // dock's row and the corner label), so the sky fills the frame; then back as it was. A visit glides to the middle of the
      // whole screen when the windows go (STARFIELDPLUS's spot), so the picture waits for it.
      const bare = async (name) => {
        if (!keepShots) return;
        await page.evaluate(() => document.documentElement.setAttribute('data-sandbox', ''));
        await sleep(2500);
        await page.screenshot({ path: path.join(SHOTS, `${name}.png`) });
        await page.evaluate(() => document.documentElement.removeAttribute('data-sandbox'));
      };
      // (The readout draws once the engine's first readings come: wait for it, as a person would see it a moment after the page.)
      await page.locator('[data-cyclical-ruler]').waitFor({ state: 'attached', timeout: 30000 }).catch(() => {});
      rulers.push(['cosmos', await ruler()]);
      // The = key, not +: Playwright reads a lone '+' as the joint of a key chord and presses nothing.
      for (let n = 0; n < 14; n += 1) {
        await sky('=');
        await sleep(80);
      }
      await sleep(1500);
      let at = await meter();
      // The = key dives into the dot nearest the middle (push 2b). Its zoom is read from that dot's galaxy, so it takes 18 to 21
      // presses from the cosmos; the drive presses on until it dives. (No arrow between presses: a nudge changes which dot is
      // nearest, the zoom falls back to that one's, and the dive passed or failed by the hour: 9 of 21 cycles, 2026-12-13.)
      let tries = 0;
      for (; tries < 30 && !inside(at); tries += 1) {
        await sky('=');
        await sleep(1500);
        at = await meter();
      }
      assert.ok(inside(at), `the = key at the deepest zoom dives into the dot nearest the middle (${at.slice(0, 100)})`);
      // The visit's meter: `AT TOVUM-29 (NEW)` and its planets; `, PLANET 2` while one is followed.
      const sun = (/\bAT ([A-Z][A-Z0-9'-]*)/.exec(at) ?? [null, null])[1];
      assert.ok(sun !== null && !/, PLANET \d/.test(at),`it lands round a sun, no planet followed (${at.slice(0, 100)})`);
      let named = await label();
      assert.ok(named.title !== null && named.title.endsWith(' · GALAXY'), `the label's title names the scale: GALAXY at the far end of the PULL-BACK (${named.title})`);
      assert.ok(named.galaxy === null || STAGE_LINE.test(named.galaxy), `the galaxy's own stage in words, when it is not home (${named.galaxy})`);
      galaxyLines.push(named.galaxy);
      // GALAXY-LIFE GL1: the corner label says where the galaxy stands (`IN A KNOT OF 31 · NEAREST GALAXY ... · PULLED ...`).
      const whereNow = await page.evaluate(() => document.querySelector('[data-cyclical-where]')?.textContent ?? null);
      console.log(`      where: ${whereNow}`);
      assert.ok(whereNow !== null && / · (IN A KNOT OF \d+|ON A THREAD OF \d+|IN A VOID OF \d+|ALONE IN A VOID|TAKEN BY ITS HOLE)( · |$)/.test(whereNow), `GL1: the galaxy's place line in the corner label (${whereNow})`);
      rulers.push(['galaxy', await ruler()]);
      console.log(`      ruler: ${rulers.map(([k, r]) => `${k} ${r === null ? 'none' : `${r.at.toFixed(3)} ${r.band}`}`).join(' / ')}`);
      assert.ok(rulers.every(([, r]) => r !== null && r.names === 6 && r.right <= r.width && r.right > r.width - 80), 'M2: the ruler is drawn at the right edge with its six families, in the cosmos and in the galaxy');
      assert.ok(rulers[0][1].at === 0 && rulers[0][1].band === 'GALAXY' && rulers[1][1].band === 'GALAXY', 'M2: in the cosmos and at the galaxy\'s far end the marker is at GALAXY');
      if (keepShots) await page.screenshot({ path: path.join(SHOTS, 'cyclical-dive-galaxy.png') });
      await sheet();
      await findAndFollow();
      await shut();
      at = await meter();
      const planet = (at.match(/AT .*?, PLANET \d+/) ?? [null])[0];
      assert.ok(planet !== null, `FIND (NEAREST) then FOLLOW: a planet followed (${at.slice(0, 100)})`);
      named = await label();
      assert.ok(named.title !== null && named.title.endsWith(' · PLANET'), `the title says PLANET while one is followed (${named.title})`);
      rulers.push(['planet', await ruler()]);
      const atPlanet = rulers[2][1];
      console.log(`      ruler at a planet: ${atPlanet === null ? 'none' : `${atPlanet.at.toFixed(3)} ${atPlanet.band}`}`);
      assert.ok(atPlanet !== null && atPlanet.at > rulers[1][1].at, 'M2: at a planet the marker is further down than at the galaxy');
      if (keepShots) await page.screenshot({ path: path.join(SHOTS, 'cyclical-dive-planet.png') });
      const skyline = await whole(page, 'cyclical-dive-skyline');
      for (let n = 0; n < 24; n += 1) {
        await sky('=');
        await sleep(150);
      }
      await sleep(5000);
      const air = await whole(page, 'cyclical-dive-air');
      at = await meter();
      assert.ok(at.includes(planet), `DESCENT: rolled all the way in, still on the planet (${at.slice(0, 100)})`);
      // (Close to a world every square can be lit both times: then its colours, `sum`, tell the pictures apart.)
      assert.ok(air.count !== skyline.count || air.sum !== skyline.sum, `DESCENT: the picture changed on the way down (${skyline.count} lit squares at the planet, ${air.count} in its air; colours ${skyline.sum} and ${air.sum})`);
      await sky('Escape');
      await sleep(5000);
      await sky('Escape');
      await sleep(3000);
      at = await meter();
      assert.ok(inside(at) && /FREE FLIGHT/.test(at), `ESC climbs to SKYLINE, the next ESC leaves the visit: STARFIELDPLUS's open sky (${at.slice(0, 100)})`);
      await sky('Escape');
      // (It flies out to the galaxy's far end first.)
      await sleep(6500);
      at = await meter();
      assert.ok(!inside(at) && /ENTROPY/.test(at), `ESC in the open sky climbs out of the galaxy onto the web (${at.slice(0, 100)})`);
      named = await label();
      assert.ok(named.title !== null && named.title.endsWith(' · COSMOS') && named.galaxy === null, `back on the web: COSMOS, no galaxy line (${named.title}; ${named.galaxy})`);
      // In again over the same dot, the hand-over's frames counted as it goes.
      await sky('=');
      const handover = await cost(page, 1.2);
      console.log(`      the hand-over: ${handover.fps.toFixed(1)} frames a second; main thread busy ${handover.busy.toFixed(0)} ms a second`);
      assert.ok(handover.fps >= 30, `at least 30 frames a second through the hand-over (${handover.fps.toFixed(1)})`);
      await sleep(500);
      at = await meter();
      // (Climbed out, the zoom is the web's again: = presses on until it dives, as on the way in.)
      let again = 1;
      for (; again < 30 && !inside(at); again += 1) {
        await sky('=');
        await sleep(1500);
        at = await meter();
      }
      assert.ok(inside(at), `= presses over the same dot dive again (${again} presses; ${at.slice(0, 100)})`);
      // (A last = can land after the dive and roll the camera a step in along the road: - rolls back out to the far end first,
      // then climbs. Pressed on, up to 12.)
      let outs = 0;
      for (; outs < 12 && inside(at); outs += 1) {
        await sky('-');
        await sleep(2500);
        at = await meter();
      }
      assert.ok(!inside(at), `- at the far end of the PULL-BACK climbs back out (${outs} presses; ${at.slice(0, 100)})`);
      console.log(`      out again in ${outs} press${outs === 1 ? '' : 'es'} of -`);
      // Push 2b: another dot, another galaxy (its own seed: Temp/check-cyclical-dive.cjs, section 7). The arrows pan the web on
      // to other dots and = dives, until it lands round a sun of another name.
      let other = null;
      for (let n = 0; n < 8 && (other === null || other === sun); n += 1) {
        for (let k = 0; k < 3; k += 1) {
          await sky('ArrowLeft');
          await sleep(200);
        }
        // (= pressed on until it dives: the arrows moved the nearest dot, and the key's zoom is read from that one's galaxy.)
        at = await meter();
        for (let p = 0; p < 30 && !inside(at); p += 1) {
          await sky('=');
          await sleep(1500);
          at = await meter();
        }
        other = inside(at) ? (/\bAT ([A-Z][A-Z0-9'-]*)/.exec(at) ?? [null, null])[1] : null;
        if (other !== null && other !== sun) break;
        for (let p = 0; p < 12 && inside(at); p += 1) {
          await sky('-');
          await sleep(2500);
          at = await meter();
        }
      }
      assert.ok(other !== null && other !== sun, `another dot dives into another galaxy (round ${other}, the first round ${sun})`);
      named = await label();
      assert.ok(named.galaxy === null || STAGE_LINE.test(named.galaxy), `its own stage in words (${named.galaxy})`);
      galaxyLines.push(named.galaxy);
      // One of the two may be the HOME galaxy (no stage: always alive), not both: home is one patch of 4418.
      assert.ok(galaxyLines.some((line) => line !== null), `a galaxy that is not home names its own stage (${galaxyLines.join(' | ')})`);
      assert.deepEqual(errors, [], 'no page errors (the dive)');
      // The pictures with every window put away (--shots), last, after every promise above: hiding the windows mid-visit
      // re-centres the visit on the whole screen, and the ESCs from a planet's air are proved on the page as people have it.
      // Here, in the second galaxy: round its sun, then FIND and FOLLOW, at SKYLINE, and down in the air.
      if (keepShots) {
        await bare('cyclical-dive-galaxy-2');
        await sheet();
        await findAndFollow();
        await shut();
        await bare('cyclical-dive-skyline-bare');
        for (let n = 0; n < 24; n += 1) {
          await sky('=');
          await sleep(150);
        }
        await sleep(5000);
        await bare('cyclical-dive-air-bare');
      }
      await context.close();
      pass(`THE DIVE: into a galaxy at ${sun}${tries > 0 ? ` (${14 + tries} presses of =)` : ''}; FIND then FOLLOW (${planet}); DESCENT into its air; ESC to SKYLINE, out of the visit, out onto the web; in again (${handover.fps.toFixed(1)} frames a second through the hand-over) and out with -; another dot, another galaxy (round ${other}); the label names the scale (GALAXY, PLANET, COSMOS) and the galaxy's own stage (${galaxyLines.filter((line) => line !== null).join(' | ')})`);
      if (process.argv.includes('--dive-only')) return;
    }
    if (!clockOnly) {
      // 9. SANDBOX (SPEC-starfield-3 push 1): the settings window's [ SANDBOX ] key puts the windows away and the strip along
      // the bottom (the corner label stays, the dock's row goes; every phase's words whole); the strip's keys; WATCH THE CYCLE stopped by a touch; the hover
      // label after half a second still, gone on a move; ESC puts the tool back to LOOK first, then leaves, the windows back;
      // the dock's OS button (the windows back) leaves too. `--plant esc` makes ESC leave at once, to show this step red.
      const { context, page, errors } = await open(browser);
      if (process.argv.includes('--plant') && arg('--plant', '') === 'esc') {
        await page.evaluate(() =>
          window.addEventListener(
            'keydown',
            (event) => {
              if (event.key === 'Escape') document.querySelector('[data-sandbox-key="leave"]')?.click();
            },
            { capture: true },
          ),
        );
      }
      const SETTINGS = '[data-dock-window="aquarium"]';
      const seen = () =>
        page.evaluate((settings) => {
          const shown = (selector) => {
            const el = document.querySelector(selector);
            if (el === null) return false;
            const style = getComputedStyle(el);
            const box = el.getBoundingClientRect();
            return style.display !== 'none' && style.visibility !== 'hidden' && box.width > 0 && box.height > 0;
          };
          return {
            on: document.documentElement.hasAttribute('data-sandbox'),
            strip: shown('[data-sandbox-strip]'),
            frame: shown('[data-site-window="frame"]'),
            label: shown('[data-cyclical-readout]'),
            // The dock's row, tucked or not: shown means any of its keys still visible (SANDBOX puts it away with the windows).
            dock: [...document.querySelectorAll('[data-dock], [data-dock] *')].some((el) => getComputedStyle(el).visibility === 'visible'),
            // The ten acts' words (C2; the seven phases before), whole: no cell's text wider or taller than its cell (Luke's words, never cut).
            clipped: [...document.querySelectorAll('[data-sandbox-phase]')].filter((cell) => cell.scrollWidth > cell.clientWidth || cell.scrollHeight > cell.clientHeight).map((cell) => cell.textContent),
            dockWhy: (() => {
              const row = document.querySelector('[data-dock]');
              const key = document.querySelector('[data-dock-key="os"]');
              const chain = [];
              for (let el = key; el !== null && chain.length < 8; el = el.parentElement) chain.push(`${el.tagName}.${String(el.className).split(' ')[0]}:${getComputedStyle(el).visibility}`);
              return { row: row === null ? null : getComputedStyle(row).visibility, keys: [...document.querySelectorAll('[data-dock-key]')].map((k) => k.getAttribute('data-dock-key')).join(','), chain: chain.join(' < ') };
            })(),
            settings: shown(settings),
            tool: document.querySelector('[data-sandbox-tool][aria-pressed="true"]')?.getAttribute('data-sandbox-tool') ?? null,
            speed: document.querySelector('[data-sandbox-speed]')?.textContent ?? null,
            paused: document.querySelector('[data-sandbox-key="pause"]')?.getAttribute('aria-pressed') ?? null,
            hover: document.querySelector('[data-cyclical-label]')?.textContent ?? null,
          };
        }, SETTINGS);
      const enter = async () => {
        if ((await page.locator(SETTINGS).count()) === 0) await page.evaluate(() => document.querySelector('[data-backdrop-key]').click());
        await page.locator(`${SETTINGS} [data-backdrop-knob="sandbox"]`).click();
        await page.waitForSelector('[data-sandbox-strip]', { timeout: 10000 });
        await sleep(400);
      };
      const before = await seen();
      assert.ok(!before.on && before.frame, `before: the board window shown, no SANDBOX (${JSON.stringify(before)})`);
      await enter();
      let now = await seen();
      assert.ok(now.on && now.strip && !now.frame && !now.settings, `[ SANDBOX ]: the windows put away, the strip shown (${JSON.stringify(now)})`);
      assert.deepEqual(now.clipped, [], `every phase's words read whole in its cell (${JSON.stringify(now.clipped)})`);
      assert.ok(now.label && !now.dock, `the corner label stays, the dock's row goes with the windows (${JSON.stringify(now)})`);
      assert.equal(now.speed, '1 HOUR/S', 'from the moment shown, on your own clock at 1 HOUR/S (card 1)');
      if (keepShots) {
        await sleep(2000);
        await page.screenshot({ path: path.join(SHOTS, 'cyclical-sandbox-pace.png') });
      }
      await page.locator('[data-sandbox-key="pause"]').click();
      await sleep(300);
      assert.equal((await seen()).paused, 'true', '[ || ] pauses');
      await page.locator('[data-sandbox-key="pause"]').click();
      const liveAt = Number(await page.locator('[data-sandbox-pace]').getAttribute('data-live-at'));
      await page.locator('[data-sandbox-pace]').fill((liveAt + 3).toFixed(4));
      await sleep(300);
      now = await seen();
      assert.ok(now.paused === 'false' && now.speed === 'x1K', `[ > ] runs on, x1K sets the speed (${JSON.stringify(now)})`);
      if (keepShots) {
        await sleep(2000);
        await page.screenshot({ path: path.join(SHOTS, 'cyclical-sandbox-x1k.png') });
      }
      await page.locator('[data-sandbox-key="watch"]').click();
      await sleep(400);
      now = await seen();
      assert.ok(now.speed !== null && now.speed.startsWith('WATCHING'), `WATCH THE CYCLE goes round (${now.speed})`);
      // A touch on the bare sky stops it where it is.
      await page.mouse.move(683, 300);
      await page.mouse.down();
      await page.mouse.up();
      await sleep(400);
      now = await seen();
      assert.ok(now.paused === 'true' && !now.speed.startsWith('WATCHING'), `a touch stops WATCH THE CYCLE where it is (${JSON.stringify(now)})`);
      // The hover label: half a second still asks the sky; a move clears it.
      // (Where to rest: the brightest of the frame's own lit cells, a few tried, each far from the last, until one is a hole, a
      // knot or a galaxy. A fixed pixel found something in 3 or 4 cycles of 16.)
      // (At the same moment every hour: the middle of EVENT HORIZON, holes and galaxies on the web; the OPEN MOMENT is an even field.)
      await page.locator('[data-sandbox-phase="event-horizon"]').click();
      await sleep(1500);
      const spots = await litSpots(page);
      let rested = null;
      let restAt = null;
      for (const spot of spots) {
        await page.mouse.move(spot.x, spot.y);
        await sleep(1500);
        rested = (await seen()).hover;
        if (rested !== null && rested.trim().length > 0) {
          restAt = spot;
          break;
        }
      }
      console.log(`      the hover rests at ${restAt === null ? 'none' : `${restAt.x},${restAt.y}`} of ${spots.length} lit spots tried: ${rested}`);
      assert.ok(rested !== null && rested.trim().length > 0, `half a second still, the hover label says what is there (${rested})`);
      // The wheel moves the camera under the resting pointer: the label goes, and comes back after another rest.
      await page.mouse.wheel(0, -120);
      await sleep(200);
      assert.equal((await seen()).hover, null, 'a wheel zoom under the resting pointer clears the hover label');
      await sleep(1500);
      assert.ok((await seen()).hover !== null, 'and after another rest it says what is there now');
      await page.mouse.move(700, 330);
      await sleep(200);
      const moved = (await seen()).hover;
      assert.equal(moved, null, `a move clears the hover label (${moved})`);
      if (keepShots) {
        // The pictures for the coordinator, scrubbed to the middle of EVENT HORIZON (the OPEN MOMENT is an even field): SANDBOX,
        // then zoomed to KNOT with the label beside the pointer.
        await page.locator('[data-sandbox-phase="event-horizon"]').click();
        await page.mouse.move(700, 330);
        await sleep(1500);
        await page.screenshot({ path: path.join(SHOTS, 'cyclical-sandbox.png') });
        for (let n = 0; n < 13; n += 1) {
          await page.mouse.wheel(0, -120);
          await sleep(60);
        }
        await page.mouse.move(646, 286);
        await sleep(2000);
        await page.screenshot({ path: path.join(SHOTS, 'cyclical-sandbox-knot.png') });
      }
      await page.locator('[data-sandbox-tool="hole"]').click();
      await sleep(300);
      assert.equal((await seen()).tool, 'hole', 'BLACK HOLE chosen');
      if (keepShots) {
        await page.mouse.click(560, 300);
        await page.mouse.move(900, 200);
        await sleep(2500);
        await page.screenshot({ path: path.join(SHOTS, 'cyclical-sandbox-hole.png') });
      }
      await page.keyboard.press('Escape');
      await sleep(400);
      now = await seen();
      assert.ok(now.on && now.tool === 'look', `the first ESC puts the tool back to LOOK and stays in SANDBOX (${JSON.stringify(now)})`);
      await page.keyboard.press('Escape');
      await sleep(600);
      now = await seen();
      assert.ok(!now.on && !now.strip && now.frame, `the second ESC leaves: the strip gone, the windows back (${JSON.stringify(now)})`);
      await enter();
      // The dock's OS button (put away in SANDBOX, but whatever brings the windows back still leaves: pressed by the page).
      await page.evaluate(() => document.querySelector('[data-dock-key="os"]').click());
      await sleep(600);
      now = await seen();
      assert.ok(!now.on && !now.strip && now.frame, `the dock's OS button brings the windows back and leaves SANDBOX (${JSON.stringify(now)})`);
      assert.deepEqual(errors, [], 'no page errors (SANDBOX)');
      await context.close();
      pass(`SANDBOX: the windows and the dock away, the strip with every phase whole, the label kept; [ || ], x1K, WATCH THE CYCLE stopped by a touch; the hover label (${rested.trim()}) after a rest, gone on a move; ESC: LOOK, then out; the dock's OS button out`);
      // AUTO's ladder on a slow machine: DETAIL steps down from HIGH.
      // A 4K screen at the finest grid with four panes (about 18 times home's squares), and Chrome six times slower: frames well
      // over AUTO's bound. Chrome's slowing may not reach the sky's own thread, so the size alone must do it (at 2560 x 1440
      // a fast machine sat on the bound and the step passed one run in three).
      const slow = await open(browser, { width: 3840, height: 2160, throttle: 6, knobs: { cell: 2, parallel: '4' } });
      await slow.page.evaluate(() => document.querySelector('[data-backdrop-key]').click());
      await slow.page.locator(SETTINGS).waitFor({ timeout: 30000 });
      // Slowed six times, the sky's first picture can come late on a busy machine: wait up to 30 s for the window to close.
      const readDetail = () =>
        slow.page.evaluate((settings) => {
          for (const meter of document.querySelectorAll(`${settings} [data-backdrop-meters] > span`)) {
            if (meter.firstElementChild?.textContent === 'DETAIL') return Number(meter.lastElementChild?.textContent);
          }
          return null;
        }, SETTINGS);
      let detail = null;
      for (const end = Date.now() + 30000; Date.now() < end; await sleep(1000)) {
        detail = await readDetail();
        if (detail !== null && detail < 3) break;
      }
      assert.ok(detail !== null && detail < 3, `six times slower, AUTO steps DETAIL down from HIGH (the meter reads ${detail}: 3 HIGH, 2 MEDIUM, 1 LOW)`);
      await slow.context.close();
      pass(`AUTO's ladder: six times slower, DETAIL stepped down to ${detail === 2 ? 'MEDIUM' : 'LOW'}`);
      if (process.argv.includes('--sandbox-only')) return;
    }
    if (!clockOnly) {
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
    if (!clockOnly) {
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
      assert.equal(place.lines.length, 3, 'the label is three lines (SPEC-starfield-3 push 1: the time scale under the clock)');
      assert.match(place.lines[2], /^(1 S = [\d.]+ [A-Z ]+|TIME STOPPED)$/, `its third line: the time scale in words (${place.lines[2]})`);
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
      pass(`the corner label: three lines at ${px(place.label)}, on top of the board window, clicks through to it, clear of the music bar, the dock row and FULLSCREEN, under the dock row's layer; READOUT OFF hides it`);
    }
    if (!clockOnly) {
      const { context, page } = await open(browser, { backdrop: 'tile' });
      const tile = await cost(page);
      console.log(`      TILE: ${tile.fps.toFixed(1)} frames a second; main thread busy ${tile.busy.toFixed(0)} ms a second (the page's own, to set CYCLICAL OMEGA's against)`);
      await context.close();
    }
    if (!clockOnly) {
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
      // reads `TIME —` from POINT B to the turn and runs otherwise, the strips hold still at POINT B with ENTROPY full,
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
          // Push 4b: two lines, the title, then `TIME 22:54 · AGE 2.2 BILLION YEARS · E ■■■·· P ■■··· F ■■■■·` (the age since
          // COSMOLOGY.md C2). A naming line, while one is said, sits between them (`data-cyclical-line`): read past it.
          const rows = text.split('\n');
          const title = rows[0];
          const status = rows.find((row) => row.startsWith('TIME ')) ?? '';
          const parts = status.split(' · ');
          const time = parts[0];
          const strips = parts.length > 2 ? parts[parts.length - 1] : '';
          // (The scale in view comes after the act, `· COSMOS`: not part of it.)
          const found = /^CYCLICAL OMEGA · CYCLE (\d+) · ([^·]+?)(?: · .*)?$/.exec(title);
          assert.ok(found, `the readout's title line reads as the SPEC's (${title})`);
          seen.push({ n: Number(found[1]), word: found[2], time, strips });
          // With --shots: the whole screen once in COSMIC DAWN (FRICTION before C2) and once well into POINT B, readout and all.
          const shot = { 'COSMIC DAWN': 'cyclical-readout-friction', 'POINT B': 'cyclical-readout-pointb' }[found[2]];
          if (keepShots && shot !== undefined && seen.filter((s) => s.word === found[2]).length === 6) await page.screenshot({ path: path.join(SHOTS, `${shot}.png`) });
          if (zoomCost === null && found[2] === 'THAT IS THIS AND THIS IS THAT') zoomCost = await cost(page, 2);
        }
        await sleep(250);
      }
      // COSMOLOGY.md C2: the title names his acts. At this speed the readout's own tick (a second) is 40 seconds of the cycle, so
      // an act shorter than two of them (THE VAULTS OPEN, THE GOO) may pass between two readings: it may be skipped, never
      // put out of order.
      const K = require(path.join(OUT, 'cyclical', 'cosmology.js'));
      const words = K.ACT_SPANS.map((a) => a.name);
      const brief = new Set(K.ACT_SPANS.filter((a) => ((a.to - a.from) * length) / FAST < 2000).map((a) => a.name));
      const order = seen.map((s) => s.word).filter((w, i, all) => i === 0 || all[i - 1] !== w);
      console.log(`      fast clock (${FAST}x): ${seen.length} readings; acts in turn: ${order.join(' > ')}`);
      for (const word of words) if (!brief.has(word)) assert.ok(order.includes(word), `the readout named ${word} as it passed`);
      for (let i = 1; i < order.length; i += 1) {
        let a = words.indexOf(order[i - 1]);
        const b = words.indexOf(order[i]);
        assert.ok(a >= 0 && b >= 0, `the title names an act (${order[i - 1]}, ${order[i]})`);
        for (a = (a + 1) % words.length; a !== b && brief.has(words[a]); a = (a + 1) % words.length);
        assert.ok(a === b, `the acts come in order, only a brief one skipped (${order[i - 1]} then ${order[i]})`);
      }
      const cycles = [...new Set(seen.map((s) => s.n))];
      assert.ok(cycles.length === 2 && cycles[1] === cycles[0] + 1, `the cycle counts on by one at the turn (${cycles.join(' then ')})`);
      const stillWords = ['POINT B', 'THAT IS THIS AND THIS IS THAT', 'ONE HORIZON'];
      for (const s of seen) assert.equal(s.time === 'TIME —', stillWords.includes(s.word), `the clock ${stillWords.includes(s.word) ? 'stops' : 'runs'} in ${s.word} (${s.time})`);
      // The strips come from the sky's meters (twice a second); a reading or two into POINT B may still carry the last of EVENT HORIZON.
      const atB = seen.filter((s) => s.word === 'POINT B').slice(3);
      assert.ok(atB.length >= 3, `POINT B read long enough to judge its strips (${atB.length} readings)`);
      assert.ok(atB.every((s) => s.strips === atB[0].strips), `at POINT B the strips hold still (${atB[0].strips})`);
      assert.ok(/^E ■{5} P ·{5} /.test(atB[0].strips), `at POINT B ENTROPY is full and POTENTIAL empty (${atB[0].strips})`);
      pass(`a whole cycle at ${FAST}x: every act in his words, in order; CYCLE ${cycles[0]} to ${cycles[1]}; TIME — from POINT B to the turn; the strips still at POINT B`);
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
