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
process.env.NEXT_PUBLIC_OMEGA_HOME = 'on'; // HOME is switched off on the site (home-switch.ts): held here as it is with the switch on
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
let SHARE = 0.3;
const WEB = process.argv.includes('--web');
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
let clockBy = C.CYCLE_EPOCH + (C.cycleAt(Date.now(), 60).n + 1 + SHARE) * 60 * 60_000 - Date.now();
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
  /** X4's web: the dot nearest HOME that a great hole takes between 0.35 and 0.8 of the cycle, and when (a share of the cycle). */
  const webPick = () => {
    still();
    const home = find('home').dot;
    const { swallow } = state.cycle;
    let best = -1;
    let bestD = Infinity;
    for (let i = 0; i < matter.n; i += 1) {
      if (i === home || !(swallow[i] > 0.35 && swallow[i] < 0.8)) continue;
      const d = Math.hypot(wrap(state.rails.matterX[i] - state.rails.matterX[home], 1), wrap(state.rails.matterY[i] - state.rails.matterY[home], 0.5));
      if (d < bestD) [best, bestD] = [i, d];
    }
    return { dot: best, share: swallow[best] };
  };
  return {
    find,
    webPick,
    dotWhere: (i) => dotAt(i),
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
// X4's web: the clock put 200 s before a hole takes a galaxy near HOME (the red shows from 120 s), the view zoomed over that galaxy.
let webDot = -1;
if (WEB) {
  const pick = copyOfCosmos().webPick();
  webDot = pick.dot;
  SHARE = pick.share - 200 / 3600;
  clockBy = C.CYCLE_EPOCH + (C.cycleAt(Date.now(), 60).n + 1 + SHARE) * 60 * 60_000 - Date.now();
  console.log('  web: galaxy ' + webDot + ' is taken at ' + pick.share.toFixed(4) + ' of the cycle; the clock starts 200 s before');
}
const cosmosWeb = WEB ? copyOfCosmos() : null;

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
    if (WEB) {
      while (cosmosWeb.z() < 8) {
        cosmosWeb.still();
        const p = cosmosWeb.dotWhere(webDot);
        await roll(true, p);
        cosmosWeb.roll(p, 'wheel-in');
        await sleep(60);
      }
      await page.mouse.move(WIDE / 2, TALL / 2);
      const soon = page.locator('[data-crash-mark="soon"]');
      let red = 0;
      for (let n = 0; n < 240 && red === 0; n += 1) {
        red = await soon.count();
        if (red === 0) await sleep(500);
      }
      console.log('  red marks on the web: ' + red);
      if (red === 0) throw new Error('no red mark on the web');
      await soon.first().hover();
      await sleep(700);
      const words = await page.locator('[data-crash-words]').allInnerTexts();
      console.log('  red hover words: ' + JSON.stringify(words));
      console.log("  CLAIM web red words: IN m:ss (years), whose hole takes what: " + /IN \d+:\d\d \(\d+ (MILLION|BILLION|THOUSAND)? ?YEARS\)[\s\S]*TAKES A/.test(words.join(' ')));
      await page.screenshot({ path: path.join(SHOTS, 'crash-marks-web-1-red.png') });
      // The hole takes it: a purple one where it went in.
      const past = page.locator('[data-crash-mark="past"]');
      let purple = 0;
      for (let n = 0; n < 400 && purple === 0; n += 1) {
        purple = await past.count();
        if (purple === 0) await sleep(500);
      }
      console.log('  purple marks on the web: ' + purple);
      if (purple === 0) throw new Error('no purple mark on the web after the hit');
      await past.first().hover();
      await sleep(700);
      console.log('  purple hover words: ' + JSON.stringify(await page.locator('[data-crash-words]').allInnerTexts()));
      await page.screenshot({ path: path.join(SHOTS, 'crash-marks-web-2-purple.png') });
      // A click dives toward it: the view changes.
      const before = JSON.stringify(await label());
      const box = await past.first().boundingBox();
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      await sleep(4000);
      const after = JSON.stringify(await label());
      const across = (t) => { const m = /VIEW ([d.]+) (w+) LY/.exec(t); return m === null ? NaN : Number(m[1]) * ({ MILLION: 1e6, BILLION: 1e9, THOUSAND: 1e3 }[m[2]] ?? 1); };
      const dived = across(after) < across(before);
      console.log('  CLAIM web click dives (the view across gets narrower): ' + dived + ' (' + before + ' -> ' + after + ')');
      if (errors.length > 0) console.log('  page errors: ' + errors.slice(0, 3).join(' | '));
      if (!dived) throw new Error('a click on a web mark did not dive toward its galaxy');
      return;
    }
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
    const firstHoleAt = Date.now();
    await sleep(800);
    const bodies = async (what) => console.log('  ' + what + ': ' + ((await page.evaluate(() => document.body.innerText)).match(/\d+ BOD\w+/) || ['no count'])[0]);
    await bodies('after the hole');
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
    // A planet thrown at the hole, slowly: pressed to the left, dragged toward it, let go. The red mark comes within a second of the
    // throw and stays until the hit: watched from the moment the body is let go. A throw that is hit before the mark is seen (a loaded
    // machine) is thrown again, up to three times.
    let seen = false;
    let throws = 0;
    // The fixed event: a black hole put down falls into the galaxy's heart (about 6 s after it is put down, measured below). The mark is
    // watched from the moment it is put down: red must come first, then purple. A hole that is hit before its red is seen is put down
    // again, up to three times (each throw is logged: how long to the red, and to the hit).
    let holeAt = firstHoleAt;
    const throwUntilRed = async (label, placed, measure) => {
      seen = false;
      for (let attempt = 0; attempt < 3 && !seen; attempt += 1) {
        if (!(placed && attempt === 0)) {
          // A pair 160 px apart (a hole alone has nothing to hit), a fresh pair each throw, further along so the old ones are not in the way.
          await key('press-hole');
          await page.mouse.click(mid.x + (attempt + 1) * 70, mid.y - 120);
          await key('press-hole');
          await page.mouse.click(mid.x + (attempt + 1) * 70 + 160, mid.y - 100);
          holeAt = Date.now();
        }
        await page.mouse.move(mid.x, mid.y + 300);
        const past0 = await page.locator('[data-crash-mark="past"]').count();
        let hitAt = 0;
        for (let n = 0; n < 500 && !seen; n += 1) {
          seen = (await red.count()) > 0;
          if (hitAt === 0 && (await page.locator('[data-crash-mark="past"]').count()) > past0) hitAt = Date.now() - holeAt;
          if (!seen) await sleep(50);
        }
        throws = attempt + 1;
        if (seen && measure === true) {
          const redAt = Date.now() - holeAt;
          for (let n = 0; n < 900 && hitAt === 0; n += 1) {
            if ((await page.locator('[data-crash-mark="past"]').count()) > past0) hitAt = Date.now() - holeAt;
            else await sleep(50);
          }
          console.log('  LEAD: red at ' + redAt + ' ms, the hit at ' + (hitAt > 0 ? hitAt + ' ms, so the red came ' + ((hitAt - redAt) / 1000).toFixed(1) + ' s before it' : 'not seen in 45 s more'));
        }
        if (seen) console.log('  ' + label + ': red mark seen on throw ' + throws + ' of 3, ' + (Date.now() - holeAt) + ' ms after the hole was put down' + (hitAt > 0 ? ' (a hit already at ' + hitAt + ' ms)' : ''));
        else console.log('  ' + label + ': no red mark in 25 s (throw ' + throws + ' of 3); hit at ' + (hitAt > 0 ? hitAt + ' ms' : 'none') + ' (a hit with no red means the hit came before the copy got ahead)');
      }
    };
    await throwUntilRed('first body', false, true);
    // The pictures and the click go to a second hole (the first one's mark has done its work: it was the lead measurement).
    await throwUntilRed('picture hole', false, false);
    await bodies('after the planet');
    console.log('  a red mark on the page: ' + seen + ' (' + (await red.count()) + ')');
    const heard = await page.evaluate(() => window.__marks);
    console.log('  marks heard from the sky: ' + heard.length + ', with a red one: ' + heard.filter((h) => h.soon > 0).length + ', modes ' + [...new Set(heard.map((h) => h.mode))].join('/') + ', first ' + JSON.stringify(heard.slice(0, 3)) + ', last ' + JSON.stringify(heard.slice(-2)));
    if (seen) {
      // The mark's place is read afresh each time (it may move a little as the bodies fall) and the pointer goes there by the mouse, not by
      // the page's wait for a still element (a falling crash moves it for as long as it is coming).
      const at = async () => {
        const box = await red.first().boundingBox({ timeout: 1000 }).catch(() => null);
        return box === null ? null : { x: box.x + box.width / 2, y: box.y + box.height / 2 };
      };
      for (let n = 0; n < 6; n += 1) {
        const where = await at();
        if (where !== null) await page.mouse.move(where.x, where.y);
        await sleep(350);
        if ((await page.locator('[data-crash-words]').count()) > 0) break;
      }
      console.log('  hover words: ' + JSON.stringify(await page.locator('[data-crash-words]').allInnerTexts()));
      await shot('crash-marks-page-1-red-hover.png');
      const where = await at();
      if (where === null) throw new Error('the red mark was gone before it could be clicked (its crash came first)');
      await page.mouse.move(where.x, where.y);
      await page.mouse.down();
      await page.mouse.up();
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
      // One notch at a time, the pointer put back on the mark each time: the sky's zoom moves the mark across the picture (a camera depth change), measured while the mark is still there.
      let moved = 0;
      let rolls = 0;
      let from = b;
      for (; rolls < 4 && moved <= drift + 5; rolls += 1) {
        if (from === null) break;
        await page.mouse.move(from.x + 4, from.y + 4);
        await sleep(150);
        await page.mouse.wheel(0, -100);
        await sleep(900);
        const next = await where();
        if (next === null) break;
        moved = Math.hypot(from.x - next.x, from.y - next.y);
        from = next;
      }
      console.log('  CLAIM wheel over a mark: the mark, still in the picture, moved ' + moved.toFixed(1) + ' px with ' + rolls + ' roll(s) over it, ' + drift.toFixed(1) + ' px on its own');
      if (!(moved > drift + 5)) throw new Error('rolling the wheel over a mark did not zoom the sky');
    }
    // Last: the press-and-drag claim, on a fresh body (the hold changes the body's course, so nothing after it needs a crash).
    await page.mouse.move(mid.x, mid.y + 300);
    await throwUntilRed('claim body', false, false);
    if (!seen) throw new Error('no red mark for the press-and-drag claim');
    {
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
        }
      }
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
