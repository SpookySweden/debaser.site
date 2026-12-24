// PIECE C's OWN CODE with one mend after another put in, in memory only: stills, how many pieces, and the time beside C as it is, in turns in one run. Run it on that branch's files:
//   node Temp/ground-styles/c-try.cjs <view> [ways]      views: green, sand, ice, stand, high, down (time only)
const fs = require('node:fs'), path = require('node:path');
const sharp = require('sharp');
const { load, fly } = require('../terrain-readable/lib.cjs');
const G = 'ground-great.ts', N = 'ground-net.ts';
const REACH = [G, 'const REACH = 12;', 'const REACH = 18;'];
// 1. A step's strength fades slowly by steepness (evened over some 0.012 radii each way), and is no longer made sharp; snow about has its say.
const SLOW = [REACH,
  // (High and steep land, and snow, keep out of the evening: each says no by itself, afterwards.)
  [G, 'const TOPS = new Float32Array(WIDE * WIDE);', 'const TOPS = new Float32Array(WIDE * WIDE);\nconst PEAKY = new Float32Array(WIDE * WIDE);'],
  [G, '    falls *= 1 - 0.9 * smooth(0.34, 0.56, h) * smooth(peak0, peak1, slope);', '    PEAKY[k] = 1 - smooth(0.34, 0.56, h) * smooth(peak0, peak1, slope);'],
  [G, '  // WHERE A WALL RUNS goes by', `  if (any) {
    for (let k = 0; k < WIDE * WIDE; k += 1) TOPS[k] = KIND_AT[k] % BIOMES === BIOME.SNOW ? 1 : 0;
    evened(TOPS, ALL, BOX, SPREAD);
    const free = Float32Array.from(SPREAD, (v) => 1 - smooth(0.15, 0.45, v));
    for (const c of [1, 2]) {
      for (let k = 0; k < WIDE * WIDE; k += 1) TOPS[k] = at[k * SAYS + c] * free[k];
      for (let pass = 0; pass < 3; pass += 1) { evened(TOPS, ALL, BOX, SPREAD); TOPS.set(SPREAD); }
      for (let k = 0; k < WIDE * WIDE; k += 1) at[k * SAYS + c] = at[k * SAYS + 3] < 0 ? 0 : Math.min(1, 1.5 * TOPS[k] * free[k]) * PEAKY[k] ** 2;
    }
  }
  // WHERE A WALL RUNS goes by`],
  [N, 'A[o + 1] = smooth((A[o + 1] - 0.2) / 0.55);', 'A[o + 1] = A[o + 1] < 0 ? 0 : A[o + 1] > 1 ? 1 : A[o + 1];'],
  [N, 'A[o + 2] = smooth((A[o + 2] - 0.2) / 0.55);', 'A[o + 2] = A[o + 2] < 0 ? 0 : A[o + 2] > 1 ? 1 : A[o + 2];']];
// 2. Rock in faces: a net of blocks fixed to the ground, some 0.006 radii wide and uneven; each turns its wall's light, and bends its line a little.
const FACE = [
  [G, '/** Which piece of a stepped slope', `/** Which block of the rock a place lies in: a number of its own, -1 to 1. */
export function blockAt(x: number, y: number, z: number): number {
  const n = 170, u = x * n, v = y * n, w = z * n, i0 = Math.floor(u), j0 = Math.floor(v), k0 = Math.floor(w);
  let one = 9, id = 0;
  for (let k = k0 - 1; k <= k0 + 1; k += 1) for (let j = j0 - 1; j <= j0 + 1; j += 1) for (let i = i0 - 1; i <= i0 + 1; i += 1) {
    let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k, 2147483647);
    h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
    const a = i + (h & 255) / 255 - u, b = j + ((h >>> 8) & 255) / 255 - v, c = k + ((h >>> 16) & 255) / 255 - w, d = a * a + b * b + c * c;
    if (d < one) { one = d; id = ((h >>> 24) & 255) / 127.5 - 1; }
  }
  return id;
}
/** Which piece of a stepped slope`],
  [N, "import { BED, GREAT,", "import { BED, blockAt, GREAT,"],
  [N, 'const lean = leanStep(turned(0, -1))', 'const id = (b.says as Float32Array)[o + 3] > IS_ROCK ? blockAt(X, Y, Z) : 0, lean = Math.max(-2, Math.min(2, leanStep(turned(0, -1)) + (id < -0.35 ? -1 : id > 0.35 ? 1 : 0) * (V.world.kind === "ice" ? 2 : 1)))'],
  [N, '  const up = own.slice();\n', '  for (let k = 0, o = 0; k < NN; k += 1, o += SAYS) if ((own[o + 1] > 0 || own[o + 2] > 0) && own[o + 3] > 0.3) own[o] += 0.006 * blockAt(b.at[k * 3], b.at[k * 3 + 1], b.at[k * 3 + 2]);\n  const up = own.slice();\n']];
// 3. Beds: half as strong, and broken from block to block.
const BEDS = [
  [G, 'export function bedsOf', 'export function bedsOf'],
  [N, 'bed === BED.other ? C.blend(rock, 0xff000000, 0.13) : bed === BED.pale ? C.blend(rock, V.white, 0.24) : C.blend(rock, 0xff000000, 0.3)', 'bed === BED.other ? C.blend(rock, 0xff000000, 0.08) : bed === BED.pale ? C.blend(rock, V.white, 0.13) : C.blend(rock, 0xff000000, 0.17)'],
  [N, '    low += 0.05 * Math.sin(', '    low += 0.035 * blockAt(A[at], A[at + 1], A[at + 2]) + 0.05 * Math.sin(']];
// 4. Bare rock wherever the land is steep, not in the walls alone (asked of the light's own map, level 6); and a wall's stone is part of the ground it stands in.
const S = 'paper-sheet.ts';
const ROCKY = [
  [S, "import { BIOMES, isSea } from './biome';", "import { BIOME, BIOMES, isSea } from './biome';"],
  [S, 'export function sheetOf(', `const rockFrom = Number((globalThis as any).ROCK_FROM ?? 10);
function rocky(t: Tile, a: number, b: number, kind: number, family: Uint8Array): number {
  const own = kind % BIOMES;
  if (WATER[kind] === 1 || own === BIOME.SNOW || own === BIOME.ICE || own === BIOME.SEA_ICE || own === BIOME.DUNES) return kind;
  let q = t;
  while (q.level > 6 && q.parent !== null) q = q.parent;
  const u = Math.min(STEPS - 1e-6, Math.max(0, ((a - q.a0) / q.side) * STEPS)), v = Math.min(STEPS - 1e-6, Math.max(0, ((b - q.b0) / q.side) * STEPS)), i = u | 0, j = v | 0, x = u - i, y = v - j, k = j * TILE + i;
  const at = (n: number): number => Math.hypot(q.slope[n * 3], q.slope[n * 3 + 1], q.slope[n * 3 + 2]);
  return (at(k) * (1 - x) + at(k + 1) * x) * (1 - y) + (at(k + TILE) * (1 - x) + at(k + TILE + 1) * x) * y > rockFrom ? family[BIOME.ROCK] : kind;
}
export function sheetOf(`],
  [S, '        kinds[n] = family[t.biome[k]];', '        kinds[n] = rocky(t, t.a0 + ((i - 1) / STEPS) * t.side, t.b0 + ((j - 1) / STEPS) * t.side, family[t.biome[k]], family);'],
  [S, 'kinds[n] = family[q.biome[k + (x > 0.5 ? 1 : 0) + (y > 0.5 ? TILE : 0)]];', 'kinds[n] = rocky(q, FA[1], FA[2], family[q.biome[k + (x > 0.5 ? 1 : 0) + (y > 0.5 ? TILE : 0)]], family);'],
  [N, '  const rock = raw((BIOME.ROCK * TINTS + PLAIN) * PARTS), bed =', '  const rock = stoneOf(PLAIN), bed ='],
  [N, 'function wallInk(', '/** One stone for a world, open or in a wall: on a sand world half of it is the sand. */\nconst stoneOf = (at: number): number => { const c = raw((BIOME.ROCK * TINTS + at) * PARTS); return V.world.kind === "desert" ? C.blend(c, raw((BIOME.SAND * TINTS + at) * PARTS), 0.5) : c; };\nfunction wallInk('],
  [N, '  else if (!wall) c = raw((kind * TINTS + at) * PARTS);', '  else if (!wall) c = kind % BIOMES === BIOME.ROCK ? stoneOf(at) : raw((kind * TINTS + at) * PARTS);'],
];
// 5. The pale tops of a world that is no ice world are land ice, not snow: they lie on things too, and are never cut.
const TOPS = [[G, 'if (h <= 0 || kind === BIOME.SNOW || WATER[kind] === 1) continue;', "if (h <= 0 || kind === BIOME.SNOW || (kind === BIOME.ICE && w.kind !== 'ice') || WATER[kind] === 1) continue;"]];
// 6. A WALL IS AS TALL AS THE LAND CLIMBS THERE (on piece D's files): from every place to its wall over the land read broadly, and from there on, uphill and downhill, only what is climbed on steep ground counts.
const CLIMB = [
  [G, '  const out = { of: at, any, baking, said:', '  if (any) climbs(wt, t, family, frame, clock, at, w.kind === "desert" ? [sand0, sand1] : [from0, from1], [sand0, sand1]);\n  const out = { of: at, any, baking, said:'],
  [G, '/** Which piece of a stepped slope', `const G2 = 2, OFF = 28, GN = (TILE - 1 + 2 * OFF) / G2 + 1;
const HG = new Float32Array(GN * GN), HS = new Float32Array(GN * GN), HR = new Float32Array(GN * GN), HL = new Uint8Array(GN * GN), HW = new Uint8Array(GN * GN);
const RAN = new Float32Array(WIDE * WIDE * 2);
const over3 = (A: Float32Array): void => {
  HR.set(A);
  for (let j = 1; j < GN - 1; j += 1) for (let i = 1; i < GN - 1; i += 1) { const k = j * GN + i; A[k] = (4 * HR[k] + 2 * (HR[k - 1] + HR[k + 1] + HR[k - GN] + HR[k + GN]) + HR[k - GN - 1] + HR[k - GN + 1] + HR[k + GN - 1] + HR[k + GN + 1]) / 16; }
};
const inG = (A: Float32Array, x: number, y: number): number => {
  const u = Math.min(GN - 1.001, Math.max(0, (x + OFF) / G2)), v = Math.min(GN - 1.001, Math.max(0, (y + OFF) / G2)), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * GN + i;
  return (A[k] * (1 - a) + A[k + 1] * a) * (1 - b) + (A[k + GN] * (1 - a) + A[k + GN + 1] * a) * b;
};
const cellG = (x: number, y: number): number => Math.min(GN - 1, Math.max(0, Math.round((y + OFF) / G2))) * GN + Math.min(GN - 1, Math.max(0, Math.round((x + OFF) / G2)));
const sharp = (v: number): number => smooth(0.2, 0.75, v);
/** How far a walk may go (samples: 0.05 radii), and its stride. */
const FAR = 25, STRIDE = 1;
const AT_END = { x: 0, y: 0, h: 0, wet: false, there: false };
/** From x, y (its height h) up or down the land until height to is met, water, or the way is spent; what is climbed on steep ground on the way. */
function walk(x: number, y: number, h: number, to: number, soft: number[], loose: number[]): number {
  const up = to > h ? 1 : -1;
  let got = 0;
  AT_END.wet = AT_END.there = false; AT_END.x = x; AT_END.y = y;
  for (let n = 0; n < FAR / STRIDE; n += 1) {
    const gx = inG(HG, x + 1, y) - inG(HG, x - 1, y), gy = inG(HG, x, y + 1) - inG(HG, x, y - 1), g = Math.hypot(gx, gy);
    if (g < 1e-6) break;
    x += (up * gx * STRIDE) / g; y += (up * gy * STRIDE) / g;
    const k = cellG(x, y), next = inG(HG, x, y);
    if (HW[k] === 1) { AT_END.wet = true; x = AT_END.x; y = AT_END.y; break; }
    let d = (next - h) * up;
    if (d <= 0) break;
    const met = (next - to) * up >= 0;
    if (met) d = (to - h) * up;
    const lim = HL[k] === 1 ? loose : soft;
    got += d * smooth(lim[0], lim[1], inG(HS, x, y));
    h = next; AT_END.x = x; AT_END.y = y;
    if (met) { AT_END.there = true; break; }
  }
  AT_END.x = x; AT_END.y = y; AT_END.h = h;
  return got;
}
function climbs(wt: WorldTiles, t: Tile, family: Uint8Array, frame: number, clock: number, at: Float32Array, soft: number[], loose: number[]): void {
  const steps = TILE - 1;
  for (let j = 0, k = 0; j < GN; j += 1) for (let i = 0; i < GN; i += 1, k += 1) {
    const x = i * G2 - OFF, y = j * G2 - OFF;
    let q: Tile = t, u = x, v = y;
    const by = x >= -steps && y >= -steps && x <= 2 * steps && y <= 2 * steps ? besideAt(x, y) : null;
    if (by !== null) { q = by; u = x - (x < 0 ? -1 : x > steps ? 1 : 0) * steps; v = y - (y < 0 ? -1 : y > steps ? 1 : 0) * steps; }
    else if (x < 0 || y < 0 || x > steps || y > steps) {
      facePoint(t.face, t.a0 + (x / steps) * t.side, t.b0 + (y / steps) * t.side, P);
      faceOf(P[0], P[1], P[2]);
      q = finest(wt, FA[0], FA[1], FA[2], t.level, frame);
      u = Math.min(steps, Math.max(0, Math.round(((FA[1] - q.a0) / q.side) * steps)));
      v = Math.min(steps, Math.max(0, Math.round(((FA[2] - q.b0) / q.side) * steps)));
    }
    const n = v * TILE + u, kind = family[kindsOf(wt, q, frame, clock)[n]], own = kind % BIOMES;
    HG[k] = Math.max(0, q.height[n]);
    HS[k] = Math.hypot(q.slope[n * 3], q.slope[n * 3 + 1], q.slope[n * 3 + 2]);
    HW[k] = WATER[kind] === 1 && own !== BIOME.SEA_ICE ? 1 : 0;
    HL[k] = LOOSE.has(own) ? 1 : 0;
  }
  over3(HG); over3(HS);
  const half = GREAT / 2, from = REACH - 2, to = REACH + TILE + 1;
  for (let j = from; j <= to; j += 1) for (let i = from; i <= to; i += 1) {
    const k = j * WIDE + i, o = k * SAYS;
    RAN[k * 2] = RAN[k * 2 + 1] = 0;
    let x = i - REACH, y = j - REACH;
    const s = at[o], m = (Math.floor(s / GREAT) + 0.5) * GREAT, wetHere = HW[cellG(x, y)] === 1;
    // To the wall itself (or the water before it).
    let h = inG(HG, x, y);
    if (wetHere) { RAN[k * 2] = -1; continue; }
    if (KIND_AT[k] % BIOMES === BIOME.SNOW) continue;
    {
      walk(x, y, h, m, soft, loose);
      if (!AT_END.there && !AT_END.wet) continue;
      x = AT_END.x; y = AT_END.y; h = AT_END.wet ? Math.max(m, AT_END.h) : m;
    }
    const near = AT_END.wet;
    // (What the map says at the wall itself: by the strongest of all about it a wall climbed on to snow, and short ones came back.)
    const px = Math.min(WIDE - 1.001, Math.max(0, x + REACH)), py = Math.min(WIDE - 1.001, Math.max(0, y + REACH)), pi = px | 0, pj = py | 0, fx = px - pi, fy = py - pj, e = (pj * WIDE + pi) * SAYS, R = WIDE * SAYS;
    const said = (c: number): number => (at[e + c] * (1 - fx) + at[e + SAYS + c] * fx) * (1 - fy) + (at[e + R + c] * (1 - fx) + at[e + R + SAYS + c] * fx) * fy;
    const lift = said(1), drop = said(2);
    if (lift <= 0 && drop <= 0) continue;
    const base = near ? Math.min(half, Math.max(0, h - m)) : 0;
    RAN[k * 2] = sharp(lift) * Math.min(1, (base + (h >= m + half ? 0 : walk(x, y, h, m + half, soft, loose))) / half);
    RAN[k * 2 + 1] = sharp(drop) * Math.min(1, walk(x, y, h, m - half, soft, loose) / half);
  }
  // (Over the water beside it a step stands as on its bank.)
  for (let pass = 0; pass < 2; pass += 1) {
    for (let j = from; j <= to; j += 1) for (let i = from; i <= to; i += 1) { const k = j * WIDE + i; SPREAD[k] = RAN[k * 2]; }
    for (let j = from; j <= to; j += 1) for (let i = from; i <= to; i += 1) {
      const k = j * WIDE + i;
      if (SPREAD[k] >= 0) continue;
      const m = Math.max(i > from ? SPREAD[k - 1] : -1, i < to ? SPREAD[k + 1] : -1, j > from ? SPREAD[k - WIDE] : -1, j < to ? SPREAD[k + WIDE] : -1);
      RAN[k * 2] = m;
    }
  }
  for (let j = from; j <= to; j += 1) for (let i = from; i <= to; i += 1) { const k = j * WIDE + i; if (RAN[k * 2] < 0) RAN[k * 2] = 0; }
  for (let j = from; j <= to; j += 1) for (let i = from; i <= to; i += 1) { const k = j * WIDE + i; at[k * SAYS + 1] = RAN[k * 2]; at[k * SAYS + 2] = RAN[k * 2 + 1]; }
}
/** Which piece of a stepped slope`],
  // (A place goes to the lip's height or the foot's, no further: behind a low lip the land goes on as it lies.)
  [G, 'if ((k & 1) === 0) { const e = n * GREAT - s; return e > 0 ? e * up : e * down; }\n  const half = GREAT / 2 - HALF_WALL,', 'const half = GREAT / 2 - HALF_WALL;\n  if ((k & 1) === 0) { const e = n * GREAT - s; return e > 0 ? Math.max(0, e - half * (1 - up)) : Math.min(0, e + half * (1 - down)); }\n  const'],
  [N, 'A[o + 1] = smooth((A[o + 1] - 0.2) / 0.55);', 'A[o + 1] = A[o + 1] < 0 ? 0 : A[o + 1] > 1 ? 1 : A[o + 1];'],
  [N, 'A[o + 2] = smooth((A[o + 2] - 0.2) / 0.55);', 'A[o + 2] = A[o + 2] < 0 ? 0 : A[o + 2] > 1 ? 1 : A[o + 2];']];
// 6b. The same without walking: how much is climbed on steep ground ROUND a place (0.048 radii, the near counting most), over its wall and under it, each for itself.
const ROUNDS = [
  [G, '    at[o + 1] = at[o + 2] = falls;', '    at[o + 1] = at[o + 2] = 1 - 0.9 * smooth(0.34, 0.56, h) * smooth(peak0, peak1, slope);'],
  [G, '    if (falls > 0.01) any = true;', ''],
  [G, '  // A LONE LOW TOP, or a pit', '  any = climbRound(wt, t, family, frame, clock, w.kind === "desert" ? [sand0, sand1] : [from0, from1], [sand0, sand1]);\n  // A LONE LOW TOP, or a pit'],
  [G, '  const out = { of: at, any, baking, said:', '  if (any) for (let j = REACH - 2; j <= REACH + TILE + 1; j += 1) for (let i = REACH - 2; i <= REACH + TILE + 1; i += 1) { const o = (j * WIDE + i) * SAYS; at[o + 1] *= inG(HUP, i - REACH, j - REACH); at[o + 2] *= inG(HDOWN, i - REACH, j - REACH); if (w.kind === "desert" || LOOSE.has(KIND_AT[j * WIDE + i] % BIOMES)) at[o + 3] = Math.max(at[o + 3], smooth(0.05, 0.25, Math.max(at[o + 1], at[o + 2]))); } // (Loose sand never stands as a wall: where a step stands in it, there is rock.)\n  const out = { of: at, any, baking, said:'],
  [G, '/** Which piece of a stepped slope', `const G2 = 2, OFF = 28, GN = (TILE - 1 + 2 * OFF) / G2 + 1, FAR = 12;
const HG = new Float32Array(GN * GN), HS = new Float32Array(GN * GN), HR = new Float32Array(GN * GN), HL = new Uint8Array(GN * GN), HUP = new Float32Array(GN * GN), HDOWN = new Float32Array(GN * GN);
const DISCS: number[] = [], CONE: number[] = [];
let CONES = 0;
for (let j = -FAR; j <= FAR; j += 1) for (let i = -FAR; i <= FAR; i += 1) { const c = 1 - Math.hypot(i, j) / FAR; if (c > 0) { DISCS.push(j * GN + i); CONE.push(c); CONES += c; } }
const over3 = (A: Float32Array): void => {
  HR.set(A);
  for (let j = 1; j < GN - 1; j += 1) for (let i = 1; i < GN - 1; i += 1) { const k = j * GN + i; A[k] = (4 * HR[k] + 2 * (HR[k - 1] + HR[k + 1] + HR[k - GN] + HR[k + GN]) + HR[k - GN - 1] + HR[k - GN + 1] + HR[k + GN - 1] + HR[k + GN + 1]) / 16; }
};
const inG = (A: Float32Array, x: number, y: number): number => {
  const u = (x + OFF) / G2, v = (y + OFF) / G2, i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * GN + i;
  return (A[k] * (1 - a) + A[k + 1] * a) * (1 - b) + (A[k + GN] * (1 - a) + A[k + GN + 1] * a) * b;
};
function climbRound(wt: WorldTiles, t: Tile, family: Uint8Array, frame: number, clock: number, soft: number[], loose: number[]): boolean {
  const steps = TILE - 1;
  for (let j = 0, k = 0; j < GN; j += 1) for (let i = 0; i < GN; i += 1, k += 1) {
    const x = i * G2 - OFF, y = j * G2 - OFF;
    let q: Tile = t, u = x, v = y;
    const by = x >= -steps && y >= -steps && x <= 2 * steps && y <= 2 * steps ? besideAt(x, y) : null;
    if (by !== null) { q = by; u = x - (x < 0 ? -1 : x > steps ? 1 : 0) * steps; v = y - (y < 0 ? -1 : y > steps ? 1 : 0) * steps; }
    else if (x < 0 || y < 0 || x > steps || y > steps) {
      facePoint(t.face, t.a0 + (x / steps) * t.side, t.b0 + (y / steps) * t.side, P);
      faceOf(P[0], P[1], P[2]);
      q = finest(wt, FA[0], FA[1], FA[2], t.level, frame);
      if (q.level < t.level) ROUGH.is = true; // (Not there in full yet: read again later.)
      u = Math.min(steps, Math.max(0, Math.round(((FA[1] - q.a0) / q.side) * steps)));
      v = Math.min(steps, Math.max(0, Math.round(((FA[2] - q.b0) / q.side) * steps)));
    }
    const n = v * TILE + u, kind = family[kindsOf(wt, q, frame, clock)[n]];
    HG[k] = Math.max(0, q.height[n]);
    HS[k] = q.height[n] <= 0 || (WATER[kind] === 1 && kind % BIOMES !== BIOME.SEA_ICE) ? 0 : Math.hypot(q.slope[n * 3], q.slope[n * 3 + 1], q.slope[n * 3 + 2]);
    HL[k] = LOOSE.has(kind % BIOMES) ? 1 : 0;
  }
  over3(HG); over3(HS);
  for (let k = 0; k < GN * GN; k += 1) { const lim = HL[k] === 1 ? loose : soft; HS[k] *= smooth(lim[0], lim[1], HS[k]); }
  HUP.fill(0); HDOWN.fill(0);
  let any = false;
  const a = (OFF - 2) / G2, b = (OFF + steps + 2) / G2, need = (CONES / 2) * Math.min(soft[1], (GREAT / 2) * 1.91 / (FAR * G2 * 0.002));
  for (let j = a; j <= b; j += 1) for (let i = a; i <= b; i += 1) {
    const k = j * GN + i, m = (Math.floor(HG[k] / GREAT) + 0.5) * GREAT;
    let up = 0, down = 0;
    for (let n = 0; n < DISCS.length; n += 1) {
      const o = k + DISCS[n], s = HS[o];
      if (s === 0) continue;
      const h = HG[o] - m;
      if (h >= 0) { if (h < GREAT) up += s * CONE[n]; } else if (h > -GREAT) down += s * CONE[n];
    }
    HUP[k] = Math.min(1, Math.max(0, up / need - 0.15) / 0.85);
    HDOWN[k] = Math.min(1, Math.max(0, down / need - 0.15) / 0.85);
    if (HUP[k] > 0 || HDOWN[k] > 0) any = true;
  }
  return any;
}
/** Which piece of a stepped slope`],
  // (Dunes keep off steep ground, not off all a step has a say in.)
  [N, 'Math.min(1, 2 * Math.max(b.says[k * SAYS + 1], b.says[k * SAYS + 2], b.says[k * SAYS + 3] - 0.2))', 'Math.min(1, Math.max(0, b.says[k * SAYS + 4] - 3.4))'],
  ...CLIMB.slice(-3)];
// (On D's files the kinds are asked in another way.)
const onD = (list) => list.map(([f, a, b]) => f !== S ? [f, a, b] : a.startsWith('        kinds[n] = family[t.biome') ? [f, '        kinds[n] = family[own[k]];', b.replace('family[t.biome[k]]', 'family[own[k]]')] : a.startsWith('kinds[n] = family[q.biome') ? [f, a.replace('q.biome[', 'kindsOf(wt, q, frame, clock)['), b.replace('q.biome[', 'kindsOf(wt, q, frame, clock)[')] : [f, a, b]);
const BENT = FACE.filter(([, a]) => !a.startsWith('  const up = own.slice')), D_MENDS = [...onD(ROCKY), ...BENT, ...BEDS];
// (Its strength at the wall not made sharp.)
const SOFT = CLIMB.map(([f, a, b]) => [f, a, b.replace('smooth(0.2, 0.75, v)', 'Math.min(1, 1.5 * v)')]);
// (Bare rock over 12.5, and none on sand.)
const LESS = D_MENDS.map(([f, a, b]) => [f, a, b.replace('?? 10);', '?? 12.5);').replace('own === BIOME.DUNES) return kind;', 'own === BIOME.DUNES || own === BIOME.SAND || own === BIOME.SALT || own === BIOME.HOT_DESERT) return kind;')]);
const WAYS = { fit: [...ROUNDS, ...LESS], D: [], climb: CLIMB, soft: SOFT, mends: D_MENDS, round: ROUNDS, all: [...ROUNDS, ...D_MENDS], both: [...SOFT, ...D_MENDS], less: [...SOFT, ...LESS],  tops: TOPS, best: [...ROCKY, ...FACE, ...BEDS, ...TOPS], rocky: ROCKY, C: [], slow: SLOW, face: [...FACE], allC: [...SLOW, ...FACE, ...BEDS, ...ROCKY] };
const VIEWS = { green: ['temperate', 0, 1.006, 0.38], stand: ['temperate', 0, 1.0009, 0.95, 0.0125], sand: ['desert', 4, 1.006, 0.38], sandhigh: ['desert', 4, 1.02, 0.62], ice: ['ice', 2, 1.006, 0.38], high: ['temperate', 0, 1.02, 0.62], place: ['temperate', 0, 1.01, 0.62], down: ['temperate', 0, 1.006, 0.62] };
const [name, asked = 'C,tops,rocky,best'] = process.argv.slice(2);
const OUT = path.resolve('Temp/ground-styles/out');
fs.mkdirSync(OUT, { recursive: true });
const [W, H] = [480, 270];
const ways = asked.split(',').map((way) => {
  const L = load({ bare: true, plants: [...WAYS[way], [N, 'function greatNet(', 'export const GREAT_IS = { WIDE, SAYS, standsOver, pieceAt, middleOf: (w: any) => MIDDLE(w) };\nfunction greatNet('], [N, 'greatOf, pieceAt', 'middleOf as MIDDLE, greatOf, pieceAt']] });
  L.GREAT = L.NET.GREAT_IS;
  L.FIN.READ.on = L.PAPER.on = L.GROUND.on = true;
  if (L.Air?.EVENING) L.Air.EVENING.on = false;
  return { way, L };
});
const times = [];
/** Seen from straight above, a sample of the one map 3 x 3 cells: left how far a step lifts (grey), where a wall runs (green), a map that says "no step at all" (red), none asked for (violet), tiles' edges; right how steep, 0 to 15. */
async function mapOf(L, at, file) {
  let ts; fly(L, { ...at, W, H, clouds: false, path: 'drag', frames: 1, skip: 40 }, (f) => { ts = f.ts; });
  const tiles = [];
  const go = (t) => { if (t.level === 6) tiles.push(t); else for (const c of t.children ?? []) if (c) go(c); };
  for (const s of ts.seen.values()) for (const r of s.tiles.roots) go(r);
  const asked = tiles.filter((t) => t.great), count = {};
  for (const t of asked) count[t.face] = (count[t.face] ?? 0) + (t.great.any ? 1 : 0);
  const face = +Object.keys(count).sort((a, b) => count[b] - count[a])[0], on = tiles.filter((t) => t.face === face), some = on.filter((t) => t.great?.any);
  const i0 = Math.min(...some.map((t) => t.i)) - 1, i1 = Math.max(...some.map((t) => t.i)) + 1, j0 = Math.min(...some.map((t) => t.j)) - 1, j1 = Math.max(...some.map((t) => t.j)) + 1;
  const w = (i1 - i0 + 1) * 16, h = (j1 - j0 + 1) * 16, b = Buffer.alloc(w * h * 6);
  const { WIDE, SAYS } = L.GREAT, R = (WIDE - 17) / 2;
  for (const t of on) if (t.i >= i0 && t.i <= i1 && t.j >= j0 && t.j <= j1) for (let y = 0; y < 16; y += 1) for (let x = 0; x < 16; x += 1) {
    const p = (((t.j - j0) * 16 + y) * w * 2 + (t.i - i0) * 16 + x) * 3, q = p + w * 3, g = t.great, k = ((y + R) * WIDE + x + R) * SAYS;
    const slope = Math.hypot(...t.slope.slice((y * 17 + x) * 3, (y * 17 + x) * 3 + 3)), s = Math.min(255, slope * 17);
    const wall = g?.any && [SAYS, WIDE * SAYS].some((d) => Math.floor(g.of[k + d] / 0.36 + 0.5) !== Math.floor(g.of[k] / 0.36 + 0.5));
    const v = g?.any ? g.of[k + 1] * 220 : 0, c = !g ? [60, 0, 60] : !g.any ? [90, 0, 0] : wall ? [0, 90 + v * 0.7, 0] : [v, v, v];
    if (x === 0 || y === 0) c[2] = Math.max(c[2], 90);
    b[p] = c[0]; b[p + 1] = c[1]; b[p + 2] = c[2]; b[q] = b[q + 1] = b[q + 2] = s; if (g?.any && g.of[k + 5] > 0) b[q + 2] = 255;
  }
  await sharp(b, { raw: { width: w * 2, height: h, channels: 3 } }).resize(w * 6, h * 3, { kernel: 'nearest' }).png().toFile(path.join(OUT, `map-${file}.png`));
  // DO TWO TILES SAY THE SAME of the samples they share? How much higher a place stands by each (heights), where it lies, and where the two differ the most.
  const by = new Map(tiles.filter((t) => t.great).map((t) => [t.face + ':' + t.i + ':' + t.j, t])), lift = (g, k) => (g.any ? L.GREAT.standsOver(L.GREAT.pieceAt(g.of[k]), g.of[k], g.of[k + 1], g.of[k + 2]) : 0);
  const apart = []; let shared = 0;
  for (const t of by.values()) for (const [di, dj] of [[1, 0], [0, 1]]) {
    const q = by.get(t.face + ':' + (t.i + di) + ':' + (t.j + dj));
    if (!q || (!t.great.any && !q.great.any)) continue;
    for (let n = 0; n <= 16; n += 1) {
      const [x, y, u, v] = di ? [16, n, 0, n] : [n, 16, n, 0], a = ((y + R) * WIDE + x + R) * SAYS, b = ((v + R) * WIDE + u + R) * SAYS;
      const A = lift(t.great, a), B = lift(q.great, b);
      shared += 1; apart.push([Math.abs(A - B), A, B, t, q, a, b]);
    }
  }
  apart.sort((p, q) => q[0] - p[0]);
  console.log(JSON.stringify({ file, shared, over001: apart.filter((p) => p[0] > 0.01).length, over005: apart.filter((p) => p[0] > 0.05).length }));
  for (const [, A, B, t, q, a, b] of apart.slice(0, 6)) console.log(JSON.stringify({ file, stands: [+A.toFixed(3), +B.toFixed(3)], tile: [t.i, t.j], any: [t.great.any, q.great.any], rough: [t.great.rough, q.great.rough], tries: [t.great.tries, q.great.tries], says: [[...t.great.of.slice(a, a + 6)].map((v) => +v.toFixed(3)), [...q.great.of.slice(b, b + 6)].map((v) => +v.toFixed(3))] }));
  console.log(file, 'face', face, 'tiles', w / 16, 'x', h / 16, 'middle slope', L.GREAT.middleOf(ts.seen.values().next().value.tiles.world));
}
(async () => {
  const [kind, nth, away, sunHigh, along] = VIEWS[name];
  for (const { way, L } of ways) {
    let over = null;
    if (along) {
      const { w } = require('../terrain-readable/lib.cjs').worldOf(L, kind, nth), { g, t } = require('../terrain-readable/lib.cjs').placeOf(L, w), x = Math.cos(along), y = Math.sin(along);
      over = { g: g.map((v, i) => v * x + t[i] * y), t: t.map((v, i) => v * x - g[i] * y) };
    }
    let px = null; const draw = L.T.terrainDraw, down = name === 'down';
    const time = () => { const ms = [], T = { ...L.T, terrainDraw: (...a) => { const t = performance.now(), s = draw(...a); ms.push(performance.now() - t); return s; } };
      let pieces = 0; fly({ ...L, T }, { over, kind, nth, away, sunHigh, W: 384, H: 216, clouds: false, path: down ? 'down' : 'drag', frames: down ? 170 : 50, skip: down ? 0 : 40 }, () => { pieces = Math.max(pieces, L.NET.COUNT.pieces); });
      const last = ms.slice(down ? -150 : -45).sort((p, q) => p - q); return [last[last.length >> 1], last[Math.floor(last.length * 0.95)], pieces]; };
    if (process.argv[4] === 'map') { await mapOf(L, { over, kind, nth, away, sunHigh }, `${name}-${way}`); continue; }
    times.push({ way, time });
    if (down) continue;
    fly(L, { over, kind, nth, away, sunHigh, W, H, clouds: false, path: 'drag', frames: 1, skip: 40 }, (f) => { px ??= f.px.slice(); });
    const b = Buffer.alloc(W * H * 3); px.forEach((c, i) => { b[i * 3] = c & 255; b[i * 3 + 1] = (c >>> 8) & 255; b[i * 3 + 2] = (c >>> 16) & 255; });
    await sharp(b, { raw: { width: W, height: H, channels: 3 } }).resize(W * 2, H * 2, { kernel: 'nearest' }).png().toFile(path.join(OUT, `${name}-${way}.png`));
  }
  // (In turns, three rounds, each way's best: at 384 x 216.)
  const best = new Map(times.map(({ way }) => [way, [99, 99, 0]]));
  for (let r = 0; r < 3; r += 1) for (const { way, time } of r % 2 ? times.slice().reverse() : times) { const g = time(), m = best.get(way); m[0] = Math.min(m[0], g[0]); m[1] = Math.min(m[1], g[1]); m[2] = Math.max(m[2], g[2]); }
  for (const [way, g] of best) console.log(JSON.stringify({ view: name, way, middle: +g[0].toFixed(2), slow: +g[1].toFixed(2), pieces: g[2] }));
})();
