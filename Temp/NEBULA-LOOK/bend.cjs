/*
 * NEBULA LOOK: HOW FAR CAN A PICTURE BE BENT? A cloud looked at from one place, its picture laid as seen from another, beside the true picture from there: how much of the light is in the wrong place.
 *   node Temp/NEBULA-LOOK/bend.cjs <out folder> [seeds=3,11,27] [dots=200]
 * WITHIN: the sky round a place 0.2 of a size off its middle, laid from farther and farther out on the way there. OUTSIDE: from another side (degrees) and another distance. Writes within-<seed>.png and outside-<seed>.png: laid above, true below.
 */
const fs = require('node:fs'), path = require('node:path'), { loader } = require('../NEBULAE/loader.cjs'), { png } = require('../NEBULAE/png.cjs');
const [out, ...rest] = process.argv.slice(2), opt = Object.fromEntries(rest.map((a) => a.split('='))), [w, h, focal] = [300, 162, 170], DOTS = Number(opt.dots ?? 200);
fs.mkdirSync(out, { recursive: true });
const L = loader(path.join(__dirname, '..', '..')), T = L.of('starfieldplus/nebula/kept.ts'), HP = L.of('starfieldplus/nebula/helper.ts'), E = L.of('engine.ts'), LY = L.of('seeing/layers.ts');
const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel(120 + ((n * 97) % 136), 60 + ((n * 57) % 196), 60 + ((n * 151) % 196))])), inks = { eye: LY.eyeOf('natural', palette), ground: E.pixel(3, 7, 5), expose: 1 };
// (`aside=a,b within=a,b`: how far it may be bent, `kept.ts` BENDS; `bends=no`: as far as it is asked to, as it was.)
if (T.BENDS !== undefined) { if (opt.aside) T.BENDS.aside = opt.aside.split(',').map(Number); if (opt.within) T.BENDS.within = opt.within.split(',').map(Number); if (opt.bends === 'no') Object.assign(T.BENDS, { aside: [1e9, 2e9], within: [1e9, 2e9], near: [0, -1] }); }
let said = null, id = 0; const helper = HP.makeHelper((m) => { if (m.type === 'looked' || m.tiles !== undefined) said = m; }, () => 0);
/** The tiles of a look from `at` (the cloud's own sizes, from its middle). */
const look = (block, at, frames) => { said = null; helper.take({ type: 'look', id: (id += 1), parts: [{ block, age: 0.4, on: [true], x: at[0], y: at[1], z: at[2], size: 1 }], frames, inks, long: 1 }); for (let k = 0; k < 1e6 && said === null; k += 1) helper.goOn(); if (said === null) throw new Error('no answer'); return said.tiles; };
/** A camera at `at` looking at the cloud's middle. */
const eyeAt = (at) => { const l = Math.hypot(...at), [fx, fy, fz] = at.map((v) => -v / l), r = Math.hypot(fx, fz) || 1, [rx, rz] = [fz / r, -fx / r]; return { x: at[0], y: at[1], z: at[2], fx, fy, fz, rx, ry: 0, rz, ux: fy * -rz * -1 * -1, uy: fz * rx - fx * rz, uz: -fy * rx, focal }; };
const upright = (c) => ({ ...c, ux: c.fy * c.rz - c.fz * c.ry, uy: c.fz * c.rx - c.fx * c.rz, uz: c.fx * c.ry - c.fy * c.rx });
const laid = (tiles, made, at, full) => { const c = upright(eyeAt(at)), sheet = new Int32Array(w * h); T.lay(sheet, w, h, c, tiles, made[0], made[1], made[2], 0, 256, 0, 1, { light: 1, hides: 1, scattered: true, ground: inks.ground, big: 0, full }); const px = new Uint32Array(w * h).fill(inks.ground); T.putSheet(px, sheet); return px; };
const light = (c) => (c & 255) + ((c >>> 8) & 255) + ((c >>> 16) & 255) - 15;
/** How much of the light is not where it should be: by blocks of four cells, so the dots' own pattern does not count. */
const wrong = (a, b) => { let [apart, all] = [0, 0]; for (let y = 0; y + 3 < h; y += 4) for (let x = 0; x + 3 < w; x += 4) { let [p, q] = [0, 0]; for (let j = 0; j < 4; j += 1) for (let i = 0; i < 4; i += 1) { p += light(a[(y + j) * w + x + i]); q += light(b[(y + j) * w + x + i]); } apart += Math.abs(p - q); all += q; } return apart / Math.max(1, all); };
/** Torn: neighbours that jump where the true picture has no such jump. */
const torn = (a, b) => { const jumps = (px) => { let n = 0; for (let y = 1; y < h; y += 1) for (let x = 1; x < w; x += 1) { const c = light(px[y * w + x]); n += Number(Math.abs(c - light(px[y * w + x - 1])) > 120) + Number(Math.abs(c - light(px[(y - 1) * w + x])) > 120); } return n; }; return jumps(a) / Math.max(1, jumps(b)); };
/**
 * IS IT WHOLE? Every dot is given its own number and the picture laid; of every cell, which way its dot was looked at: where the ways of three cells side by side turn the other way round, it is laid backwards (wax), where two of them lie far apart, it is torn.
 */
const whole = (tiles, made, at, full) => {
  const c = upright(eyeAt(at)), sheet = new Int32Array(w * h), own = tiles.map((t, k) => { const code = new Int32Array(t.w * t.h); for (let j = 0; j < t.h; j += 1) for (let i = 0; i < t.w; i += 1) code[j * t.w + i] = tiles.length > 1 ? 1 + i + 128 * j + 16384 * k : 1 + i + 512 * j; return { ...t, under: code, over: code }; });
  if (T.lay(sheet, w, h, c, own, made[0], made[1], made[2], 0, 256, 0, 1, { light: 1, hides: 1, scattered: false, ground: 0, big: 0, full }) === 0) return [1, 1];
  const way = (code) => { const q = code - 1, k = tiles.length > 1 ? q >> 14 : 0, i = tiles.length > 1 ? q & 127 : q & 511, j = tiles.length > 1 ? (q >> 7) & 127 : q >> 9, t = tiles[k]; if (t === undefined || i >= t.w || j >= t.h) return null; const a = t.left + ((i + 0.5) / t.w) * t.wide, b = t.low + ((j + 0.5) / t.h) * t.high, v = [t.nx + t.rx * a + t.ux * b, t.ny + t.ry * a + t.uy * b, t.nz + t.rz * a + t.uz * b], l = Math.hypot(...v); return v.map((q2) => q2 / l); };
  const G = 6, at_ = (x, y) => { const code = sheet[y * w + x] & 0xffffff; return code === 0 ? null : way(code); }; let [n, back, far] = [0, 0, 0];
  const apart = []; const cells = []; for (let y = 0; y + G < h; y += 3) for (let x = 0; x + G < w; x += 3) { const [p, q, r] = [at_(x, y), at_(x + G, y), at_(x, y + G)]; if (p === null || q === null || r === null) continue; const cr = [q[1] * r[2] - q[2] * r[1], q[2] * r[0] - q[0] * r[2], q[0] * r[1] - q[1] * r[0]], turn = p[0] * cr[0] + p[1] * cr[1] + p[2] * cr[2], d = Math.max(Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), Math.hypot(p[0] - r[0], p[1] - r[1], p[2] - r[2])); cells.push([turn, d]); apart.push(d); }
  apart.sort((a, b) => a - b); const mid = apart[apart.length >> 1] ?? 1; for (const [turn, d] of cells) { n += 1; back += Number(turn > 0.02 * mid * mid); far += Number(d > 6 * mid); }
  return [back / Math.max(1, n), far / Math.max(1, n)];
};
const table2 = {}, add2 = (k, v) => (table2[k] ??= []).push(v);
const turned = (d, deg, up = 0.12) => { const a = (deg * Math.PI) / 180; return [d * Math.sin(a) * Math.sqrt(1 - up * up), d * up, -d * Math.cos(a) * Math.sqrt(1 - up * up)]; };
const table = {}, add = (k, v) => (table[k] ??= []).push(v);
for (const seed of (opt.seeds ?? '3,11,27').split(',').map(Number)) {
  const block = { name: `b${seed}`, side: 56, making: { kind: 'birth', seed, along: 0.5, long: 1.5, thick: 0.5, dusty: 1, lamps: [{ x: 0.1, y: 0.25, z: 0, heat: 0.95, power: 1 }, { x: -0.3, y: -0.1, z: 0.2, heat: 0.8, power: 0.7 }] } };
  { const home = turned(0.2, 60), sky = look(block, home, T.within(() => Math.round(DOTS / 2))), cards = [[], []];
    for (const off of [0.98, 0.85, 0.72, 0.6, 0.5, 0.4, 0.3]) { const at = turned(off, 0), D = Math.hypot(at[0] - home[0], at[1] - home[1], at[2] - home[2]); const here = laid(sky, home, at, true), truth = laid(look(block, at, T.within(() => Math.round(DOTS / 2))), at, at, true), near = laid(look(block, turned(1.7, 0), [T.outside(...turned(1.7, 0), DOTS)]), turned(1.7, 0), at, true); add2(`within   off ${off.toFixed(2)}, ${D.toFixed(2)} from where it was made`, whole(sky, home, at, true)); cards[0].push(here, truth); cards[1].push(near); add(`within   off ${off.toFixed(2)}, ${D.toFixed(2)} from where it was made`, [wrong(here, truth), torn(here, truth), wrong(near, truth), torn(near, truth)]); }
    png(path.join(out, `within-${seed}.png`), cards[0].filter((_, k) => k % 2 === 0).concat(cards[0].filter((_, k) => k % 2 === 1), cards[1]), 7, w, h, 1, 0xff404040); }
  { const cards = []; for (const [made, off] of [[1.7, 1.05], [1.7, 0.95], [1.7, 0.85], [1.7, 0.72], [1.1, 0.95], [1.1, 0.8]]) for (const deg of [0, 20]) { const from = turned(made, deg), at = turned(off, 0), tiles = look(block, from, [T.outside(...from, DOTS)]); add2(`past the skin  made ${made} off, seen ${off} off, ${deg} degrees aside`, whole(tiles, from, at, true)); cards.push(laid(tiles, from, at, true)); }
    png(path.join(out, `skin-${seed}.png`), cards, 6, w, h, 1, 0xff404040); }
  { const cards = [];
    for (const [made, off] of [[5, 2.5], [5, 1.6], [2.5, 1.6], [1.7, 1.2], [1.7, 2.5]]) for (const deg of [0, 12, 24, 36, 48, 65]) { const from = turned(made, deg), at = turned(off, 0), here = laid(look(block, from, [T.outside(...from, DOTS)]), from, at, false), truth = laid(look(block, at, [T.outside(...at, DOTS)]), at, at, false); add2(`outside  made ${made} off, seen ${off} off, ${String(deg).padStart(2)} degrees aside`, whole(look(block, from, [T.outside(...from, DOTS)]), from, at, false)); cards.push(here); if (deg === 65) cards.push(truth); add(`outside  made ${made} off, seen ${off} off, ${String(deg).padStart(2)} degrees aside`, [wrong(here, truth), torn(here, truth)]); }
    png(path.join(out, `outside-${seed}.png`), cards, 7, w, h, 1, 0xff404040); }
}
for (const [k, v] of Object.entries(table)) console.log(`BEND ${k}: wrong ${v.map((q) => (100 * q[0]).toFixed(0) + '%').join(' ')}, jumps x${v.map((q) => q[1].toFixed(1)).join(' ')}${v[0].length > 2 ? ` | the one from outside instead: wrong ${v.map((q) => (100 * q[2]).toFixed(0) + '%').join(' ')}, jumps x${v.map((q) => q[3].toFixed(1)).join(' ')}` : ''}`);
for (const [k, v] of Object.entries(table2)) console.log(`WHOLE ${k}: backwards ${v.map((q) => (100 * q[0]).toFixed(1) + '%').join(' ')}, torn ${v.map((q) => (100 * q[1]).toFixed(1) + '%').join(' ')}`);
process.exit(0);
