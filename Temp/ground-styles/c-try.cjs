// PIECE C's OWN CODE with one mend after another put in, in memory only: stills, how many pieces, and the time beside C as it is, in turns in one run. Run it on that branch's files:
//   node Temp/ground-styles/c-try.cjs <view> [ways]      views: green, sand, ice, stand, high, down (time only)
const fs = require('node:fs'), path = require('node:path');
const sharp = require('sharp');
const { load, fly } = require('../terrain-readable/lib.cjs');
const G = 'ground-great.ts', N = 'ground-net.ts';
const REACH = [G, 'const REACH = 12;', 'const REACH = 18;'];
// 1. A step's strength fades slowly by steepness (evened over some 0.012 radii each way), and is no longer made sharp; snow about has its say.
const SLOW = [REACH,
  [G, '  // WHERE A WALL RUNS goes by', `  if (any) {
    for (let k = 0; k < WIDE * WIDE; k += 1) TOPS[k] = KIND_AT[k] % BIOMES === BIOME.SNOW ? 1 : 0;
    evened(TOPS, ALL, BOX, SPREAD);
    const free = Float32Array.from(SPREAD, (v) => 1 - smooth(0.15, 0.45, v));
    for (const c of [1, 2]) {
      for (let k = 0; k < WIDE * WIDE; k += 1) TOPS[k] = at[k * SAYS + c] * free[k];
      for (let pass = 0; pass < 3; pass += 1) { evened(TOPS, ALL, BOX, SPREAD); TOPS.set(SPREAD); }
      for (let k = 0; k < WIDE * WIDE; k += 1) at[k * SAYS + c] = KIND_AT[k] % BIOMES === BIOME.SNOW ? 0 : Math.min(1, 1.5 * TOPS[k] * free[k]);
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
  [N, "import { GREAT_LEVEL,", "import { blockAt, GREAT_LEVEL,"],
  [N, 'const lean = leanStep(turned(0, -1))', 'const lean = leanStep(turned(0, -1) + ((b.says as Float32Array)[o + 3] > IS_ROCK ? 0.55 * blockAt(X, Y, Z) : 0))'],
  [N, '  const up = own.slice();\n', '  for (let k = 0, o = 0; k < NN; k += 1, o += SAYS) if ((own[o + 1] > 0 || own[o + 2] > 0) && own[o + 3] > 0.3) own[o] += 0.006 * blockAt(b.at[k * 3], b.at[k * 3 + 1], b.at[k * 3 + 2]);\n  const up = own.slice();\n']];
// 3. Beds: half as strong, and broken from block to block.
const BEDS = [
  [G, 'export function bedsOf', 'export function bedsOf'],
  [N, 'bed === BED.other ? C.blend(rock, 0xff000000, 0.13) : bed === BED.pale ? C.blend(rock, V.white, 0.24) : C.blend(rock, 0xff000000, 0.3)', 'bed === BED.other ? C.blend(rock, 0xff000000, 0.08) : bed === BED.pale ? C.blend(rock, V.white, 0.13) : C.blend(rock, 0xff000000, 0.17)'],
  [N, '    low += 0.05 * Math.sin(', '    low += 0.035 * blockAt(A[at], A[at + 1], A[at + 2]) + 0.05 * Math.sin(']];
const WAYS = { C: [], slow: SLOW, face: [...FACE], all: [...SLOW, ...FACE, ...BEDS] };
const VIEWS = { green: ['temperate', 0, 1.006, 0.38], stand: ['temperate', 0, 1.0009, 0.95, 0.0125], sand: ['desert', 4, 1.006, 0.38], sandhigh: ['desert', 4, 1.02, 0.62], ice: ['ice', 2, 1.006, 0.38], high: ['temperate', 0, 1.02, 0.62], place: ['temperate', 0, 1.01, 0.62] };
const [name, asked = 'C,slow,face,all'] = process.argv.slice(2);
const OUT = path.resolve('Temp/ground-styles/out');
fs.mkdirSync(OUT, { recursive: true });
const [W, H] = [480, 270];
const ways = asked.split(',').map((way) => {
  const L = load({ bare: true, plants: WAYS[way] });
  L.FIN.READ.on = L.PAPER.on = L.GROUND.on = true;
  if (L.Air?.EVENING) L.Air.EVENING.on = false;
  return { way, L };
});
(async () => {
  const [kind, nth, away, sunHigh, along] = VIEWS[name];
  for (const { way, L } of ways) {
    let over = null;
    if (along) {
      const { w } = require('../terrain-readable/lib.cjs').worldOf(L, kind, nth), { g, t } = require('../terrain-readable/lib.cjs').placeOf(L, w), x = Math.cos(along), y = Math.sin(along);
      over = { g: g.map((v, i) => v * x + t[i] * y), t: t.map((v, i) => v * x - g[i] * y) };
    }
    let px = null; const ms = [], draw = L.T.terrainDraw;
    const T = { ...L.T, terrainDraw: (...a) => { const t = performance.now(), s = draw(...a); ms.push(performance.now() - t); return s; } };
    fly({ ...L, T }, { over, kind, nth, away, sunHigh, W, H, clouds: false, path: 'drag', frames: 50, skip: 40 }, (f) => { px ??= f.px.slice(); });
    const last = ms.slice(-45).sort((p, q) => p - q);
    console.log(JSON.stringify({ view: name, way, pieces: L.NET.COUNT.pieces, middle: +last[22].toFixed(2), slow: +last[42].toFixed(2) }));
    const b = Buffer.alloc(W * H * 3); px.forEach((c, i) => { b[i * 3] = c & 255; b[i * 3 + 1] = (c >>> 8) & 255; b[i * 3 + 2] = (c >>> 16) & 255; });
    await sharp(b, { raw: { width: W, height: H, channels: 3 } }).resize(W * 2, H * 2, { kernel: 'nearest' }).png().toFile(path.join(OUT, `${name}-${way}.png`));
  }
})();
