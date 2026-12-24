/*
 * SECOND SUNS 7: one world of one sun from noon through its afternoon into a moonlit night, as visitors have the ground (READ off), through OMEGA's own drawing.
 *   node Temp/SECOND-SUNS/afternoon.cjs --worlds [--dot 11]                        the galaxy's worlds that would do: one sun, deep air, land and sea, a moon that lights its night (after stage.cjs's build)
 *   ... --sys 9 --world 2 --find 8                                                  places on it: a coast ahead, the sun down in the middle of the view, a moon up after
 *   ... --sys 9 --world 2 --spot 123,456 --from 1.2 --to 9.8 --t 1.2,3,5 [--on]     pictures at those seconds of world time (--on: the evening's sky on)
 *   ... --film a.mp4 --secs 45 [--part 0/4] [--on]                                  the film, or a part of it, one side of it
 * `--spot n,way`: the place (of 6000 even ones) and the way ahead (degrees from its east, toward north).
 */
'use strict';
const path = require('node:path');
const fs = require('node:fs');
const { spawn } = require('node:child_process');
const T = require('./stage.cjs');
const opt = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const has = (k) => process.argv.includes(`--${k}`);
const num = (k, d) => Number(opt(k, d));
const M = T.open();
const at = (f) => require(path.join(T.OUT, 'backdrops', 'starfieldplus', `${f}.js`));
const [TE, GR, BO, SKY, AIR, FIN, G1] = [at('terrain/index'), at('step-ground'), at('bodies'), at('terrain/skycover'), at('terrain/sunair'), at('terrain/finish'), at('terrain/globe')];
FIN.READ.on = false;
AIR.EVENING.on = has('on');
const [W, H, CELL] = [num('w', 480), num('h', 270), num('cell', 2)];
const g = M.into(200, 0.3, num('dot', 11), W, H, { detail: 'high' });
const { state, env, v, galaxy } = g;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => { const l = Math.hypot(...a); return a.map((x) => x / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const deg = 180 / Math.PI;
if (has('worlds')) {
  const all = BO.makeBodies(galaxy.systems);
  const out = [];
  all.forEach((sys, k) => {
    if ((galaxy.systems[k].companions ?? []).length > 0) return;
    for (const b of sys.bodies) {
      if (b.moon !== -1 || b.planet < 0 || b.kind === 'gas' || b.kind === 'anomaly') continue;
      const moons = galaxy.systems[k].planets[b.planet].moons;
      if (moons.length === 0) continue;
      const w = TE.makeWorld(b, sys.suns[0]);
      const depth = SKY.airDepth(w);
      if (!w.hasSea || depth < 0.6 || !(w.kind === 'temperate' || w.kind === 'ocean')) continue;
      out.push({ sys: k, world: b.planet, name: galaxy.systems[k].name, kind: w.kind, depth: +depth.toFixed(2), heat: +galaxy.systems[k].heat.toFixed(2), moon: +Math.max(...moons.map((m) => m.radius / m.a)).toFixed(3) });
    }
  });
  out.sort((a, b) => b.depth * Math.min(0.06, b.moon) - a.depth * Math.min(0.06, a.moon));
  for (const o of out.slice(0, 25)) console.log(JSON.stringify(o));
  process.exit(0);
}
const [K, P] = [num('sys', 0), num('world', 0)];
const system = galaxy.systems[K];
const step = () => M.D.omegaEngine.step(state, v, env);
M.SP.goTo(galaxy, K, v, P);
for (let n = 0; n < 3000 && !galaxy.visit?.terrain; n += 1) { step(); if (galaxy.visit?.arrive >= 1) galaxy.visit.zoom *= 0.98; }
const terrain = galaxy.visit?.terrain;
if (!terrain) throw new Error('never came near its ground');
const world = TE.terrainWorld(galaxy.terrain, galaxy.systems, K, P);
const [t0, day0, air0] = [M.SP.simTime(galaxy), galaxy.clock - galaxy.heldClock, galaxy.t + galaxy.heldT - galaxy.heldAir];
/** The world's time, so many seconds from when it was come to: orbits, days and air. */
const hour = (sec) => {
  galaxy.heldT += galaxy.t - (t0 + sec);
  galaxy.t = t0 + sec;
  if (galaxy.simRate !== undefined) galaxy.simT = t0 + sec;
  galaxy.heldClock = galaxy.clock - (day0 + sec);
  galaxy.heldAir = galaxy.t + galaxy.heldT - air0 - sec;
};
/** The way to its sun, in its own frame. */
const sunWay = () => {
  const a = M.U.placeOnOrbit(system.planets[P], M.SP.simTime(galaxy), { x: 0, y: 0, z: 0 });
  return GR.toPlanet(GR.planetTurn(terrain.face, galaxy, K, P), ...unit([-a.x, -a.y, -a.z]));
};
const c = terrain.c;
const pts = TE.fibonacci(6000);
const place = (n) => [pts[n * 3], pts[n * 3 + 1], pts[n * 3 + 2]];
let spot = { g: place(0), t: unit(cross([0, 1, 0], place(0))) };
const pose = () => {
  c.g.set(spot.g); c.gAim.set(spot.g); c.t.set(spot.t); c.tAim.set(spot.t);
  c.lh = c.lhAim = Math.log(num('away', 1.006) - 1); c.user = c.userAim = num('user', 0.2);
  c.gVel.fill(0); c.tVel.fill(0); c.lhVel = c.userVel = 0; c.idle = -1e9; c.held = null;
  terrain.sun = null; terrain.late = 0;
};
const frame = (sec) => { hour(sec); pose(); step(); pose(); hour(sec); };
const pixels = new Uint32Array(W * H);
const palette = T.inks(M.E);
let handed = null;
{ const own = G1.terrainDraw; G1.terrainDraw = (...a) => { handed = a[5]; return own(...a); }; }
const draw = () => M.D.omegaEngine.render(state, v, pixels, palette, env);
/** What lights its night, as the ground is handed it, each way in the world's own frame. */
const nights = () => (handed?.nightLights ?? []).map((l) => { const F = handed.frame; return { way: [0, 1, 2].map((r) => F[r * 3] * l.x + F[r * 3 + 1] * l.y + F[r * 3 + 2] * l.z), strength: l.strength }; });
const seen = (d) => ({ up: Math.asin(Math.max(-1, Math.min(1, dot(d, spot.g)))) * deg, right: Math.atan2(dot(d, cross(spot.t, spot.g)), dot(d, spot.t)) * deg });
const say = (d) => { const s = seen(d); return `${s.up.toFixed(1)} up ${s.right.toFixed(0)} right`; };

if (has('find')) {
  // Its day, and the lights of its night, a hundredth at a time.
  hour(0); const a = sunWay(); hour(0.02);
  const day = (Math.PI * 2 * 0.02) / Math.acos(Math.min(1, dot(a, sunWay())));
  const N = 60;
  const hours = Array.from({ length: N * 2 }, (_, n) => { const sec = (day * n) / N; frame(sec); draw(); hour(sec); return { sec, sun: sunWay(), nights: nights() }; });
  const best = [];
  for (let n = 0; n < 6000; n += 1) {
    const p = place(n);
    if (Math.abs(p[1]) > 0.7) continue;
    const high = TE.sample(world, ...p, 0.01, false);
    if (high < 0.01 || high > 0.3) continue;
    const up = hours.map((h) => dot(h.sun, p));
    for (let i = 20; i < hours.length - 8; i += 1) {
      if (!(up[i] > 0 && up[i + 1] <= 0)) continue;
      const top = Math.max(...up.slice(i - 20, i));
      if (top < 0.85) continue;
      const end = up.findIndex((x, j) => j > i && x < -0.3);
      if (end < 0) continue;
      const t = unit(hours[i].sun.map((x, k) => x - p[k] * dot(hours[i].sun, p)));
      const right = cross(t, p);
      const moon = Math.max(0, ...hours[end].nights.map((l) => { const h = Math.asin(dot(l.way, p)) * deg; const r = Math.abs(Math.atan2(dot(l.way, right), dot(l.way, t)) * deg); return h > 18 && h < 50 ? l.strength * (h < 40 && r < 38 ? 2 : 1) : 0; }));
      if (moon < 0.3) continue;
      let [sea, land, most] = [0, 0, 0];
      for (let r = 1; r <= 8; r += 1) for (const side of [-0.6, -0.2, 0.2, 0.6]) { const h = TE.sample(world, ...unit(p.map((x, k) => x + (t[k] + right[k] * side) * r * 0.012)), 0.01, false); if (h < 0) sea += 1; else { land += 1; most = Math.max(most, h); } }
      if (sea < 5) continue;
      const e = unit(cross([0, 1, 0], p));
      const north = cross(p, e);
      const from = up.findIndex((x, j) => j > i - 25 && x === top);
      best.push({ score: Math.min(1, moon) + Math.min(sea, land) / 12 + Math.min(1, most) * 2.5, n, way: +(Math.atan2(dot(t, north), dot(t, e)) * deg).toFixed(1), noon: +(Math.asin(top) * deg).toFixed(0), from: +hours[from].sec.toFixed(2), set: +hours[i].sec.toFixed(2), to: +hours[end].sec.toFixed(2), moon: +moon.toFixed(2), sea, land, most: +most.toFixed(2) });
    }
  }
  best.sort((x, y) => y.score - x.score);
  console.log(`${system.name} world ${P}: ${world.kind}, a day is ${day.toFixed(1)} s, ${best.length} places`);
  for (const b of best.slice(0, num('find', 8))) console.log(JSON.stringify(b));
  process.exit(0);
}
{
  const [n, way] = opt('spot', '0,0').split(',').map(Number);
  const p = place(n);
  const e = unit(cross([0, 1, 0], p));
  const north = cross(p, e);
  spot = { g: p, t: e.map((x, i) => x * Math.cos(way / deg) + north[i] * Math.sin(way / deg)) };
}
const settle = (sec, most) => { for (let k = 0; k < most; k += 1) { frame(sec); draw(); } };
(async () => {
  const film = opt('film', '');
  if (film === '') {
    const dir = path.join(T.ROOT, 'Temp', 'second-suns-shots');
    fs.mkdirSync(dir, { recursive: true });
    for (const [i, sec] of opt('t', '0').split(',').map(Number).entries()) {
      settle(sec, i === 0 ? 90 : 16);
      T.png(path.join(dir, `${opt('name', 'afternoon')}-${String(i).padStart(2, '0')}.png`), T.rgb(pixels, W, H, CELL), W * CELL, H * CELL);
      hour(sec);
      console.log(i, sec, 'sun', say(sunWay()), '| night', nights().map((l) => `${l.strength.toFixed(2)} at ${say(l.way)}`).join('; '));
    }
    return;
  }
  const [from, to, secs, FPS] = [num('from', 0), num('to', 100), num('secs', 45), 30];
  const all = secs * FPS;
  const [part, of] = opt('part', '0/1').split('/').map(Number);
  const [a, b] = [Math.round((all * part) / of), Math.round((all * (part + 1)) / of)];
  const time = (k) => from + ((to - from) * k) / all;
  settle(time(a), num('settle', 700)); // (Its rivers come late: whole before the first picture.)
  // (Kept whole, no loss: the two sides are laid side by side and pressed once.)
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-', '-c:v', 'libx264rgb', '-preset', 'ultrafast', '-crf', '0', film], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let k = a; k < b; k += 1) { frame(time(k)); draw(); if (!ff.stdin.write(T.rgb(pixels, W, H, 1))) await new Promise((r) => ff.stdin.once('drain', r)); }
  ff.stdin.end();
  await new Promise((r) => ff.on('close', r));
  console.log(film, `${b - a} pictures`);
})();
