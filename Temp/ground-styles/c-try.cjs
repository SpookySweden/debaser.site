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
  [N, 'const lean = leanStep(turned(0, -1))', 'const id = (b.says as Float32Array)[o + 3] > IS_ROCK ? blockAt(X, Y, Z) : 0, lean = Math.max(-2, Math.min(2, leanStep(turned(0, -1)) + (id < -0.5 ? -2 : id < 0 ? -1 : id > 0.6 ? 1 : 0)))'],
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
const WAYS = { tops: TOPS, best: [...ROCKY, ...FACE, ...BEDS, ...TOPS], rocky: ROCKY, C: [], slow: SLOW, face: [...FACE], all: [...SLOW, ...FACE, ...BEDS, ...ROCKY] };
const VIEWS = { green: ['temperate', 0, 1.006, 0.38], stand: ['temperate', 0, 1.0009, 0.95, 0.0125], sand: ['desert', 4, 1.006, 0.38], sandhigh: ['desert', 4, 1.02, 0.62], ice: ['ice', 2, 1.006, 0.38], high: ['temperate', 0, 1.02, 0.62], place: ['temperate', 0, 1.01, 0.62], down: ['temperate', 0, 1.006, 0.62] };
const [name, asked = 'C,tops,rocky,best'] = process.argv.slice(2);
const OUT = path.resolve('Temp/ground-styles/out');
fs.mkdirSync(OUT, { recursive: true });
const [W, H] = [480, 270];
const ways = asked.split(',').map((way) => {
  const L = load({ bare: true, plants: WAYS[way] });
  L.FIN.READ.on = L.PAPER.on = L.GROUND.on = true;
  if (L.Air?.EVENING) L.Air.EVENING.on = false;
  return { way, L };
});
const times = [];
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
