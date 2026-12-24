/*
 * TO SCALE, the bench: one place of the sky, drawn as it is TODAY, TRUE (every size as the engine's own numbers have it) and TRUE BUT READABLE (`readable.cjs`),
 * from the same spot at the same moment. The sky's own code, in the throwaway copy of `bends.cjs`; no browser, no server.
 *   node Temp/TO-SCALE/bench.cjs <copy> <out folder> <place> <today|true|readable> [brown|black]     keeps <place>-<way>-<page>.cells and a PNG, six pixels a cell
 */
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const sharp = require('sharp');
const { loader } = require('../NEBULAE/loader.cjs');
const ROOT = path.join(__dirname, '..', '..');
const [W, H] = [Number(process.env.TS_W ?? 312), Number(process.env.TS_H ?? 176)];

/** What each size is over what it is drawn at. Read from the engine's own units, never typed in (`sizes`). */
function sizes(L) {
  const { UNITS } = L.of('cyclical/edit-model.ts');
  const { RADIUS, LY_PER_UNIT } = L.of('cyclical/layout.ts');
  const { UNIVERSE_LY } = L.of('cyclical/sim.ts');
  const wide = RADIUS.spiral * 2 * LY_PER_UNIT;
  return {
    UNIVERSE_LY, LY_PER_UNIT, wide, UNITS,
    /** A world against its sun: a unit of a world's radius is 12.5 Earths, of a sun's one Sun (109.2 Earths). */
    world: UNITS.earthsPerRadius / (109.2 * UNITS.sunRadiiPerRadius),
    /** A hole's dark disc, seen from far (2.6 of its own radii of 2.95 km a sun), in light-years. */
    holeLy: (suns) => (2.598 * 2.953 * suns) / 9.4607e12,
  };
}
function flags(way, S, what) {
  if (way === 'today') return undefined;
  const all = { webHole: 0, hole: 1e-6, cloud: 1 / 26, world: S.world, thin: 1, deck: 1 / 11, tall: 1, lit: 1 };
  return { ...Object.fromEntries((what ?? []).map((n) => [n, all[n]])) };
}

function start(copy, { way, page }) {
  const L = loader(copy);
  const E = L.of('engine.ts');
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', ts.transpileModule(fs.readFileSync(path.join(ROOT, 'app/lib/ui/themes.ts'), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText)(mod, mod.exports, () => ({}));
  const D = mod.exports.DYES;
  const rgb = (h) => E.pixel(parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16));
  const dye = (n) => rgb(D[n.replace(/-(\w)/g, (_, c) => c.toUpperCase())]);
  const palette = Object.fromEntries(E.DYES.map((n) => [n, dye(n)]));
  // The clouds' helper, at once and in this thread.
  const HP = L.of('starfieldplus/nebula/helper.ts');
  let clock = 0;
  HP.nebulaThread.start = () => {
    const answers = [], h = HP.makeHelper((m) => answers.push(m), () => (clock += 0.01));
    const it = { onmessage: null, onerror: null, terminate() {}, postMessage: (m) => { h.take(m); for (let k = 0; k < 4000 && h.more(); k += 1) h.goOn(); queue.push(() => { while (answers.length > 0) it.onmessage?.({ data: answers.shift() }); }); } };
    return it;
  };
  const queue = [];
  L.of('starfieldplus/nebula/live.ts').NEBULAE.on = true;
  const S = sizes(L);
  const C = L.of('cyclical/cycle.ts'), Z = L.of('cyclical/sim.ts'), O = L.of('cyclical/dive.ts'), P = L.of('starfieldplus/sim.ts');
  Z.AUTO.on = false;
  const ground = dye(page === 'black' ? 'signalGround' : 'crustDesk');
  /** OMEGA open at minute `minute` of an hour (60: the cycle's own length). */
  const open = (minute) => {
    const v = L.of('knobs.ts').parseValues(L.of('cyclical/def.ts').CYCLICAL_DEF, { detail: 'high', minutes: 10 });
    const hour = v.minutes;
    Z.CYCLICAL_CLOCK.now = () => C.CYCLE_EPOCH + 24 * 3_600_000 + Math.round((minute / 60) * hour * 60_000);
    const env = { w: W, h: H, pointer: null, solids: [], random: Math.random, ground };
    const st = O.omegaEngine.init(env, v);
    const px = new Uint32Array(W * H);
    const p = { minute, L, S, P, Z, O, E, st, v, env, px, W, H, palette, dye, ground, way,
      skip: (n) => { for (let k = 0; k < n; k += 1) { L.tick(16); O.omegaEngine.step(st, v, env); while (queue.length > 0) queue.shift()(); } },
      act: (a) => O.omegaEngine.action(st, a, v, env), gv: () => O.galaxyValues(st, v), draw: () => { O.omegaEngine.render(st, v, px, palette, env); while (queue.length > 0) queue.shift()(); } };
    p.skip(1);
    p.draw();
    return p;
  };
  return { open, S, L };
}

/** Into the nth galaxy of a kind that is in the middle of its life (HOME is not lit in every universe). */
function into(p, { kind = 'spiral', nth = 0 } = {}) {
  const F = p.L.of('cyclical/fate.ts');
  const { st, L, Z } = p, G = L.of('cyclical/galaxies.ts'), m = st.cosmos.cycle.matter;
  let left = nth, dot = -1;
  for (let i = 0; i < m.n && dot < 0; i += 1) {
    if (st.cosmos.rails.matterIn[i] === 1) continue;
    const seed = G.galaxySeed(st.cosmos.u, st.cosmos.n, m, i);
    if (G.specOfDot(st.cosmos.cycle, m, i, seed).kind !== kind) continue;
    const life = F.stageOf(F.fateOf(F.fateAt(st.cosmos.cycle, i, F.newFate())), p.minute / 60);
    if (life.stage === 'burning' && life.age <= 0.45 && left-- === 0) dot = i;
  }
  if (dot < 0) throw new Error('no ' + kind);
  Z.centreOnDot(st.cosmos, dot, Z.ZOOM.most);
  p.act('wheel-in');
  for (let k = 0; k < 900 && st.rung !== 'galaxy'; k += 1) p.skip(1);
  if (st.rung !== 'galaxy') throw new Error('never reached the galaxy');
  p.sky = st.galaxy;
  sunNow = L.of('starfieldplus/sun-now.ts').sunHere;
  p.dot = dot;
  p.skip(120);
  return p;
}
const lookTo = (s, to) => { const [x, y, z] = [to.x - s.x, to.y - s.y, to.z - s.z]; return [Math.atan2(x, z), Math.atan2(y, Math.hypot(x, z))]; };
/** At system k, `zoom` of its arrival, looking toward a place. */
function stand(p, k, zoom, to, turn = 0, rise = 0) {
  const g = p.sky;
  p.P.goTo(g, k, p.gv(), -1);
  p.skip(700);
  if (to !== null) { const [yaw, pitch] = lookTo(g.systems[k], to); Object.assign(g.visit, { yaw: yaw + turn, pitch: Math.max(-1.4, Math.min(1.4, pitch + rise)) }); }
  delete g.visit.aside;
  g.visit.zoom = g.visit.shown = zoom;
  p.skip(3);
  return p;
}
/** Whether sun `k` shines, in its long quiet life. */
let sunNow = null;
const shines = (g, k) => { const n = sunNow(g, k); return k < 220 && g.sb.how[k] === 0 && (n === null || (n.light === 1 && n.size < 1.3)); };
const best = (g, want) => { let [k, top] = [-1, -Infinity]; g.systems.forEach((s, n) => { if (!shines(g, n)) return; const v = want(s, n); if (v > top) [k, top] = [n, v]; }); return k; };
const HUB = { x: 0, y: 0, z: 0 };
/** Every world of the galaxy the ground can be seen on, and what it is. */
function worlds(p) {
  sunNow ??= p.L.of('starfieldplus/sun-now.ts').sunHere;
  const T = p.L.of('starfieldplus/terrain/index.ts'), out = [];
  p.sky.systems.slice(0, 260).forEach((s, k) => { if (!shines(p.sky, k) || s.companions?.length) return; s.planets.forEach((q, n) => { if (q.radius > 0.36) return; const w = T.terrainWorld(p.sky.terrain, p.sky.systems, k, n); if (w !== null) out.push({ k, n, q, w, kind: w.kind }); }); });
  return out;
}
/** Down by the wheel until the ground's camera holds the view, then set to a pose. */
function down(p, k, n) {
  const g = p.sky, F = p.L.of('starfieldplus/framing.ts');
  p.P.goTo(g, k, p.gv(), n);
  p.skip(700);
  g.visit.zoom = g.visit.shown = F.skylineZoom(g, g.visit, p.gv()) * (2.6 / F.SKYLINE);
  p.skip(3);
  for (let i = 0; i < 80 && !(p.P.terrainAway(g) !== null && p.P.terrainAway(g) < 1.5); i += 1) { p.act('zoom-in'); p.skip(6); }
  if (p.P.terrainAway(g) === null) throw new Error('the ground never took the view');
  return g.visit.terrain;
}
function pose(p, at, toward, height, user = 0) {
  const g = p.sky, c = g.visit.terrain.c, C = p.L.of('starfieldplus/terrain/camera.ts');
  const made = C.makeCamera(at[0], at[1], at[2], toward[0], toward[1], toward[2], 1 + height, 1e-4);
  for (const key of ['g', 't', 'gAim', 'tAim']) c[key].set(made[key]);
  c.gVel.fill(0); c.tVel.fill(0); c.lhVel = 0; c.userVel = 0; c.floor = 1e-4;
  c.lh = c.lhAim = Math.log(height); c.user = c.userAim = user;
  g.visit.terrain.sun = null;
}

const PLACES = {
  web: { bends: ['webHole'], minute: 24, go: (p) => { p.skip(20); return p; } },
  deep: { bends: ['webHole'], minute: 24, go: (p) => {
    const { st, Z, L } = p, G = L.of('cyclical/galaxies.ts'), m = st.cosmos.cycle.matter, R = L.of('cyclical/rails.ts');
    // The spiral with the most others near it: a crowded place.
    const { matterX: X, matterY: Y, matterIn: gone } = st.cosmos.rails;
    let [dot, most] = [0, -1];
    for (let i = 0; i < m.n; i += 5) {
      if (gone[i] === 1 || G.specOfDot(st.cosmos.cycle, m, i, G.galaxySeed(st.cosmos.u, st.cosmos.n, m, i)).kind !== 'spiral') continue;
      let near = 0;
      for (let j = 0; j < m.n; j += 2) if (gone[j] !== 1 && Math.abs(X[i] - X[j]) < R.W * 0.03 && Math.abs(Y[i] - Y[j]) < R.H * 0.05) near += 1;
      if (near > most) [dot, most] = [i, near];
    }
    Z.centreOnDot(st.cosmos, dot, Number(process.env.ZOOM ?? 14));
    p.dot = dot;
    p.skip(30);
    return p;
  } },
  galaxy: { bends: ['hole', 'cloud'], minute: 24, go: (p) => {
    into(p, { kind: 'spiral', nth: Number(process.env.NTH ?? 11) });
    const g = p.sky;
    stand(p, best(g, (s) => -Math.hypot(s.x, s.z) / 400 - Math.abs(s.y) / 200), 1, HUB);
    g.visit.pitch = Number(process.env.PITCH ?? -0.95);
    g.visit.zoom = g.visit.shown = p.L.of('starfieldplus/framing.ts').zoomMost(g, g.visit, p.gv()) * Number(process.env.OUT ?? 0.22);
    p.skip(60);
    return p;
  } },
  heart: { bends: ['hole', 'cloud'], minute: 24, go: (p) => {
    into(p, { kind: process.env.KIND ?? 'spiral', nth: Number(process.env.NTH ?? 0) });
    const g = p.sky;
    const near = g.systems.map((s, k) => [Math.hypot(s.x, s.y, s.z), k]).filter(([, k]) => shines(g, k)).sort((a, b) => a[0] - b[0]);
    const [off, k] = near[Number(process.env.FROM ?? 0)];
    p.said = `${near.length} suns; from the ${Number(process.env.FROM ?? 0) + 1}th nearest, ${(off * p.S.LY_PER_UNIT).toFixed(0)} light-years off the heart`;
    return stand(p, k, Number(process.env.ZOOM ?? 0.02), HUB, Number(process.env.TURN ?? -0.24), Number(process.env.RISE ?? 0.06));
  } },
  gulf: { bends: ['hole', 'cloud'], minute: 24, go: (p) => {
    into(p);
    const g = p.sky;
    return stand(p, best(g, (s) => -Math.abs(Math.hypot(s.x, s.z) / g.portrait.radius - 0.55) - Math.abs(s.y) / 2000), Number(process.env.ZOOM ?? 250), HUB, Number(process.env.TURN ?? 2.5), 0.05);
  } },
  system: { bends: ['world', 'thin', 'cloud', 'hole'], minute: 24, go: (p) => {
    into(p);
    const g = p.sky;
    const k = best(g, (s) => (s.companions?.length ? -1e9 : Math.min(6, s.planets.length) * 0.3 + (s.planets.some((q) => q.ring) ? 0.3 : 0) - Math.abs(Math.hypot(s.x, s.z) / g.portrait.radius - 0.5)));
    // Seen from well over the plane its worlds go round in, so that their ways round are open.
    const q = g.systems[k].planets[0], up = [q.py * q.qz - q.pz * q.qy, q.pz * q.qx - q.px * q.qz, q.px * q.qy - q.py * q.qx], l = Math.hypot(...up) * (up[1] < 0 ? -1 : 1);
    const [n, a] = [up.map((c) => c / l), Number(process.env.OPEN ?? 0.95)], side = Math.hypot(q.px, q.py, q.pz);
    const look = [q.px, q.py, q.pz].map((c, i) => -(n[i] * Math.cos(a) + (c / side) * Math.sin(a)));
    const s = g.systems[k];
    stand(p, k, Number(process.env.ZOOM ?? 0.8), { x: s.x + look[0], y: s.y + look[1], z: s.z + look[2] });
    p.said = `${s.planets.length} worlds; the biggest ${(Math.max(...s.planets.map((w) => w.radius)) * 12.5).toFixed(1)} Earths`;
    return p;
  } },
  arrive: { bends: ['world', 'thin', 'cloud', 'hole'], minute: 24, go: (p) => {
    into(p);
    const all = worlds(p).filter((o) => o.q.moons.length > 0 && /temperate|ocean/.test(o.kind));
    const it = all.sort((a, b) => b.q.moons.length - a.q.moons.length || b.q.radius - a.q.radius)[Number(process.env.NTH ?? 0)] ?? worlds(p)[0];
    p.said = `a ${it.kind} world, ${(it.q.radius * 12.5).toFixed(1)} Earths across, ${it.q.moons.length} moons`;
    p.P.goTo(p.sky, it.k, p.gv(), it.n);
    p.skip(760);
    return p;
  } },
  orbit: { bends: ['deck'], minute: 24, go: (p) => {
    into(p);
    const it = worlds(p).filter((o) => o.kind === (process.env.WORLD ?? 'temperate'))[Number(process.env.NTH ?? 4)];
    const t = down(p, it.k, it.n);
    const sun = p.L.of('starfieldplus/step-ground.ts').sunOver(p.sky, t);
    // Over the day side, a third of the way round from under the sun, looking along the ground.
    const side = Math.abs(sun[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const q = cross(sun, side), l = Math.hypot(...q), a = Number(process.env.ROUND ?? -0.82);
    const at = sun.map((c, i) => c * Math.cos(a) + (q[i] / l) * Math.sin(a));
    pose(p, at, cross(q, at), Number(process.env.HIGH ?? 0.0157), Number(process.env.TILT ?? 0));
    p.said = `a ${it.kind} world, ${(it.q.radius * 12.5 * 6371 * Number(process.env.HIGH ?? 0.0157)).toFixed(0)} km up`;
    p.skip(90);
    return p;
  } },
  ground: { bends: ['tall', 'lit'], minute: 24, go: (p) => {
    into(p);
    const it = worlds(p).filter((o) => o.kind === (process.env.WORLD ?? 'temperate'))[Number(process.env.NTH ?? 4)];
    const t = down(p, it.k, it.n);
    const sun = p.L.of('starfieldplus/step-ground.ts').sunOver(p.sky, t);
    const { sample, fibonacci } = p.L.of('starfieldplus/terrain/index.ts');
    // The highest ground with the sun between a quarter and a half up; seen from lower ground a little way off, the sun to the side.
    let [top, most] = [null, -Infinity];
    for (let i = 0; i < 14000; i += 1) {
      const z = 1 - (2 * i + 1) / 14000, r = Math.sqrt(1 - z * z), th = i * 2.399963;
      const q = [r * Math.cos(th), r * Math.sin(th), z];
      const up = q[0] * sun[0] + q[1] * sun[1] + q[2] * sun[2];
      if (up < 0.35 || up > 0.7) continue;
      const v = sample(it.w, q[0], q[1], q[2], 0.004, false);
      if (v > most) [top, most] = [q, v];
    }
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const east = cross(top, sun), le = Math.hypot(...east);
    const off = Number(process.env.OFF ?? 0.07) * Number(process.env.SIDE ?? 1);
    const at = top.map((c, i) => c * Math.cos(off) + (east[i] / le) * Math.sin(off));
    pose(p, at, top.map((c, i) => c - at[i]), Number(process.env.HIGH ?? 0.006), Number(process.env.TILT ?? 0));
    p.said = `a ${it.kind} world, ${(it.q.radius * 12.5).toFixed(2)} Earths; the peak ${(most * 7.6).toFixed(1)} km high of an Earth's; ${(6371 * it.q.radius * 12.5 * Number(process.env.HIGH ?? 0.006)).toFixed(0)} km up`;
    p.skip(90);
    return p;
  } },
};

/** The picture as the page shows it: an empty cell is the page. */
function picture(p, frames = 24) {
  p.st.passage = undefined;
  // (In a galaxy: until its suns' book is written, its clouds dealt and their pictures made.)
  if (p.sky && !p.sky.visit?.terrain) for (let k = 0; k < 70; k += 1) { p.skip(2); p.draw(); }
  for (let k = 0; k < frames; k += 1) { p.skip(1); globalThis.__TS?.fresh?.(); p.draw(); }
  return p.px;
}
/** One place, one way, one page: where everything is, and its cells. */
function take(copy, place, way, page) {
  const it = PLACES[place];
  const R = require('./readable.cjs');
  // (Set before the code is read: some of its sizes are worked out as it loads. Then held to the engine's own numbers.)
  const WORLD = 12.5 / 109.2;
  globalThis.__TS = flags(way, { world: WORLD }, it.bends);
  if (way !== 'today') R.ways[place]?.(globalThis.__TS, way);
  const s = start(copy, { way, page });
  if (Math.abs(s.S.world - WORLD) > 1e-9) throw new Error(`a world against its sun is ${s.S.world} now, not ${WORLD}`);
  const p = it.go(s.open(it.minute));
  picture(p);
  R.after[place]?.(p, way);
  return { p, px: Uint32Array.from(p.px, (c) => ((c & 0xffffff) === 0 ? p.ground : c)) };
}
async function png(px, file, big = 6) {
  const b = Buffer.from(px.buffer.slice(0));
  for (let n = 3; n < b.length; n += 4) b[n] = 255;
  await sharp(b, { raw: { width: W, height: H, channels: 4 } }).resize(W * big, H * big, { kernel: 'nearest' }).png({ palette: true }).toFile(file);
}
module.exports = { take, start, into, stand, best, worlds, down, pose, picture, png, PLACES, W, H, sizes, flags, HUB };
if (require.main === module) (async () => {
  const [copy, out, place, way, page = 'brown'] = process.argv.slice(2);
  fs.mkdirSync(out, { recursive: true });
  const { p, px } = take(copy, place, way, page);
  const name = path.join(out, `${place}-${way}-${page}${process.env.TAG ?? ''}`);
  fs.writeFileSync(`${name}.cells`, Buffer.from(px.buffer));
  await png(px, `${name}.png`);
  let empty = 0;
  for (const c of p.px) if ((c & 0xffffff) === 0) empty += 1;
  console.log(`${place} ${way} ${page}: ${p.said ?? ''} empty ${((100 * empty) / px.length).toFixed(1)}%`);
  process.exit(0);
})();
