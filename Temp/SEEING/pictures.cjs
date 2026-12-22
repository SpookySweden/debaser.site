/*
 * FOUR WAYS OF SEEING, its pictures, from the real code: one place in one or more layers, at Luke's own size: 600 x 322 cells of 4
 * (2400 x 1290 at 0.8), CYCLICAL OMEGA, CYCLE 10, DETAIL HIGH, the site's own dyes.
 *   node Temp/SEEING/pictures.cjs <out folder> <web|galaxy|nebula|star|system|orbit|ground|eye|eyeground|giant|dwarf|young|old|heart> [layer,layer...]    each picture kept as cells and as a PNG
 * (The way into a galaxy and the PNG writer are NIGHT SKY's, `Temp/NIGHT-SKY/pictures.cjs`.)
 */
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const ts = require('typescript');
const { loader, SIM } = require('../SPLIT-OMEGA/same-sky.cjs');
const ROOT = path.join(__dirname, '..', '..');
// (`SEEING_CELL`: another DOT SIZE, the same screen.)
const CELL = Number(process.env.SEEING_CELL ?? 4);
const [W, H] = [Math.floor(2400 / CELL), Math.floor(1290 / CELL)];
const L = loader(ROOT);
const E = L.of('engine.ts');
const mod = { exports: {} };
new Function('module', 'exports', 'require', ts.transpileModule(fs.readFileSync(path.join(ROOT, 'app/lib/ui/themes.ts'), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText)(mod, mod.exports, () => ({}));
const hex = (name) => mod.exports.DYES[name.replace(/-(\w)/g, (_, c) => c.toUpperCase())] ?? (() => { throw new Error('no dye ' + name); })();
const rgb = (h) => E.pixel(parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16));
const palette = Object.fromEntries(E.DYES.map((name) => [name, rgb(hex(name))]));
// (His own theme's, SIGNAL: near black.)
const GROUND = rgb(mod.exports.DYES[process.env.GROUND_DYE ?? 'signalGround']);
const SEEING = L.of('seeing/layers.ts').SEEING;

function open(hour) {
  const C = L.of('cyclical/cycle.ts'), S = L.of('cyclical/sim.ts'), O = L.of('cyclical/dive.ts');
  S.AUTO.on = false;
  const v = L.of('knobs.ts').parseValues(L.of('cyclical/def.ts').CYCLICAL_DEF, { minutes: 10, detail: 'high', cell: CELL });
  S.CYCLICAL_CLOCK.now = () => C.CYCLE_EPOCH + 24 * 3_600_000 + Math.round((hour / 60) * 600_000);
  const env = { w: W, h: H, pointer: null, solids: [], random: Math.random, ground: GROUND };
  const st = O.omegaEngine.init(env, v);
  const p = { st, v, env, skip: (n) => { for (let k = 0; k < n; k += 1) { L.tick(16); O.omegaEngine.step(st, v, env); } }, act: (a) => O.omegaEngine.action(st, a, v, env), gv: () => O.galaxyValues(st, v), px: new Uint32Array(W * H), draw: () => O.omegaEngine.render(st, v, p.px, palette, env) };
  p.skip(1);
  return p;
}
/** In a galaxy: HOME, or the nth of a kind, at an hour of the cycle (0 to 60). */
function into({ hour = 24, kind = 'home', nth = 0 } = {}) {
  const S = L.of('cyclical/sim.ts'), G = L.of('cyclical/galaxies.ts');
  const p = open(hour);
  const { st } = p;
  const m = st.cosmos.cycle.matter;
  let left = nth, dot = -1;
  for (let i = 0; i < m.n && dot < 0; i += 1) {
    if (st.cosmos.rails.matterIn[i] === 1) continue;
    const seed = G.galaxySeed(st.cosmos.u, st.cosmos.n, m, i);
    const spec = G.specOfDot(st.cosmos.cycle, m, i, seed);
    if (kind === 'home' ? seed === G.HOME_SEED : seed !== G.HOME_SEED && spec.kind === kind) if (left-- === 0) dot = i;
  }
  if (dot < 0) throw new Error('no ' + kind);
  S.centreOnDot(st.cosmos, dot, S.ZOOM.most);
  p.act('wheel-in');
  for (let k = 0; k < 400 && st.rung !== 'galaxy'; k += 1) p.skip(1);
  if (st.rung !== 'galaxy') throw new Error('never reached the galaxy');
  p.sky = st.galaxy;
  return p;
}
const way = (dx, dy, dz) => [Math.atan2(dx, dz), Math.atan2(dy, Math.hypot(dx, dz))];
/** Stand at system k, `zoom` of its arrival, looking toward (x, y, z). */
function stand(p, k, zoom, at, turn = 0, rise = 0) {
  const g = p.sky;
  SIM(L).goTo(g, k, p.gv(), -1);
  p.skip(700);
  const s = g.systems[k];
  const [yaw, pitch] = way(at.x - s.x, at.y - s.y, at.z - s.z);
  Object.assign(g.visit, { yaw: yaw + turn, pitch: Math.max(-1.4, Math.min(1.4, pitch + rise)) });
  delete g.visit.aside;
  g.visit.zoom = g.visit.shown = zoom;
  p.skip(3);
  return p;
}
const best = (g, want) => { let [k, top] = [-1, -Infinity]; g.systems.forEach((s, n) => { if (g.sb.how[n] !== 0) return; const v = want(s, n); if (v > top) [k, top] = [n, v]; }); if (k < 0) throw new Error('no such system'); return k; };
const HUB = { x: 0, y: 0, z: 0 };

const SCENES = {
  web: () => {
    const p = open(Number(process.env.HOUR ?? 20));
    const S = L.of('cyclical/sim.ts'), R = L.of('cyclical/rails.ts');
    const c = p.st.cosmos;
    // Where the web is thickest: the galaxy with the most others near it.
    const { matterX: X, matterY: Y, matterIn: gone } = c.rails;
    let [dot, most] = [0, -1];
    for (let i = 0; i < c.cycle.matter.n; i += 7) {
      if (gone[i] === 1 || Math.abs(Y[i] - R.H / 2) > R.H * 0.3) continue;
      let near = 0;
      for (let j = 0; j < c.cycle.matter.n; j += 3) if (gone[j] !== 1 && Math.abs(X[i] - X[j]) < R.W * 0.09 && Math.abs(Y[i] - Y[j]) < R.H * 0.1) near += 1;
      if (near > most) [dot, most] = [i, near];
    }
    S.centreOnDot(c, dot, Number(process.env.ZOOM ?? 1.7));
    p.skip(30);
    return p;
  },
  galaxy: () => {
    const p = into({ kind: 'spiral', nth: Number(process.env.NTH ?? 0), hour: Number(process.env.HOUR ?? 19) });
    const g = p.sky;
    const k = best(g, (s) => -Math.hypot(s.x, s.z) / 400 - Math.abs(s.y) / 200);
    stand(p, k, 1, HUB);
    const S = SIM(L);
    const most = S.zoomMost(g, g.visit, p.gv());
    g.visit.pitch = Number(process.env.PITCH ?? -1.1);
    g.visit.zoom = g.visit.shown = most * Number(process.env.OUT ?? 0.08);
    p.skip(4);
    return p;
  },
  nebula: () => {
    const p = into({ kind: process.env.KIND ?? 'home', nth: Number(process.env.NTH ?? 0) });
    const g = p.sky;
    // The strongest lit cloud with a hot sun in it, seen from a system about one and a half of its sizes away.
    const clouds = g.portrait.clouds.filter((c) => c.kind === 'lit').map((c) => ({ c, hot: Math.max(0, ...g.systems.filter((s) => Math.hypot(s.x - c.x, s.y - c.y, s.z - c.z) < c.r * 0.9).map((s) => s.heat)) })).sort((a, b) => b.hot + (b.c.strength ?? 1) - a.hot - (a.c.strength ?? 1));
    const { c, hot } = clouds.filter((q) => Math.hypot(q.c.x, q.c.z) > g.portrait.radius * 0.45)[Number(process.env.CLOUD ?? 0)];
    // (Seen from the heart's side, so the heart itself is behind you.)
    const l = Math.hypot(c.x, c.z);
    const want = Number(process.env.OFF ?? 1.5);
    const k = best(g, (s) => -Math.abs(Math.hypot(s.x - c.x, s.y - c.y, s.z - c.z) / c.r - want) - 0.7 * (1 - ((c.x - s.x) * c.x + (c.z - s.z) * c.z) / l / Math.max(1, Math.hypot(s.x - c.x, s.y - c.y, s.z - c.z))));
    console.log('cloud of', clouds.length, 'size', c.r.toFixed(0), 'hottest sun in it', hot.toFixed(2), 'seen from', (Math.hypot(g.systems[k].x - c.x, g.systems[k].y - c.y, g.systems[k].z - c.z) / c.r).toFixed(2), 'sizes');
    return stand(p, k, 1.25 ** Number(process.env.ROLLS ?? 12), c);
  },
  star: () => {
    const p = into();
    const g = p.sky;
    const k = best(g, (s) => (s.planets.length < 3 ? -Infinity : -Math.abs(Math.hypot(s.x, s.z) / g.portrait.radius - Number(process.env.OUTER ?? 0.6)) - Math.abs(s.y) / 2000 - Math.abs(s.heat - Number(process.env.HEAT ?? 0.2)) * 0.5));
    return stand(p, k, Number(process.env.NEAR ?? 0.004), HUB, Math.PI + 0.35, 0.1);
  },
};

/** An EYE world (`starfieldplus/terrain/eye.ts`: one face always to its sun): from orbit, from the side its sun is on, or (`down`) on its ground. */
const eyeWorld = (radii, down = false) => () => {
  const p = into({ kind: 'spiral', nth: Number(process.env.NTH ?? 0) });
  const g = p.sky;
  const T = L.of('starfieldplus/terrain/index.ts'), TU = L.of('starfieldplus/turns.ts'), f = L.of('starfieldplus/framing.ts');
  const eyed = (s, k) => s.planets.findIndex((_, n) => T.isEyeBody(TU.turnBody(g.systems, k, n)));
  const k = best(g, (s, n) => (eyed(s, n) < 0 ? -Infinity : s.planets[eyed(s, n)].radius));
  SIM(L).goTo(g, k, p.gv(), eyed(g.systems[k], k));
  p.skip(700);
  g.visit.zoom = g.visit.shown = f.skylineZoom(g, g.visit, p.gv()) * (radii / f.SKYLINE);
  g.visit.yaw += Number(process.env.TURN ?? 0);
  p.skip(3);
  if (down) { for (let n = 0; n < 60 && !(SIM(L).terrainAway(g) !== null && SIM(L).terrainAway(g) < 1.045); n += 1) { p.act('zoom-in'); p.skip(6); } p.skip(40); }
  return p;
};

/** A place by what a system is like, `zoom` of its arrival (or `radii` from its world), looking off to the side of the heart. */
const near = (kind, share, zoom, world, hour) => () => {
  const p = into({ kind, hour });
  const g = p.sky;
  const rocky = (s) => s.planets.findIndex((q) => q.radius <= 0.36);
  const k = best(g, (s) => (rocky(s) < 0 ? -Infinity : -Math.abs(Math.hypot(s.x, s.z) / g.portrait.radius - share) - Math.abs(s.y) / 2000));
  if (world === undefined) return stand(p, k, zoom, HUB, 0.5, 0.1);
  SIM(L).goTo(g, k, p.gv(), rocky(g.systems[k]));
  p.skip(700);
  const f = L.of('starfieldplus/framing.ts');
  g.visit.zoom = g.visit.shown = f.skylineZoom(g, g.visit, p.gv()) * (world / f.SKYLINE);
  p.skip(3);
  if (world < 4) { for (let n = 0; n < 60 && !(SIM(L).terrainAway(g) !== null && SIM(L).terrainAway(g) < 1.045); n += 1) { p.act('zoom-in'); p.skip(6); } p.skip(40); }
  return p;
};
Object.assign(SCENES, {
  system: near('home', 0.45, 1),
  orbit: near('home', 0.45, 1, 6),
  ground: near('home', 0.45, 1, 3),
  eye: eyeWorld(4),
  eyeground: eyeWorld(3, true),
  giant: near('giant', 0.4, 0.05),
  dwarf: near('dwarf', 0.6, 0.05),
  young: near('spiral', 0.45, 0.05, undefined, 16),
  old: near('spiral', 0.45, 0.05, undefined, 34),
  heart: () => { const p = into(); p.act(L.of('cyclical/dive.ts').TO_HEART ?? 'toheart'); if (!p.sky.visit?.heart) SIM(L).goToHeart(p.sky, 0, p.gv()); p.skip(500); return p; },
});

const crcOf = new Uint32Array(256).map((_, n) => { let c = n; for (let i = 0; i < 8; i += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcOf[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function png(file, pictures, cols, big = 2, gap = 8) {
  const rows = Math.ceil(pictures.length / cols);
  const [pw, ph] = [cols * W * big + (cols - 1) * gap, rows * H * big + (rows - 1) * gap];
  const raw = Buffer.alloc((pw * 3 + 1) * ph, 90);
  for (let y = 0; y < ph; y += 1) raw[y * (pw * 3 + 1)] = 0;
  pictures.forEach((px, n) => { const [ox, oy] = [(n % cols) * (W * big + gap), Math.floor(n / cols) * (H * big + gap)]; for (let y = 0; y < H * big; y += 1) for (let x = 0; x < W * big; x += 1) { const c = px[Math.floor(y / big) * W + Math.floor(x / big)]; const o = (oy + y) * (pw * 3 + 1) + 1 + (ox + x) * 3; raw[o] = c & 255; raw[o + 1] = (c >>> 8) & 255; raw[o + 2] = (c >>> 16) & 255; } });
  const chunk = (type, body) => { const len = Buffer.alloc(4); len.writeUInt32BE(body.length); const c = Buffer.alloc(4); c.writeUInt32BE(crc(Buffer.concat([Buffer.from(type), body]))); return Buffer.concat([len, Buffer.from(type), body, c]); };
  const head = Buffer.alloc(13); head.writeUInt32BE(pw, 0); head.writeUInt32BE(ph, 4); head[8] = 8; head[9] = 2;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}
/** The picture as the page shows it (an empty cell: the ground), after a few frames in a layer. */
function shot(p, layer, frames = 16) {
  // (The layer by name goes through the settings, as on the site; `off`: the free colours OMEGA came in before.)
  if (layer === 'off') Object.assign(p.v, { colours: 'mix', layer: 'none' });
  else Object.assign(p.v, { colours: 'true', layer });
  // (Changed in place: what was laid from it before is let go, as a new setting on the site lets it go.)
  if (p.st.phase) p.st.phase.own = null;
  // (The clock of the universe stands here: no layer is half way into the next.)
  p.st.passage = undefined;
  for (let k = 0; k < frames; k += 1) { p.skip(1); p.draw(); }
  const t = process.hrtime.bigint();
  for (let k = 0; k < 5; k += 1) p.draw();
  p.ms = Number(process.hrtime.bigint() - t) / 5e6;
  return Uint32Array.from(p.px, (c) => ((c & 0xffffff) === 0 ? GROUND : c));
}
module.exports = { SCENES, shot, png, open, into, stand, best, L, W, H, palette, GROUND, SEEING };
if (require.main === module) {
  const [out, name, which] = process.argv.slice(2);
  fs.mkdirSync(out, { recursive: true });
  const LAYERS = ['natural', 'gases', 'heat', 'weight'];
  const cells = (scene, layer) => path.join(out, `${scene}-${layer}.cells`);
  const from = Date.now();
  const p = SCENES[name]();
  console.log(`${name}: there in ${Date.now() - from} ms`);
  const shots = [];
  for (const layer of (which ?? 'natural,gases,heat,weight').split(',')) {
    const px = shot(p, layer);
    shots.push(px);
    fs.writeFileSync(cells(name, layer), Buffer.from(px.buffer));
    console.log(`${name} ${layer}: ${p.ms.toFixed(1)} ms a frame`);
  }
  png(path.join(out, `${name}.png`), shots, shots.length > 1 ? 2 : 1, 2);
}
