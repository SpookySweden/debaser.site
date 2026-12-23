/*
 * NEBULA BODY: the film. The whole picture (every cloud, star and world), the same zoom, the same galaxy, the same star, for each way of drawing the clouds.
 *   node Temp/nebula-body/film.cjs <out> name=before [on=0|1] [cure=stay,ownhollow] [cell=4] [screen=1920x1080] [every=9]
 * Writes <name>.rgb (30 pictures a second) and <name>.json (its size and how many). The sun flown to is the same with `on=1`: it is chosen from the live clouds.
 */
const fs = require('node:fs');
const path = require('node:path');
const { CURES, CURES3, ROOT, home, loader, lookAt } = require('./world.cjs');
const [out, ...rest] = process.argv.slice(2), opt = Object.fromEntries(rest.map((a) => a.split('=')));
const cell = Number(opt.cell ?? 4), [w, h] = (opt.screen ?? '1920x1080').split('x').map((n) => Math.floor(Number(n) / cell)), on = opt.on === '1', every = Number(opt.every ?? 9);
const L = loader(opt.tree === 'fix' ? require('./fixtree.cjs')() : opt.tree === 'proto' ? require('./proto.cjs')(opt.parts?.split(',')) : opt.tree ?? ROOT, (opt.cure ?? '').split(',').filter(Boolean).flatMap((k) => (on ? CURES3 : CURES)[k]));
const Y = L.of('starfieldplus/nebula/live.ts'), N = L.of('starfieldplus/nebulae.ts'), H = L.of('starfieldplus/nebula/helper.ts'), Z = L.of('starfieldplus/framing.ts');
let clock = 0, hand = null, given = [];
const line = [], lag = Number(opt.lag ?? 0.25);
H.nebulaThread.start = () => {
  const answers = [], helper = H.makeHelper((m) => answers.push(m), () => Number(process.hrtime.bigint()) / 1e6);
  const tell = () => { while (answers.length > 0) it.onmessage?.({ data: answers.shift() }); };
  hand = () => { for (let k = 0; k < 2 && helper.more(); k += 1) helper.goOn(); tell(); };
  const it = { onmessage: null, onerror: null, terminate() {}, postMessage: (m) => { const free = Math.max(clock, line.at(-1)?.at ?? 0); line.push({ at: free + (m.type === 'look' ? lag : 0.1), go: () => { helper.take(m); tell(); } }); } };
  return it;
};
Y.NEBULAE.on = false;
const drawClouds = N.drawClouds;
N.drawClouds = (...a) => { if (!Y.NEBULAE.on) given = a[4]; return drawClouds(...a); };
const p = home(L, { w, h, minute: Number(opt.minute ?? 24), cycle: Number(opt.cycle ?? 60), which: Number(opt.which ?? 0), changes: { cell } }), g = p.sky();
fs.mkdirSync(out, { recursive: true });
// (`stills=90,210`: only those pictures, as one sheet, and what the clouds were doing in each; no film.)
const stills = (opt.stills ?? '').split(',').filter(Boolean).map(Number), cards = [];
const film = stills.length > 0 ? null : fs.openSync(path.join(out, `${opt.name}.rgb`), 'w');
let [n, kept, held] = [0, 0, null];
const row = Buffer.alloc(w * h * 3);
const frame = (keep = true) => {
  if (held !== null) g.visit.yaw = held;
  p.step(1000 / 60);
  clock += 1 / 60;
  while (line.length > 0 && line[0].at <= clock) line.shift().go();
  hand?.();
  p.draw();
  n += 1;
  if (!keep || n % 2 !== 0) return;
  if (stills.length > 0) {
    if (stills.includes(kept)) { cards.push(p.keep()); console.log(`${opt.name} ${kept}: ${JSON.stringify(Y.NEBULAE_SEEN)} ${Y.SAY?.() ?? ''}`); }
    kept += 1;
    if (kept > Math.max(...stills)) { require('../NEBULAE/png.cjs').png(path.join(out, `stills-${opt.name}.png`), cards, Number(opt.cols ?? 3), w, h, 1, 0xff0a0a0a); process.exit(0); }
    return;
  }
  const px = p.keep();
  for (let i = 0; i < px.length; i += 1) { row[i * 3] = px[i] & 255; row[i * 3 + 1] = (px[i] >>> 8) & 255; row[i * 3 + 2] = (px[i] >>> 16) & 255; }
  fs.writeSync(film, row);
  kept += 1;
};
for (let k = 0; k < 90; k += 1) frame(false);
// The very clouds and suns `body.cjs` measures.
const beside = (c, from, to) => { let best = [Infinity, -1]; g.systems.forEach((s, k) => { const off = Math.hypot(s.x - c.x, s.y - c.y, s.z - c.z) / c.r; if (off > from && off < to && Math.abs(off - (from + to) / 2) < best[0]) best = [Math.abs(off - (from + to) / 2), k]; }); return best[1]; };
const it = given.filter((c) => c.kind === 'lit' && c.unbent !== true).map((c) => ({ c, out: beside(c, 1.4, 3), in: beside(c, -1, 0.55), heart: Math.hypot(c.x, c.z) / c.r })).filter((q) => q.out >= 0 && q.in >= 0 && q.heart > 2.5).sort((a, b) => b.c.r * (b.c.strength ?? 1) - a.c.r * (a.c.strength ?? 1))[Number(opt.nth ?? 0)];
// (`pick=new`: one of the NEW clouds, worked out from the galaxy alone, so it is the same star whichever clouds are drawn: the greatest with a sun well inside it, away from the heart.)
if (opt.pick === 'new') {
  const all = require('../NEBULAE/fly.cjs').clouds(p)(Number(opt.minute ?? 24) / 60).filter((n) => n.kind === 'birth').map((n) => ({ x: n.x, y: n.y, z: n.z, r: n.size, seed: n.seed }));
  const best = all.map((c) => ({ c, out: beside(c, 1.4, 3), in: beside(c, -1, 0.55), heart: Math.hypot(c.x, c.z) / c.r })).filter((q) => q.out >= 0 && q.in >= 0 && q.heart > 4).sort((a, b) => b.c.r - a.c.r)[Number(opt.nth ?? 0)];
  Object.assign(it, best);
  console.log(`${opt.name}: the new cloud ${best.c.seed}, size ${best.c.r.toFixed(0)}, star ${best.in} in it and ${best.out} beside it`);
}
Y.NEBULAE.on = on;
const most = () => Z.zoomMost(g, g.visit, p.gv()) ** Number(opt.far ?? 0.9);
const wait = (s, keep) => { for (let k = 0; k < s * 60; k += 1) frame(keep); };
const roll = (way, enough) => { for (let k = 0; k < 1500; k += 1) { if (k % every === 0) p.act(way); frame(); if (enough()) return; } };
const along = () => L.of('starfieldplus/faraway.ts').farNow.along;
for (const star of (opt.stars ?? 'in,out').split(',')) {
  p.P.goTo(g, it[star], p.gv());
  for (let k = 0; k < 1500 && !(g.visit?.arrive >= 1); k += 1) frame(false);
  g.visit.zoom = g.visit.shown = most();
  held = null;
  lookAt(p, it.c);
  // (Straight at the cloud a sun in it is before its middle: a little aside, so its whole is seen as you come.)
  held = g.visit.yaw;
  wait(3, false);
  wait(0.8);
  roll('wheel-in', () => along() >= 0.97);
  wait(1.2);
  roll('wheel-out', () => g.visit.shown >= most() * 0.9);
  wait(0.5);
  held = null;
}
// (`parts=...,tally`: what each picture of the greatest cloud was made from.)
if (globalThis.__looks) { const L0 = globalThis.__looks, by = {}; for (const q of L0) by[q.name] = Math.max(by[q.name] ?? 0, q.all ? 0 : q.cells * (q.off < 1.7 ? 10 : 1)); const names = Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 6).map((q) => q[0]); for (const q of L0) if (names.includes(q.name) || q.all) { const n = q.from ? Math.hypot(...q.from) : 1, e = Math.hypot(...q.eye); console.log(`LOOK ${names.indexOf(q.name)} ${q.name.slice(0, 14)}${q.all ? ' sky' : ''} t ${q.t.toFixed(1)} off ${q.off} ${q.why === 2 ? 'READY' : q.why === 1 ? 'next' : 'need ' + q.need} dots ${q.dots} side ${q.side} on ${q.on} age ${q.age.toFixed(4)} from ${q.from ? n.toFixed(2) + ' way ' + q.from.map((v) => (v / n).toFixed(2)).join(',') : '-'} you way ${q.eye.map((v) => (v / e).toFixed(2)).join(',')} look ${q.looks.map((v) => v.toFixed(2)).join(',')}`); } }
fs.closeSync(film);
fs.writeFileSync(path.join(out, `${opt.name}.film.json`), JSON.stringify({ w, h, kept }));
console.log(`${opt.name}: ${kept} pictures of ${w} x ${h}`);
process.exit(0);
