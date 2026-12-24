/*
 * NEBULA LOOK: what the helper thread spends on a cloud, old against new in turns, on one thread (never on SERVER).
 *   node Temp/NEBULAE/laptop.cjs --host gaming-pc --old <commit> -- ../NEBULA-LOOK/cost.cjs OLD
 */
const path = require('node:path'), os = require('node:os'), { spawnSync } = require('node:child_process');
const [tree, one] = process.argv.slice(2), NEW = path.join(__dirname, '..', '..');
if (one === undefined) {
  if (os.hostname().toUpperCase() === 'SERVER') throw new Error('speed is never measured on SERVER');
  const got = { old: [], new: [] };
  for (let n = 0; n < 1; n += 1) for (const k of ['old', 'new']) { const r = spawnSync(process.execPath, [__filename, k === 'old' ? tree : NEW, '1'], { encoding: 'utf8', timeout: 240000 }); try { got[k].push(JSON.parse(r.stdout.trim().split('\n').pop())); } catch { console.log(k, r.stderr.slice(0, 600)); } }
  const mid = (v) => [...v].sort((a, b) => a - b)[v.length >> 1]?.toFixed(0);
  for (const k of new Set([...Object.keys(got.old[0] ?? {}), ...Object.keys(got.new[0] ?? {})])) console.log(`${k.padEnd(34)} old ${String(mid(got.old.map((g) => g[k])) ?? '-').padStart(6)} ms   new ${String(mid(got.new.map((g) => g[k])) ?? '-').padStart(6)} ms`);
  process.exit(0);
}
const { loader } = require('../NEBULAE/loader.cjs'), { dyes } = require('../NEBULAE/png.cjs');
const L = loader(tree), V = L.of('starfieldplus/nebula/volume.ts'), M = L.of('starfieldplus/nebula/makers.ts'), K = L.of('starfieldplus/nebula/kept.ts'), C = L.of('starfieldplus/nebula/march.ts'), Y = L.of('seeing/layers.ts'), E = L.of('engine.ts');
const D = dyes(), palette = Object.fromEntries(E.DYES.map((n) => [n, E.pixel(...D(n).map((q) => Math.round(q * 255)))])), inks = { eye: Y.eyeOf('natural', palette), ground: E.pixel(3, 7, 5), expose: 1 };
const out = {}, ms = (what, f) => { const t = process.hrtime.bigint(), r = f(); (out[what] ??= []).push(Number(process.hrtime.bigint() - t) / 1e6); return r; };
ms('the table, once', () => C.grainTable());
const lamps = [{ x: 0.1, y: 0.2, z: 0, heat: 0.95, power: 1 }, { x: -0.35, y: -0.1, z: 0.2, heat: 0.85, power: 0.7 }], on = [true, true];
const make = (seed, side) => V.finish(M.makeNebula({ kind: 'birth', seed, along: 0.5, lamps, long: 1.5, thick: 0.5, side }));
make(1, 32);
for (const seed of [8, 21]) {
  const v = ms('a cloud made (96)', () => make(seed, 96)), small = ms('a rough cloud made (32)', () => make(seed, 32));
  ms('lit', () => V.finish(V.lightVolume(v, 0.45))); V.finish(V.lightVolume(small, 0.45));
  const see = (what, w, e, frames, long) => ms(what, () => { for (const f of frames) V.finish(K.paint([{ v: w, on, x: e[0], y: e[1], z: e[2] }], f, inks, long)); });
  see('from outside, first look (90)', small, [0, 0.2, -2], [K.outside(0, 0.2, -2, 90)], 2);
  for (const n of [320, 480]) see(`from outside, ${n} dots`, v, [0, 0.2, -1.6], [K.outside(0, 0.2, -1.6, n)], 1);
  for (const n of [100, 160]) see(`from within, 6 of ${n} dots`, v, [0.1, 0, -0.3], K.within(() => n).slice(0, 6), 1.4);
}
{ // The worst there is: four clouds round you, all 54 tiles, those not before you a quarter as fine (`live.ts`).
  const parts = [8, 21, 3, 5].map((seed, k) => { const v = make(seed, 96); V.finish(V.lightVolume(v, 0.45)); return { v, on, x: [0.1, 0.8, -0.6, 0.2][k], y: 0, z: [-0.3, 0.3, 0.7, -1][k] }; }), n = tree === NEW ? 150 : 100;
  ms('all round, four clouds', () => { for (const f of K.within((x, y, z) => (z > 0.55 ? n : Math.round(n * 0.25)))) V.finish(K.paint(parts, f, inks, 1.4)); });
}
console.log(JSON.stringify(Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.reduce((a, b) => a + b) / v.length]))));
