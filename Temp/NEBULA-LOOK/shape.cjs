/*
 * NEBULA LOOK: DOES A BENT PICTURE KEEP ITS SHAPE IN EVERY CORNER? (The live flights of 2026-12-25: no hole left, but gas in boxes with bright rims at the edge of the screen; the share over the whole screen let them through.)
 *   node Temp/NEBULA-LOOK/shape.cjs <out folder> [seeds=3,11,27] [dots=200]
 * A picture from outside, laid by several ways of bending it. Every cell: how far apart the ways of two neighbours are, beside the same picture laid flat (no depth in it). Over 3 times as far, under a third, or backwards: out of shape. Said: the share in the WORST block of 50 x 54 cells, and over all.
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

const table = {}, add = (k, v) => (table[k] ??= []).push(v), mean = (l) => l.reduce((s, q) => s + q, 0) / l.length;
const turned = (d, deg, up = 0.12) => { const a = (deg * Math.PI) / 180; return [d * Math.sin(a) * Math.sqrt(1 - up * up), d * up, -d * Math.cos(a) * Math.sqrt(1 - up * up)]; };
/** Its depths with so much of their relief left; or made smooth so many times over (the dots stay as sharp as they are: only how they are moved is smoother). */
const relief = (r) => (tiles) => tiles.map((t) => { const m = mean([...t.near]); return { ...t, near: t.near.map((v) => m + (v - m) * r) }; });
const smooth = (times) => (tiles) => tiles.map((t) => { let s = Float32Array.from(t.near); for (let n = 0; n < times; n += 1) for (const step of [1, t.kw]) { const q = new Float32Array(s.length); for (let y = 0; y < t.kh; y += 1) for (let x = 0; x < t.kw; x += 1) { const at = y * t.kw + x, [a, b] = step === 1 ? [x > 0 ? at - 1 : at, x < t.kw - 1 ? at + 1 : at] : [y > 0 ? at - t.kw : at, y < t.kh - 1 ? at + t.kw : at]; q[at] = (s[a] + 2 * s[at] + s[b]) / 4; } s = q; } return { ...t, near: s }; });
const numbers = (tiles, made, at, full) => {
  const c = upright(eyeAt(at)), sheet = new Int32Array(w * h), own = tiles.map((t) => { const code = Int32Array.from({ length: t.w * t.h }, (_, n) => n + 1); return { ...t, under: code, over: code }; });
  T.lay(sheet, w, h, c, own, made[0], made[1], made[2], 0, 256, 0, 1, { light: 1, hides: 1, scattered: false, ground: 0, big: 0, full });
  return (x, y) => { const code = sheet[y * w + x] & 0xffffff; return code === 0 ? null : [(code - 1) % tiles[0].w, Math.floor((code - 1) / tiles[0].w)]; };
};
/** Out of shape: the share in the worst block, and over all. */
const shape = (tiles, made, at, full) => {
  const [now, flat] = [numbers(tiles, made, at, full), numbers(relief(0)(tiles), made, at, full)], G = 6, blocks = new Map(); let [bad, all] = [0, 0];
  const far = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]), over = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  for (let y = 0; y + G < h; y += 2) for (let x = 0; x + G < w; x += 2) {
    const [p, q, r] = [now(x, y), now(x + G, y), now(x, y + G)], [a, b, c] = [flat(x, y), flat(x + G, y), flat(x, y + G)];
    if (p === null || q === null || r === null || a === null || b === null || c === null) continue;
    const [i, j] = [far(p, q) / Math.max(0.5, far(a, b)), far(p, r) / Math.max(0.5, far(a, c))], off = i > 3 || j > 3 || (i < 1 / 3 && j < 1 / 3) || over(p, q, r) * over(a, b, c) < 0;
    const k = Math.floor(x / 50) + 6 * Math.floor(y / 54), s = blocks.get(k) ?? [0, 0]; s[0] += Number(off); s[1] += 1; blocks.set(k, s); bad += Number(off); all += 1;
  }
  return [Math.max(0, ...[...blocks.values()].filter((s) => s[1] > 200).map((s) => s[0] / s[1])), bad / Math.max(1, all)];
};
const AS = T.BENDS === undefined ? null : JSON.parse(JSON.stringify(T.BENDS)), bends = (more) => { if (AS !== null) Object.assign(T.BENDS, JSON.parse(JSON.stringify(AS)), more); };
// (`old=1`: the ways tried on 2026-12-25, before `kept.ts` had STEEP.)
const steep = (most) => (tiles) => { if (T.STEEP !== undefined) T.STEEP.most = most; return tiles.slice(); };
const WAYS = opt.old === '1' ? [['as it is', (t) => t, {}], ['relief 0.6', relief(0.6), {}], ['relief 0.3', relief(0.3), {}], ['smooth 4', smooth(4), {}], ['smooth 16', smooth(16), {}], ['smooth 60', smooth(60), {}], ['near 1.35', (t) => t, { near: [1.6, 1.35] }], ['smooth 16 near 1.35', smooth(16), { near: [1.6, 1.35] }], ['flat', relief(0), {}]] : [['any', steep(1e9), {}], ['steep 1', steep(1), {}], ['steep 0.7', steep(0.7), {}], ['steep 0.5', steep(0.5), {}], ['steep 0.35', steep(0.35), {}], ['steep 0.2', steep(0.2), {}], ['flat', relief(0), {}]];
const CASES = [[5, 1.94, 20], [5, 1.3, 20], [5, 0.91, 20], [1.7, 1.3, 20], [1.7, 1.08, 20], [1.7, 0.91, 20], [1.7, 0.91, 0], [1.7, 1.3, 0]];
for (const seed of (opt.seeds ?? '3,11,27').split(',').map(Number)) {
  const block = { name: `b${seed}`, side: 56, making: { kind: 'birth', seed, along: 0.5, long: 1.5, thick: 0.5, dusty: 1, lamps: [{ x: 0.1, y: 0.25, z: 0, heat: 0.95, power: 1 }, { x: -0.3, y: -0.1, z: 0.2, heat: 0.8, power: 0.7 }] } }, looks = CASES.map(([made, , deg]) => look(block, turned(made, deg), [T.outside(...turned(made, deg), DOTS)])), cards = [];
  for (const [name, by, more] of WAYS) { bends(more); CASES.forEach(([made, off, deg], n) => { const from = turned(made, deg), at = turned(off, 0), tiles = by(looks[n]); cards.push(laid(tiles, from, at, off < 1)); add(`${name.padEnd(20)} made ${made} seen ${off} aside ${deg}`, shape(tiles, from, at, off < 1)); }); }
  bends({}); for (const [, off] of CASES) { const at = turned(off, 0); cards.push(off < 1.05 ? laid(look(block, at, T.within(() => Math.round(DOTS / 2))), at, at, true) : laid(look(block, at, [T.outside(...at, DOTS)]), at, at, false)); }
  png(path.join(out, `shape-${seed}.png`), cards, CASES.length, w, h, 1, 0xff404040);
}
for (const [k, v] of Object.entries(table)) console.log(`SHAPE ${k}: worst block ${v.map((q) => (100 * q[0]).toFixed(0) + '%').join(' ')}, over all ${v.map((q) => (100 * q[1]).toFixed(1) + '%').join(' ')}`);
process.exit(0);
