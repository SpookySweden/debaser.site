#!/usr/bin/env node
/**
 * ONE WHOLE JOURNEY through CYCLICAL OMEGA, in a real browser (coordinator-1211, 2026-12-11: "start at the whole cosmos;
 * roll in over HOME, through zoom 4, 16 and 48; into HOME; TO THE HEART; out to a system; down to a planet; then all the way
 * back out; then the same into a lone-island spiral, a giant and a dwarf, and the biggest cosmos hole").
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-omega-journey.cjs [--only home,spiral] [--film] [--at 0.3]
 *
 * It judges nothing by itself (it is a picture drive: somebody looks). For each journey it keeps, in Temp/browse/omega-journey:
 *   - a full-size picture (1920 x 1080) at every stop, with the corner label's words;
 *   - every frame's time: the sky's own frames (from one drawn by its thread to the next, as the page gets them): the middle,
 *     the 95th of a hundred, the worst, and every one over 50 ms with where the journey was and what the label said;
 *   - one contact sheet (`<journey>-sheet.png`), and all the numbers in `<journey>.json`.
 * `--film` goes the same way again with every picture Chrome shows through a hand-over kept (small), as film strips
 * (`<journey>-film-*.png`): filming slows the page, so a filmed run's times are left out.
 *
 * The site window is put away (HIDE WINDOW), so the sky fills the screen and the label and the dock stay. The wheel is rolled
 * over the thing itself, as a hand would: where a galaxy lies on the web is worked out here by the engine's own code, on the
 * same clock. Nothing reaches the live database.
 */
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'Temp', 'omega-journey-out');
const SHOTS = path.join(ROOT, 'Temp', 'browse', 'omega-journey');
const arg = (name, fallback) => {
  const at = process.argv.indexOf(name);
  return at >= 0 && process.argv[at + 1] !== undefined ? process.argv[at + 1] : fallback;
};
const BASE = arg('--base', null);
const FILM = process.argv.includes('--film');
const SHARE = Number(arg('--at', '0.3'));
const JOURNEYS = ['home', 'spiral', 'giant', 'dwarf', 'hole', 'unlit', 'ground'];
const ONLY = arg('--only', JOURNEYS.join(',')).split(',');
if (BASE === null) {
  console.error('drive-omega-journey: run it as `node Temp/run-mock-drive.cjs scripts/drive-omega-journey.cjs`');
  process.exit(2);
}
// Its own time limit: never holds a machine past 24 minutes.
setTimeout(() => {
  console.error('drive-omega-journey: stopped at its 24-minute limit');
  process.exit(3);
}, 24 * 60_000).unref();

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
// (The sky's own default size of a dot, since 2026-12-12.)
const CELL = 4;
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

/** In the page, before anything: the sky's thread overheard (when each step was asked for and drawn), and the page's own frames. */
function overhear() {
  window.__seg = 'loading';
  window.__acted = 0;
  window.__frames = [];
  window.__page = [];
  const Real = window.Worker;
  const label = () => ['title', 'galaxy', 'where'].map((n) => document.querySelector(`[data-cyclical-${n}]`)?.textContent).filter(Boolean).join(' | ');
  window.Worker = class extends Real {
    constructor(...args) {
      super(...args);
      let asked = 0;
      let last = 0;
      this.addEventListener('message', (event) => {
        if (event.data?.type !== 'drawn') return;
        const now = performance.now();
        const gap = last === 0 ? 0 : now - last;
        window.__frames.push({ seg: window.__seg, t: now, gap, work: now - asked, since: now - window.__acted, label: gap > 50 ? label() : undefined });
        last = now;
      });
      this.postMessage = (message, ...rest) => {
        if (message?.type === 'step') asked = performance.now();
        if (message?.type === 'action') window.__acted = performance.now();
        return Real.prototype.postMessage.call(this, message, ...rest);
      };
    }
  };
  let before = 0;
  const tick = (now) => {
    if (before > 0 && now - before > 50) window.__page.push({ seg: window.__seg, gap: now - before });
    before = now;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

const figures = (gaps) => {
  const a = gaps.slice().sort((p, q) => p - q);
  const of = (share) => a[Math.min(a.length - 1, Math.floor(a.length * share))] ?? 0;
  return { n: a.length, mid: +of(0.5).toFixed(1), p95: +of(0.95).toFixed(1), worst: +(a[a.length - 1] ?? 0).toFixed(1), over: a.filter((g) => g > 50).length };
};

const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

/** A page of the browser's own with pictures and words on it, photographed whole. */
async function sheet(browser, file, title, cards, columns, each) {
  const context = await browser.newContext({ viewport: { width: columns * (each + 16) + 16, height: 800 } });
  const page = await context.newPage();
  const safe = (text) => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const html = cards
    .map((c) => `<div style="width:${each}px"><img style="width:${each}px;display:block" src="data:image/${c.file.endsWith('.png') ? 'png' : 'jpeg'};base64,${fs.readFileSync(c.file).toString('base64')}"><div>${c.lines.map(safe).join('<br>')}</div></div>`)
    .join('');
  await page.setContent(`<body style="margin:16px;background:#222;color:#eee;font:13px/1.35 monospace"><h2 style="margin:0 0 12px">${safe(title)}</h2><div style="display:flex;flex-wrap:wrap;gap:16px">${html}</div></body>`, { waitUntil: 'load' });
  await page.screenshot({ path: file, fullPage: true });
  await context.close();
}

async function journey(browser, what) {
  const cosmos = copyOfCosmos();
  const target = cosmos.find(what === 'ground' ? 'home' : what);
  console.log(`\n${what.toUpperCase()}: ${target === null ? 'nothing of the kind on the screen' : target.words}`);
  if (target === null) return;
  const context = await browser.newContext({ viewport: { width: WIDE, height: TALL } });
  await context.addInitScript(() => {
    try {
      localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
      // Every dot, whatever this machine's AUTO would settle on: the galaxies aimed at here are HIGH's.
      localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ detail: 'high' }));
    } catch {
      // No storage: the run fails on what it expects next.
    }
  });
  await context.addInitScript(shiftClock, clockBy);
  await context.addInitScript(overhear);
  await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  page.on('worker', (worker) =>
    worker
      .evaluate(shiftClock, clockBy)
      // The sky's thread says where the terrain camera is (sim.ts's driveSeen).
      .then(() => worker.evaluate(() => void (globalThis.__debaserDriveSeen = {})))
      .catch(() => {}),
  );
  const seen = async () => {
    for (const worker of page.workers()) {
      const value = await worker.evaluate(() => globalThis.__debaserDriveSeen ?? null).catch(() => null);
      if (value !== null && value.steps > 0) return value;
    }
    return { away: null, planet: -1, kind: null };
  };
  await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 180000 });
  await page.waitForSelector('.backdrop-canvas', { timeout: 60000 });
  await page.waitForFunction(() => document.documentElement.getAttribute('data-gate') !== 'up', null, { timeout: 60000 }).catch(() => {});
  await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on'));
  await page.mouse.move(WIDE / 2, TALL / 2);
  await sleep(4000);
  const cell = await page.evaluate(() => Number(document.querySelector('.backdrop-canvas').dataset.cell));
  if (cell !== CELL) throw new Error(`the sky's grid is ${cell}, not ${CELL}`);

  const label = () =>
    page.evaluate(() => Object.fromEntries(['title', 'clock', 'galaxy', 'where', 'live'].map((n) => [n, document.querySelector(`[data-cyclical-${n}]`)?.textContent ?? null])));
  const scale = async () => ((await label()).title ?? '').split(' · ').pop();
  const seg = (name) => page.evaluate((n) => (window.__seg = n), name);
  const stops = [];
  /** A stop: let it come to rest, two seconds of frames, a picture, the label's words. `wants` is the scale the label should name. */
  const stop = async (name, wants, wait = 1200) => {
    await seg(`${name} (arriving)`);
    await sleep(wait);
    await seg(name);
    await sleep(FILM ? 100 : 2000);
    await seg(`${name} (leaving)`);
    const file = path.join(SHOTS, `${what}-${String(stops.length + 1).padStart(2, '0')}-${name.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.png`);
    const words = await label();
    if (!FILM) await page.screenshot({ path: file });
    const said = (words.title ?? '').split(' · ').pop();
    stops.push({ name, file, words, wants, right: wants === null || said === wants });
    console.log(`  ${name}: ${words.title} | ${words.galaxy ?? '-'} | ${words.where ?? '-'}${wants !== null && said !== wants ? `   (expected ${wants})` : ''}`);
  };
  /** The pointer put on a cell, and the sky told: it hears where the pointer is with its steps. */
  const point = async (p) => {
    await page.mouse.move(p.x * CELL, p.y * CELL);
    const n = await page.evaluate(() => window.__frames.length);
    await page.waitForFunction((was) => window.__frames.length >= was + 3, n, { polling: 30, timeout: 10000 });
  };
  const roll = async (inward, p = null) => {
    if (p !== null) {
      await point(p);
    }
    await page.mouse.wheel(0, inward ? -100 : 100);
  };
  const middle = { x: WIDE / CELL / 2, y: TALL / CELL / 2 };
  const key = async (name) => {
    // A key in the settings window, pressed as he would: open it, press, shut it.
    const SETTINGS = '[data-dock-window="aquarium"]';
    if ((await page.locator(SETTINGS).count()) === 0) await page.evaluate(() => document.querySelector('[data-backdrop-key]').click());
    await page.locator(`${SETTINGS} [data-backdrop-knob="${name}"]`).waitFor({ state: 'attached', timeout: 30000 });
    await page.evaluate((s) => document.querySelector(s).click(), `${SETTINGS} [data-backdrop-knob="${name}"]`);
    await page.keyboard.press('Escape');
    await page.locator(SETTINGS).waitFor({ state: 'detached', timeout: 10000 });
    await page.mouse.move(WIDE / 2, TALL / 2);
    await page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur());
  };
  /** A hand-over (a dive, a climb): filmed with `--film`, its frames' times kept under its own name otherwise. */
  const films = [];
  const through = async (name, ms, act) => {
    await seg(name);
    if (!FILM) {
      await act();
      await sleep(ms);
      return;
    }
    const cdp = await context.newCDPSession(page);
    const reel = [];
    let from = 0;
    cdp.on('Page.screencastFrame', (shot) => {
      const t = shot.metadata.timestamp * 1000;
      if (from === 0) from = t;
      reel.push({ t: Math.round(t - from), data: shot.data });
      cdp.send('Page.screencastFrameAck', { sessionId: shot.sessionId }).catch(() => {});
    });
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 80, maxWidth: 960, maxHeight: 540 });
    await sleep(150);
    await act();
    await sleep(ms);
    await cdp.send('Page.stopScreencast').catch(() => {});
    await cdp.detach().catch(() => {});
    const most = 20;
    const kept = reel.length <= most ? reel : Array.from({ length: most }, (_, k) => reel[Math.round((k * (reel.length - 1)) / (most - 1))]);
    films.push({ name, reel: reel.length });
    const cards = kept.map((shot, k) => {
      const file = path.join(SHOTS, `reel-${k}.jpeg`);
      fs.writeFileSync(file, Buffer.from(shot.data, 'base64'));
      return { file, lines: [`${shot.t} ms`] };
    });
    await sheet(browser, path.join(SHOTS, `${what}-film-${String(films.length).padStart(2, '0')}-${name.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.png`), `${what.toUpperCase()}: ${name} (${reel.length} pictures)`, cards, 5, 480);
    for (const c of cards) fs.rmSync(c.file, { force: true });
  };

  /** Down to the ground and back up: a living planet (seas, or mild) and a cold one (ice), whichever NEXT and FOLLOW come to first. */
  const grounds = async () => {
    const wanted = { living: ['temperate', 'ocean'], cold: ['ice'] };
    const met = [];
    const told = async (name) => {
      const s = await seen();
      console.log(`      ${name}: ${s.away === null ? 'orbit' : `ground camera, ${s.away.toFixed(4)} radii`}, day ${s.day === null || s.day === undefined ? '-' : s.day.toFixed(2)}`);
    };
    const down = async (word) => {
      const on = (await seen()).planet;
      await stop(`${word}: met`, 'PLANET', 800);
      await told('met');
      const go = async (name, until, most, inward = true) => {
        await through(`${word}: ${name}`, 1500, async () => {
          for (let n = 0; n < most; n += 1) {
            if (until(await seen())) break;
            await roll(inward);
            await sleep(130);
          }
        });
      };
      await go('rolling in', (s) => s.away !== null, 60);
      await stop(`${word}: where the ground takes over`, 'PLANET', 1200);
      await told('taken over');
      await go('down through the sky', (s) => s.away !== null && s.away < 1.1, 60);
      await stop(`${word}: in its sky`, 'PLANET', 1200);
      await told('in its sky');
      await go('down to the ground', (s) => s.away !== null && s.away < 1.012, 60);
      await stop(`${word}: over the ground`, 'PLANET', 1500);
      await told('over the ground');
      await go('as low as it goes', () => false, 24);
      await stop(`${word}: as low as it goes`, 'PLANET', 2000);
      await told('as low as it goes');
      await go('back up', (s) => s.away === null, 120, false);
      const s = await seen();
      await stop(`${word}: back in orbit`, 'PLANET', 1200);
      await told('back in orbit');
      if (s.planet !== on) console.log(`      it left planet ${on} for ${s.planet} on the way up`);
    };
    const left = new Set(Object.keys(wanted));
    for (let system = 0; system < 16 && left.size > 0; system += 1) {
      await through(`on to system ${system + 1}`, 10000, () => key('next'));
      for (let n = 0; n < 5 && left.size > 0; n += 1) {
        await through('on to its next planet', 4200, () => key('follow'));
        let s = await seen();
        if (s.planet < 0) break;
        // (Its ground is made a slice at a time, so its kind is told a little after the arrival; a giant never says one.)
        for (let n = 0; n < 40 && (s.kind ?? null) === null; n += 1) {
          await sleep(200);
          s = await seen();
        }
        met.push(s.kind ?? 'none');
        for (const word of left) {
          if (!s.can || !wanted[word].includes(s.kind)) continue;
          left.delete(word);
          console.log(`    ${word}: a ${s.kind} world, planet ${s.planet} of the system ${system + 1} on`);
          await down(word);
          break;
        }
      }
    }
    console.log(`    worlds met: ${met.join(', ')}${left.size > 0 ? `   NOT MET: ${[...left].join(', ')}` : ''}`);
  };

  try {
    await stop('1 the whole cosmos', 'COSMOS');
    // In over it, the pointer kept on it, stopping on the way at 4, 16 and 48 (whichever this build reaches).
    for (const stopAt of [4, 16, 48].filter((z) => z <= S.ZOOM.most * 1.001)) {
      await seg(`rolling in to ${stopAt}`);
      const roller = async () => {
        while (cosmos.z() < stopAt * 0.999) {
          cosmos.still();
          const p = target.where();
          await roll(true, p);
          cosmos.roll(p, 'wheel-in');
          await sleep(60);
        }
      };
      await through(`rolling in to ${stopAt}`, 700, roller);
      await stop(`2 cosmos at zoom ${stopAt}`, 'COSMOS');
    }
    // Into it.
    let inside = false;
    for (let tries = 0; tries < 4 && !inside; tries += 1) {
      cosmos.still();
      const p = target.where();
      const under = cosmos.nearest(p);
      if (tries === 0) console.log(`  under the pointer at the deepest zoom: ${under < 0 ? 'no galaxy within reach' : under === target.dot ? 'the one aimed at' : `dot ${under}`}`);
      await point(p);
      await through(`3 into the galaxy${tries > 0 ? ` (try ${tries + 1})` : ''}`, 2200, () => roll(true));
      inside = (await scale()) !== 'COSMOS';
    }
    if (!inside) {
      await stop('3 NOT IN: the wheel at the deepest zoom did nothing', 'GALAXY');
      throw new Error('the wheel at the deepest zoom over it went nowhere');
    }
    await stop('3 the galaxy from its far end', 'GALAXY');
    if (what === 'ground') await grounds();
    // The dive into a galaxy not yet lit, for its frames.
    else if (what !== 'unlit') {
    // A galaxy with no heart: a dwarf, whichever journey came to it.
    const dwarf = /DWARF/.test(JSON.stringify(await label()));
    // TO THE HEART (nothing in a dwarf).
    await through('4 to the heart', 6000, () => key('toheart'));
    await stop(dwarf ? '4 TO THE HEART in a dwarf (does nothing)' : '4 at the heart', null, 2500);
    // Out, the wheel rolled back a little way, then on to another system by NEXT.
    await page.mouse.move(middle.x * CELL, middle.y * CELL);
    if (!dwarf) {
    await through('5 rolling out from there', 800, async () => {
      for (let n = 0; n < 12; n += 1) {
        await roll(false);
        await sleep(n === 0 ? 600 : 90);
      }
    });
    await stop('5 part way out', null);
    }
    await through('6 on to another system', 10000, () => key('next'));
    await stop('6 a system', null, 1500);
    await through('6 rolling in to it', 1500, async () => {
      for (let n = 0; n < 14 && (await scale()) !== 'SYSTEM'; n += 1) {
        await roll(true);
        await sleep(120);
      }
    });
    await stop('6 the system, close', 'SYSTEM', 1500);
    await through('7 to a planet', 5500, () => key('follow'));
    if ((await scale()) !== 'PLANET') {
      // A sun with no planets: on to one with a full family.
      await key('big');
      await sleep(10000);
      await through('7 to a planet of a bigger system', 5000, () => key('follow'));
    }
    await stop('7 a planet', 'PLANET', 1500);
    const body = async (n, dir) => {
      for (let k = 0; k < n; k += 1) {
        await roll(dir);
        await sleep(110);
      }
    };
    await through('8 down to it', 2500, () => body(14, true));
    await stop('8 the planet, close', 'PLANET', 1500);
    await through('8 on down', 4000, () => body(26, true));
    await stop('8 as near as it goes', 'PLANET', 2500);
    // All the way back out by the wheel alone: a roll every tenth of a second, and a pause when the picture's scale changes.
    let last = await scale();
    for (let n = 0; n < 160 && last !== 'GALAXY' && last !== 'COSMOS'; n += 1) {
      await seg(`9 rolling out (${last})`);
      await roll(false);
      await sleep(n % 12 === 11 ? 650 : 110);
      const now = await scale();
      if (now === last) continue;
      last = now;
      await stop(`9 out: ${now.toLowerCase()}`, now);
    }
    if (last === 'GALAXY') {
      await through('10 rolling on out of the galaxy', 2200, async () => {
        for (let n = 0; n < 60 && last !== 'COSMOS'; n += 1) {
          await roll(false);
          await sleep(n % 12 === 11 ? 650 : 110);
          last = await scale();
        }
      });
    }
    if (last !== 'COSMOS') {
      await stop('9 as far out as the wheel goes', 'COSMOS');
    } else {
      await stop('10 back on the web', 'COSMOS');
      await through('11 rolling out to the whole cosmos', 1500, async () => {
        for (let n = 0; n < 22; n += 1) {
          await roll(false);
          await sleep(70);
        }
      });
      await stop('11 the whole cosmos again', 'COSMOS');
    }
    }
  } catch (error) {
    console.log(`  STOPPED: ${error && error.message ? error.message : error}`);
    errors.push(`the drive stopped: ${error && error.message ? error.message : error}`);
  }

  const { frames, slowPage } = await page.evaluate(() => ({ frames: window.__frames, slowPage: window.__page }));
  await context.close();
  if (errors.length > 0) console.log(`  errors: ${errors.join(' | ')}`);
  if (FILM) return;
  const named = [...new Set(frames.map((f) => f.seg))].filter((s) => s !== 'loading' && !s.includes('(leaving)') && !s.startsWith('0'));
  const times = Object.fromEntries(
    named.map((name) => {
      const own = frames.filter((f) => f.seg === name && f.gap > 0);
      return [name, { ...figures(own.map((f) => f.gap)), work: figures(own.map((f) => f.work)), slow: own.filter((f) => f.gap > 50).map((f) => ({ ms: Math.round(f.gap), drawing: Math.round(f.work), after: Math.round(f.since), label: f.label })) }];
    }),
  );
  const pageSlow = {};
  for (const p of slowPage) if (named.includes(p.seg)) (pageSlow[p.seg] ??= []).push(Math.round(p.gap));
  const whole = figures(frames.filter((f) => named.includes(f.seg) && f.gap > 0).map((f) => f.gap));
  console.log(`  frames: middle ${whole.mid} ms, 95th ${whole.p95}, worst ${whole.worst}, ${whole.over} over 50 ms of ${whole.n}`);
  for (const [name, t] of Object.entries(times)) {
    console.log(`    ${name.padEnd(44)} frame ${String(t.mid).padStart(5)} / ${String(t.p95).padStart(5)} / ${String(t.worst).padStart(6)} ms   drawing ${t.work.mid} / ${t.work.p95} / ${t.work.worst}${t.over > 0 ? `   ${t.over} OVER 50: ${t.slow.slice(0, 5).map((s) => `${s.ms} (drawing ${s.drawing}, ${s.after} ms after an action)`).join(', ')}` : ''}${pageSlow[name] ? `   page stalls: ${pageSlow[name].slice(0, 6).join(', ')}` : ''}`);
  }
  fs.writeFileSync(path.join(SHOTS, `${what}.json`), JSON.stringify({ what, target: target.words, errors, whole, times, pageSlow, stops: stops.map((s) => ({ ...s, file: path.basename(s.file) })) }, null, 1));
  const cards = stops.map((s) => {
    const t = times[s.name];
    return { file: s.file, lines: [`${s.name}${s.right ? '' : `   LABEL SAYS OTHERWISE (expected ${s.wants})`}`, ...[s.words.title, s.words.galaxy, s.words.where, s.words.live].filter(Boolean), t === undefined ? '' : `frames ${t.mid} / ${t.p95} / ${t.worst} ms (middle / 95th / worst)`] };
  });
  await sheet(browser, path.join(SHOTS, `${what}-sheet.png`), `${what.toUpperCase()}: ${target.words}. Frames ${whole.mid} / ${whole.p95} / ${whole.worst} ms, ${whole.over} over 50 ms`, cards, 4, 640);
}

(async () => {
  if (process.argv.includes('--targets')) {
    // Only what each journey would go to (no browser): a quick look.
    for (const what of JOURNEYS) console.log(what, copyOfCosmos().find(what));
    process.exit(0);
  }
  console.log(`ONE WHOLE JOURNEY on ${BASE}${FILM ? ', filmed' : ''}: ${(SHARE * 100).toFixed(0)}% through a cycle, the cosmos's deepest zoom ${S.ZOOM.most}`);
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--no-first-run', '--hide-scrollbars'] });
  try {
    for (const what of JOURNEYS.filter((j) => ONLY.includes(j))) await journey(browser, what);
  } finally {
    await browser.close();
  }
  process.exit(0);
})().catch((error) => {
  console.error(`drive-omega-journey: FAILED: ${error && error.stack ? error.stack : error}`);
  process.exit(1);
});
