/*
 * SOFT LANDING's bench: the site's own engine (OMEGA, HOME's galaxy), without a browser, played at its true pace, with the ground's two
 * helper threads as real threads. A fall: a world followed from orbit, the wheel rolled evenly for 2 or 3 seconds till the camera stands low.
 * Everything it needs is in this folder and in the repository's own code. `old` is today's code with SOFT LANDING's lines put back as they were
 * (WAS, in memory), so it stays true when others change the ground.
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { Worker: NodeWorker } = require('node:worker_threads');
const ts = require('typescript');

const ROOT = path.join(__dirname, '..', '..');
const BACK = path.join(ROOT, 'app', 'lib', 'backdrops');
const TERRAIN = path.join(BACK, 'starfieldplus', 'terrain');
const WAS = [
  ['globe.ts', '  if (warmed >= WARMS || ts.whole === true', '  if (warmed < 99 || ts.whole === true'],
  ['globe.ts', '  (ts.madeDetail ??= new Map()).set(world.key, clouds);\n', ''],
  ['globe.ts', '  for (let j = 0; j < DETAIL_H; j += DETAIL_SLICE) {', '  for (let j = DETAIL_H; j < DETAIL_H; j += DETAIL_SLICE) {'],
  ['new-stars.ts', '    ease: 0.5,\n', '    ease: 1,\n'],
  ['sun-now.ts', 'light: 0, beat: 0.5,', 'light: 0, beat: 1,'],
];
const KEEP = path.join(os.tmpdir(), 'soft-landing-js');

/** `which`: 'new' (the files as they are) or 'old' (with WAS put back). `plants`: [[file in terrain/, from, to]], in memory. */
function loader(which, more = [], clock = performance) {
  const plants = which.startsWith('old') ? [...WAS, ...more] : more;
  fs.mkdirSync(KEEP, { recursive: true });
  const cache = new Map();
  const load = (file) => {
    if (cache.has(file)) return cache.get(file).exports;
    const own = [TERRAIN, path.dirname(TERRAIN)].includes(path.dirname(file));
    // ('main', 'git:<commit>': the ground's own files as that has them, for whoever has git at hand; the laptop has no need of it.)
    let code = (/^(main|git:)/.test(which) && own ? require('node:child_process').execFileSync('git', ['show', `${which === 'main' ? 'origin/main' : which.slice(4)}:${path.relative(ROOT, file).replace(/\\/g, '/')}`], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1e8 }) : fs.readFileSync(file, 'utf8')).replace(/\r\n/g, '\n');
    for (const [name, from, to] of plants) {
      if (!own || path.basename(file) !== name) continue;
      if (code.split(from).length !== 2) throw new Error(`the plant's line stands ${code.split(from).length - 1} times in ${name}: ${from}`);
      code = code.replace(from, () => to);
    }
    const kept = path.join(KEEP, createHash('sha1').update(ts.version + code).digest('hex') + '.js');
    let js;
    if (fs.existsSync(kept)) js = fs.readFileSync(kept, 'utf8');
    else {
      js = ts.transpileModule(code, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
      fs.writeFileSync(kept + process.pid, js);
      fs.renameSync(kept + process.pid, kept);
    }
    const mod = { exports: {} };
    cache.set(file, mod);
    const req = (spec) => {
      if (!spec.startsWith('.')) return require(spec);
      const base = path.resolve(path.dirname(file), spec);
      for (const f of [base + '.ts', base + '.tsx', path.join(base, 'index.ts'), base]) if (fs.existsSync(f) && fs.statSync(f).isFile()) return f.endsWith('.json') ? JSON.parse(fs.readFileSync(f, 'utf8')) : load(f);
      throw new Error(`cannot find ${spec} from ${file}`);
    };
    new Function('module', 'exports', 'require', 'performance', `${js}\n//# sourceURL=${file.replace(/\\/g, '/')}`)(mod, mod.exports, req, clock);
    return mod.exports;
  };
  return (rel) => load(path.join(BACK, ...rel.split('/')));
}

/** The browser's `Worker` over a Node thread, as far as the pool uses it. `count`: what went through. */
function shim(which, plants, count) {
  return class {
    constructor() {
      this.w = new NodeWorker(path.join(__dirname, 'helper.cjs'), { workerData: { which, plants } });
      this.w.on('message', (data) => this.onmessage?.({ data }));
      this.w.on('error', (e) => { count.failed += 1; this.onerror?.({ message: String(e), preventDefault() {} }); });
      this.w.unref();
    }
    postMessage(msg, transfer) {
      if (msg.type === 'job') count.sent += 1;
      this.w.postMessage(msg, transfer);
    }
    terminate() { this.w.terminate(); }
  };
}

const KINDS = { green: 'temperate', sand: 'desert', ocean: 'ocean', ice: 'ice', airless: 'airless', volcanic: 'volcanic' };
const FRAME = 1000 / 60;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** Waits for the next picture as a screen does: whole sixtieths, the helpers' answers heard meanwhile. */
async function till(t) {
  for (;;) {
    const left = t - performance.now();
    if (left > 2) await sleep(left - 1.5);
    else { await new Promise((r) => setImmediate(r)); if (performance.now() >= t) return; }
  }
}

/** The whole sky: HOME entered, a world of the kind followed, in orbit over it, its ground made and every tile there. */
async function orbit({ which = 'new', plants = [], kind = 'green', nth = 0, W = 384, H = 216, helpers = true, settle = 90, even = false, flown = null, flight = 0 } = {}) {
  // (`even`: a clock that goes on by the same bit each time it is read and nothing left to threads, so two runs draw the same.)
  let ticks = 1000;
  const L = loader(which, plants, even ? { now: () => (ticks += 0.001), mark() {}, measure() {} } : undefined);
  const E = L('engine.ts');
  const K = L('knobs.ts');
  const C = L('cyclical/cycle.ts');
  const S = L('cyclical/sim.ts');
  const O = L('cyclical/dive.ts');
  const SIM = L('starfieldplus/sim.ts');
  const T = L('starfieldplus/terrain/index.ts');
  const TL = L('starfieldplus/terrain/tiles.ts');
  const B = L('starfieldplus/terrain/bake-thread.ts');
  const { DYES } = L('../ui/themes.ts');
  const count = { sent: 0, failed: 0 };
  const Shim = shim(which, plants, count);
  const pool = helpers ? B.createBakePool(() => new Shim(), { idleMs: 60_000 }) : null;
  TL.bakeHand.start = helpers ? () => pool : null;
  S.AUTO.on = false;
  // (The hour of the cycle a galaxy is young and whole; it runs on at its own pace.)
  const began = performance.now();
  const pace = { now: 0 };
  S.CYCLICAL_CLOCK.now = () => C.CYCLE_EPOCH + 24 * 3_600_000 + Math.round(0.3 * 3_600_000 + pace.now);
  let seed = 7;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  Math.random = random;
  const v = K.parseValues(L('cyclical/def.ts').CYCLICAL_DEF, {});
  const env = { w: W, h: H, pointer: null, solids: [], random, ground: 0 };
  const palette = {};
  for (const [name, hex] of Object.entries(DYES)) { const n = name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`); if (E.DYES.includes(n)) palette[n] = E.pixelFromHex(hex); }
  const pixels = new Uint32Array(W * H);
  const engine = O.omegaEngine;
  const state = engine.init(env, v);
  const p = {
    even, L, O, T, TL, SIM, pool, count, W, H, pixels, state, env, v, engine, pace, took: performance.now() - began,
    act: (a) => engine.action(state, a, v, env),
    step: () => { pace.now += FRAME; engine.step(state, v, env); },
    draw: () => engine.render(state, v, pixels, palette, env),
    sky: () => state.galaxy ?? state,
    away: () => SIM.terrainAway(state.galaxy),
    end: () => pool?.end(),
  };
  p.step(); p.draw();
  const m = state.cosmos.cycle.matter;
  let dot = -1;
  for (let i = Math.floor(m.n / 5); i < m.n && dot < 0; i += 1) if (state.cosmos.rails.matterIn[i] !== 1) dot = i;
  S.centreOnDot(state.cosmos, dot, S.ZOOM.most);
  p.act('wheel-in');
  for (let k = 0; k < 400 && state.rung !== 'galaxy'; k += 1) p.step();
  if (state.rung !== 'galaxy') throw new Error('never reached the galaxy');
  const g = state.galaxy;
  // Which world: the nth of its kind, by the ground's own word (asked with a state of its own, so nothing is kept for the fall).
  const ask = T.makeTerrainState();
  let left = nth;
  let found = null;
  const { sunHere } = L('starfieldplus/sun-now.ts');
  // (Its book is read a slice a step.)
  for (let n = 0; n < 900 && !g.systems.some((_, k) => sunHere(g, k) !== null); n += 1) { p.step(); if (n % 30 === 0) p.draw(); }
  for (let k = 0; k < g.systems.length && found === null; k += 1) {
    // (A sun that shines now, by the galaxy's own book: round one not born yet nothing is drawn.)
    if (sunHere(g, k)?.state !== 'shining') continue;
    for (let q = 0; q < g.systems[k].planets.length && found === null; q += 1) {
      if (g.systems[k].planets[q].radius > 0.36 || (g.systems[k].companions?.length ?? 0) > 0) continue;
      const w = T.terrainWorld(Object.assign(ask, { riversOff: true }), g.systems, k, q);
      if (w !== null && w.kind === KINDS[kind] && left-- === 0) found = [k, q];
    }
  }
  if (found === null) throw new Error(`no ${kind} world ${nth}`);
  p.found = found;
  g.terrain.sliced = !even; // (As in a browser.)
  SIM.goTo(g, found[0], O.galaxyValues(state, v), found[1]);
  if (flight > 0) g.visit.seconds = flight;
  // (`flown`: the way there at the screen's own pace too, every picture of it drawn, and each told to it.)
  if (flown !== null) for (let n = 0; n < 900 && (n < 60 || g.visit?.arrive < 1); n += 1) await play(p, 1, undefined, (_, ms) => flown(ms, p));
  else for (let n = 0; n < 900 && (n < 330 || g.visit?.arrive < 1); n += 1) { p.step(); if (n % 30 === 0) p.draw(); }
  if (g.visit === null || g.visit.arrive < 1) throw new Error('never arrived: ' + JSON.stringify([found, g.visit?.arrive, g.visit?.seconds]));
  await play(p, settle);
  if (settle > 0 && g.terrain.seen.size === 0) throw new Error(`the ground of ${kind} ${nth} (${found}) is not drawn`);
  return p;
}

/** Plays `n` pictures at the screen's own pace; `before(i)` acts, `after(i, ms, late)` hears what each took. */
async function play(p, n, before = () => {}, after = () => {}) {
  // (Going on from the picture before, also when they are asked for one at a time.)
  let next = Math.max(performance.now(), p.next ?? 0);
  for (let i = 0; i < n; i += 1) {
    if (!p.even) await till(next);
    const from = performance.now();
    before(i);
    p.step();
    const mid = performance.now();
    p.draw();
    const to = performance.now();
    after(i, to - from, mid - from);
    // (The next one on the screen's next sixtieth after this one is done.)
    next = Math.max(next + FRAME, next + Math.ceil((to - next) / FRAME) * FRAME);
    p.next = next;
  }
}

/** The wheel rolled evenly over `seconds` from where it stands to `low` radii over the ground, then `rest` pictures below. Each picture: { ms, step, away }. */
async function fall(p, seconds, { low = 0.012, rest = 60, each = () => {}, before = () => {} } = {}) {
  const g = p.state.galaxy;
  const pictures = [];
  const down = Math.round(seconds * 60);
  const from = Math.log(high(p));
  const to = Math.log(low);
  await play(p, down + rest, (i) => {
    before(i);
    const f = Math.min(1, (i + 1) / down);
    // Where the wheel has set it going by now, evenly by the logarithm of the height; a hand's notches are finer or coarser, the way is the same.
    const aim = Math.exp(from + (to - from) * f);
    const t = g.visit.terrain;
    if (t !== undefined && t !== null) t.c.lhAim = Math.log(aim);
    else setOrbit(p, aim);
  }, (i, ms, step) => { pictures.push({ ms, step, high: high(p), down: i < down }); each(i, pictures[i]); });
  return pictures;
}
/** The camera's height over the ground, in radii, and in orbit the zoom that brings it to another. */
function high(p) {
  const g = p.state.galaxy;
  const a = p.away();
  if (a !== null) return a - 1;
  const F = p.L('starfieldplus/framing.ts');
  const Wh = p.L('starfieldplus/whereabouts.ts');
  const v = p.O.galaxyValues(p.state, p.v);
  const at = Wh.visitTarget(g, g.visit, { x: 0, y: 0, z: 0 });
  return Math.hypot(g.camera.x - at.x, g.camera.y - at.y, g.camera.z - at.z) / F.radiusOf(g, g.visit, v) - 1;
}
function setOrbit(p, aim) {
  const visit = p.state.galaxy.visit;
  visit.zoom = visit.shown * Math.min(1, (aim + 1) / (high(p) + 1));
}
/** Back up to orbit, and the ground forgotten (`forget`): made and baked anew for the next fall, only the code that draws it is no longer new. */
async function rise(p, forget = true) {
  const g = p.state.galaxy;
  for (let n = 0; n < 600 && g.visit.terrain; n += 1) { if (g.visit.terrain) g.visit.terrain.c.lhAim = Math.log(1.5); p.step(); if (n % 8 === 0) { p.draw(); await sleep(0); } }
  g.visit.zoom = g.visit.first ?? 1;
  for (let n = 0; n < 240; n += 1) p.step();
  if (forget) { g.terrain.seen.clear(); g.terrain.worlds.clear(); g.terrain.made?.clear(); g.terrain.rest = undefined; }
  await play(p, 90);
}
/** What is said of a list of times: the middle, one in twenty, the worst, how many over 16.7 and 33. */
function said(ms) {
  const l = [...ms].sort((a, b) => a - b);
  const at = (f) => l[Math.min(l.length - 1, Math.floor(l.length * f))];
  return { mid: at(0.5), p95: at(0.95), worst: l[l.length - 1], over17: l.filter((x) => x > 16.7).length, over33: l.filter((x) => x > 33).length, n: l.length };
}
module.exports = { rise, said, loader, orbit, play, fall, high, ROOT, BACK, TERRAIN, FRAME, KINDS, sleep };
