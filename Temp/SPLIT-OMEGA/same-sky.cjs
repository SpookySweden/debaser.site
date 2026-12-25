/*
 * SPLIT OMEGA, the proof: two trees of the code draw the same skies, cell for cell.
 *   node Temp/SPLIT-OMEGA/same-sky.cjs A B      A and B: a folder holding app/lib, or a commit (its app/lib/backdrops is taken out of git)
 *   options: --only name,name   --jobs 3   --plant (one cell's sum changed in a copy of B: it must be caught)
 * Each scene is played in a process of its own, with a clock that ticks the same every time and a seeded Math.random, so two
 * runs of one tree agree (A against itself is run too). For every picture it keeps a fingerprint of every cell, and of what the
 * hover, the meters and the camera say. Asserts: B's fingerprints are A's, picture by picture; the first that differs is named.
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn, execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const ts = require('typescript');
const ROOT = path.join(__dirname, '..', '..');

/** Loads a tree's TypeScript with a clock and a dice of our own. */
function loader(root) {
  const lib = path.join(root, 'app', 'lib');
  const clock = require('../NEBULAE/stopwatch.cjs').stopwatch(); // (A bench that TIMES sets globalThis.__timing first: see there.)
  // (A check that plays with the hour, `__clockOfCheck`, tells it; left out: the clock that ticks the same every time.)
  const performance = { now: () => globalThis.__clockOfCheck?.() ?? clock.now(), mark() {}, measure() {} };
  const RealDate = Date;
  const NOW = RealDate.UTC(2026, 11, 22, 8);
  class FakeDate extends RealDate { constructor(...a) { if (a.length) super(...a); else super(NOW + clock.told()); } static now() { return NOW + clock.told(); } }
  let seed = 7;
  Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const cache = new Map();
  const load = (file) => {
    if (cache.has(file)) return cache.get(file).exports;
    const code = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
    const js = ts.transpileModule(code, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
    const mod = { exports: {} };
    cache.set(file, mod);
    const req = (spec) => { if (!spec.startsWith('.')) return require(spec); const base = path.resolve(path.dirname(file), spec); for (const f of [base + '.ts', base + '.tsx', path.join(base, 'index.ts'), base]) if (fs.existsSync(f) && fs.statSync(f).isFile()) return load(f); throw new Error(`cannot resolve ${spec} from ${file}`); };
    new Function('module', 'exports', 'require', 'performance', 'Date', `${js}\n//# sourceURL=${file.replace(/\\/g, '/')}`)(mod, mod.exports, req, performance, FakeDate);
    return mod.exports;
  };
  return { of: (rel) => load(path.join(lib, 'backdrops', ...rel.split('/'))), tick: clock.tick };
}

const W = 256;
const H = 144;
/** A player of one engine: steps, draws, keeps a fingerprint after every `every` frames. */
function player(L, engine, def, changes, wide) {
  const E = L.of('engine.ts');
  const K = L.of('knobs.ts');
  const [w, h] = wide ? [455, 256] : [W, H];
  const v = K.parseValues(def, changes);
  const env = { w, h, pointer: { x: w >> 1, y: h >> 1, down: false }, solids: [], random: Math.random, ground: 0 };
  const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
  const pixels = new Uint32Array(w * h);
  const prints = [];
  const S = SIM(L);
  globalThis.__debaserDriveSeen = {};
  const p = { v, env, prints, pixels, state: engine.init(env, v), sky: () => p.state.galaxy ?? p.state,
    act: (a) => engine.action(p.state, a, v, env),
    run: (n, every = 5) => { for (let k = 1; k <= n; k += 1) { L.tick(16); engine.step(p.state, v, env); engine.render(p.state, v, pixels, palette, env); if (k % every === 0) p.keep(); } },
    skip: (n) => { for (let k = 0; k < n; k += 1) { L.tick(16); engine.step(p.state, v, env); } },
    keep: () => { const s = p.sky(); const c = s.camera; const said = JSON.stringify([c && [c.x, c.y, c.z, c.yaw, c.pitch, c.fx, c.fy], s.visit && [s.visit.system, s.visit.planet, s.visit.zoom], s.systemsInView, s.bodiesInView, engine.meters?.(p.state, v, env)?.filter((r) => r.id !== 'frame-ms') /* (how long a frame took is not what it shows) */, engine.probe?.(p.state, w >> 1, h >> 1, v, env), engine.probe?.(p.state, w >> 2, h >> 1, v, env), p.state.rung === 'cosmos' ? [] /* (on the map none are drawn: what is left there is of the warm-up's unseen picture, NO HITCH) */ : S.farStarsDrawn().slice(0, 40), p.state.rung === 'cosmos' ? [] : S.pairDrawn(), p.state.rung === 'cosmos' ? [] /* (nor these) */ : S.moonsDrawn().slice(0, 40), engine.cell(v), engine.rate(v), globalThis.__debaserDriveSeen]);
      let lit = 0; for (const c2 of pixels) if ((c2 & 0xffffff) !== 0) lit += 1;
      prints.push([createHash('sha1').update(new Uint8Array(pixels.buffer)).digest('hex').slice(0, 16), createHash('sha1').update(said).digest('hex').slice(0, 8), lit]); },
    press: (x, y, move) => engine.press(p.state, x, y, v, env, move) };
  return p;
}
const plus = (L, changes, wide) => player(L, L.of('starfieldplus/sim.ts').starfieldplusEngine, L.of('starfieldplus/def.ts').STARFIELD_PLUS_DEF, { music: 0, ...changes }, wide);
/** OMEGA, and into a galaxy: HOME (or the nth dot with matter). */
function omega(L, changes, { into = true, nth = 0, wide } = {}) {
  const C = L.of('cyclical/cycle.ts');
  const S = L.of('cyclical/sim.ts');
  const O = L.of('cyclical/dive.ts');
  S.AUTO.on = false;
  S.CYCLICAL_CLOCK.now = () => C.CYCLE_EPOCH + 24 * 3_600_000 + Math.round((changes.at ?? 0.3) * 3_600_000);
  const { at, ...knobs } = changes; void at;
  const p = player(L, O.omegaEngine, L.of('cyclical/def.ts').CYCLICAL_DEF, knobs, wide);
  if (!into) return p;
  // (Drawn once, as the page always has it before anybody goes in: the galaxies about you have their colours from the web, and none from one never drawn.)
  p.run(1, 99);
  const m = p.state.cosmos.cycle.matter;
  let left = nth;
  let dot = -1;
  for (let i = Math.floor(m.n / 5); i < m.n && dot < 0; i += 1) if (p.state.cosmos.rails.matterIn[i] !== 1 && (left -= 1) < 0) dot = i;
  S.centreOnDot(p.state.cosmos, dot, S.ZOOM.most);
  p.act('wheel-in');
  for (let k = 0; k < 300 && p.state.rung !== 'galaxy'; k += 1) p.skip(1);
  if (p.state.rung !== 'galaxy') throw new Error('never reached the galaxy');
  p.gv = () => O.galaxyValues(p.state, p.v);
  return p;
}
/** The system nearest the middle that `want` likes. */
const pick = (sky, want = () => true) => { let best = -1; sky.systems.slice(0, 200).forEach((s, k) => { if (want(s) && (best < 0 || Math.hypot(s.x, s.y, s.z) < Math.hypot(sky.systems[best].x, sky.systems[best].y, sky.systems[best].z))) best = k; }); if (best < 0) throw new Error('no such system'); return best; };
const rocky = (s) => s.planets.findIndex((q) => q.radius <= 0.36 && q.moons.length > 0);
const giant = (s) => s.planets.findIndex((q) => q.radius > 0.36);
const wheel = (p, way, notches, every = 6) => { for (let k = 0; k < notches; k += 1) { p.act(way); p.run(6, every); } };
/** Rolls toward what is followed, a picture every fourth roll. */
const down = (p, rolls, way = 'zoom-in') => { for (let k = 0; k < rolls; k += 1) { p.act(way); if (k % 4 === 3) p.run(6, 6); else p.skip(6); } };
/** Every power pressed and dragged; what was added is then picked up by where it is drawn, thrown, let go still, and blown apart. */
const throwing = (p) => {
  const g = p.sky(); let taken = 0;
  const drag = (x, y, dx, dy, move) => { p.env.pointer = { x, y, down: true }; p.press(x, y, move); for (let k = 0; k < 16; k += 1) { p.env.pointer = { x: x + k * dx, y: y + k * dy, down: true }; p.run(1, 1); if (g.sb.grab !== null) taken += 1; } p.env.pointer = { x: x + 16 * dx, y: y + 16 * dy, down: false }; p.run(20, 5); };
  const shown = () => g.sb.free.find((b) => b.sx > 5 && b.sx < W - 5 && b.sy > 5 && b.sy < H - 5);
  for (const power of ['planet', 'sun', 'planet', 'hole', 'well']) { p.v.press = power; drag(90, 60, power === 'well' ? 0 : 1, 0.4, false); drag(140, 50, 0, 0, false); }
  for (const move of [true, true, false]) { const b = shown(); if (!b) continue; p.v.press = move ? 'move' : 'nova'; drag(Math.floor(b.sx), Math.floor(b.sy), move ? 2 : 0, 0, move); }
  p.v.press = 'nova'; drag(128, 72, 0, 0, false);
  need(taken > 0, 'a body in the hand');
  return p;
};
const need = (ok, what) => { if (!ok) throw new Error('the scene never got there: ' + what); };
const SIM = (L) => L.of('starfieldplus/sim.ts');

const SCENES = {
  // The web, and falling in.
  web: (L) => { const p = omega(L, {}, { into: false }); p.run(20); wheel(p, 'wheel-in', 6); wheel(p, 'wheel-out', 3); return p; },
  fall: (L) => { const p = omega(L, {}); p.run(60, 4); wheel(p, 'wheel-in', 16); wheel(p, 'wheel-out', 12); return p; },
  // A system, a chosen star, its worlds, one world from far off to its ground, up again.
  system: (L) => { const p = omega(L, {}); const g = p.sky(); SIM(L).goTo(g, pick(g, (s) => rocky(s) >= 0), p.gv()); p.run(330, 10); p.act('left'); p.act('up'); p.run(30); wheel(p, 'wheel-out', 14); return p; },
  ground: (L) => { const p = omega(L, {}); const g = p.sky(); const k = pick(g, (s) => rocky(s) >= 0); SIM(L).goTo(g, k, p.gv(), rocky(g.systems[k])); p.run(330, 30); down(p, 40); wheel(p, 'zoom-in', 14); p.reached = SIM(L).terrainAway(g); need(p.reached !== null && p.reached < 1.1, 'the ground, at ' + p.reached); for (const a of ['right', 'up', 'left', 'down', 'wheel-in']) { p.act(a); p.run(12, 6); } p.env.pointer = { x: 100, y: 70, down: true }; p.press(100, 70); for (let k = 0; k < 10; k += 1) { p.env.pointer = { x: 100 + k * 6, y: 70 + k * 2, down: true }; p.run(1, 2); } p.env.pointer = { x: 160, y: 90, down: false }; p.run(30, 10); down(p, 40, 'zoom-out'); return p; },
  giant: (L) => { const p = omega(L, { skysound: 60, spacesound: 60 }); const g = p.sky(); const k = pick(g, (s) => giant(s) >= 0); SIM(L).goTo(g, k, p.gv(), giant(g.systems[k])); p.run(330, 15); down(p, 60); need(g.visit !== null && g.visit.shown < 1, 'the cloud tops'); p.run(20); down(p, 60, 'zoom-out'); return p; },
  sun: (L) => { const p = omega(L, {}, { nth: 3 }); const g = p.sky(); SIM(L).goTo(g, pick(g), p.gv()); p.skip(320); down(p, 60); return p; },
  heart: (L) => { const p = omega(L, {}, { nth: 1 }); p.act(L.of('cyclical/dive.ts').TO_HEART ?? 'to-heart'); const g = p.sky(); if (!g.visit?.heart) SIM(L).goToHeart(g, 0, p.gv()); p.run(400, 10); wheel(p, 'wheel-in', 10); return p; },
  clicks: (L) => { const p = omega(L, {}); const g = p.sky(); p.run(30, 10); for (const [x, y] of [[128, 72], [60, 40], [200, 100], [128, 72]]) { p.env.pointer = { x, y, down: true }; p.press(x, y); p.run(3, 3); p.env.pointer = { x, y, down: false }; p.run(60, 10); } p.env.pointer = { x: 70, y: 50, down: false }; wheel(p, 'wheel-in', 12); void g; return p; },
  // TIME forwards fast, stopped, BACKWARDS.
  time: (L) => { const p = omega(L, {}); const g = p.sky(); SIM(L).goTo(g, pick(g, (s) => s.planets.length > 2), p.gv()); p.skip(320); for (const rate of [40, 0, -40, -1, 1]) { g.simRate = rate; p.v.time = Math.abs(rate) * 100; p.v.backwards = rate < 0; p.run(40, 8); } return p; },
  // An edited body; a crash; what is added.
  edit: (L) => { const p = omega(L, {}); const g = p.sky(); p.skip(300); /* (Its book read: a sun that shines, or has none to say.) */ const { sunHere } = L.of('starfieldplus/sun-now.ts'); const k = pick(g, (s) => { const n = g.systems.indexOf(s); return giant(s) >= 0 && g.sb.how[n] === 0 && (sunHere?.(g, n)?.state ?? 'shining') === 'shining'; }); SIM(L).goTo(g, k, p.gv(), giant(g.systems[k])); p.skip(600); p.run(5); const e = L.of('cyclical/edit-live.ts'); const open = e.openEdit(g, W >> 1, H >> 1, null); if (open === null) throw new Error('no card opened'); p.state.edit = open; const rows = e.cardLive(open, g).card.rows ?? []; for (const row of rows) { if (typeof row.value === 'number' && row.max !== undefined) { e.editLive(open, g, row.key, row.min + (row.max - row.min) * 0.8); p.run(12, 6); } } p.edited = rows.length; p.run(60, 10); return p; },
  crash: (L) => { const p = omega(L, {}); const g = p.sky(); const k = pick(g); SIM(L).goTo(g, k, p.gv()); p.skip(320); const c = g.systems[k]; const PW = L.of('starfieldplus/powers.ts'); const add = (kind, dx, vx, m, r) => PW.addFree(g.sb, kind, { x: c.x + dx, y: c.y + 6, z: c.z }, { x: vx, y: 0, z: 0 }, m, r, 0.6, 0.3); add(PW.PLANET, -6, 5, 1, 0.8); add(PW.PLANET, 6, -5, 0.4, 0.5); add(PW.SUN, 14, -4, 20, 1.2); g.sb.touched = true; let flashed = 0; for (let n = 0; n < 30; n += 1) { p.run(5); flashed += g.sb.flashes.length; } need(flashed > 0, 'a crash'); p.act('nova'); p.run(60, 5); p.act('hole'); p.run(60, 6); p.act('shower'); p.run(60, 6); p.act('clear'); p.run(10); return p; },
  hands: (L) => { const p = plus(L, { press: 'planet' }); p.run(10); return throwing(p); },
  'hands-in': (L) => { const p = omega(L, { press: 'planet' }); const g = p.sky(); SIM(L).goTo(g, pick(g, (s) => s.planets.length > 2), p.gv()); p.skip(330); return throwing(p); },
  // Sun and moons at the old width, tinted ground, colours, old and unlit galaxies, a dial each way.
  'old-width': (L) => { L.of('starfieldplus/stretch.ts').trueSun(false); return SCENES.system(L); },
  tinted: (L) => { const p = omega(L, { sky: 100 }, { nth: 2, wide: true }); p.env.ground = 0xff4a3a2e; p.run(40, 10); SIM(L).goTo(p.sky(), pick(p.sky()), p.gv()); p.run(330, 30); return p; },
  old: (L) => { const p = omega(L, { at: 0.72, sky: 20 }); p.run(60, 10); SIM(L).goTo(p.sky(), pick(p.sky()), p.gv()); p.run(330, 30); return p; },
  young: (L) => { const p = omega(L, { at: 0.06 }, { nth: 4 }); p.run(120, 10); return p; },
  still: (L) => { const p = omega(L, {}); p.env.still = true; p.run(20); SIM(L).goTo(p.sky(), pick(p.sky()), p.gv()); p.run(330, 30); return p; },
  // What none of the others runs: the drag on the open sky, a star clicked and clicked again from far out, a click on nothing there;
  // the fly-bys of a RUSH; every world followed in turn and left by a steady wheel; a pair of suns; the old clouds bent by a great hole;
  // a neighbour world seen from the ground; a comet.
  clicked: (L) => { const p = plus(L, { press: 'look' }); const g = p.sky(); p.run(20, 10); const drag = (x, y) => { p.env.pointer = { x, y, down: true }; p.press(x, y); for (let k = 0; k < 10; k += 1) { p.env.pointer = { x: x + k * 5, y: y + k * 2, down: true }; p.run(1, 2); } p.env.pointer = { x: x + 50, y: y + 20, down: false }; p.run(10, 5); }; drag(60, 40);
    const click = (x, y) => { p.env.pointer = { x, y, down: true }; p.press(x, y); p.run(1, 9); p.env.pointer = { x, y, down: false }; p.run(6, 3); };
    let star = null; for (let n = 0; n < 20 && !star; n += 1) { for (let y = 8; y < H - 8 && !star; y += 3) for (let x = 8; x < W - 8 && !star; x += 3) if (SIM(L).bodyUnder(g, x, y) !== null) star = [x, y]; if (!star) p.run(30, 30); } need(star !== null, 'a star under the pointer'); click(...star); need(g.visit !== null, 'a clicked star flown to'); const first = g.visit.system; p.run(330, 30);
    down(p, 24, 'wheel-out'); p.env.pointer = null; for (let k = 0; k < 16; k += 1) { p.act('wheel-out'); p.run(30, 30); } need(g.visit !== null && g.visit.shown > 6, 'the pull-back, at ' + g.visit?.shown);
    let own = null; for (let y = 0; y < H && !own; y += 1) for (let x = 0; x < W && !own; x += 1) if (SIM(L).bodyUnder(g, x, y)?.[0] === first) own = [x, y]; need(own !== null, 'the star followed, seen from the pull-back'); click(...own); p.run(330, 30); need(g.visit !== null && g.visit.system === first && g.visit.shown < 3, 'back down to it, at ' + g.visit?.shown); p.env.pointer = null; for (let k = 0; k < 16; k += 1) { p.act('wheel-out'); p.run(30, 30); } let empty = null; for (let y = 6; y < H && !empty; y += 9) for (let x = 6; x < W && !empty; x += 9) if (SIM(L).bodyUnder(g, x, y) === null) empty = [x, y]; if (empty) click(...empty); p.run(150, 30);
    p.v.mode = 'rush'; p.run(60, 30); drag(80, 60); return p; },
  'fly-by': (L) => { const p = plus(L, { mode: 'rush', speed: 60, flybys: 100, steer: false, systems: 320 }); let leaned = 0; for (let n = 0; n < 90; n += 1) { p.run(10, 10); if (p.sky().flyBy >= 0) leaned += 1; } need(leaned > 0, 'a fly-by'); return p; },
  follow: (L) => { const p = omega(L, {}); const g = p.sky(); SIM(L).goTo(g, pick(g, (s) => s.planets.length > 3), p.gv()); p.skip(330); for (let k = 0; k < 6; k += 1) { p.act('follow'); p.run(120, 40); } SIM(L).goTo(g, g.visit.system, p.gv(), 1); p.skip(330); p.env.pointer = null; for (let k = 0; k < 90; k += 1) { p.act('wheel-out'); p.run(8, 8); } for (let k = 0; k < 6; k += 1) { p.run(30, 30); p.act('wheel-out'); } return p; },
  pair: (L) => { let p = null; for (let nth = 0; nth < 8; nth += 1) { p = omega(L, {}, { nth }); if (p.sky().systems.slice(0, 200).some((s) => s.companions?.length > 0 && s.planets.length > 0)) break; } const g = p.sky(); const k = pick(g, (s) => s.companions?.length > 0 && s.planets.length > 0); SIM(L).goTo(g, k, p.gv(), 0); p.run(330, 30); down(p, 30, 'zoom-out'); down(p, 40); return p; },
  clouds: (L) => { const U = L.of('starfieldplus/universe.ts'); const systems = U.makeUniverse(5); const p = plus(L, { nebulae: 100, moments: 100, holes: 100 }); p.state = SIM(L).newStars(W, H, { systems, holes: [{ x: 0, y: 0, z: 0, r: 6, giant: true }], atlas: null, features: { omega: true } }); p.run(200, 20); SIM(L).goToHeart(p.state, 0, p.v); p.run(400, 40); let comets = 0; for (let n = 0; n < 400 && comets < 3; n += 1) { p.skip(20); if (p.state.moments.comets.length > 0) { p.run(20, 10); comets += 1; } } need(comets > 0, 'a comet'); return p; },
  neighbour: (L) => { const p = omega(L, {}); const g = p.sky(); const k = pick(g, (s) => rocky(s) >= 0 && s.planets.length > 3); SIM(L).goTo(g, k, p.gv(), rocky(g.systems[k])); p.skip(330); down(p, 46); need(SIM(L).terrainAway(g) !== null, 'the ground'); g.simRate = 60; p.run(400, 20); for (let n = 0; n < 8; n += 1) { p.act('left'); p.run(60, 20); } return p; },
  // STARFIELDPLUS itself: the drift, RUSH, a warp jump, each COLOURS, every knob high.
  plus: (L) => { const p = plus(L, {}, true); p.run(60, 6); p.press(40, 40); p.run(130, 10); for (const c of ['mix', 'sky', 'white', 'rainbow']) { p.v.colours = c; p.run(10); } p.act('next'); p.run(320, 20); p.act('follow'); p.run(200, 20); wheel(p, 'wheel-in', 12); return p; },
  rush: (L) => { const p = plus(L, { mode: 'rush', speed: 90, warp: 80, flybys: 100, steer: true }); p.run(300, 10); p.v.reverse = true; p.run(60, 10); return p; },
  high: (L) => { const p = plus(L, { afterglow: 60, dust: 3000, glow: 100, nebulae: 100, galaxy: 100, moments: 100, holes: 100, manmade: true, stars: 1200, size: 3 }); p.run(60, 6); p.act('nearest'); p.run(320, 20); p.v.galaxy = 0; p.run(10); p.act('big'); p.run(320, 20); return p; },
};

if (require.main !== module) module.exports = { loader, omega, plus, pick, rocky, giant, down, SIM };
else if (process.argv[2] === '--scene') {
  const [, , , name, root] = process.argv;
  // SAME_SKY_COVER: which parts of the galaxy's own files the scene ran, by function and by branch, asked of the engine itself.
  let session = null;
  if (process.env.SAME_SKY_COVER) { session = new (require('node:inspector').Session)(); session.connect(); session.post('Profiler.enable'); session.post('Profiler.startPreciseCoverage', { callCount: true, detailed: true }); }
  const p = SCENES[name](loader(root));
  let ran;
  if (session) session.post('Profiler.takePreciseCoverage', (_, got) => { ran = got.result.filter((f) => /backdrops\/starfieldplus\/[\w-]+\.ts$/.test(f.url)).map((f) => ({ file: f.url.split('/').pop(), whole: f.functions.map((fn) => [fn.functionName, fn.ranges[0].startOffset, fn.ranges[0].count]), parts: f.functions.flatMap((fn) => fn.ranges.map((x) => [fn.functionName, x.startOffset, x.endOffset, x.count])) })); });
  process.stdout.write(JSON.stringify({ prints: p.prints, reached: p.reached, edited: p.edited, ran }));
} else {
  const arg = (n, or) => { const i = process.argv.indexOf(n); return i < 0 ? or : process.argv[i + 1]; };
  const [a, b] = process.argv.slice(2, 4);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'same-sky-'));
  const tree = (x, tag) => {
    if (fs.existsSync(path.join(x, 'app', 'lib'))) return path.resolve(x);
    const to = path.join(tmp, tag);
    fs.mkdirSync(to);
    const tar = path.join(tmp, tag + '.tar');
    execFileSync('git', ['archive', '-o', tar, x, 'app/lib'], { cwd: ROOT });
    execFileSync('tar', ['-xf', tag + '.tar', '-C', tag], { cwd: tmp });
    return to;
  };
  const A = tree(a, 'a');
  let B = tree(b, 'b');
  if (process.argv.includes('--plant')) {
    const to = path.join(tmp, 'plant');
    fs.cpSync(path.join(B, 'app', 'lib'), path.join(to, 'app', 'lib'), { recursive: true });
    const dir = path.join(to, 'app', 'lib', 'backdrops', 'starfieldplus');
    const was = "s.night[drawn] = mix(black, mcol, nightShare(0.18) * fade);";
    const file = fs.readdirSync(dir).filter((f) => f.endsWith('.ts')).map((f) => path.join(dir, f)).find((f) => fs.readFileSync(f, 'utf8').includes(was));
    if (file === undefined) { console.log('TESTED NOTHING: the line the fault is planted in has moved: give `was` its new words'); process.exit(1); }
    fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace(was, was.replace('0.18', '0.19')));
    console.log('planted in', path.basename(file), ": a moon's night side a hundredth brighter");
    B = to;
  }
  const names = arg('--only', '') ? arg('--only').split(',') : Object.keys(SCENES);
  const play = (name, root) => new Promise((done) => { const c = spawn(process.execPath, ['--max-old-space-size=3000', __filename, '--scene', name, root], { env: process.env }); let o = '', e = ''; const limit = setTimeout(() => c.kill(), 600_000); c.stdout.on('data', (d) => (o += d)); c.stderr.on('data', (d) => (e += d)); c.on('close', (code) => { clearTimeout(limit); done(code === 0 ? JSON.parse(o) : { error: (e || 'stopped').split('\n').filter((l) => /Error|at /.test(l)).slice(0, 4).join(' | ').slice(0, 500) }); }); });
  const jobs = []; const got = {};
  for (const n of names) for (const [tag, root] of [['a', A], ['again', A], ['b', B]]) jobs.push(async () => { (got[n] ??= {})[tag] = await play(n, root); });
  const lane = async () => { while (jobs.length) await jobs.shift()(); };
  Promise.all(Array.from({ length: Number(arg('--jobs', 3)) }, lane)).then(() => {
    let bad = 0; let pictures = 0;
    for (const n of names) {
      const { a: x, again, b: y } = got[n];
      if (x.error || y.error || again.error) { bad += 1; console.log(`RED ${n}: ${x.error ? 'A ' + x.error : ''} ${y.error ? 'B ' + y.error : ''}`); continue; }
      const differ = (p, q) => p.prints.length !== q.prints.length ? 0 : p.prints.findIndex((c, i) => c[0] !== q.prints[i][0] || c[1] !== q.prints[i][1]);
      const lit = x.prints.map((c) => c[2]);
      const kinds = new Set(x.prints.map((c) => c[0])).size;
      pictures += x.prints.length;
      if (differ(x, again) >= 0) { bad += 1; console.log(`RED ${n}: A does not agree with itself (picture ${differ(x, again)}), so it proves nothing`); continue; }
      const i = differ(x, y);
      if (i >= 0) bad += 1;
      console.log(`${i < 0 ? 'same' : 'RED '} ${n}: ${x.prints.length} pictures, ${kinds} different, lit ${Math.min(...lit)} to ${Math.max(...lit)} cells${x.reached !== undefined ? `, ground at ${x.reached}` : ''}${x.edited !== undefined ? `, ${x.edited} rows edited` : ''}${i < 0 ? '' : `; FIRST DIFFERS AT PICTURE ${i} (${x.prints[i]} | ${y.prints[i]})`}`);
    }
    if (process.env.SAME_SKY_COVER) {
      // A part counts as run when any scene ran it (the innermost range round each character decides).
      const files = new Map();
      for (const n of names) for (const f of got[n].b.ran ?? []) { const size = Math.max(...f.parts.map((x) => x[2])); const seen = new Uint8Array(size).fill(1); for (const [, a, b, c] of [...f.parts].sort((x, y) => (y[2] - y[1]) - (x[2] - x[1]))) seen.fill(c > 0 ? 1 : 0, a, b); const all = files.get(f.file) ?? { ran: new Uint8Array(size), names: new Map() }; for (let i = 0; i < size; i += 1) all.ran[i] |= seen[i]; for (const [name, a, c] of f.whole) if (name) all.names.set(name + '@' + a, (all.names.get(name + '@' + a) ?? 0) + c); files.set(f.file, all); }
      const cut = new Set(require('../omega-sim.cjs').pieces(path.join(B, 'app', 'lib', 'backdrops', 'starfieldplus')).map((f) => path.basename(f)));
      for (const [file, f] of [...files].sort()) if (cut.has(file)) console.log(`cover ${file}: ${Math.round((100 * f.ran.reduce((a, b) => a + b, 0)) / f.ran.length)}%; never called: ${[...new Set([...f.names].filter(([, c]) => c === 0).map(([n]) => n.split('@')[0]))].join(' ') || 'none'}`);
    }
    fs.rmSync(tmp, { recursive: true, force: true });
    console.log(bad === 0 ? `ALL THE SAME: ${pictures} pictures in ${names.length} scenes` : `${bad} of ${names.length} scenes RED`);
    process.exit(bad === 0 ? 0 : 1);
  });
}
