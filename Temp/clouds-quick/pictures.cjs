/* eslint-disable */
/*
 * WHOLE PICTURES OF TODAY'S PAGE with the kernel and without, the very same moment and place, the helper answering at once: how many cells are others, and by how much. No browser.
 *   node Temp/clouds-quick/pictures.cjs <out folder> scene=<n> [size=480x258,600x323] [layers=natural,gases,heat] [main=<main's folder: also that the switch off is main, cell for cell>] [list=1]
 * Each scene from outside, at the rim, by the star (or as near its middle as a sun lets one). Writes <scene>.json and the pictures; `pictures-told.cjs` makes the table and the sheets.
 */
const fs = require('node:fs'), path = require('node:path'), [out, ...rest] = process.argv.slice(2), opt = Object.fromEntries(rest.map((a) => a.split('='))), ROOT = path.join(__dirname, '..', '..');
const SCENES = [
  { name: 'star-birth', which: 0, minute: 24, pick: (all) => all.filter((n) => n.kind === 'birth' && n.suns.length <= 2).sort((a, b) => b.size - a.size)[0] },
  { name: 'several suns', which: 0, minute: 24, pick: (all) => all.filter((n) => n.kind === 'birth').sort((a, b) => b.suns.length - a.suns.length)[0] },
  { name: 'star-birth of galaxy 1', which: 1, minute: 24, pick: (all) => all.filter((n) => n.kind === 'birth').sort((a, b) => b.size - a.size)[0] },
  { name: 'dark', which: 0, minute: 24, pick: (all) => all.filter((n) => n.kind === 'dark').sort((a, b) => b.size - a.size)[0] },
  { name: 'dark of galaxy 2', which: 2, minute: 24, pick: (all) => all.filter((n) => n.kind === 'dark').sort((a, b) => b.size - a.size)[1] },
  { name: 'veil', which: 0, minute: 24, pick: (all) => all.find((n) => n.kind === 'reflection') },
  { name: 'by a dead sun', which: 2, dead: 20, pick: (all) => all.find((n) => n.seed === 1167491264) },
  { name: 'shell', which: 0, minute: 24, pick: (all) => all.find((n) => n.kind === 'planetary') },
  { name: 'blast', which: 0, minute: 24, pick: (all) => all.find((n) => n.kind === 'remnant') },
];
/** Blocks, made once for all sides (the kernel has no part in making them). */
const BLOCKS = new Map();
function side(tree, today, scene, [w, h], layer) {
  const { home, clouds, lookAt } = require(path.join(tree, 'Temp', 'NEBULAE', 'fly.cjs')), { loader } = require(path.join(tree, 'Temp', 'NEBULAE', 'loader.cjs')), L = loader(tree), H = L.of('starfieldplus/nebula/helper.ts'), Y = L.of('starfieldplus/nebula/live.ts'), NOW = L.of('starfieldplus/sun-now.ts'), W = L.of('starfieldplus/whereabouts.ts');
  if (today !== null) L.of('starfieldplus/nebula/looking.ts').LOOKS.today = today;
  const MK = L.of('starfieldplus/nebula/makers.ts'), own = MK.makeNebula, say = []; let hand = null, only = null, seenIn = '';
  MK.makeNebula = function* (m) { const key = JSON.stringify(m); if (!BLOCKS.has(key)) BLOCKS.set(key, yield* own(m)); return structuredClone(BLOCKS.get(key)); };
  H.nebulaThread.start = () => { let t = 0; const helper = H.makeHelper((m) => say.push(m), () => (t += 0.02)), it = { onmessage: null, onerror: null, terminate() {}, postMessage: (m) => { if (m.type === 'look') seenIn = L.of('seeing/layers.ts').SEEING.layer; if (m.type === 'make' && !m.block.name.includes(only)) return; helper.take(m); } }; hand = () => { for (let k = 0; k < 400 && helper.more(); k += 1) helper.goOn(); while (say.length > 0) it.onmessage?.({ data: say.shift() }); }; return it; };
  const t0 = Date.now(), tell = (what) => { if (opt.watch === '1') console.log(`  ${((Date.now() - t0) / 1000).toFixed(1)} s ${what}`); }, p = home(L, { w, h, minute: scene.minute ?? 24, cycle: 60, which: scene.which, changes: { cell: 4 } }), g = p.sky();
  // (Its way of seeing is not one of the knobs, so `parseValues` leaves it out.)
  p.v.layer = layer;
  for (let k = 0; k < 400 && NOW.livedBy(g) === null; k += 1) p.step();
  if (scene.dead !== undefined) { const { book } = NOW.livedBy(g); p.clock.ms += ((book.dies[scene.dead] + 24) / 1200 - NOW.livedBy(g).f) * 3_600_000; p.step(16); }
  const all = clouds(p)(NOW.livedBy(g)?.f ?? (scene.minute ?? 24) / 60);
  if (opt.list === '1') { console.log(`galaxy ${scene.which}:`, all.map((n) => `${n.kind} ${n.seed} size ${n.size.toFixed(0)} suns ${n.suns.length} age ${n.age.toFixed(2)}`).join('; ')); return null; }
  const it = scene.pick(all);
  if (it === undefined) return { none: true };
  // (Only this one is made fine; the others beside it stay as coarse as their first picture, on every side alike.)
  only = String(it.seed);
  // (Of the suns in it the hottest near its middle: that is where one flies.)
  const near = g.systems.map((s, k) => [Math.hypot(s.x - it.x, s.y - it.y, s.z - it.z) / it.size, k]).sort((a, b) => a[0] - b[0]), sun = scene.dead ?? near[0][1], eye = () => { const e = W.galaxyCameraOf(g); return Math.hypot(e.x - it.x, e.y - it.y, e.z - it.z) / it.size; };
  L.of('starfieldplus/sim.ts').goTo(g, sun, p.gv(), -1);
  for (let k = 0; k < 900 && (g.visit === null || g.visit.arrive < 1); k += 1) p.step(1000 / 60);
  const shots = []; tell('there');
  for (const [place, off] of [['from outside', 2.2], ['at the rim', 1.02], ['by the star', 0]]) {
    let zoom = off === 0 ? 1.2 : 200;
    if (off > 0) for (let k = 0; k < 40; k += 1) { Object.assign(g.visit, { zoom, shown: zoom }); lookAt(p, it, 0.25); p.step(1); zoom *= Math.min(4, Math.max(0.25, off / eye())); }
    for (let k = 0; k < 44; k += 1) { Object.assign(g.visit, { zoom, shown: zoom }); if (off > 0) lookAt(p, it, 0.25); p.step(1000 / 12); hand?.(); p.draw(); hand?.(); if (k % 16 === 0) tell(`${place} ${k}: ${Y.NEBULAE_SEEN.looks} looks and makings out`); }
    shots.push({ place, off: eye(), px: p.keep(), seen: { ...Y.NEBULAE_SEEN }, layer: seenIn });
    if (shots.at(-1).layer !== layer) throw new Error(`seen in ${shots.at(-1).layer} and not in ${layer}`);
  }
  return { shots, name: `${it.kind} ${it.seed}, ${it.suns.length} suns` };
}
module.exports = { SCENES };
if (require.main === module) {
  fs.mkdirSync(out, { recursive: true });
  const n = Number(opt.scene), scene = SCENES[n], rows = [];
  if (opt.list === '1') { for (const which of [0, 1, 2]) side(ROOT, false, { which, pick: () => undefined }, [480, 258], 'natural'); process.exit(0); }
  for (const size of (opt.size ?? '480x258,600x323').split(',')) for (const layer of (opt.layers ?? 'natural,gases,heat').split(',')) {
    const wh = size.split('x').map(Number), plain = side(ROOT, false, scene, wh, layer);
    if (plain.none) { console.log(`${scene.name}: no such cloud stands there`); process.exit(0); }
    const quick = side(ROOT, true, scene, wh, layer), own = opt.main === undefined ? null : side(path.resolve(opt.main), null, scene, wh, layer);
    plain.shots.forEach((s, k) => {
      const q = quick.shots[k]; let [others, over3, over8, most, sum, isMain] = [0, 0, 0, 0, 0, 0];
      for (let i = 0; i < s.px.length; i += 1) { if (own !== null && own.shots[k].px[i] !== s.px[i]) isMain += 1; if (s.px[i] === q.px[i]) continue; const d = Math.max(...[0, 8, 16].map((b) => Math.abs(((s.px[i] >>> b) & 255) - ((q.px[i] >>> b) & 255)))); others += 1; sum += d; if (d > 3) over3 += 1; if (d > 8) over8 += 1; most = Math.max(most, d); }
      const row = { scene: scene.name, cloud: plain.name, size, layer, place: s.place, off: s.off, cells: s.px.length, others, over3, over8, most, mean: sum / s.px.length, notMain: own === null ? null : isMain, within: s.seen.within, clouds: s.seen.clouds }; rows.push(row);
      const file = path.join(out, `${n}-${size}-${layer}-${k}`); fs.writeFileSync(`${file}.plain`, Buffer.from(s.px.buffer)); fs.writeFileSync(`${file}.quick`, Buffer.from(q.px.buffer));
      console.log(`${scene.name} (${plain.name}) ${size} ${layer} ${s.place} (${s.off.toFixed(2)}): ${others} of ${s.px.length} cells others (${((100 * others) / s.px.length).toFixed(2)}%), ${over3} by more than 3, ${over8} by more than 8, at the most ${most} of 255${own === null ? '' : `; switch off and main: ${isMain} others`}`);
    });
  }
  fs.writeFileSync(path.join(out, `${n}.json`), JSON.stringify(rows));
}
