/*
 * SECOND SUNS 4: standing on a world born with two suns, in plain node, through OMEGA's own drawing: pictures at any hour of its day, and the evening's film.
 *   node Temp/SECOND-SUNS/ground.cjs --dot 11 --sys 180 --world 1 --find 12                                 where and when both set in one view over a coast (the best 12)
 *   ... --spot 1234,5 --t 100,140,180 --name x [--away 1.006] [--user 0] [--w 480 --h 270 --cell 4]          pictures (Temp/second-suns-shots) at those seconds of world time from now
 *   the evening of two-sun-evening-2 and -3: --dot 11 --sys 180 --world 1 --spot 3224,10 --user 0.12 --from 52.7 --to 55.9 --secs 40 (-3 with --waves 12.5: a second of theirs a second)
 *   ... --spot 1234,5 --film a.mp4 --from 90 --to 260 --secs 40 [--part 0/4]                                 a film (a part of one, to be joined: they are made side by side)
 * `--spot`: the place (of 6000 even ones) and the way ahead (of 24). After stage.cjs's build.
 */
'use strict';
const path = require('node:path');
const fs = require('node:fs');
const { spawn } = require('node:child_process');
const T = require('./stage.cjs');
const opt = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const num = (k, d) => Number(opt(k, d));
const OUT = opt('out', T.OUT);
// (An evening in 40 s: its hours go by some thirty times too fast, and the clouds with them. `--waves 12.5`: the sea's waves and glints go so many times as fast as those hours: 12.5 is their own pace,
// as on the site, in a film of 3.2 s of them in 40 s. The site has one clock for the air; only this tool parts them.)
const WAVES = num('waves', 0);
if (WAVES > 0) {
  const own = require.extensions['.js'];
  require.extensions['.js'] = (m, file) => {
    if (!file.endsWith(`terrain${path.sep}globe.js`)) return own(m, file);
    const text = fs.readFileSync(file, 'utf8');
    const now = text.replace(/\(now\.airClock \?\? now\.clock\)(?= (\* RIPPLE_SLOW|% 65536))/g, '(globalThis.WAVES_AT ?? now.airClock)');
    if (now.split('globalThis.WAVES_AT').length !== 3) throw new Error('the waves have no clock of their own to set');
    return m._compile(now, file);
  };
}
const M = T.open(OUT);
const at = (f) => require(`${OUT}/backdrops/starfieldplus/${f}.js`);
const [TE, GR, CAM] = [at('terrain/index'), at('step-ground'), at('terrain/camera')];
// (The readable ground, switched off for visitors since 2026-12-23: these are its pictures. `--live 1`: visitors' own ground.)
at('terrain/finish').READ.on = opt('live', '') === '';
// (A second sun in visitors' sky: here unless `--sky off`.)
if (at('terrain/sunair').SECOND_SKY !== undefined) at('terrain/sunair').SECOND_SKY.on = opt('sky', '') !== 'off';
const [W, H, CELL] = [num('w', 480), num('h', 270), num('cell', 4)];
const [K, P] = [num('sys', 180), num('world', 1)];
const share = num('share', 0.3);
const g = M.into(200, share, num('dot', 11), W, H, { detail: 'high' });
if (g === null) throw new Error('no such galaxy then');
const { state, env, v, galaxy } = g;
const system = galaxy.systems[K];
const step = () => M.D.omegaEngine.step(state, v, env);
// `--apart 32`: from the first time in its year that its two suns stand so many degrees apart in its sky (every `--t`, `--from` and `--find` counts from then). Before it is flown to: a year passed underfoot loses the ground.
if (opt('apart', '') !== '') {
  const now = M.SP.simTime(galaxy), want = num('apart', 32);
  const angle = (sec) => {
    const a = M.U.placeOnOrbit(system.planets[P], now + sec, { x: 0, y: 0, z: 0 }), b = M.U.placeOnOrbit(system.companions[0].orbit, now + sec, { x: 0, y: 0, z: 0 });
    const d = [b.x - a.x, b.y - a.y, b.z - a.z];
    return (Math.acos(Math.max(-1, Math.min(1, -(a.x * d[0] + a.y * d[1] + a.z * d[2]) / Math.hypot(a.x, a.y, a.z) / Math.hypot(...d)))) * 180) / Math.PI;
  };
  let [off, season] = [999, 0];
  for (let sec = 0; sec < 60_000 && off > 1; sec += 1) { const o = Math.abs(angle(sec) - want); if (o < off) [off, season] = [o, sec]; }
  console.log(`its suns ${angle(0).toFixed(0)} degrees apart, and ${angle(season).toFixed(0)} in ${season} s`);
  galaxy.heldT -= season;
  galaxy.t += season;
  if (galaxy.simRate !== undefined) galaxy.simT += season;
}
M.SP.goTo(galaxy, K, v, P);
for (let n = 0; n < 3000 && !(galaxy.visit !== null && galaxy.visit.terrain); n += 1) { step(); if (galaxy.visit?.arrive >= 1) galaxy.visit.zoom *= 0.98; }
const terrain = galaxy.visit?.terrain;
if (!terrain) throw new Error('never came near its ground');
const world = TE.terrainWorld(galaxy.terrain, galaxy.systems, K, P);
console.log(`${system.name} world ${P}: ${world.kind}, heats ${[system, ...system.companions].map((s) => s.heat.toFixed(2)).join(' ')}, lives ${g.live.lives.map((x) => x.toFixed(2)).join(' to ')}`);
const zero = { t: galaxy.t, heldT: galaxy.heldT, heldClock: galaxy.clock - 0 - (galaxy.clock - galaxy.heldClock), heldAir: galaxy.heldAir };
const [t0, day0] = [M.SP.simTime(galaxy), galaxy.clock - galaxy.heldClock];
/** The world time so many seconds from when it was come to: orbits, days and air. */
function hour(sec) {
  galaxy.heldT += galaxy.t - (t0 + sec);
  galaxy.t = t0 + sec;
  if (galaxy.simRate !== undefined) galaxy.simT = t0 + sec;
  galaxy.heldClock = galaxy.clock - (day0 + sec);
  galaxy.heldAir = galaxy.t + galaxy.heldT - (zero.air ??= galaxy.t + galaxy.heldT - galaxy.heldAir) - sec;
  if (WAVES > 0) globalThis.WAVES_AT = 1000 + (sec - num('from', 0)) * WAVES;
}
/** The ways to its suns, in its own frame. */
function suns() {
  const now = M.SP.simTime(galaxy);
  const a = M.U.placeOnOrbit(system.planets[P], now, { x: 0, y: 0, z: 0 });
  const turn = GR.planetTurn(terrain.face, galaxy, K, P);
  return [{ x: 0, y: 0, z: 0 }, ...system.companions.map((c) => M.U.placeOnOrbit(c.orbit, now, { x: 0, y: 0, z: 0 }))].map((s) => {
    const d = [s.x - a.x, s.y - a.y, s.z - a.z];
    const l = Math.hypot(...d);
    return GR.toPlanet(turn, d[0] / l, d[1] / l, d[2] / l);
  });
}
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => { const l = Math.hypot(...a); return a.map((x) => x / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const deg = (r) => (r * 180) / Math.PI;
const pts = TE.fibonacci(6000);
const spotOf = (n, way) => {
  const p = [pts[n * 3], pts[n * 3 + 1], pts[n * 3 + 2]];
  const e = unit(cross([0, 1, 0], p));
  const u = cross(p, e);
  const a = (way / 24) * Math.PI * 2;
  return { g: p, t: e.map((x, i) => x * Math.cos(a) + u[i] * Math.sin(a)) };
};
/** Each sun's height and how far to the right of ahead, in degrees, at a place. */
const seen = (s, list) => list.map((d) => ({ up: deg(Math.asin(dot(d, s.g))), right: deg(Math.atan2(dot(d, cross(s.t, s.g)), dot(d, s.t))) }));

if (opt('beside', '') !== '') {
  // `--beside 4`: the best evenings with the two side by side, over `--days 14`: as the one goes down the other stands 3 to 18 degrees up, 16 to 52 to the side of it, and follows it down before long.
  // (On many worlds a year is a few days long: how far apart the two stand is another matter every evening, so it is the evening itself that is looked for.)
  hour(0); const was = suns()[0]; hour(0.01);
  const day = (Math.PI * 2 * 0.01) / Math.acos(Math.min(1, dot(was, suns()[0]))), N = 160;
  const hours = Array.from({ length: N * num('days', 14) }, (_, n) => { hour((day * n) / N); return suns().slice(0, 2); }), up = (d, p) => deg(Math.asin(Math.max(-1, Math.min(1, dot(d, p)))));
  const best = new Map();
  for (let n = 0; n < 6000; n += 5) {
    const p = [pts[n * 3], pts[n * 3 + 1], pts[n * 3 + 2]], high = Math.abs(p[1]) > 0.93 ? -1 : TE.sample(world, ...p, 0.01, false);
    if (high < 0.01 || high > 0.35) continue;
    for (let i = 30; i < hours.length - 40; i += 1) for (const k of [0, 1]) {
      if (!(dot(hours[i - 1][k], p) > 0 && dot(hours[i][k], p) <= 0)) continue;
      const other = hours[i][1 - k], h = up(other, p);
      if (h < 3 || h > 18 || up(hours[i - 14][1 - k], p) < h || up(hours[i - 14][k], p) < 6) continue;
      let j = i; while (j < i + 34 && dot(hours[j][1 - k], p) > 0) j += 1;
      if (j >= i + 34 || up(hours[j + 6][k], p) > -5) continue;
      const flat = [hours[i][k], hours[Math.round((i + j) / 2)][1 - k]].map((d) => { const l = dot(d, p); return unit(d.map((x, m) => x - p[m] * l)); }), wide = deg(Math.acos(Math.max(-1, Math.min(1, dot(...flat)))));
      if (wide < 16 || wide > 52) continue;
      const mid = unit(flat[0].map((x, m) => x + flat[1][m])), e = unit(cross([0, 1, 0], p)), way = Math.round(((Math.atan2(dot(mid, cross(p, e)), dot(mid, e)) / (Math.PI * 2)) * 24 + 24)) % 24, s = spotOf(n, way);
      let [sea, land] = [0, 0];
      for (let r = 1; r <= 8; r += 1) for (const side of [-0.45, -0.15, 0.15, 0.45]) if (TE.sample(world, ...unit(p.map((x, m) => x + (s.t[m] + cross(s.t, s.g)[m] * side) * r * 0.014)), 0.01, false) < 0) sea += 1; else land += 1;
      const score = Math.min(sea, land) / 16 + (wide > 24 && wide < 42 ? 1 : 0) + (h > 6 && h < 14 ? 0.7 : 0) + (sea > 4 ? 0.5 : 0), at = (m) => +((day * m) / N).toFixed(2), key = Math.round(i / 20);
      if ((best.get(key)?.score ?? -1) < score) best.set(key, { score, n, way, wide: Math.round(wide), left: Math.round(h), last: 1 - k, sea, land, first: at(i), second: at(j) });
    }
  }
  const list = [...best.values()].sort((a, b) => b.score - a.score);
  console.log(`a day is ${day.toFixed(1)} s; its evenings with both side by side: ${list.length}`);
  for (const b of list.slice(0, num('beside', 4))) console.log(JSON.stringify(b));
  process.exit(0);
}

if (opt('find', '') !== '') {
  // A day of it, a hundredth at a time; every place whose view has both set, one well after the other, the coast near and the sea out to where they go down.
  // (Its day by its sun's own round of its sky: its turning and its year together.)
  hour(0); const was = suns()[0]; hour(0.01);
  const day = (Math.PI * 2 * 0.01) / Math.acos(Math.min(1, dot(was, suns()[0])));
  const N = 200;
  const hours = Array.from({ length: N * 4 }, (_, n) => { hour((day * n) / N); return suns(); });
  const best = [];
  for (let n = 0; n < 6000; n += 1) {
    const p = [pts[n * 3], pts[n * 3 + 1], pts[n * 3 + 2]];
    if (Math.abs(p[1]) > 0.8) continue;
    const high = TE.sample(world, ...p, 0.01, false);
    if (high < 0.01 || high > 0.35) continue;
    const sets = [0, 1].map((k) => hours.flatMap((h, i) => (i > 0 && dot(hours[i - 1][k], p) > 0 && dot(h[k], p) <= 0 ? [i] : [])));
    let down = null;
    for (const i of sets[0]) for (const j of sets[1]) if (Math.min(i, j) > 40 && Math.abs(i - j) > 2 && Math.abs(i - j) < 30 && [0, 1].every((k) => dot(hours[Math.min(i, j) - 25][k], p) > 0.05) && (down === null || Math.abs(Math.abs(i - j) - 12) < Math.abs(Math.abs(down[0] - down[1]) - 12))) down = [i, j];
    if (down === null) continue;
    const gap = Math.abs(down[0] - down[1]);
    const flat = [0, 1].map((k) => { const d = hours[down[k]][k]; const h = dot(d, p); return unit(d.map((x, i) => x - p[i] * h)); });
    const mid = unit(flat[0].map((x, i) => x + flat[1][i]));
    const wide = deg(Math.acos(Math.max(-1, Math.min(1, dot(flat[0], flat[1])))));
    // (`--wide 15`: at least so many degrees apart along the horizon.)
    if (wide > 60 || wide < num('wide', 0)) continue;
    const e = unit(cross([0, 1, 0], p));
    const way = Math.round(((Math.atan2(dot(mid, cross(p, e)), dot(mid, e)) / (Math.PI * 2)) * 24 + 24)) % 24;
    const s = spotOf(n, way);
    // (An evening: both in the picture from well before the first is down until the second is, and both well under a while after.)
    const [i0, i1] = [Math.min(...down), Math.max(...down)];
    let kept = 0;
    let looks = 0;
    for (let i = i0 - 10; i <= i1; i += 2) for (const o of seen(s, (hours[i] ?? hours[0]).slice(0, 2))) if (o.up > -6) { looks += 1; if (Math.abs(o.right) < 36 && o.up < 24) kept += 1; }
    if (hours[i1 + 14] === undefined || [0, 1].some((k) => dot(hours[i1 + 14][k], p) > -0.16)) continue;
    let [sea, land, most] = [0, 0, 0];
    for (let r = 1; r <= 8; r += 1) for (const side of [-0.45, -0.15, 0.15, 0.45]) {
      const q = unit(p.map((x, i) => x + (s.t[i] + cross(s.t, s.g)[i] * side) * r * 0.014));
      const h = TE.sample(world, ...q, 0.01, false);
      if (h < 0) sea += 1; else { land += 1; most = Math.max(most, h); }
    }
    const mix = Math.min(sea, land) / 16;
    best.push({ score: (1.6 * kept) / Math.max(1, looks) + mix + Math.min(0.5, most) * 0.6 + Math.min(1, gap / 10) * 0.6 + (wide > 10 && wide < 45 ? 0.4 : 0), n, way, gap: ((gap / N) * 360).toFixed(0), wide: wide.toFixed(0), sea, land, most: most.toFixed(2), first: ((down[0] / N) * day).toFixed(2), second: ((down[1] / N) * day).toFixed(2) });
  }
  best.sort((a, b) => b.score - a.score);
  console.log(`a day is ${day.toFixed(1)} s; its places with both in one view: ${best.length}`);
  for (const b of best.slice(0, num('find', 12))) console.log(JSON.stringify(b));
  process.exit(0);
}

const [n, way] = opt('spot', '0,0').split(',').map(Number);
const spot = spotOf(n, way);
const c = terrain.c;
const away = num('away', 1.006);
const pose = () => {
  c.g.set(spot.g); c.gAim.set(spot.g); c.t.set(spot.t); c.tAim.set(spot.t);
  c.lh = c.lhAim = Math.log(away - 1); c.user = c.userAim = num('user', 0);
  c.gVel.fill(0); c.tVel.fill(0); c.lhVel = c.userVel = 0; c.idle = -1e9; c.held = null;
  terrain.sun = null; terrain.late = 0;
};
// (The step ends at the hour asked for: the clock put back after it left the camera where the world is a moment later, and off one that goes fast round its suns that is out in space.)
let went = 0;
const frame = (sec) => { hour(sec - went); const was = M.SP.simTime(galaxy); pose(); step(); went = M.SP.simTime(galaxy) - was; pose(); };
const pixels = new Uint32Array(W * H);
const palette = T.inks(M.E);
const picture = () => { M.D.omegaEngine.render(state, v, pixels, palette, env); return T.rgb(pixels, W, H, CELL); };
/** What lights its night, as the ground is handed it. */
let handed = null;
{ const G = at('terrain/globe'); const own = G.terrainDraw; if (Object.getOwnPropertyDescriptor(G, 'terrainDraw')?.writable) G.terrainDraw = (...a) => { handed = a[5]; return own(...a); }; }
const nights = () => (handed?.nightLights ?? []).map((l) => { const c = handed.camera; const M0 = handed.frame; const p = [0, 1, 2].map((r) => M0[r * 3] * l.x + M0[r * 3 + 1] * l.y + M0[r * 3 + 2] * l.z); const s = seen(spot, [p])[0]; return `${l.strength.toFixed(2)} at ${s.up.toFixed(0)} up ${s.right.toFixed(0)} right`; }).join('; ');
const words = () => seen(spot, suns()).map((s) => `${s.up.toFixed(1)} up ${s.right.toFixed(0)} right`).join(', ');
/** The ground baked and the weather come round to an hour. */
const settle = (sec, most = 90) => { for (let k = 0; k < most; k += 1) { frame(sec); M.D.omegaEngine.render(state, v, pixels, palette, env); } };

if (opt('moons', '') !== '') {
  // `--moons 5 --from 0 --to 400`: when a moon stands full over the place with its suns well down, the brightest first.
  settle(0, 2);
  const G = at('draw-bodies');
  void G;
  const found = [];
  for (let sec = num('from', 0); sec < num('to', 400); sec += 0.5) {
    hour(sec);
    if (seen(spot, suns()).some((s) => s.up > -14)) continue;
    frame(sec);
    M.D.omegaEngine.render(state, v, pixels, palette, env);
    const c = handed;
    const M0 = c.frame;
    for (const l of c.nightLights) { const s = seen(spot, [[0, 1, 2].map((r) => M0[r * 3] * l.x + M0[r * 3 + 1] * l.y + M0[r * 3 + 2] * l.z)])[0]; if (s.up > 12 && s.up < 60) found.push({ sec, strength: +l.strength.toFixed(2), up: +s.up.toFixed(0), right: +s.right.toFixed(0) }); }
  }
  found.sort((a, b) => b.strength - a.strength);
  for (const f of found.slice(0, num('moons', 5))) console.log(JSON.stringify(f));
  process.exit(0);
}

if (opt('why', '') !== '') {
  // `--why 1`: where the camera is and what is in the way, when no ground is drawn.
  const planet = system.planets[P], out = [];
  for (const sec of opt('t', '0').split(',').map(Number)) {
    settle(sec, 60);
    const a = M.U.placeOnOrbit(planet, M.SP.simTime(galaxy), { x: 0, y: 0, z: 0 }), cam = galaxy.camera, vt = galaxy.visit;
    const d = [cam.x - system.x - a.x, cam.y - system.y - a.y, cam.z - system.z - a.z];
    out.push({ sec, drawn: handed !== null, far: Math.hypot(...d), radius: planet.radius, size: at('state').sizeOf === undefined ? null : 1, visit: vt === null ? null : { system: vt.system, planet: vt.planet, arrive: vt.arrive, terrain: !!vt.terrain, zoom: vt.zoom }, how: galaxy.sb.how[K], life: galaxy.sb.how.length, away: vt?.terrain ? Math.exp(vt.terrain.c.lh) : null, speed: (() => { const b = M.U.placeOnOrbit(planet, M.SP.simTime(galaxy) + 1 / 60, { x: 0, y: 0, z: 0 }); return Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) / planet.radius; })() });
  }
  for (const o of out) console.log('WHY', JSON.stringify(o));
  // (What the last picture had to draw of this system: its bodies in the lists, and how many there were in all.)
  const ds = Object.keys(require.cache).filter((k) => k.startsWith(path.normalize(OUT))).map((k) => require.cache[k].exports?.scratch).find((x) => x?.which !== undefined), mineIs = [];
  for (let i = 0; i < ds.which.length; i += 1) if (ds.system[i] === K && ds.rad[i] > 0) mineIs.push(`${i}: which ${ds.which[i]} kind ${ds.kind[i]} rad ${ds.rad[i].toFixed(1)} at ${ds.sx[i].toFixed(0)},${ds.sy[i].toFixed(0)}`);
  console.log('WHY lists', ds.which.length, 'long; of this system', mineIs.length, mineIs.slice(0, 12).join(' | '), '| bands', planet.bands, 'kind', world.kind);
  process.exit(0);
}

(async () => {
  const film = opt('film', '');
  if (film === '') {
    const dir = path.join(T.ROOT, 'Temp', 'second-suns-shots');
    fs.mkdirSync(dir, { recursive: true });
    for (const [i, sec] of opt('t', '0').split(',').map(Number).entries()) {
      settle(sec, i === 0 ? 90 : 24);
      const file = path.join(dir, `${opt('name', 'ground')}-${i}.png`);
      T.png(file, picture(), W * CELL, H * CELL);
      console.log(file, `${sec} s:`, words(), '| night:', nights());
    }
    return;
  }
  const [from, to, secs, FPS] = [num('from', 0), num('to', 100), num('secs', 40), num('fps', 30)];
  const all = secs * FPS;
  const [part, of] = opt('part', '0/1').split('/').map(Number);
  const [a, b] = [Math.round((all * part) / of), Math.round((all * (part + 1)) / of)];
  const time = (k) => from + ((to - from) * k) / all;
  // (`--settle 600`: pictures drawn before the first, for a world come to by a leap in its year: its climate, and so its snow, follows after a while.)
  settle(time(a), num('settle', 90));
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W * CELL}x${H * CELL}`, '-r', String(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', opt('crf', '20'), '-pix_fmt', 'yuv420p', '-movflags', '+faststart', film], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let k = a; k < b; k += 1) { frame(time(k)); if (!ff.stdin.write(picture())) await new Promise((r) => ff.stdin.once('drain', r)); }
  ff.stdin.end();
  await new Promise((r) => ff.on('close', r));
  console.log(film, `${b - a} pictures`, words());
})();
