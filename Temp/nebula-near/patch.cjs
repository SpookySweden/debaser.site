/*
 * A PATCH OF A TRUTH, as fine as the page's own cells, with any number of the law changed: to try a law in seconds (scenes: `haze.cjs`).
 *   node Temp/nebula-near/patch.cjs <out.png> at=<cloud>:<stop>:x,y,w,h[;...] [law=calm:0,spent:1.1,rims:1[;...]] [big=2]     a column for each place, a row for each law (`march.ts` NEARER; LOOK as L.name)
 */
const fs = require('node:fs'), path = require('node:path'), v8 = require('node:v8'), { spawn } = require('node:child_process'), { ROOT, loader } = require('../nebula-body/world.cjs'), { png } = require('../NEBULAE/png.cjs');
const [out, ...rest] = process.argv.slice(2), opt = Object.fromEntries(rest.map((a) => a.split('=')));
const places = opt.at.split(';').map((q) => { const [g, k, box] = q.split(':'); return { g, k: Number(k), box: box.split(',').map(Number) }; }), laws = (opt.law ?? '').split(';');
if (opt.one !== undefined) {
  const [l, n] = opt.one.split(',').map(Number), L = loader(ROOT), of = (f) => L.of(`starfieldplus/nebula/${f}.ts`), M = of('march'), { g, k, box: [x0, y0, w, h] } = places[n];
  for (const q of laws[l].split(',').filter(Boolean)) { const [name, v] = q.split(':'); if (name.startsWith('L.')) M.LOOK[name.slice(2)] = Number(v); else M.NEARER[name] = Number(v); }
  const s = v8.deserialize(fs.readFileSync(path.join(ROOT, `Temp/shots/near/haze/scene-${g}.v8`)))[k], c = s.eye, f = c.focal, [W, H] = [600, 323], K = of('kept'), A = of('air');
  let tile = null;
  const helper = of('helper').makeHelper((m) => { if (m.type === 'seen') [tile] = m.tiles; }, () => 0);
  helper.take({ type: 'look', id: 1, parts: [{ block: { name: 't', side: 96, making: s.making }, age: s.age, on: s.on, x: c.x, y: c.y, z: c.z }], frames: [{ nx: c.fx, ny: c.fy, nz: c.fz, rx: c.rx, ry: c.ry, rz: c.rz, ux: c.ux, uy: c.uy, uz: c.uz, plane: 0, left: (x0 - W / 2) / f, low: (H / 2 - y0 - h) / f, wide: w / f, high: h / f, w, h }], inks: s.inks, long: 1, law: { near: true, inside: true, dark: false, cell: 1 / f } });
  const V = of('volume'), q_ = V.finish(of('makers').makeNebula({ ...s.making, side: 96 })); V.finish(V.lightVolume(q_, s.age, (n_) => s.on[n_]));
  const sets = M.eyeSets(M.brightRound(q_, s.on), c.x, c.y, c.z);
  const sheet = new Int32Array(w * h), stack = new Int32Array(w * h), off = Math.hypot(c.x, c.y, c.z);
  for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) { const at = (h - 1 - j) * w + i; stack[j * w + i] = tile.under[at] | ((tile.over[at] >>> 24) << 24); }
  A.layAir(sheet, stack, w, h, c, null, 0, 1, { tones: K.tonesFor(off, M.insideAt(off), s.inks.expose, false, sets), ground: s.ground & 0xffffff, light: 1, hides: 1, least: 0, most: 256, big: 0, levels: 16, scatter: K.WHICH, veil: 0x01000000, reds: 0x02000000 });
  fs.writeFileSync(`${out}.${l}.${n}`, Buffer.from(Uint32Array.from(sheet, (q) => ((q & 0xffffff) === 0 ? s.ground : (q & 0xffffff) | 0xff000000) >>> 0).buffer));
  process.exit(0);
}
(async () => {
  const jobs = laws.flatMap((_, l) => places.map((__, n) => `${l},${n}`));
  await Promise.all(Array.from({ length: Number(opt.jobs ?? 3) }, async () => { for (let j; (j = jobs.shift()) !== undefined; ) await new Promise((done, no) => spawn(process.execPath, [__filename, ...process.argv.slice(2), `one=${j}`], { stdio: 'inherit' }).on('exit', (c) => (c === 0 ? done() : no(new Error(j))))); }));
  const all = laws.flatMap((_, l) => places.map((__, n) => { const f = `${out}.${l}.${n}`, b = fs.readFileSync(f); fs.unlinkSync(f); return new Uint32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); })), [, , w, h] = places[0].box;
  png(out, all, places.length, w, h, Number(opt.big ?? 2), 0);
  laws.forEach((l, i) => console.log(`${(l || 'as it is').padEnd(40)} ${places.map((_, n) => { const px = all[i * places.length + n], v = [...px].map((q) => 0.3 * (q & 255) + 0.59 * ((q >>> 8) & 255) + 0.11 * ((q >>> 16) & 255)).sort((a, b) => a - b), t = v.length / 5 | 0; return `${(v.slice(0, t).reduce((a, b) => a + b, 0) / t).toFixed(1)}/${(v.slice(-t).reduce((a, b) => a + b, 0) / t).toFixed(1)}`; }).join('  ')}`));
})().catch((e) => { console.error(e); process.exit(1); });
