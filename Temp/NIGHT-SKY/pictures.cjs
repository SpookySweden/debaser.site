/*
 * NIGHT SKY's pictures, from the real code: one place, before and after (the law off and on), at Luke's own size: 600 x 322 cells of 4
 * (2400 x 1290 at 0.8), CYCLICAL OMEGA, CYCLE 10, DETAIL HIGH, the site's own dyes.
 *   node Temp/NIGHT-SKY/pictures.cjs <out folder> <scene>            one picture, before on the left
 *   node Temp/NIGHT-SKY/pictures.cjs <out folder> --list             what the scenes are
 */
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const { loader, SIM, pick, rocky } = require('../SPLIT-OMEGA/same-sky.cjs');
const ROOT = path.join(__dirname, '..', '..');
const ts = require('typescript');
const [W, H] = [600, 322];
// (`NIGHT_SKY_TREE`: another tree's app/lib, for the times.)
const L = loader(process.env.NIGHT_SKY_TREE ?? ROOT);
const E = L.of('engine.ts');
const mod = { exports: {} };
new Function('module', 'exports', 'require', ts.transpileModule(fs.readFileSync(path.join(ROOT, 'app/lib/ui/themes.ts'), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText)(mod, mod.exports, () => ({}));
const hex = (name) => mod.exports.DYES[name.replace(/-(\w)/g, (_, c) => c.toUpperCase())] ?? (() => { throw new Error('no dye ' + name); })();
const rgb = (h) => E.pixel(parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16));
const palette = Object.fromEntries(E.DYES.map((name) => [name, rgb(hex(name))]));
// (His own theme's, SIGNAL: near black. `GROUND_DYE=nigrosine`: the dark theme's violet.)
const GROUND = rgb(mod.exports.DYES[process.env.GROUND_DYE ?? 'signalGround']);
const LAW = fs.existsSync(path.join(process.env.NIGHT_SKY_TREE ?? ROOT, 'app/lib/backdrops/starfieldplus/faraway.ts')) ? L.of('starfieldplus/faraway.ts').AWAY : { on: false };

/** OMEGA in a galaxy: HOME, or the first of a kind, at an hour of the cycle (0 to 60). */
function into({ hour = 24, kind = 'spiral', nth = 0, lives } = {}) {
  const C = L.of('cyclical/cycle.ts'), S = L.of('cyclical/sim.ts'), O = L.of('cyclical/dive.ts'), G = L.of('cyclical/galaxies.ts'), F = L.of('cyclical/fate.ts');
  const { CYCLICAL_DEF } = L.of('cyclical/def.ts');
  S.AUTO.on = false;
  const v = L.of('knobs.ts').parseValues(CYCLICAL_DEF, { minutes: 10, detail: 'high', cell: 4 });
  S.CYCLICAL_CLOCK.now = () => C.CYCLE_EPOCH + 24 * 3_600_000 + Math.round((hour / 60) * 600_000);
  const env = { w: W, h: H, pointer: null, solids: [], random: Math.random, ground: GROUND };
  const st = O.omegaEngine.init(env, v);
  const p = { st, v, env, skip: (n) => { for (let k = 0; k < n; k += 1) { L.tick(16); O.omegaEngine.step(st, v, env); } }, act: (a) => O.omegaEngine.action(st, a, v, env), gv: () => O.galaxyValues(st, v), px: new Uint32Array(W * H), draw: () => O.omegaEngine.render(st, v, p.px, palette, env) };
  p.skip(1);
  const m = st.cosmos.cycle.matter;
  let left = nth, dot = -1;
  for (let i = 0; i < m.n && dot < 0; i += 1) {
    if (st.cosmos.rails.matterIn[i] === 1 && lives === undefined) continue;
    const seed = G.galaxySeed(st.cosmos.u, st.cosmos.n, m, i);
    const spec = G.specOfDot(st.cosmos.cycle, m, i, seed);
    if (kind === 'home' ? seed === G.HOME_SEED : seed !== G.HOME_SEED && spec.kind === kind) { if (lives !== undefined && !lives.every(([h, stage]) => F.stageOf(F.fateOf(F.fateAt(st.cosmos.cycle, i, F.newFate())), h / 60).stage === stage)) continue; if (left-- === 0) dot = i; }
  }
  if (dot < 0) throw new Error('no ' + kind);
  S.centreOnDot(st.cosmos, dot, S.ZOOM.most);
  p.act('wheel-in');
  for (let k = 0; k < 400 && st.rung !== 'galaxy'; k += 1) p.skip(1);
  if (st.rung !== 'galaxy') throw new Error('never reached the galaxy');
  p.sky = st.galaxy;
  return p;
}
const heartOf = (g) => g.holes.find((q) => q.giant) ?? { x: 0, y: 0, z: 0 };
/** Which way (dx, dy, dz) lies, as a visit's own yaw and pitch. */
const way = (dx, dy, dz) => [Math.atan2(dx, dz), Math.atan2(dy, Math.hypot(dx, dz))];
/** Stand at system k (or its world p), `zoom` of the arrival, looking so far round (`turn`) from the galaxy's heart. */
function stand(p, k, { planet = -1, zoom = 1, turn = 0.35, rise = 0.12, radii } = {}) {
  const g = p.sky;
  SIM(L).goTo(g, k, p.gv(), planet);
  p.skip(700);
  const s = g.systems[k], hh = heartOf(g);
  const [yaw, pitch] = way(hh.x - s.x, hh.y - s.y, hh.z - s.z);
  Object.assign(g.visit, { yaw: yaw + turn, pitch: Math.max(-1, Math.min(1, pitch + rise)) });
  delete g.visit.aside;
  if (radii !== undefined) { const f = L.of('starfieldplus/framing.ts'); zoom = f.skylineZoom(g, g.visit, p.gv()) * (radii / f.SKYLINE); }
  g.visit.zoom = g.visit.shown = zoom;
  p.skip(3);
  return p;
}
/** By where they lie in the galaxy: the system `want` scores highest. */
const best = (g, want) => { let [k, top] = [-1, -Infinity]; g.systems.forEach((s, n) => { if (g.sb.how[n] !== 0) return; const v = want(s, n); if (v > top) [k, top] = [n, v]; }); if (k < 0) throw new Error('no such system'); return k; };
const flat = (s) => Math.hypot(s.x, s.z);
const worldOf = (s) => s.planets.findIndex((q) => q.radius <= 0.36);
const near = (g, share) => best(g, (s) => (worldOf(s) < 0 ? -Infinity : -Math.abs(flat(s) / g.portrait.radius - share) - Math.abs(s.y) / 2000));


/** How near a pole it comes down: so near that the galaxy's river lies low over the horizon ahead. */
const LOW = Number(process.env.LOW ?? 1.32);
/** Down on world p of system k, on its night side, turned `turn` round. */
function ground(p, k, turn = 0, planet = worldOf(p.sky.systems[k]), day = false) {
  const g = p.sky, U = L.of('starfieldplus/universe.ts'), S = L.of('starfieldplus/state.ts');
  stand(p, k, { planet, radii: 3 });
  const o = { x: 0, y: 0, z: 0 };
  U.placeOnOrbit(g.systems[k].planets[planet], S.simTime(g), o);
  // Over one of its poles, so the way ahead on the ground lies along the galaxy's disc, to its heart; the darker pole of the two.
  const s = g.systems[k], hh = heartOf(g), [toHeart] = way(hh.x - s.x, 0, hh.z - s.z), l = Math.hypot(o.x, o.y, o.z);
  const dark = (y, q) => (-o.x * Math.sin(y) * Math.cos(q) - o.y * Math.sin(q) - o.z * Math.cos(y) * Math.cos(q)) / l;
  const ways = [[toHeart + turn, -LOW], [toHeart + Math.PI + turn, LOW]].sort((m, n) => (dark(...n) - dark(...m)) * (day ? -1 : 1));
  Object.assign(g.visit, { yaw: ways[0][0], pitch: ways[0][1] });
  // (By day: straight under its sun.)
  if (day) { const [y, q] = way(o.x, o.y, o.z); Object.assign(g.visit, { yaw: y + 0.4, pitch: q }); ways[0] = [y + 0.4, q]; }
  p.dark = dark(...ways[0]);
  for (let n = 0; n < 60 && !(SIM(L).terrainAway(g) !== null && SIM(L).terrainAway(g) < 1.045); n += 1) { p.act('zoom-in'); p.skip(6); }
  p.skip(40);
  { const [x, y, z] = [hh.x - s.x, hh.y - s.y, hh.z - s.z]; p.ahead = (x * g.camera.fx + y * g.camera.fy + z * g.camera.fz) / Math.hypot(x, y, z); }
  p.away = SIM(L).terrainAway(g);
  return p;
}
/** A world with air and land, by a star far enough from the hole, thickest air first. */
function airy(g) {
  const C = L.of('starfieldplus/climate.ts');
  let found = null;
  g.systems.forEach((s, k) => s.planets.forEach((q, n) => { if (q.radius > 0.36 || g.sb.how[k] !== 0 || flat(s) < g.portrait.radius * 0.35) return; const c = C.conditionsOf(g.systems, k, n); if (c !== null && !c.gas && (found === null || c.thick > found.thick)) found = { k, n, thick: c.thick }; }));
  if (found === null) throw new Error('no world with air');
  return found;
}
const SCENES = {
  'air-night': () => { const p = into(); const a = airy(p.sky); console.log('air', a.thick.toFixed(2)); return ground(p, a.k, 0, a.n); },
  'air-day': () => { const p = into(); const a = airy(p.sky); return ground(p, a.k, 0, a.n, true); },
  ground: () => { const p = into(); return ground(p, near(p.sky, 0.45), Number(process.env.TURN ?? 0.5)); },
  star: () => { const p = into(); return stand(p, near(p.sky, 0.45), { zoom: 0.02 }); },
  system: () => { const p = into(); return stand(p, near(p.sky, 0.45), { zoom: 1 }); },
  court: () => { const p = into(); return stand(p, best(p.sky, (s) => (worldOf(s) < 0 ? -Infinity : -Math.hypot(s.x, s.y, s.z))), { zoom: 0.02 }); },
  orbit: () => { const p = into(); const k = near(p.sky, 0.45); return stand(p, k, { planet: worldOf(p.sky.systems[k]), radii: 6 }); },
  rim: () => { const p = into(); return stand(p, best(p.sky, (s) => (worldOf(s) < 0 ? -Infinity : flat(s))), { zoom: 0.05 }); },
  high: () => { const p = into(); return stand(p, best(p.sky, (s) => (worldOf(s) < 0 ? -Infinity : Math.abs(s.y))), { zoom: 0.05 }); },
  giant: () => { const p = into({ kind: 'giant' }); return stand(p, near(p.sky, 0.4), { zoom: 0.05 }); },
  dwarf: () => { const p = into({ kind: 'dwarf' }); return stand(p, near(p.sky, 0.6), { zoom: 0.05 }); },
};

/* ---- the picture */
const crcOf = new Uint32Array(256).map((_, n) => { let c = n; for (let i = 0; i < 8; i += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcOf[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
/** Pictures of cells side by side (`cols` to a row), each cell `big` dots. */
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
/** The picture as the page shows it (an empty cell: the ground), after a few frames with the law off or on. */
function shot(p, on, frames = 24) {
  LAW.on = on;
  for (let k = 0; k < frames; k += 1) { p.skip(1); p.draw(); }
  const t = process.hrtime.bigint();
  for (let k = 0; k < 5; k += 1) p.draw();
  p.ms = Number(process.hrtime.bigint() - t) / 5e6;
  return Uint32Array.from(p.px, (c) => (c === 0 ? GROUND : c));
}
module.exports = { ground, airy, SCENES, shot, png, into, stand, near, best, worldOf, flat, L, LAW, W, H, E, palette, GROUND };
if (require.main === module) {
  const [out, name] = process.argv.slice(2);
  if (name === '--list' || SCENES[name] === undefined) { console.log(Object.keys(SCENES).join(' ')); process.exit(0); }
  fs.mkdirSync(out, { recursive: true });
  const from = Date.now();
  const p = SCENES[name]();
  const reached = Date.now() - from;
  if (p.away !== undefined) console.log('height, in radii:', p.away, 'heart ahead', p.ahead, 'dark', p.dark);
  const a = shot(p, false), ma = p.ms, b = shot(p, true), F = L.of('starfieldplus/faraway.ts').farNow;
  png(path.join(out, name + '.png'), [a, b], 2);
  console.log(`${name}: there in ${reached} ms; before ${ma.toFixed(1)} ms a frame, after ${p.ms.toFixed(1)}; along ${F.along.toFixed(3)}; ${a.reduce((n, c, i) => n + Number(c !== b[i]), 0)} of ${W * H} cells changed`);
}
