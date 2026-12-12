#!/usr/bin/env node
/**
 * CRASH MARKS X3, ON THE REAL PAGE (coordinator-1211: "one mock-server drive: dive home, two bodies set on a course with SANDBOX,
 * hover the red, click, then hover the purple after the hit; three shots"): the home galaxy is dived into as the journey drive does,
 * a black hole is put down and a planet thrown at it, the red x (a coming crash) is hovered, clicked (the camera flies and
 * follows), and after the hit the purple x is hovered.
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-crash-marks.cjs
 *
 * Pictures: I:\DEBASER\sessions\handovers\crash-marks-page-1-red-hover.png, -2-red-click.png, -3-purple-hover.png (and in Temp/browse).
 * Nothing reaches the live database.
 */
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'Temp', 'crash-page-out');
const SHOTS = path.join(ROOT, 'Temp', 'browse', 'crash-marks');
const HANDOVER = 'I:\\DEBASER\\sessions\\handovers';
const arg = (name, fallback) => {
  const at = process.argv.indexOf(name);
  return at >= 0 && process.argv[at + 1] !== undefined ? process.argv[at + 1] : fallback;
};
const BASE = arg('--base', null);
const FILM = false;
const SHARE = 0.3;
if (BASE === null) {
  console.error('drive-crash-marks: run it as `node Temp/run-mock-drive.cjs scripts/drive-crash-marks.cjs`');
  process.exit(2);
}
setTimeout(() => {
  console.error('drive-crash-marks: stopped at its 8-minute limit');
  process.exit(3);
}, 8 * 60_000).unref();

fs.mkdirSync(SHOTS, { recursive: true });
execFileSync(
  process.execPath,
  [
    path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc'), 'app/lib/backdrops/cyclical/dive.ts', 'app/lib/backdrops/cyclical/def.ts', 'app/lib/backdrops/engine.ts',
    '--outDir', OUT, '--rootDir', 'app/lib', '--module', 'commonjs', '--target', 'es2020', '--lib', 'es2023,dom,dom.iterable', '--skipLibCheck', '--strict', '--types', 'node',
  ],
  { cwd: ROOT, stdio: 'inherit' },
);
const at = (file) => require(path.join(OUT, 'backdrops', 'cyclical', `${file}.js`));
const S = at('sim');
const C = at('cycle');
const G = at('galaxies');
const D = at('dive');
const P = at('places');
const { CYCLICAL_DEF } = at('def');

const VALUES = { ...CYCLICAL_DEF.defaults, detail: 'high' };
const CELL = 3;
const [WIDE, TALL] = [1920, 1080];
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const wrap = (d, size) => d - Math.round(d / size) * size;

// The moment: the next cycle, `SHARE` of the way through, so the web is formed wherever the real hour happens to be. Both
// the page (its thread too) and the copy here run on that clock.
const clockBy = C.CYCLE_EPOCH + (C.cycleAt(Date.now(), 60).n + 1 + SHARE) * 60 * 60_000 - Date.now();
S.CYCLICAL_CLOCK.now = () => Date.now() + clockBy;
const shiftClock = (by) => {
  const real = Date.now.bind(Date);
  Date.now = () => real() + by;
};

/** The cosmos as the page has it: the engine's own code, the same moment, the same rolls of the wheel. */
function copyOfCosmos() {
  const env = { w: Math.ceil(WIDE / CELL), h: Math.ceil(TALL / CELL), pointer: null, solids: [], random: Math.random };
  const state = S.cyclicalEngine.init(env, VALUES);
  const { matter } = state.cycle;
  const still = () => {
    S.cyclicalEngine.step(state, VALUES, env);
    state.root.cam = { ...state.root.camTo };
  };
  const cells = (x, y) => {
    const v = S.viewAt(env.w, env.h, state.root.camTo);
    return { x: env.w / 2 + wrap(x - state.root.camTo.x, 1) * v.s, y: env.h / 2 + wrap(y - state.root.camTo.y, 0.5) * v.s };
  };
  const dotAt = (i) => S.dotAt(state, i, env);
  const holeAt = (h) => cells(state.rails.holeX[h], state.rails.holeY[h]);
  const seedOf = (i) => G.galaxySeed(state.u, state.n, matter, i);
  const onScreen = (p) => p.x > env.w * 0.08 && p.x < env.w * 0.92 && p.y > env.h * 0.1 && p.y < env.h * 0.85;

  /** What each journey goes to: a dot (or a hole) and what it is, in words. */
  const find = (what) => {
    still();
    const { rails } = state;
    if (what === 'hole') {
      let h = -1;
      for (let k = 0; k < rails.holeMass.length; k += 1) if (onScreen(holeAt(k)) && (h < 0 || rails.holeMass[k] > rails.holeMass[h])) h = k;
      return { where: () => holeAt(h), dot: -1, words: `the cosmos's biggest hole on the screen (hole ${h}, mass ${rails.holeMass[h].toFixed(2)})` };
    }
    const kindWanted = { home: 'spiral', spiral: 'spiral', giant: 'giant', dwarf: 'dwarf', unlit: 'spiral' }[what];
    const places = P.placesOf(state.cycle);
    let best = null;
    for (let i = 0; i < matter.n; i += 1) {
      if (rails.matterIn[i] === 1) continue;
      const p = dotAt(i);
      if (!onScreen(p)) continue;
      const seed = seedOf(i);
      if ((seed === G.HOME_SEED) !== (what === 'home')) continue;
      const place = P.placeAt(places, matter.qx[i], matter.qy[i]);
      if (what !== 'home' && (place.kind !== kindWanted || place.seat >= 0)) continue;
      const life = D.dotPlace(state, i, VALUES);
      const lit = life.stage === 'burning' ? 2 : life.stage === 'young' || life.stage === 'fading' ? 1 : 0;
      // UNLIT: one that stays so the whole way in.
      // The loneliest, among the ones alight (a spiral all by itself on its thread; for the others it only makes them easy to aim at).
      const alone = what === 'home' ? -Math.hypot(p.x - env.w / 2, p.y - env.h / 2) : (what === 'unlit' ? Number(Math.min(state.cycle.ignite[i], state.cycle.swallow[i]) > SHARE + 0.1) : lit) * 1e6;
      if (best === null || alone > best.alone) best = { alone, i, life: { ...life }, list: [i] };
      else if (alone === best.alone) best.list.push(i);
    }
    if (best === null) return null;
    if (what !== 'home') {
      let gap = -1;
      for (const i of best.list.filter((_, n) => n % Math.ceil(best.list.length / 400) === 0)) {
        let near = Infinity;
        for (let j = 0; j < matter.n; j += 1) {
          if (j === i || rails.matterIn[j] === 1) continue;
          near = Math.min(near, Math.hypot(wrap(rails.matterX[j] - rails.matterX[i], 1), wrap(rails.matterY[j] - rails.matterY[i], 0.5)));
        }
        if (near > gap) [gap, best.i] = [near, i];
      }
    }
    const spec = G.specOfDot(state.cycle, matter, best.i, seedOf(best.i));
    const life = D.dotPlace(state, best.i, VALUES);
    return { where: () => dotAt(best.i), dot: best.i, words: `dot ${best.i}: a ${spec.kind}, ${what === 'home' ? 'HOME' : `${life.stage}, age ${life.age.toFixed(2)}`}, heart ${spec.heart === null ? 'none' : Math.round(spec.heart.r)}` };
  };
  return {
    find,
    still,
    z: () => state.root.camTo.z,
    nearest: (p) => S.dotUnder(state, p.x, p.y, env, D.DIVE.reach),
    roll: (p, action) => S.cyclicalEngine.action(state, action, VALUES, { ...env, pointer: { ...p, down: false } }),
  };
}


const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const target = copyOfCosmos().find('home');
if (target === null) throw new Error('no home galaxy on the screen');
const cosmos = copyOfCosmos();
const home = cosmos.find('home');

async function main() {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--no-first-run', '--hide-scrollbars', '--use-angle=swiftshader'] });
  try {
    const context = await browser.newContext({ viewport: { width: WIDE, height: TALL } });
    await context.addInitScript(() => {
      try {
        localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
        localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ detail: 'high' }));
      } catch {
        // No storage.
      }
    });
    await context.addInitScript(shiftClock, clockBy);
    // What the sky's thread sends for the marks, overheard (for the words of this run).
    await context.addInitScript(() => {
      window.__marks = [];
      const Real = window.Worker;
      window.Worker = class extends Real {
        constructor(...args) {
          super(...args);
          this.addEventListener('message', (event) => {
            const m = event.data && event.data.marks;
            if (event.data && event.data.type === 'drawn' && m && m.marks) window.__marks.push({ t: Math.round(performance.now()), mode: m.mode, soon: m.marks.filter((x) => x.soon).length, past: m.marks.filter((x) => !x.soon).length });
          });
        }
      };
    });
    await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(String(error)));
    page.on('worker', (worker) => worker.evaluate(shiftClock, clockBy).catch(() => {}));
    await page.goto(BASE + '/forum', { waitUntil: 'load', timeout: 180000 });
    await page.waitForSelector('.backdrop-canvas', { timeout: 60000 });
    await page.waitForFunction(() => document.documentElement.getAttribute('data-gate') !== 'up', null, { timeout: 60000 }).catch(() => {});
    await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on'));
    await page.mouse.move(WIDE / 2, TALL / 2);
    await sleep(4000);
    const label = () => page.evaluate(() => Object.fromEntries(['title', 'galaxy', 'where'].map((n) => [n, document.querySelector('[data-cyclical-' + n + ']')?.textContent ?? null])));
    const scale = async () => ((await label()).title ?? '').split(' · ').pop();
    const point = async (p) => {
      await page.mouse.move(p.x * CELL, p.y * CELL);
      await sleep(250);
    };
    const roll = async (inward, p = null) => {
      if (p !== null) await point(p);
      await page.mouse.wheel(0, inward ? -100 : 100);
    };
    // In over HOME to the deepest zoom, then into it.
    while (cosmos.z() < 48 * 0.999 && cosmos.z() < S.ZOOM.most * 0.999) {
      cosmos.still();
      const p = home.where();
      await roll(true, p);
      cosmos.roll(p, 'wheel-in');
      await sleep(60);
    }
    let inside = false;
    for (let tries = 0; tries < 5 && !inside; tries += 1) {
      cosmos.still();
      await point(home.where());
      await page.mouse.wheel(0, -100);
      await sleep(2600);
      inside = (await scale()) !== 'COSMOS';
    }
    if (!inside) throw new Error('did not get into the home galaxy');
    console.log('  in: ' + JSON.stringify(await label()));
    await sleep(3000);
    // In further, over the galaxy's middle, until a system fills the view.
    const flat = async (name) => {
      await page.screenshot({ path: path.join(SHOTS, name) });
      console.log('  ' + name + ': ' + JSON.stringify(await label()));
    };
    await page.mouse.move(1050, 490);
    await sleep(300);
    for (let n = 0; n < 16; n += 1) {
      await page.mouse.wheel(0, -100);
      await sleep(350);
    }
    await sleep(2500);
    // SANDBOX's powers: the settings window's press knob.
    const key = async (name) => {
      const SETTINGS = '[data-dock-window="aquarium"]';
      if ((await page.locator(SETTINGS).count()) === 0) await page.evaluate(() => document.querySelector('[data-backdrop-key]').click());
      await page.locator(SETTINGS + ' [data-backdrop-knob="' + name + '"]').waitFor({ state: 'attached', timeout: 30000 });
      await page.evaluate((s) => document.querySelector(s).click(), SETTINGS + ' [data-backdrop-knob="' + name + '"]');
      await page.keyboard.press('Escape');
      await page.locator(SETTINGS).waitFor({ state: 'detached', timeout: 10000 });
      await page.mouse.move(WIDE / 2, TALL / 2);
      await page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur());
      await sleep(500);
    };
    const mid = { x: WIDE / 2, y: TALL / 2 };
    await key('press-hole');
    await page.mouse.click(mid.x, mid.y);
    await sleep(800);
    const bodies = async (what) => console.log('  ' + what + ': ' + ((await page.evaluate(() => document.body.innerText)).match(/\d+ BOD\w+/) || ['no count'])[0]);
    await bodies('after the hole');
    await key('press-planet');
    // The planet thrown at the hole, slowly: pressed 300 px to the left, dragged toward it, let go.
    const from = { x: mid.x - 90, y: mid.y + 10 };
    await page.mouse.move(from.x, from.y);
    await sleep(200);
    await page.mouse.down();
    for (let n = 1; n <= 10; n += 1) {
      await page.mouse.move(from.x + n * 3, from.y - n * 0.3);
      await sleep(40);
    }
    await page.mouse.up();
    await page.mouse.move(mid.x, mid.y + 300);
    const red = page.locator('[data-crash-mark="soon"]');
    const shot = async (name) => {
      const file = path.join(SHOTS, name);
      await page.screenshot({ path: file });
      try {
        fs.copyFileSync(file, path.join(HANDOVER, name));
      } catch (error) {
        console.log('  (could not copy to the handovers folder: ' + error.message + ')');
      }
      console.log('  shot ' + name);
    };
    // The red mark comes within a second of the throw and stays until the hit: watched from the moment the body is let go.
    let seen = false;
    for (let n = 0; n < 600 && !seen; n += 1) {
      seen = (await red.count()) > 0;
      if (!seen) await sleep(50);
    }
    await bodies('after the planet');
    console.log('  a red mark on the page: ' + seen + ' (' + (await red.count()) + ')');
    const heard = await page.evaluate(() => window.__marks);
    console.log('  marks heard from the sky: ' + heard.length + ', with a red one: ' + heard.filter((h) => h.soon > 0).length + ', modes ' + [...new Set(heard.map((h) => h.mode))].join('/') + ', first ' + JSON.stringify(heard.slice(0, 3)) + ', last ' + JSON.stringify(heard.slice(-2)));
    if (seen) {
      // A press and drag that starts on a mark goes to the sky and holds the body under the mark (a body in the hand has no coming crash, so the red goes while it is held): no flight.
      {
        const box0 = await red.first().boundingBox();
        if (box0 !== null) {
          const px = box0.x + box0.width / 2;
          const py = box0.y + box0.height / 2;
          await page.mouse.move(px, py);
          await page.mouse.down();
          for (let n = 1; n <= 12; n += 1) {
            await page.mouse.move(px + n * 2, py + n * 2);
            await sleep(60);
          }
          await sleep(300);
          const goneWhileHeld = (await red.count()) === 0;
          await page.mouse.up();
          console.log('  CLAIM press-and-drag on a mark: the body under it was taken in the hand (its red mark went while held): ' + goneWhileHeld);
          if (!goneWhileHeld) throw new Error('a press-and-drag starting on a mark did not hold the body under it');
          // Let go: the crash is foreseen again.
          seen = false;
          for (let n = 0; n < 300 && !seen; n += 1) {
            seen = (await red.count()) > 0;
            if (!seen) await sleep(100);
          }
          console.log('  the red mark is back after letting go: ' + seen);
          if (!seen) throw new Error('the red mark did not come back after the body was let go');
        }
      }
      for (let n = 0; n < 8; n += 1) {
        await red.first().hover().catch(() => {});
        await sleep(500);
        if ((await page.locator('[data-crash-words]').count()) > 0) break;
      }
      console.log('  hover words: ' + JSON.stringify(await page.locator('[data-crash-words]').allInnerTexts()));
      await shot('crash-marks-page-1-red-hover.png');
      await red.first().click();
      await sleep(1800);
      console.log('  after the click: ' + (await red.count()) + ' red, label ' + JSON.stringify(await label()));
      await shot('crash-marks-page-2-red-click.png');
    }
    // After the hit: the purple one.
    const past = page.locator('[data-crash-mark="past"]');
    let hit = false;
    for (let n = 0; n < 90 && !hit; n += 1) {
      hit = (await past.count()) > 0;
      if (!hit) await sleep(500);
    }
    console.log('  a purple mark on the page: ' + hit);
    if (hit) {
      await past.first().hover();
      await sleep(600);
      console.log('  hover words: ' + JSON.stringify(await page.locator('[data-crash-words]').allInnerTexts()));
      await shot('crash-marks-page-3-purple-hover.png');
      // Rolling the wheel with the pointer over a mark still zooms the sky (it must never be blocked by the mark).
      const where = async () => {
        const box = await past.first().boundingBox().catch(() => null);
        return box === null ? null : { x: box.x, y: box.y };
      };
      const a = await where();
      await sleep(800);
      const b = await where();
      const drift = a === null || b === null ? 0 : Math.hypot(a.x - b.x, a.y - b.y);
      for (let n = 0; n < 3; n += 1) {
        await page.mouse.wheel(0, -100);
        await sleep(500);
      }
      await sleep(600);
      const c = await where();
      const moved = b === null || c === null ? 1e9 : Math.hypot(b.x - c.x, b.y - c.y);
      console.log('  CLAIM wheel over a mark: the mark moved ' + (moved === 1e9 ? 'away (gone)' : moved.toFixed(1) + ' px') + ' with three rolls, ' + drift.toFixed(1) + ' px on its own');
      if (!(moved > drift + 5)) throw new Error('rolling the wheel over a mark did not zoom the sky');
    }
    if (errors.length > 0) console.log('  page errors: ' + errors.slice(0, 3).join(' | '));
    if (!seen || !hit) throw new Error('the marks did not both appear (red ' + seen + ', purple ' + hit + ')');
  } finally {
    await browser.close();
  }
}
main().then(
  () => process.exit(0),
  (error) => {
    console.error('drive-crash-marks: FAILED: ' + (error && error.stack ? error.stack : error));
    process.exit(1);
  },
);
