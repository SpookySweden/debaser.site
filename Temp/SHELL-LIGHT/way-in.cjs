/* ON THE WAY IN: a real dead sun in a real cloud by the site's own engine, from far out of its cloud to its own worlds, the light of its bare heart off (left) and on (right).
     node Temp/SHELL-LIGHT/way-in.cjs <out.png> <which galaxy> <sun> <cloud's seed> */
'use strict';
const sharp = require('sharp'), { loader } = require('../NEBULAE/loader.cjs'), { home, ROOT } = require('../NEBULAE/fly.cjs');
const [out, which, sun, seed] = [process.argv[2], ...process.argv.slice(3).map(Number)], [W, H] = [480, 270], OFFS = [4, 3, 2.2, 1.6, 1, 0.5, 0.12];
function ride(on) {
  const L = loader(ROOT), HP = L.of('starfieldplus/nebula/helper.ts'), line = []; L.of('cyclical/dead-lamps.ts').DEAD_LAMPS.on = on;
  HP.nebulaThread.start = () => { const said = [], helper = HP.makeHelper((m) => said.push(m), () => 0), it = { onmessage: null, onerror: null, onmessageerror: null, terminate() {}, postMessage: (m) => line.push(() => { helper.take(structuredClone(m)); while (helper.more()) helper.goOn(); while (said.length > 0) it.onmessage?.({ data: said.shift() }); }) }; return it; };
  const p = home(L, { w: W, h: H, minute: 24, cycle: 60, which, changes: { cell: 4, colours: 'true' } }), g = p.sky(), NOW = L.of('starfieldplus/sun-now.ts'), St = L.of('starfieldplus/sim.ts'), WH = L.of('starfieldplus/whereabouts.ts'), go = (n) => { for (let k = 0; k < n; k += 1) { p.step(1000 / 60); p.draw(); while (line.length > 0) line.shift()(); } };
  for (let k = 0; k < 400 && NOW.livedBy(g) === null; k += 1) p.step(); const { book } = NOW.livedBy(g), s = g.systems[sun];
  // (Its heart at its height: the clock put to that hour.)
  p.clock.ms += ((book.dies[sun] + 27) / 1200 - NOW.livedBy(g).f) * 3_600_000; p.step(16); go(4);
  const cloud = L.of('cyclical/nebula-deal.ts'), all = require('../NEBULAE/fly.cjs').clouds(p)(NOW.livedBy(g).f).find((n) => n.seed === seed); void cloud; if (all === undefined) throw new Error('that cloud does not stand then');
  St.goTo(g, sun, p.gv(), -1); const back = [s.x - all.x, s.y - all.y, s.z - all.z], l = Math.hypot(...back) || 1, yaw = Math.atan2(-back[0] / l, -back[2] / l) + 0.9, far = () => { const e = WH.galaxyCameraOf(g); return Math.hypot(s.x - e.x, s.y - e.y, s.z - e.z); };
  const hold = (zoom) => { if (g.visit !== null) Object.assign(g.visit, { zoom, shown: zoom, yaw, pitch: -0.35 }); }; for (let k = 0; k < 400 && (k < 10 || g.visit === null || g.visit.arrive < 1); k += 1) { hold(300); p.step(1000 / 60); }
  console.log(`WAY its suns: ${all.suns.map((k) => `${k} heat ${g.systems[k].heat.toFixed(2)} born ${book.born[k]} dies ${book.dies[k]} end ${book.end[k]}, ${(Math.hypot(g.systems[k].x - s.x, g.systems[k].y - s.y, g.systems[k].z - s.z) / all.size).toFixed(2)} from it`).join('; ')}; now step ${(NOW.livedBy(g).f * 1200).toFixed(0)}`);
  const shots = []; let zoom = 3000; for (let k = 0; k < 60; k += 1) { hold(zoom); p.step(1); } for (const off of OFFS) { for (let k = 0; k < 40; k += 1) { hold(zoom); p.step(1); const d = far(); zoom *= Math.min(4, Math.max(0.25, (off * all.size) / d)); } for (let k = 0; k < 420; k += 1) { hold(zoom); go(1); }
    const px = p.keep(), light = px.reduce((q, c) => q + (c & 255) + ((c >>> 8) & 255) + ((c >>> 16) & 255), 0) / (3 * px.length); shots.push({ px, off: far() / all.size, light, seen: { ...L.of('starfieldplus/nebula/live.ts').NEBULAE_SEEN } }); }
  return { shots, f: NOW.livedBy(g).f * 60 };
}
(async () => {
  const [a, b] = [ride(false), ride(true)], parts = [], B = 2;
  for (const [k, off] of OFFS.entries()) for (const [c, q] of [a, b].entries()) { const { px } = q.shots[k], raw = Buffer.alloc(W * H * 3); px.forEach((v, i) => { raw[i * 3] = v & 255; raw[i * 3 + 1] = (v >>> 8) & 255; raw[i * 3 + 2] = (v >>> 16) & 255; }); parts.push({ input: await sharp(raw, { raw: { width: W, height: H, channels: 3 } }).resize(W * B, H * B, { kernel: 'nearest' }).png().toBuffer(), left: c * (W * B + 10), top: k * (H * B + 10) }); if (c === 0) console.log(`WAY ${off} sizes from it (${a.shots[k].off.toFixed(2)}, ${b.shots[k].off.toFixed(2)}): the picture's light ${a.shots[k].light.toFixed(2)} without, ${b.shots[k].light.toFixed(2)} with; clouds ${b.shots[k].seen.clouds}, within ${b.shots[k].seen.within}, minute ${b.f.toFixed(2)}`); }
  await sharp({ create: { width: 2 * W * B + 10, height: OFFS.length * (H * B + 10), channels: 3, background: '#000' } }).composite(parts).png().toFile((require('node:fs').mkdirSync(require('node:path').dirname(out), { recursive: true }), out)); process.exit(0);
})();
