/*
 * DOES A CLOUD TREMBLE while the view turns slowly by itself? The places of its dots kept for a few pictures (`kept.ts` `SWIFT.nets`) beside places reckoned anew each time: the same stand, the same moments, one switch.
 *   node Temp/NEBULA-LOOK/net-turn.cjs <out> [kind=birth|dark] [nth=0] [offs=1.6,0.9,0.4] [speeds=0.004,0.01,0.02 (radians a second)] [galaxy=0] [minute=24] [cycle=60]
 * For each: how much a picture is other than the one before (the mean light, of 255): the middle, the most, and the JERK, how much that itself changes from one picture to the next; cells there and back by more than 3 within half a second (a tremble); and how far the two ways are apart.
 * And a sheet: at the last speed the last picture of each way, and where they differ, eight times as bright.
 */
'use strict';
const fs = require('node:fs'), path = require('node:path'), { home, clouds, lookAt, ROOT } = require('../NEBULAE/fly.cjs'), { loader } = require('../NEBULAE/loader.cjs'), { png } = require('../NEBULAE/png.cjs');
const [out, ...rest] = process.argv.slice(2), opt = Object.fromEntries(rest.map((a) => a.split('='))), [W, H] = [600, 323], list = (k, or) => (opt[k] ?? or).split(',').map(Number), kind = opt.kind ?? 'birth', N = 300, cards = [];
/** One way through all stands: every picture's light, a byte a cell. */
function ride(nets) {
  const L = loader(ROOT), HP = L.of('starfieldplus/nebula/helper.ts'), K = L.of('starfieldplus/nebula/kept.ts'), line = [], films = [];
  if (K.SWIFT === undefined) throw new Error('no such switch here');
  K.SWIFT.nets = nets;
  HP.nebulaThread.start = () => { let ticks = 0; const said = [], helper = HP.makeHelper((m) => said.push(m), () => (ticks += 0.02)), it = { onmessage: null, onerror: null, onmessageerror: null, terminate() {}, postMessage: (m) => { const c = structuredClone(m); line.push(() => { helper.take(c); while (helper.more()) helper.goOn(); while (said.length > 0) it.onmessage?.({ data: said.shift() }); }); } }; return it; };
  const p = home(L, { w: W, h: H, minute: Number(opt.minute ?? 24), cycle: Number(opt.cycle ?? 60), which: Number(opt.galaxy ?? 0), changes: { cell: 4 } }), g = p.sky(), NOW = L.of('starfieldplus/sun-now.ts'), WH = L.of('starfieldplus/whereabouts.ts'), St = L.of('starfieldplus/sim.ts');
  const f = () => NOW.livedBy(g)?.f ?? Number(opt.minute ?? 24) / 60, all = clouds(p)(f()).filter((c) => c.kind === kind).sort((a, b) => b.size - a.size), c = all[Number(opt.nth ?? 0)]; if (c === undefined) throw new Error(`no such cloud: ${all.length} of that kind`);
  // (The sun nearest to it: from there out one stands so far off as is asked.)
  const near = g.systems.map((s, k) => [Math.hypot(s.x - c.x, s.y - c.y, s.z - c.z), k]).sort((a, b) => a[0] - b[0])[0][1];
  St.goTo(g, near, p.gv(), -1); for (let k = 0; k < 900 && (g.visit === null || g.visit.arrive < 1); k += 1) p.step(1000 / 60);
  const off = () => { const e = WH.galaxyCameraOf(g); return Math.hypot(e.x - c.x, e.y - c.y, e.z - c.z) / c.size; };
  for (const want of list('offs', '1.6,0.9,0.4')) {
    let zoom = g.visit.zoom, yaw = 0, pitch = 0; const hold = () => Object.assign(g.visit, { zoom, shown: zoom, yaw, pitch }), draw = () => { hold(); p.step(1000 / 60); hold(); p.draw(); while (line.length > 0) line.shift()(); };
    lookAt(p, c); [yaw, pitch] = [g.visit.yaw, g.visit.pitch];
    // (No nearer than the page lets one: from 1e-3 on one stood INSIDE the star, and its face filled the screen from one picture to the next: a flash of 19 of 255 that no visitor can meet, 2026-12-26.)
    let [lo, hi] = [0.5, 1e5]; for (let k = 0; k < 40; k += 1) { zoom = Math.sqrt(lo * hi); hold(); p.step(1); if (off() < want) lo = zoom; else hi = zoom; }
    for (let k = 0; k < 60 * 14; k += 1) draw();
    for (const speed of list('speeds', '0.004,0.01,0.02')) {
      for (let k = 0; k < 90; k += 1) { yaw += speed / 60; draw(); }
      const film = []; let was = null, top = 0; for (let k = 0; k < N; k += 1) { yaw += speed / 60; draw(); if (opt.leap === '1') { const now = p.keep(); if (was !== null) { let d = 0, up = 0; for (let i = 0; i < now.length; i += 1) for (const q of [0, 8, 16]) { const e = ((now[i] >>> q) & 255) - ((was[i] >>> q) & 255); d += Math.abs(e); up += e; } d /= 3 * now.length; if (d > top) { top = d; (globalThis.__leaps ??= {})[`${nets}|${want}|${speed}`] = { k, d, up: up / 3 / now.length, a: was, b: now, seen: JSON.stringify(L.of('starfieldplus/nebula/live.ts').NEBULAE_SEEN), tick: f() * 512, clouds: clouds(p)(f()).filter((q) => { const e = WH.galaxyCameraOf(g); return Math.hypot(e.x - q.x, e.y - q.y, e.z - q.z) < 1.3 * q.size; }).map((q) => q.kind).join() }; } } was = now; } film.push(Uint8Array.from(p.px, (q) => 0.3 * (q & 255) + 0.59 * ((q >>> 8) & 255) + 0.11 * ((q >>> 16) & 255))); }
      films.push({ want, off: off(), speed, film, last: p.keep(), seen: { ...L.of('starfieldplus/nebula/live.ts').NEBULAE_SEEN } });
    }
  }
  return films;
}
const told = (film) => {
  const by = []; let back = 0; const last = new Float32Array(W * H), when = new Int32Array(W * H).fill(-999);
  for (let k = 1; k < film.length; k += 1) { let s = 0; for (let i = 0; i < W * H; i += 1) { const d = film[k][i] - film[k - 1][i]; s += Math.abs(d); if (Math.abs(d) > 3) { if (d * last[i] < 0 && k - when[i] <= 30) back += 1; last[i] = d; when[i] = k; } } by.push(s / (W * H)); }
  const sorted = [...by].sort((a, b) => a - b), jerk = by.slice(1).reduce((z, v, k) => z + Math.abs(v - by[k]), 0) / (by.length - 1);
  return { mid: sorted[by.length >> 1], most: sorted[by.length - 1], jerk, back: back / by.length };
};
const [on, no] = [ride(true), ride(false)];
on.forEach((a, k) => { const b = no[k], [s, t] = [told(a.film), told(b.film)]; let [apart, most] = [0, 0]; for (let n = 0; n < N; n += 1) for (let i = 0; i < W * H; i += 1) { const d = Math.abs(a.film[n][i] - b.film[n][i]); apart += d; if (d > most) most = d; }
  if (Math.abs(a.off - a.want) > 0.05) console.log(`TURN ${kind}: ${a.want} can't be had from its nearest sun, stood at ${a.off.toFixed(2)}`);
  const say = (q) => `middle ${q.mid.toFixed(3)}, most ${q.most.toFixed(3)}, jerk ${q.jerk.toFixed(4)}, there and back ${q.back.toFixed(1)}`;
  console.log(`TURN ${kind} ${a.off.toFixed(2)} off, ${a.speed} a second: KEPT ${say(s)} | ANEW ${say(t)} | apart ${(apart / N / W / H).toFixed(3)} on the mean, ${most} at most; clouds drawn ${a.seen.drawn}, within ${a.seen.within}`);
  if (a.speed === list('speeds', '0.004,0.01,0.02').at(-1)) { const map = new Uint32Array(W * H); for (let i = 0; i < W * H; i += 1) { const q = Math.min(255, 8 * Math.abs(a.film[N - 1][i] - b.film[N - 1][i])); map[i] = (0xff000000 | (q << 16) | (q << 8) | q) >>> 0; } cards.push(a.last, b.last, map); } });
if (globalThis.__leaps) { const two = []; for (const [k, q] of Object.entries(globalThis.__leaps)) if (k.startsWith('true')) { console.log(`LEAP ${kind} ${k}: picture ${q.k}, ${q.d.toFixed(2)} of 255 (${q.up > 0 ? 'brighter' : 'darker'} by ${Math.abs(q.up).toFixed(2)}), tick ${q.tick.toFixed(1)}, round one: ${q.clouds || 'none'}; ${q.seen}`); if (q.d > 1) two.push(q.a, q.b); } if (two.length > 0) { fs.mkdirSync(out, { recursive: true }); png(path.join(out, `leap-${kind}.png`), two, 2, W, H, 1, 0xff404040); } }
fs.mkdirSync(out, { recursive: true }); png(path.join(out, `net-${kind}.png`), cards, 3, W, H, 1, 0xff404040); process.exit(0);
