/*
 * TRUE SIZES, the bench: OMEGA's own code as it stands in a tree, in plain node, brought to a place and drawn; old (`on` empty) and new (its switches on) from the same spot at the same
 * moment. (Grown out of Temp/TO-SCALE/bench.cjs on `claude/to-scale`.) TS_W, TS_H: the picture in cells (480 x 270).
 */
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const sharp = require('sharp');
const { loader } = require('../NEBULAE/loader.cjs');
const ROOT = path.join(__dirname, '..', '..');
const [W, H] = [Number(process.env.TS_W ?? 480), Number(process.env.TS_H ?? 270)];
/** This lane's three switches, each where it lives. */
const SWITCHES = { trails: ['starfieldplus/trails.ts', 'TRAILS'], bodies: ['starfieldplus/true-bodies.ts', 'TRUE_BODIES'], deck: ['starfieldplus/terrain/deck.ts', 'TRUE_DECK'] };

function start(copy, { on = [], page = 'black' } = {}) {
  const L = loader(copy);
  for (const [name, [file, key]] of Object.entries(SWITCHES)) if (fs.existsSync(path.join(copy, 'app/lib/backdrops', file)) && L.of(file)[key] !== undefined) L.of(file)[key].on = on.includes(name);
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
  const C = L.of('cyclical/cycle.ts'), Z = L.of('cyclical/sim.ts'), O = L.of('cyclical/dive.ts'), P = L.of('starfieldplus/sim.ts');
  Z.AUTO.on = false;
  // (The page as the site darkens it: `theme.ts` themeGround. Brown: what a visitor has who chose nothing.)
  const ground = page === 'black' ? dye('signalGround') : E.mix(E.pixel(0, 0, 0), dye('crust'), 0.35);
  /** OMEGA open at minute `minute` of an hour (60: the cycle's own length). */
  const open = (minute) => {
    const v = L.of('knobs.ts').parseValues(L.of('cyclical/def.ts').CYCLICAL_DEF, { detail: 'high', minutes: 10 });
    const hour = v.minutes;
    Z.CYCLICAL_CLOCK.now = () => C.CYCLE_EPOCH + 24 * 3_600_000 + Math.round((minute / 60) * hour * 60_000);
    const env = { w: W, h: H, pointer: null, solids: [], random: Math.random, ground };
    const st = O.omegaEngine.init(env, v);
    const px = new Uint32Array(W * H);
    const p = { minute, L, P, Z, O, E, st, v, env, px, W, H, palette, dye, ground,
      skip: (n) => { for (let k = 0; k < n; k += 1) { L.tick(16); O.omegaEngine.step(st, v, env); while (queue.length > 0) queue.shift()(); } },
      act: (a) => O.omegaEngine.action(st, a, v, env), gv: () => O.galaxyValues(st, v), draw: () => { O.omegaEngine.render(st, v, px, palette, env); while (queue.length > 0) queue.shift()(); } };
    p.skip(1);
    p.draw();
    return p;
  };
  return { open, L };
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

/** The picture as the page shows it: an empty cell is the page. */
const shown = (p) => Uint32Array.from(p.px, (c) => ((c & 0xffffff) === 0 ? p.ground : c));
/** Until a galaxy's suns' book is written, its clouds dealt and their pictures made; then a few pictures, as an eye would have had. */
function settle(p, most = 70, last = 12) {
  p.st.passage = undefined;
  for (let k = 0; k < most; k += 1) { p.skip(2); p.draw(); }
  for (let k = 0; k < last; k += 1) { p.skip(1); p.draw(); }
  return p;
}
/** Cells as raw RGB, each `cell` pixels wide. */
function rgb(px, cell, w = W, h = H) {
  const out = Buffer.alloc(w * h * cell * cell * 3), row = w * cell * 3;
  for (let y = 0; y < h; y += 1) {
    const at = y * cell * row;
    for (let x = 0; x < w; x += 1) { const c = px[y * w + x]; for (let k = 0; k < cell; k += 1) { const i = at + (x * cell + k) * 3; out[i] = c & 255; out[i + 1] = (c >>> 8) & 255; out[i + 2] = (c >>> 16) & 255; } }
    for (let k = 1; k < cell; k += 1) out.copy(out, at + k * row, at, at + row);
  }
  return out;
}
const png = (px, file, cell = 4) => sharp(rgb(px, cell), { raw: { width: W * cell, height: H * cell, channels: 3 } }).png().toFile(file);
/** BEFORE beside NEW, each at full size (`cell` pixels a cell), with large words over them. */
async function beside(pairs, file, cell = 4) {
  const [w, h, bar] = [W * cell, H * cell, 84], n = pairs.length;
  const words = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${n * w + (n - 1) * 12}" height="${bar}"><rect width="100%" height="100%" fill="#101010"/>${pairs.map(([t], i) => `<text x="${i * (w + 12) + 20}" y="60" font-family="DejaVu Sans" font-weight="bold" font-size="48" fill="#ffffff">${t}</text>`).join('')}</svg>`);
  await sharp({ create: { width: n * w + (n - 1) * 12, height: h + bar, channels: 3, background: '#ffffff' } })
    .composite([{ input: words, left: 0, top: 0 }, ...pairs.map(([, px], i) => ({ input: rgb(px, cell), raw: { width: w, height: h, channels: 3 }, left: i * (w + 12), top: bar }))]).png({ compressionLevel: 9, palette: true, colours: 256, dither: 0 }).toFile(file);
}
module.exports = { start, into, stand, best, shines, worlds, down, pose, shown, settle, png, rgb, beside, W, H, HUB, ROOT, SWITCHES };
