/*
 * A PATCH OF A TRUTH, as fine as the page's own cells, with any number of the law changed: to try a law in seconds (scenes: `haze.cjs`).
 *   node Temp/nebula-near/patch.cjs <out.png> at=<cloud>:<stop>:x,y,w,h[;...] [law=calm:0,spent:1.1,rims:1[;...]] [big=2]     a column for each place, a row for each law (`march.ts` NEARER; LOOK as L.name; `makers.ts` EDDY as E.name; age:0.3: the cloud at another age; `kept.ts` INK as I.name; kernel:0: by the plain text of the look, for a number the kernel doesn't know)
 */
const fs = require('node:fs'), path = require('node:path'), v8 = require('node:v8'), { spawn } = require('node:child_process'), { ROOT, loader } = require('../nebula-body/world.cjs'), { png } = require('../NEBULAE/png.cjs');
const [out, ...rest] = process.argv.slice(2), opt = Object.fromEntries(rest.map((a) => a.split('=')));
const places = opt.at.split(';').map((q) => { const [g, k, box] = q.split(':'); return { g, k: Number(k), box: box.split(',').map(Number) }; }), laws = (opt.law ?? '').split(';');
if (opt.one !== undefined) {
  const [l, n] = opt.one.split(',').map(Number), L = loader(ROOT), of = (f) => L.of(`starfieldplus/nebula/${f}.ts`), M = of('march'), { g, k, box: [x0, y0, w, h] } = places[n];
  for (const q of laws[l].split(',').filter(Boolean)) { const [name, v] = q.split(':'); if (name === 'age') continue; if (name === 'kernel') { of('looking').LOOKS.kernel = v !== '0'; continue; } if (name.startsWith('I.')) { of('kept').INK[name.slice(2)] = Number(v); continue; } if (name.startsWith('L.')) M.LOOK[name.slice(2)] = Number(v); else if (name.startsWith('E.')) of('makers').EDDY[name.slice(2)] = Number(v); else M.NEARER[name] = Number(v); }
  const s = v8.deserialize(fs.readFileSync(path.join(ROOT, `Temp/shots/near/haze/scene-${g}.v8`)))[k], age_ = laws[l].split(',').find((q) => q.startsWith('age:')), c = s.eye, f = c.focal, [W, H] = [600, 323], K = of('kept'), A = of('air');
  if (l === 0) console.log(`SUNS cloud ${g}: ${s.making.lamps.map((q, n_) => `heat ${q.heat.toFixed(2)} power ${q.power.toFixed(2)}${s.on[n_] ? "" : " (out)"}`).join(", ")}`);
  if (age_ !== undefined) s.age = Number(age_.slice(4));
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
/** How much the light differs from a block of 6 cells to the next, in 100 of what it is: in the middle of the patch, and round it. */
const rough = (px, w, h) => { const B = 6, [bw, bh] = [Math.floor(w / B), Math.floor(h / B)], b = Float64Array.from({ length: bw * bh }, (_, k) => { let sum = 0; for (let y = 0; y < B; y += 1) for (let x = 0; x < B; x += 1) { const q = px[(Math.floor(k / bw) * B + y) * w + (k % bw) * B + x]; sum += (0.3 * (q & 255) + 0.59 * ((q >>> 8) & 255) + 0.11 * ((q >>> 16) & 255)) / 36; } return sum; }), got = [[0, 0], [0, 0]]; for (let y = 0; y + 1 < bh; y += 1) for (let x = 0; x + 1 < bw; x += 1) { const k = y * bw + x, mid = Math.hypot((x - bw / 2) / bw, (y - bh / 2) / bh) < 0.25 ? 0 : 1; if (b[k] < 14) continue; got[mid][0] += Math.abs(b[k] - b[k + 1]) + Math.abs(b[k] - b[k + bw]); got[mid][1] += 2 * b[k]; } return got.map(([d, l]) => (l > 0 ? (100 * d) / l : 0)); };
(async () => {
  const jobs = laws.flatMap((_, l) => places.map((__, n) => `${l},${n}`));
  await Promise.all(Array.from({ length: Number(opt.jobs ?? 3) }, async () => { for (let j; (j = jobs.shift()) !== undefined; ) await new Promise((done, no) => spawn(process.execPath, [__filename, ...process.argv.slice(2), `one=${j}`], { stdio: 'inherit' }).on('exit', (c) => (c === 0 ? done() : no(new Error(j))))); }));
  const all = laws.flatMap((_, l) => places.map((__, n) => { const f = `${out}.${l}.${n}`, b = fs.readFileSync(f); fs.unlinkSync(f); return new Uint32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); })), [, , w, h] = places[0].box;
  png(out, all, places.length, w, h, Number(opt.big ?? 2), 0);
  laws.forEach((l, i) => console.log(`${(l || 'as it is').padEnd(40)} ${places.map((_, n) => { const px = all[i * places.length + n], v = [...px].map((q) => 0.3 * (q & 255) + 0.59 * ((q >>> 8) & 255) + 0.11 * ((q >>> 16) & 255)).sort((a, b) => a - b), t = v.length / 5 | 0; return `${(v.slice(0, t).reduce((a, b) => a + b, 0) / t).toFixed(1)}/${(v.slice(-t).reduce((a, b) => a + b, 0) / t).toFixed(1)} rough ${rough(px, w, h).map((q) => q.toFixed(0)).join("|")}`; }).join('  ')}`));
})().catch((e) => { console.error(e); process.exit(1); });
