/*
 * NEBULAE, what a visitor sees: from outside a cloud, flying into it (stills at so many of its sizes from its middle), inside it, and its galaxy from above; and
 * the flight as a film. The site's own code from the wheel in to the last dot, the helper's answers `lag` seconds late as on a real machine; no browser.
 *   node Temp/NEBULAE/look.cjs <out folder> [tree=<folder with app/lib>] [name=new] [size=480x270] [which=0] [nth=0 | seed=<a cloud's own number, from scout.cjs>] [from=<a sun>] [minute=24] [cycle=60] [lag=0.25] [film=1] [list=1] [big=4]
 */
const fs = require('node:fs'), path = require('node:path');
const { loader } = require('./loader.cjs');
const { png } = require('./png.cjs');
const { home, clouds, lookAt, ROOT } = require('./fly.cjs');
const out = process.argv[2], opt = Object.fromEntries(process.argv.slice(3).map((a) => a.split('=')));
const [w, h] = (opt.size ?? '480x270').split('x').map(Number), minute = Number(opt.minute ?? 24), lag = Number(opt.lag ?? 0.25), name = opt.name ?? 'new', big = Number(opt.big ?? 4);
const L = loader(opt.tree ?? ROOT), Y = L.of('starfieldplus/nebula/live.ts'), H = L.of('starfieldplus/nebula/helper.ts');
let clock = 0;
const line = [];
H.nebulaThread.start = () => {
  const answers = [];
  const helper = H.makeHelper((m) => answers.push(m), () => clock * 1000);
  const it = { onmessage: null, onerror: null, terminate() {}, postMessage: (m) => { const free = Math.max(clock, line.at(-1)?.at ?? 0); line.push({ at: free + (m.type === 'look' ? lag : 0.1), go: () => { helper.take(m); for (let k = 0; k < 40 && helper.more(); k += 1) helper.goOn(); while (answers.length > 0) it.onmessage?.({ data: answers.shift() }); } }); } };
  return it;
};
let cam = null;
const drawn = Y.drawNebulae;
Y.drawNebulae = (...a) => { cam = { ...a[4] }; return drawn(...a); };
fs.mkdirSync(out, { recursive: true });
const p = home(L, { w, h, minute, cycle: Number(opt.cycle ?? 60), which: Number(opt.which ?? 0) }), g = p.sky(), all = clouds(p)(minute / 60).filter((n) => n.kind === (opt.kind ?? 'birth')).sort((a, b) => b.suns.length - a.suns.length);
const offOf = (s, n) => Math.hypot(s.x - n.x, s.y - n.y, s.z - n.z) / n.size;
if (opt.list === '1') { all.forEach((n, k) => console.log(k, n.kind, n.seed, 'age', n.age.toFixed(2), 'size', n.size.toFixed(0), 'suns', n.suns.length, 'its sun', offOf(g.systems[n.sun], n).toFixed(2), 'off')); process.exit(0); }
const it = opt.seed !== undefined ? all.find((n) => n.seed === Number(opt.seed)) : all[Number(opt.nth ?? 0)];
if (it === undefined) throw new Error('no such cloud here');
const film = opt.film === '1' ? fs.openSync(path.join(out, `${name}.rgb`), 'w') : null;
let frames = 0;
const frame = (keep = true) => {
  p.step(1000 / 60);
  clock += 1 / 60;
  while (line.length > 0 && line[0].at <= clock) line.shift().go();
  p.draw();
  frames += 1;
  if (film !== null && keep && frames % 2 === 0) { const px = p.keep(), b = Buffer.alloc(w * h * 3); for (let i = 0; i < px.length; i += 1) { b[i * 3] = px[i] & 255; b[i * 3 + 1] = (px[i] >>> 8) & 255; b[i * 3 + 2] = (px[i] >>> 16) & 255; } fs.writeSync(film, b); }
  return p.px;
};
/** What a picture is like: how bright its cells are on the whole, and the share under half as bright as those about them (dark specks). */
const say = (what) => {
  const px = p.keep(), light = Float32Array.from(px, (c) => 0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255));
  let [sum, specks] = [0, 0];
  for (let y = 1; y < h - 1; y += 1) for (let x = 1; x < w - 1; x += 1) { const i = y * w + x; sum += light[i]; let round = 0; for (const o of [-w - 1, -w, -w + 1, -1, 1, w - 1, w, w + 1]) round += light[i + o] / 8; if (round > 45 && light[i] < round * 0.4) specks += 1; }
  console.log(`${name} ${what}: ${cam === null ? '' : `${offOf(cam, it).toFixed(2)} sizes from its middle, `}mean light ${(sum / px.length).toFixed(1)} of 255, ${specks} dark specks, ${JSON.stringify(Y.NEBULAE_SEEN)}`);
};
const still = (what) => { png(path.join(out, `${name}-${what}.png`), [p.keep()], 1, w, h, big, p.env.ground); say(what); };
const settle = (seconds, keep = true) => { for (let k = 0; k < seconds * 60; k += 1) frame(keep); };
// (From a star so far off it, that has no other cloud about it.)
const every = clouds(p)(minute / 60), near = g.systems.map((s, k) => [offOf(s, it), k]).sort((a, b) => a[0] - b[0]);
const from = Number(opt.from ?? (near.find(([d, k]) => d > Number(opt.off ?? 1.4) && d < 4 && every.every((n) => offOf(g.systems[k], n) > 1.3)) ?? near.find(([d]) => d > 1.4))[1]);
console.log(`${it.kind} ${it.seed}, age ${it.age.toFixed(2)}, size ${it.size.toFixed(0)}; from sun ${from}, ${offOf(g.systems[from], it).toFixed(2)} sizes off, to its own sun ${it.sun}, ${offOf(g.systems[it.sun], it).toFixed(2)} off`);
const close = () => { g.visit.zoom = g.visit.shown = Number(opt.zoom ?? 0.05); };
p.P.goTo(g, from, p.gv());
for (let k = 0; k < 900 && !(g.visit?.arrive >= 1); k += 1) frame(false);
if (opt.galaxy !== '0') {
  g.visit.zoom = g.visit.shown = L.of('starfieldplus/framing.ts').zoomMost(g, g.visit, p.gv()) ** Number(opt.share ?? 0.92);
  Object.assign(g.visit, { pitch: -0.9, yaw: 0.6 });
  settle(7, false);
  still('5-galaxy');
}
close();
lookAt(p, it, Number(opt.turn ?? 0), Number(opt.rise ?? 0));
settle(6, false);
settle(2.2);
still('1-outside');
p.P.goTo(g, it.sun, p.gv());
const stops = (opt.stops ?? '2,1.5,1.1,0.8').split(',').map(Number), row = [];
for (let k = 0; k < 1500 && !(g.visit?.arrive >= 1); k += 1) {
  frame();
  if (row.length < stops.length && offOf(cam, it) <= stops[row.length]) { row.push(p.keep()); say(`flying in, ${stops[row.length - 1]}`); }
}
png(path.join(out, `${name}-2-flying-in.png`), row, 2, w, h, big, p.env.ground);
settle(1);
still('3-arrived');
// Turned to the thick of it, slowly, as a hand would.
const a = { yaw: g.visit.yaw, pitch: g.visit.pitch };
lookAt(p, it);
const b = { yaw: g.visit.yaw, pitch: g.visit.pitch };
const round = Math.atan2(Math.sin(b.yaw - a.yaw), Math.cos(b.yaw - a.yaw)), shown = g.visit.zoom;
for (let k = 0; k <= 240; k += 1) { const t = k / 240, e = t * t * (3 - 2 * t); g.visit.zoom = g.visit.shown = shown * (Number(opt.zoom ?? 0.05) / shown) ** e; Object.assign(g.visit, { yaw: a.yaw + round * e, pitch: a.pitch + (b.pitch - a.pitch) * e }); frame(); }
settle(5);
still('4-inside');
// (Once round, slowly, looking a little up and down: `round` seconds.)
if (opt.round !== undefined) {
  const at = g.visit.yaw, up = g.visit.pitch, all = Number(opt.round) * 60;
  for (let k = 0; k <= all; k += 1) { const t = k / all, e = t * t * (3 - 2 * t); g.visit.yaw = at + e * Math.PI * 2; g.visit.pitch = up + 0.35 * Math.sin(e * Math.PI * 2); frame(); if (k > 0 && k % Math.round(all / 4) === 0 && k < all) still(`6-round-${Math.round(4 * t)}`); }
}
if (film !== null) { fs.closeSync(film); console.log(`film: ${name}.rgb, ${w}x${h}, 30 pictures a second`); }
process.exit(0);
