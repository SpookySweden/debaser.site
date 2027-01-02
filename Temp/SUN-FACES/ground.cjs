/**
 * From which ground is a sun seen best? The worlds whose sun never leaves their sky (one face always to it), by how wide it stands there; stood on, facing it, at the height of a few metres and with the sun a hand over the horizon.
 * node Temp/SUN-FACES/ground.cjs <out folder> <nth galaxy> <minute> [how many, 4] [degrees up, 14]
 */
const fs = require('node:fs'), path = require('node:path');
const [folder, nth = '0', minute = '30', many = '4', high = '14'] = process.argv.slice(2);
const { load } = require('../SPARKLE/kit.cjs');
const K = load(undefined, 'new'), { S, C, D, palette, ground } = K, [W, H, N] = [480, 270, 2520];
const NOW = K.at('starfieldplus/sun-now'), St = K.at('starfieldplus/sim'), L = K.at('starfieldplus/draw-lists'), G = K.at('starfieldplus/step-ground');
K.at('starfieldplus/sun-face-switch').SUN_FACE.on = true;
NOW.SUNS_LIVE.on = true;
const at = C.CYCLE_EPOCH + (N + (Number(minute) || 30) / 60) * 600_000;
let now = at, seed = 7;
S.CYCLICAL_CLOCK.now = () => now;
const values = { ...K.at('cyclical/looks').OMEGA_DEFAULT, minutes: 10, detail: 'high', cell: 4, pointer: 'ignore', moments: 0, spin: 0, drift: 0, flybys: 0 };
const env = { w: W, h: H, pointer: null, solids: [], random: () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296), ground, still: false };
const state = D.omegaEngine.init(env, values), go = (k) => { for (let j = 0; j < k; j += 1) D.omegaEngine.step(state, values, env); };
go(1);
D.dive(state, require('../SPARKLE/sky.cjs').galaxy(K, Number(nth)).dot, values, env);
for (let k = 0; k < 400 && state.rung !== 'galaxy'; k += 1) go(1);
for (let k = 0; k < 400 && NOW.livedBy(state.galaxy) === null; k += 1) go(1);
const g = state.galaxy, list = [];
g.systems.forEach((s, k) => {
  const u = NOW.sunHere(g, k);
  if (u === null || u.state !== 'shining' || u.clears > 0) return;
  s.planets.forEach((p, n) => { if (p.gone !== true && p.lost !== true && p.radius < 0.45 && s.radius / p.a < 0.9) list.push({ k, n, wide: s.radius / p.a, locked: p.locked === true, weight: u.weight, old: u.old, sun: s.name }); });
});
if (minute.startsWith('end')) {
  // (Or a world that outlives its sun's swelling, just out of its reach, as that stands largest: the moment of it is the sun's own.)
  list.length = 0;
  const { book } = NOW.livedBy(g);
  g.systems.forEach((s, k) => {
    if ((s.companions?.length ?? 0) > 0 || !(book.dies[k] > 340 && book.dies[k] < 1040)) return;
    let [top, step, most] = [0, 0, 0];
    for (let q = book.dies[k] - 60; q < book.dies[k]; q += 0.5) { const u = NOW.sunNow(book, k, q / 1200); most = Math.max(most, u.reached); if (u.state === 'swelling' && u.size > top) [top, step] = [u.size, q]; }
    const out = (s.radius * most * 1.06) / 52;
    const n = s.planets.map((p, i) => [p.a, i, p]).filter(([a, , p]) => a > out && p.radius < 0.45 && p.gone !== true).sort((a, b) => a[0] - b[0])[0];
    if (n === undefined || top < 60) return;
    let [first, stays] = [0, 0];
    for (let q = book.dies[k] - 90; q < book.dies[k]; q += 0.5) { const u = NOW.sunNow(book, k, q / 1200); if (u.state === 'swelling' && u.size > 0.5 * top) { stays += 0.5; first ||= q; } }
    if (stays < 9) return;
    list.push({ stays, from: first / 20, k, n: n[1], wide: (s.radius * top) / 52 / n[0], locked: false, weight: book.mass[k] / 1000, size: top, step, sun: s.name });
  });
}
list.sort((a, b) => b.locked - a.locked || b.wide - a.wide);
console.log(`${list.length} worlds, ${list.filter((o) => o.locked).length} with one face to their sun`);
fs.mkdirSync(folder, { recursive: true });
(async () => {
  const seen = new Set();
  const ended = minute.startsWith('end');
  let shot = 0;
  for (const o of list) {
    if (shot >= Number(many)) break;
    if (seen.has(o.k)) continue;
    seen.add(o.k);
    if (ended) { now = C.CYCLE_EPOCH + (N + (o.step - 3) / 1200) * 600_000; go(6); }
    St.goTo(g, o.k, D.galaxyValues(state, values), o.n);
    for (let j = 0; j < 260; j += 1) { if (g.visit !== null && g.visit.arrive >= 1) Object.assign(g.visit, { zoom: 0.02, shown: 0.02 }); go(4); if (g.visit?.terrain) break; }
    const t = g.visit?.terrain;
    if (!t) { console.log(`no ground: ${JSON.stringify(o)}`); continue; }
    const pixels = new Uint32Array(W * H), draw = () => { pixels.fill(0); D.omegaEngine.render(state, values, pixels, palette, env); };
    const unit = (v) => { const l = Math.hypot(...v); return v.map((q) => q / l); }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const up = (Number(high) * Math.PI) / 180;
    const stand = () => {
      const sun = unit([...G.sunOver(g, t)]), side = unit(cross(sun, Math.abs(sun[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), to = sun.map((q, c) => q * Math.sin(up) + side[c] * Math.cos(up)), ahead = unit(sun.map((q, c) => q - dot(sun, to) * to[c]));
      const { c } = t;
      c.g.set(to); c.gAim.set(to); c.t.set(ahead); c.tAim.set(ahead); c.gVel.fill(0); c.tVel.fill(0);
      c.lh = c.lhAim = Math.log(Math.max(c.floor, 0.0012)); c.lhVel = 0; c.user = c.userAim = Number(process.env.TILT || 0.14); c.userVel = 0;
      t.sun = null;
    };
    for (let j = 0; j < 70; j += 1) { stand(); go(1); draw(); now += 1000 / 60; }
    const q = L.scratch;
    let r = 0;
    for (let n = 0; n < q.kind.length; n += 1) if (q.kind[n] === 0 && q.which[n] === o.k && q.system[n] === o.k && q.rad[n] > 0) { r = q.rad[n]; break; }
    const b = Buffer.alloc(W * H * 3);
    for (let i = 0; i < pixels.length; i += 1) { const c = pixels[i] || ground; b[i * 3] = c & 255; b[i * 3 + 1] = (c >>> 8) & 255; b[i * 3 + 2] = (c >>> 16) & 255; }
    await require('sharp')(b, { raw: { width: W, height: H, channels: 3 } }).png().toFile(path.join(folder, `ground-${nth}-${minute}-${o.k}-${o.n}.png`));
    console.log(JSON.stringify({ ...o, r, seed: state.seed, degrees: ((2 * Math.atan((r * 2 * Math.tan(t.c.fovHalf)) / H)) * 180) / Math.PI, floor: t.c.floor }, (key, v) => (typeof v === 'number' ? Number(v.toFixed(4)) : v)));
    shot += 1;
  }
})();
