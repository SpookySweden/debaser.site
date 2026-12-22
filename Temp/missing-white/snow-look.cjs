// SOFT SNOW and FOLLOW AN EYE WORLD, looked at in a real browser on the mock dev server. ONLY IN A THROWAWAY COPY of the repo (it patches files so the
// drive can reach into the sky's thread; what is drawn is not touched): a folder with SKY_COPY in it, `node Temp/missing-white/snow-look.cjs`.
//   snow-look.cjs           the snow of one world from orbit, part of the way down and near the ground: each frozen moment drawn with the snow at its
//                           full white and then softened (pictures in Temp/snow-look/, and how light the snow is in each)
//   snow-look.cjs follow    12 seconds of FOLLOW going to an EYE world, the frames in Temp/snow-look/follow/frames (stepped one by one, never dropped)
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const ROOT = path.join(__dirname, '..', '..');
if (!fs.existsSync(path.join(ROOT, 'SKY_COPY')) && process.env.GITHUB_ACTIONS !== 'true') throw new Error('only in a throwaway copy');
const SF = path.join(ROOT, 'app/lib/backdrops/starfieldplus');
const patch = (file, pairs) => {
  let t = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  if (t.includes('__look')) return;
  for (const [a, b] of pairs) {
    if (t.split(a).length !== 2) throw new Error(`${file}: x${t.split(a).length - 1} ${a}`);
    t = t.replace(a, () => b);
  }
  fs.writeFileSync(file, t);
};
if (!process.argv.includes('--base')) {
  patch(path.join(SF, 'step.ts'), [
    ['export function stepStars(state: StarState, values: Values, env: EngineEnv): void {\n', "export function stepStars(state: StarState, values: Values, env: EngineEnv): void {\n  Object.assign(globalThis, { __look: { state, values, env, T: { ...TERRAINS, hueOf: HUES.hueOf }, G: GROUNDS, F: FLIGHTS, L: LAYERS, P: PLANETS, K: KEYS } });\n"],
    ["import type { Values } from '../knobs';\n", "import type { Values } from '../knobs';\nimport * as TERRAINS from './terrain';\nimport * as GROUNDS from './step-ground';\nimport * as FLIGHTS from './flights';\nimport * as LAYERS from './layers';\nimport * as PLANETS from './terrain/planet';\nimport * as KEYS from './keys';\nimport * as HUES from './terrain/hue';\n"],
  ]);
  patch(path.join(SF, 'terrain/globe.ts'), [['  const made = `', '  const made = `${(globalThis as Record<string, unknown>).__hard === true ? "__look" : ""}']]);
  patch(path.join(SF, 'terrain/palette.ts'), [['    if (soft !== undefined) for', '    if (soft !== undefined && (globalThis as Record<string, unknown>).__hard !== true) for /* __look */']]);
  patch(path.join(ROOT, 'app/lib/backdrops/backdrop.worker.ts'), [['for (let n = 0; n < message.steps; n += 1) {', '(globalThis as Record<string, unknown>).__omega = state; const held = globalThis as unknown as { __steps?: number; __once?: number }; const hold = held.__once ?? held.__steps; if (held.__once !== undefined) { held.__once = undefined; held.__steps = 0; } /* __look */\n      for (let n = 0; n < (hold ?? message.steps); n += 1) {']]);
  if (process.argv.includes('--patch')) process.exit(0);
  const r = spawnSync(process.execPath, ['Temp/run-mock-drive.cjs', 'Temp/missing-white/snow-look.cjs', ...process.argv.slice(2)], { cwd: ROOT, stdio: 'inherit' });
  process.exit(r.status ?? 1);
}

const BASE = process.argv[process.argv.indexOf('--base') + 1];
const FILM = process.argv.includes('follow');
const WAY = ['own', 'ice', 'follow'].find((k) => process.argv.includes(k)) ?? 'natural';
const OUT = path.join(ROOT, 'Temp', 'snow-look', WAY);
fs.mkdirSync(path.join(OUT), { recursive: true });
const { chromium } = require('playwright');
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const shiftClock = (at) => {
  const real = Date.now.bind(Date);
  const by = at - real();
  Date.now = () => real() + by;
};

(async () => {
  const { makeLoader } = require('../terrain-bake2/loader.cjs');
  const C = makeLoader({})(path.join(ROOT, 'app/lib/backdrops/cyclical/cycle.ts'));
  const at = C.CYCLE_EPOCH + (Number(process.env.LOOK_CYCLE ?? C.cycleAt(Date.now(), 60).n) + 0.53) * 3600_000;
  console.log('cycle', C.cycleAt(at, 60).n);
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  await context.addInitScript(shiftClock, at);
  context.on('page', (p) => p.on('worker', (w) => w.evaluate(shiftClock, at).catch(() => {})));
  await context.addInitScript(() => localStorage.setItem('debaser.site.backdrop.v3', 'cyclical'));
  await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 180000 });
  await page.waitForSelector('.backdrop-canvas', { timeout: 120000 });
  await sleep(6000);
  await page.evaluate(() => document.documentElement.setAttribute('data-sandbox', ''));
  const sky = async (key) => {
    await page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur());
    await page.keyboard.press(key);
  };
  const ask = async (fn, arg) => {
    for (const worker of page.workers()) if (await worker.evaluate(() => globalThis.__look !== undefined).catch(() => false)) return worker.evaluate(fn, arg);
    return null;
  };
  for (let n = 0; n < 40 && (await ask(() => 1)) === null; n += 1) {
    await sky('=');
    await sleep(n < 14 ? 100 : 1500);
    if (n > 14 && n % 3 === 0) await sky('ArrowLeft');
  }
  if ((await ask(() => 1)) === null) throw new Error('no galaxy dived into');
  // In: the dive over, the galaxy's own camera in hand.
  for (let n = 0; n < 40; n += 1) {
    const now = await ask(() => { const o = globalThis.__omega; return { rung: o.rung, zoom: o.galaxy?.visit?.zoom ?? null, visit: o.galaxy?.visit?.system ?? null }; });
    if (n % 5 === 0) console.log('dive', JSON.stringify(now));
    if (now.rung === 'galaxy') break;
    await sky('=');
    await sleep(400);
  }
  const shot = (name) => page.screenshot({ path: path.join(OUT, name) });
  // Everything but the sky off the picture.
  await page.evaluate(() => {
    const canvas = document.querySelector('.backdrop-canvas');
    for (let el = canvas; el !== null; el = el.parentElement) el.setAttribute('data-peek-keep', '');
    const style = document.createElement('style');
    style.textContent = 'body *:not([data-peek-keep]) { opacity: 0 !important; transition: none !important; animation: none !important; }';
    document.head.appendChild(style);
  });

  if (FILM) await film({ page, ask, sleep, OUT });
  else {
    // (`own`: a world whose land is its own colour, hue.ts; else one in its natural colours.)
    await ask((way) => { globalThis.__natural = way !== 'own'; globalThis.__kind = way === 'ice' ? 'ice' : undefined; }, WAY);
    const world = await ask(() => {
      const { state, values, T, F, L } = globalThis.__look;
      const PTS = T.fibonacci(250);
      let best = null;
      let looked = 0;
      const all = L.bodiesOf(state.systems);
      const near = [];
      // (Only suns that are in the sky now, the nearest first.)
      for (let n = 0; n < 400; n += 1) {
        const k = F.nearestTo(state, values, state.camera.x, state.camera.y, state.camera.z, near, (j) => state.sb.how[j] === 0 && state.systems[j].planets.length > 0);
        if (k < 0) break;
        near.push(k);
      }
      for (const e of near.map((k) => all[k])) for (const b of e.bodies) {
        if (looked > 160 || b.moon !== -1 || state.systems[b.system].planets[b.planet].radius > 0.36 || b.kind !== 'rocky' || !(b.air > 0) || b.locked || state.sb.how[b.system] !== 0) continue;
        const w = T.makeWorld(b, e.suns[0]);
        if (w.kind !== (globalThis.__kind ?? 'temperate')) continue;
        if ((T.hueOf(w).look !== 'fully') !== (globalThis.__natural ?? true)) continue;
        looked += 1;
        let snow = 0;
        for (let n = 0; n < 250; n += 1) {
          const p = [PTS[n * 3], PTS[n * 3 + 1], PTS[n * 3 + 2]];
          const h = T.sample(w, ...p, T.BIOME_FOOTPRINT, true);
          if (T.biomeAt(w, ...p, h, T.slopeOfOut(), 0.5) === (globalThis.__kind === 'ice' ? T.BIOME.ICE : T.BIOME.SNOW)) snow += 1;
        }
        if ((globalThis.__kind === 'ice' || snow < 100) && (best === null || snow > best.snow)) best = { system: b.system, planet: b.planet, id: b.id, snow };
      }
      F.goTo(state, best.system, values, best.planet);
      return best;
    });
    console.log('world', JSON.stringify(world));
    // Down to the terrain's camera, then the camera put over the snow by day.
    // (Several steps a frame meanwhile; asked for again if the dive's own road took the view elsewhere.)
    await ask(() => { globalThis.__steps = 6; });
    for (let n = 0; n < 80 && (await ask(() => (globalThis.__look.state.visit?.terrain ?? null) === null)); n += 1) {
      await ask(({ system, planet }) => {
        const { state, values, F } = globalThis.__look;
        const v = state.visit;
        if (v === null || v.system !== system || v.planet !== planet) F.goTo(state, system, values, planet);
        else if (v.arrive >= 1) v.zoom *= 0.8;
      }, world);
      await sleep(300);
    }
    console.log('there', JSON.stringify(await ask(() => { const v = globalThis.__look.state.visit; return v && { system: v.system, planet: v.planet, arrive: v.arrive, zoom: v.zoom, shown: v.shown, terrain: v.terrain != null, can: globalThis.__look.G.terrainCanFollow(globalThis.__look.state, v) }; })));
    for (const [name, high, mu] of [['orbit', 1.35, 0.8], ['near', 0.02, WAY === 'own' ? 0.55 : 0.85], ['ground', 0.004, 0.7]]) {
      const place = ([high, mu]) => {
        const { state, T, G } = globalThis.__look;
        const terrain = state.visit.terrain;
        const w = T.terrainWorld(state.terrain, state.systems, terrain.system, terrain.planet);
        const sun = G.sunOver(state, terrain);
        const PTS = T.fibonacci(4000);
        const wide = high > 1 ? 0.5 : high > 0.1 ? 0.25 : 0.06;
        const isSnow = (p) => {
          const h = T.sample(w, ...p, T.BIOME_FOOTPRINT, true);
          return T.biomeAt(w, ...p, h, T.slopeOfOut(), 0.5) === (globalThis.__kind === 'ice' ? T.BIOME.ICE : T.BIOME.SNOW);
        };
        let best = { score: -1 };
        for (let n = 0; n < 4000; n += 1) {
          const p = [PTS[n * 3], PTS[n * 3 + 1], PTS[n * 3 + 2]];
          const m = p[0] * sun[0] + p[1] * sun[1] + p[2] * sun[2];
          if (Math.abs(m - mu) > 0.12) continue;
          // Snow about it, ahead of it most.
          const a = Math.abs(p[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
          let u = [p[1] * a[2] - p[2] * a[1], p[2] * a[0] - p[0] * a[2], p[0] * a[1] - p[1] * a[0]];
          const l = Math.hypot(...u);
          u = u.map((v) => v / l);
          const v = [p[1] * u[2] - p[2] * u[1], p[2] * u[0] - p[0] * u[2], p[0] * u[1] - p[1] * u[0]];
          for (let d = 0; d < 6; d += 1) {
            const [c, s] = [Math.cos(d), Math.sin(d)];
            const t = u.map((x, i) => x * c + v[i] * s);
            let score = 0;
            for (let k = 0; k < 14; k += 1) {
              const ahead = high > 0.1 ? ((k % 4) - 1.5) * wide * 0.6 : (k / 14) * wide * 2;
              const side = ((k % 3) - 1) * wide * 0.4;
              const s2 = [t[1] * p[2] - t[2] * p[1], t[2] * p[0] - t[0] * p[2], t[0] * p[1] - t[1] * p[0]];
              const q = p.map((x, i) => x + t[i] * ahead + s2[i] * side);
              const ql = Math.hypot(...q);
              if (isSnow(q.map((x) => x / ql))) score += 1;
            }
            if (score > best.score) best = { score, g: p, t, m };
            if (best.score === 14) break;
          }
          if (best.score === 14) break;
        }
        const c = terrain.c;
        for (const to of [c.g, c.gAim]) to.set(best.g);
        for (const to of [c.t, c.tAim]) to.set(best.t);
        c.lh = c.lhAim = Math.log(high);
        c.lhVel = 0;
        c.gVel.fill(0);
        terrain.sun = null;
        return best;
      };
      // (Twice: the ground is baked under the first, and the world has turned on meanwhile.)
      await ask(() => { globalThis.__steps = 1; });
      await ask(place, [high, mu]);
      await sleep(5000);
      const where = await ask(place, [high, mu]);
      await sleep(1200);
      await ask(() => { globalThis.__steps = 0; });
      for (const hard of [true, false, true]) {
        await ask((v) => { globalThis.__hard = v; }, hard);
        await sleep(500);
        if (name === 'near') console.log(hard ? 'old' : 'new', await ask(() => {
          const { state } = globalThis.__look;
          const { terrain } = state.visit;
          const T = globalThis.__look.T;
          const w = T.terrainWorld(state.terrain, state.systems, terrain.system, terrain.planet);
          const { pal } = state.terrain.seen.get(w.key);
          const hex = (c) => [c & 255, (c >>> 8) & 255, (c >>> 16) & 255].map((v) => v.toString(16).padStart(2, '0')).join('');
          return ['ICE', 'SNOW', 'SEA_ICE', 'TUNDRA'].map((n) => `${n} ${[0, T.BIOMES].map((h) => [0, 1, 2, 3, 4].map((k) => hex(pal[(T.BIOME[n] + h) * T.TONES + k])).join(' ')).join(' | ')}`).join('\n');
        }));
        await shot(`${name}-${hard ? 'old' : 'new'}.png`);
      }
      console.log(name, JSON.stringify({ score: where.score, sun: where.m }));
      await ask(() => { globalThis.__steps = undefined; globalThis.__hard = false; });
    }
  }
  console.log('page errors:', errors.length, errors.slice(0, 3));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
/** FOLLOW pressed at the sun of an EYE world: the last of the flight and one round and more, two steps to a frame (30 a second). */
async function film({ page, ask, sleep, OUT }) {
  const at = await ask(() => {
    const { state, values, T, F, L } = globalThis.__look;
    const all = L.bodiesOf(state.systems);
    const near = [];
    for (let n = 0; n < 400; n += 1) {
      const k = F.nearestTo(state, values, state.camera.x, state.camera.y, state.camera.z, near, (j) => state.sb.how[j] === 0 && state.systems[j].planets.length > 0);
      if (k < 0) break;
      near.push(k);
      const eye = all[k].bodies.find((b) => b.moon === -1 && T.isEyeBody(b));
      if (eye === undefined || !F.swallowed(state, k, eye.planet, values, 1.6, F.FOLLOW_SKIM_SIZE)) continue;
      F.goTo(state, k, values, -1);
      globalThis.__steps = 4;
      return { system: k, planet: eye.planet, round: (Math.PI * 2) / Math.abs(state.systems[k].planets[eye.planet].n), rate: state.simRate };
    }
    return null;
  });
  console.log('EYE world', JSON.stringify(at));
  for (let n = 0; n < 60 && !(await ask(() => globalThis.__look.state.visit.arrive >= 1)); n += 1) await sleep(300);
  await sleep(1500);
  await page.evaluate(() => document.querySelector('[data-backdrop-key]').click());
  await page.locator('[data-dock-window="aquarium"] [data-backdrop-knob="follow"]').waitFor({ state: 'attached', timeout: 30000 });
  await page.evaluate(() => document.querySelector('[data-dock-window="aquarium"] [data-backdrop-knob="follow"]').click());
  await page.keyboard.press('Escape');
  for (let n = 0; n < 40 && (await ask(() => globalThis.__look.state.visit.planet)) < 0; n += 1) await sleep(50);
  const now = () => ask(() => { const v = globalThis.__look.state.visit; return { system: v.system, planet: v.planet, arrive: v.arrive, seconds: v.seconds, eye: v.eye }; });
  console.log('FOLLOW went to', JSON.stringify(await now()));
  await ask(() => { globalThis.__steps = 0; });
  const one = async (steps) => {
    await ask((n) => { globalThis.__once = n; }, steps);
    for (let n = 0; n < 200 && (await ask(() => globalThis.__once !== undefined)); n += 1) await sleep(4);
    await sleep(20);
  };
  for (let v = await now(); (1 - v.arrive) * v.seconds > 2.5; v = await now()) await one(4);
  const frames = path.join(OUT, 'frames');
  fs.rmSync(frames, { recursive: true, force: true });
  fs.mkdirSync(frames, { recursive: true });
  for (let n = 0; n < 360; n += 1) {
    await one(2);
    await page.screenshot({ path: path.join(frames, `${String(n).padStart(3, '0')}.jpg`), type: 'jpeg', quality: 92 });
  }
  console.log('at the end', JSON.stringify(await now()));
}
