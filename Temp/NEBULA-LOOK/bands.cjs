/*
 * WHERE THE LEVEL BANDS COME FROM by a dead sun in a dark cloud (2026-12-25): the sky round you, made a little before the star and laid where you have come to since, beside the truth.
 *   node Temp/NEBULA-LOOK/bands.cjs <out.png> [made=0.18] [at=0.23,0.15,0.11] [ticks=16]      (GitHub; the cloud and the sun of dead-flight.cjs)
 * A row for each place you stand at (so far off the star); from left to right: the truth (made there, fine); made there of the page's own coarse blocks and dots; the page (made before the star, coarse); the same in fine dots; coarse, with half the depth in it; coarse, with none.
 * If the second has the bands, they are the coarseness; if only the third and fourth have them, they are the bending, and the last two say how much depth it bears.
 */
'use strict';
const path = require('node:path'), fs = require('node:fs'), { loader } = require('../NEBULAE/loader.cjs'), { home, ROOT, clouds } = require('../NEBULAE/fly.cjs'), { png, dyes } = require('../NEBULAE/png.cjs');
const [out, ...rest] = process.argv.slice(2), opt = Object.fromEntries(rest.map((a) => a.split('='))), L = loader(ROOT), of = (f) => L.of(f), [W, H, FOCAL] = [600, 323, 286], MADE = Number(opt.made ?? 0.18), ATS = (opt.at ?? '0.23,0.15,0.11').split(',').map(Number);
const V = of('starfieldplus/nebula/volume.ts'), M = of('starfieldplus/nebula/makers.ts'), K = of('starfieldplus/nebula/kept.ts'), HK = of('cyclical/nebula-hookup.ts'), DL = of('cyclical/dead-lamps.ts'), NOW = of('starfieldplus/sun-now.ts'), Y = of('seeing/layers.ts'), E = of('engine.ts');
const p = home(L, { w: 60, h: 40, minute: 24, cycle: 60, which: 2, changes: { cell: 4, colours: 'true' } }), g = p.sky(), at_ = clouds(p), { book } = NOW.livedBy(g), step = book.dies[20] + (Number(opt.ticks ?? 16) * 1200) / 512, f = step / 1200, n = at_(f).find((q) => q.seed === 1167491264);
if (n === undefined) throw new Error('that cloud does not stand then');
const s = g.systems[20], burns = n.suns.map((k) => book.born[k] <= step && book.dies[k] > step), making = { kind: n.kind, seed: n.seed, along: n.along, long: n.long, thick: n.thick, dusty: Math.round(n.dusty * 8) / 8, lamps: n.suns.map((k) => HK.lampOf(g.systems[k], n)), sky: HK.skyLightOn(n, g.systems, g.portrait.field.radius) };
const G = [DL.guestLamp(s, n, DL.heartNow(book, 20, f) * HK.wideOf(n))], block = (side) => { const v = V.finish(M.makeNebula({ ...making, side })); V.finish(V.lightVolume(v, HK.frontAt(n.age), (k) => burns[k], G)); return v; };
const D = dyes(), palette = Object.fromEntries(E.DYES.map((q) => [q, E.pixel(...D(q).map((c) => Math.round(c * 255)))])), inks = { eye: Y.eyeOf('natural', palette), ground: E.pixel(3, 7, 5), expose: 1 };
const un = (q) => { const l = Math.hypot(...q); return q.map((c) => c / l); }, S = [G[0].x, G[0].y, G[0].z], yaw = Math.atan2(-S[0], -S[2]) + 0.9, back = un([-Math.sin(yaw) * Math.cos(0.35), Math.sin(0.35), -Math.cos(yaw) * Math.cos(0.35)]), at = (d) => S.map((c, i) => c + back[i] * d);
const fwd = back.map((c) => -c), right = un([fwd[2], 0, -fwd[0]]), up = [fwd[1] * right[2] - fwd[2] * right[1], fwd[2] * right[0] - fwd[0] * right[2], fwd[0] * right[1] - fwd[1] * right[0]];
const eye = (q) => ({ x: q[0], y: q[1], z: q[2], fx: fwd[0], fy: fwd[1], fz: fwd[2], rx: right[0], ry: right[1], rz: right[2], ux: up[0], uy: up[1], uz: up[2], focal: FOCAL });
const sky = (v, q, dots) => K.joined(K.within((x, y, z) => (x * fwd[0] + y * fwd[1] + z * fwd[2] > 0.2 ? dots : 6)).map((fr) => V.finish(K.paint([{ v, on: burns, x: q[0], y: q[1], z: q[2] }], fr, inks, 1.4))));
const laid = (tiles, made, q) => { const sheet = new Int32Array(W * H), px = new Uint32Array(W * H).fill(inks.ground); K.lay(sheet, W, H, eye(q), tiles, made[0], made[1], made[2], 0, 256, 0, 1, { light: 1, hides: 1, scattered: true, ground: inks.ground, big: 0, full: true }); K.putSheet(px, sheet); return px; };
// (So much of the depth in it, about its own middle: the same dots.)
const less = (tiles, part) => { let [all, m] = [0, 0]; for (const t of tiles) for (const v of t.near) [all, m] = [all + v, m + 1]; const mid = all / m; return tiles.map((t) => ({ ...t, near: Float32Array.from(t.near, (v) => mid + (v - mid) * part) })); };
const [fine, page] = [block(96), block(56)], made = at(MADE), coarse = sky(page, made, 63), full = sky(page, made, 150), cards = [];
let [lo, hi, sum, m] = [Infinity, 0, 0, 0]; for (const t of coarse) for (const v of t.near) { if (v <= 0) continue; lo = Math.min(lo, 1 / v); hi = Math.max(hi, 1 / v); sum += 1 / v; m += 1; }
console.log(`DEPTHS made ${MADE} before the star: gas ${lo.toFixed(2)} to ${hi.toFixed(2)} off, ${(sum / m).toFixed(2)} on the whole; bent freely up to ${(K.BENDS.within[0] * (sum / m)).toFixed(2)} of a move`);
const NAMES = ['truth', 'coarse there', 'page', 'page fine', 'half depth', 'no depth'];
for (const d of ATS) {
  const q = at(d), row = [laid(sky(fine, q, 150), q, q), laid(sky(page, q, 63), q, q), laid(coarse, made, q), laid(full, made, q), laid(less(coarse, 0.5), made, q), laid(less(coarse, 0), made, q)]; cards.push(...row);
  const soft = (px) => { const a = new Float64Array(150 * 80); for (let y = 0; y < 320; y += 1) for (let x = 0; x < 600; x += 1) { const c = px[y * W + x]; a[(y >> 2) * 150 + (x >> 2)] += ((c & 255) + ((c >>> 8) & 255) + ((c >>> 16) & 255)) / 48; } return a; }, truth = soft(row[0]);
  console.log(`BANDS ${d} off the star, how far from the truth (of 255, blocks of 4 cells): ${row.slice(1).map((px, k) => { const a = soft(px); return `${NAMES[k + 1]} ${(a.reduce((z, v, i) => z + Math.abs(v - truth[i]), 0) / a.length).toFixed(2)}`; }).join(', ')}`);
}
fs.mkdirSync(path.dirname(out), { recursive: true }); png(out, cards, 6, W, H, 1, 0xff404040); process.exit(0);
