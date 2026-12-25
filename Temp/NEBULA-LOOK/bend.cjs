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
if (T.BENDS !== undefined) { if (opt.aside) T.BENDS.aside = opt.aside.split(',').map(Number); if (opt.within) T.BENDS.within = opt.within.split(',').map(Number); if (opt.bends === 'no') Object.assign(T.BENDS, { aside: [1e9, 2e9], within: [1e9, 2e9] }); }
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
const turned = (d, deg, up = 0.12) => { const a = (deg * Math.PI) / 180; return [d * Math.sin(a) * Math.sqrt(1 - up * up), d * up, -d * Math.cos(a) * Math.sqrt(1 - up * up)]; };
const table = {}, add = (k, v) => (table[k] ??= []).push(v);
for (const seed of (opt.seeds ?? '3,11,27').split(',').map(Number)) {
  const block = { name: `b${seed}`, side: 56, making: { kind: 'birth', seed, along: 0.5, long: 1.5, thick: 0.5, dusty: 1, lamps: [{ x: 0.1, y: 0.25, z: 0, heat: 0.95, power: 1 }, { x: -0.3, y: -0.1, z: 0.2, heat: 0.8, power: 0.7 }] } };
  { const home = turned(0.2, 60), sky = look(block, home, T.within(() => Math.round(DOTS / 2))), cards = [[], []];
    for (const off of [0.98, 0.85, 0.72, 0.6, 0.5, 0.4, 0.3]) { const at = turned(off, 0), D = Math.hypot(at[0] - home[0], at[1] - home[1], at[2] - home[2]); const here = laid(sky, home, at, true), truth = laid(look(block, at, T.within(() => Math.round(DOTS / 2))), at, at, true), near = laid(look(block, turned(1.7, 0), [T.outside(...turned(1.7, 0), DOTS)]), turned(1.7, 0), at, true); cards[0].push(here, truth); cards[1].push(near); add(`within   off ${off.toFixed(2)}, ${D.toFixed(2)} from where it was made`, [wrong(here, truth), torn(here, truth), wrong(near, truth), torn(near, truth)]); }
    png(path.join(out, `within-${seed}.png`), cards[0].filter((_, k) => k % 2 === 0).concat(cards[0].filter((_, k) => k % 2 === 1), cards[1]), 7, w, h, 1, 0xff404040); }
  { const cards = [];
    for (const [made, off] of [[5, 2.5], [5, 1.6], [2.5, 1.6], [1.7, 1.2], [1.7, 2.5]]) for (const deg of [0, 12, 24, 36, 48, 65]) { const from = turned(made, deg), at = turned(off, 0), here = laid(look(block, from, [T.outside(...from, DOTS)]), from, at, false), truth = laid(look(block, at, [T.outside(...at, DOTS)]), at, at, false); cards.push(here); if (deg === 65) cards.push(truth); add(`outside  made ${made} off, seen ${off} off, ${String(deg).padStart(2)} degrees aside`, [wrong(here, truth), torn(here, truth)]); }
    png(path.join(out, `outside-${seed}.png`), cards, 7, w, h, 1, 0xff404040); }
}
for (const [k, v] of Object.entries(table)) console.log(`BEND ${k}: wrong ${v.map((q) => (100 * q[0]).toFixed(0) + '%').join(' ')}, jumps x${v.map((q) => q[1].toFixed(1)).join(' ')}${v[0].length > 2 ? ` | the one from outside instead: wrong ${v.map((q) => (100 * q[2]).toFixed(0) + '%').join(' ')}, jumps x${v.map((q) => q[3].toFixed(1)).join(' ')}` : ''}`);
process.exit(0);
