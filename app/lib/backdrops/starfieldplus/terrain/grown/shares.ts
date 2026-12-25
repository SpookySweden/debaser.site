/**
 * THE LAND'S RECORD (docs/lanes/land-record/BRIEF.md): what lies on a sample of land, told as HOW MUCH of each kind, in sixteenths that add up to sixteen; and how a parent's sample is dealt out among the sixteen samples under it.
 *
 * THE PARENT SAYS HOW MUCH, THE CHILD SAYS WHERE. A child's own causes (how steep, how cold, how wet: its LEADS) only ever put children in order; how much there is of a kind was said above. The moved nought that makes the share
 * come out is worked out once for a parent's sample and goes evenly to the next, so no square of the parent shows. Then the sixteenths are counted out one by one, and the sixteen add up to their parent to the last of them.
 * WATER IS NOT DEALT. Shores and lakes are where the height says; they take their places first, and the land's kinds share what is left as the parent said.
 *
 * Plain sums, no page, no state. A sample (x, y) lies ON the parent's (x / 4, y / 4): so a parent's sample X has the children 4X - 2 to 4X + 1, and that is a BLOCK. Nothing on the site reads this yet.
 */
export const KINDS = ['ROCK', 'SCREE', 'SAND', 'SOIL', 'STRAW', 'MEADOW', 'MARSH', 'MOSS', 'BROAD', 'NEEDLE', 'CRUST', 'SNOW', 'ICE', 'FRESH', 'SEA'] as const;
export type Kind = (typeof KINDS)[number];
export const K = Object.fromEntries(KINDS.map((k, n) => [k, n])) as Record<Kind, number>;
export const MANY = KINDS.length;
/** The kinds that are dealt: all before the waters. */
export const LAND_KINDS = K.FRESH;
export const WHOLE = 16;

/** Samples along a square, and how many past it on every side its shares are right for: a block and a bit. */
const CORE = 128;
export const EDGE = 4;
export const SIDE = CORE + 2 * EDGE;
/** How far past the square a child's causes must be known: three blocks (one for its rim, one for each round of the nought). */
export const REACH = 14;
export const WIDE = CORE + 2 * REACH;
/** Blocks along that, the first being block -3. */
const FIRST = -3;
const BLOCKS = WIDE / 4;
/** How far a nought may be moved (as a logarithm: some 1 to 50). Where that isn't enough the parent was wrong: counted, never hidden. */
export const BOUND = 4;
/** Told outright: how much of a sample is rock, broken stone or snow its own land says (as odds), so the parent can be found wrong. All other kinds only lean, and their nought may go as far as it must. */
const OUTRIGHT = new Uint8Array(MANY); OUTRIGHT[K.ROCK] = 1; OUTRIGHT[K.SCREE] = 1; OUTRIGHT[K.SNOW] = 1;

export type Told = { /** Blocks dealt; those whose nought hit its bound; those where the child has other water than the parent said. */ blocks: number; bound: number; water: number };
export const toldNothing = (): Told => ({ blocks: 0, bound: 0, water: 0 });

/**
 * WHOLE SIXTEENTHS OUT OF PARTS. `want[c * many + q]`: how much of kind q child c would have (in sixteenths, broken); every child is to have `full[c]` of them and every kind `total[q]`. Largest remainder first, and what still lacks goes where most is
 * lacking: both sums always come out. Sums of `full` and `total` must be the same.
 */
export function countOut(want: Float64Array, children: number, many: number, full: ArrayLike<number>, total: ArrayLike<number>, out: Uint8Array): void {
  const row = new Int32Array(children), col = new Int32Array(many);
  let left = 0;
  for (let q = 0; q < many; q += 1) col[q] = total[q];
  for (let c = 0; c < children; c += 1) {
    row[c] = full[c];
    left += full[c];
    for (let q = 0; q < many; q += 1) {
      const v = Math.min(row[c], col[q], Math.floor(want[c * many + q] + 1e-9));
      out[c * many + q] = v; row[c] -= v; col[q] -= v; left -= v;
    }
  }
  while (left > 0) {
    let best = -Infinity, at = -1;
    for (let c = 0; c < children; c += 1) {
      if (row[c] === 0) continue;
      for (let q = 0; q < many; q += 1) {
        if (col[q] === 0) continue;
        const v = Math.round((want[c * many + q] - out[c * many + q]) * 65536); // (rounded: a tie is a tie for both neighbours)
        if (v > best) { best = v; at = c * many + q; }
      }
    }
    const c = Math.floor(at / many), q = at % many;
    out[at] += 1; row[c] -= 1; col[q] -= 1; left -= 1;
  }
}

/** So many whole parts of `parts` (any measure) as make `sum`, the largest remainders first. */
export function wholeOf(parts: ArrayLike<number>, sum: number, out: Int32Array): Int32Array {
  let all = 0, have = 0;
  const n = parts.length, rest = new Float64Array(n);
  for (let q = 0; q < n; q += 1) all += parts[q];
  if (!(all > 0)) { out.fill(0); return out; }
  for (let q = 0; q < n; q += 1) { const v = (parts[q] / all) * sum; out[q] = Math.floor(v + 1e-9); rest[q] = v - out[q]; have += out[q]; }
  while (have < sum) { let best = -1; for (let q = 0; q < n; q += 1) if (parts[q] > 0 && (best < 0 || rest[q] > rest[best])) best = q; out[best] += 1; rest[best] -= 1; have += 1; }
  return out;
}

/**
 * DEALT OUT. `parent`: its shares (SIDE by SIDE by MANY); (px, py): the parent's sample on which this square's sample 0 lies. `leads`: WIDE by WIDE by LAND_KINDS, the first sample being -REACH: how far each kind leads there by the child's own causes, as a
 * logarithm (nought: no better and no worse than elsewhere). `water`: WIDE by WIDE, 0 land, or the kind of water (FRESH, SEA) that fills the sample. Out come SIDE by SIDE by MANY sixteenths, the same whichever of two neighbours asks.
 */
export function deal(parent: Uint8Array, px: number, py: number, leads: Float32Array, water: Uint8Array, told: Told = toldNothing()): Uint8Array {
  const L = LAND_KINDS, out = new Uint8Array(SIDE * SIDE * MANY), weight = new Float64Array(WIDE * WIDE * L), nought = new Float64Array(BLOCKS * BLOCKS * L), sum = new Float64Array(L);
  const above = (bx: number, by: number): number => ((py + by + EDGE) * SIDE + px + bx + EDGE) * MANY;
  // What the parent says, gone over evenly, times how the child's causes lean.
  for (let y = 0; y < WIDE; y += 1) for (let x = 0; x < WIDE; x += 1) {
    const k = (y * WIDE + x) * L;
    if (water[y * WIDE + x] !== 0) continue;
    const u = Math.min(SIDE - 1 - EDGE - px, (x - REACH) / 4), v = Math.min(SIDE - 1 - EDGE - py, (y - REACH) / 4), a = Math.floor(u), b = Math.floor(v), s = u - a, t = v - b;
    const p = above(a, b), p1 = s > 0 ? p + MANY : p, r = t > 0 ? p + SIDE * MANY : p, r1 = s > 0 ? r + MANY : r;
    for (let q = 0; q < L; q += 1) {
      const said = (parent[p + q] * (1 - s) + parent[p1 + q] * s) * (1 - t) + (parent[r + q] * (1 - s) + parent[r1 + q] * s) * t;
      weight[k + q] = said > 0 ? (OUTRIGHT[q] === 1 ? WHOLE : said) * Math.exp(leads[k + q]) : 0;
    }
  }
  /** A child's parts at a sample, with the nought moved, adding up to sixteen; false on water or where nothing is. */
  const one = new Float64Array(L);
  const partsAt = (x: number, y: number, moved: boolean): boolean => {
    const k = (y * WIDE + x) * L;
    if (water[y * WIDE + x] !== 0) return false;
    let all = 0;
    if (moved) {
      const u = Math.min(BLOCKS - 1, Math.max(0, (x - REACH + 0.5) / 4 - FIRST)), v = Math.min(BLOCKS - 1, Math.max(0, (y - REACH + 0.5) / 4 - FIRST)), a = Math.min(BLOCKS - 2, Math.floor(u)), b = Math.min(BLOCKS - 2, Math.floor(v)), s = u - a, t = v - b, /* (a block's middle lies half a sample before its parent's place) */ n = (b * BLOCKS + a) * L, d = BLOCKS * L;
      for (let q = 0; q < L; q += 1) { const w = weight[k + q]; one[q] = w === 0 ? 0 : w * Math.exp((nought[n + q] * (1 - s) + nought[n + L + q] * s) * (1 - t) + (nought[n + d + q] * (1 - s) + nought[n + d + L + q] * s) * t); all += one[q]; }
    } else for (let q = 0; q < L; q += 1) { one[q] = weight[k + q]; all += one[q]; }
    if (!(all > 0)) return false;
    for (let q = 0; q < L; q += 1) one[q] *= WHOLE / all;
    return true;
  };
  // THE NOUGHT, in two rounds, each a block farther in: so what stands in the end asks nothing past the causes that are known.
  for (let round = 0; round < 2; round += 1) {
    const next = Float64Array.from(nought);
    for (let by = round; by < BLOCKS - round; by += 1) for (let bx = round; bx < BLOCKS - round; bx += 1) {
      sum.fill(0); let places = 0, land = 0;
      for (let j = 0; j < 4; j += 1) for (let i = 0; i < 4; i += 1) if (partsAt(bx * 4 + i, by * 4 + j, round > 0)) { places += 1; for (let q = 0; q < L; q += 1) sum[q] += one[q]; }
      const p = above(bx + FIRST, by + FIRST), n = (by * BLOCKS + bx) * L;
      for (let q = 0; q < L; q += 1) land += parent[p + q];
      if (places === 0 || land === 0) continue;
      for (let q = 0; q < L; q += 1) {
        const to = (parent[p + q] / land) * WHOLE * places;
        const most = OUTRIGHT[q] === 1 ? BOUND : 12; next[n + q] = Math.min(most, Math.max(-most, nought[n + q] + Math.log((to + 0.02) / (sum[q] + 0.02))));
      }
    }
    nought.set(next);
  }
  // COUNTED OUT, block by block: what the even nought left over is put right among the sixteen themselves.
  const want = new Float64Array(16 * L), full = new Int32Array(16), total = new Int32Array(L), units = new Uint8Array(16 * L), share = new Float64Array(L);
  for (let by = 2; by < BLOCKS - 2; by += 1) for (let bx = 2; bx < BLOCKS - 2; bx += 1) {
    let places = 0, land = 0, hit = false;
    const p = above(bx + FIRST, by + FIRST), n = (by * BLOCKS + bx) * L;
    for (let q = 0; q < L; q += 1) land += parent[p + q];
    want.fill(0);
    for (let c = 0; c < 16; c += 1) {
      const x = bx * 4 + (c & 3), y = by * 4 + (c >> 2);
      full[c] = water[y * WIDE + x] !== 0 ? 0 : WHOLE;
      if (full[c] === 0) continue;
      places += 1;
      if (partsAt(x, y, true)) want.set(one, c * L);
    }
    const inside = bx >= 3 && by >= 3 && bx < BLOCKS - 4 && by < BLOCKS - 4;
    // (Land the parent didn't know of: it takes what lies round it; where nothing does, meadow.)
    for (let q = 0; q < L; q += 1) { if (land > 0) share[q] = parent[p + q]; else { share[q] = 0; for (let c = 0; c < 16; c += 1) share[q] += want[c * L + q]; } if (OUTRIGHT[q] === 1 && nought[n + q] >= BOUND && parent[p + q] > 0) hit = true; }
    if (places > 0 && land === 0 && !share.some((v) => v > 0)) share[K.MEADOW] = 1;
    if (inside) { told.blocks += 1; if (hit) told.bound += 1; if (places !== land) told.water += 1; }
    if (places > 0) {
      wholeOf(share, places * WHOLE, total);
      for (let turn = 0; turn < 6; turn += 1) {
        for (let c = 0; c < 16; c += 1) { let all = 0; for (let q = 0; q < L; q += 1) { if (total[q] === 0) want[c * L + q] = 0; all += want[c * L + q]; } if (full[c] > 0) for (let q = 0; q < L; q += 1) want[c * L + q] = all > 0 ? (want[c * L + q] * WHOLE) / all : total[q] / places; }
        for (let q = 0; q < L; q += 1) { let all = 0; for (let c = 0; c < 16; c += 1) all += want[c * L + q]; for (let c = 0; c < 16; c += 1) if (full[c] > 0) want[c * L + q] = all > 0 ? (want[c * L + q] * total[q]) / all : total[q] / places; }
      }
      countOut(want, 16, L, full, total, units);
    }
    for (let c = 0; c < 16; c += 1) {
      const x = bx * 4 + (c & 3) - REACH + EDGE, y = by * 4 + (c >> 2) - REACH + EDGE;
      if (x < 0 || y < 0 || x >= SIDE || y >= SIDE) continue;
      const o = (y * SIDE + x) * MANY;
      if (full[c] === 0) out[o + water[(by * 4 + (c >> 2)) * WIDE + bx * 4 + (c & 3)]] = WHOLE;
      else for (let q = 0; q < L; q += 1) out[o + q] = units[c * L + q];
    }
  }
  return out;
}

/**
 * THE FIRST TO SAY. The coarsest level has no parent: `sharp` (WIDE by WIDE by LAND_KINDS, any measure) is how much of each kind its own causes and the measured sums give. Counted out by sixteens as well, so a kind of which there
 * is less than a sixteenth everywhere is still there, on the samples that have most of it.
 */
export function first(sharp: Float32Array, water: Uint8Array): Uint8Array {
  // (Where one climate ends and the next begins, a sample holds some of both: each takes a quarter to a half from those beside it.)
  const L = LAND_KINDS, parts = new Float32Array(sharp.length);
  for (let y = 1; y < WIDE - 1; y += 1) for (let x = 1; x < WIDE - 1; x += 1) { const k = y * WIDE + x; if (water[k] !== 0) continue; for (let b = -1; b <= 1; b += 1) for (let a = -1; a <= 1; a += 1) { const n = k + b * WIDE + a, much = (2 - Math.abs(a)) * (2 - Math.abs(b)); if (water[n] === 0) for (let q = 0; q < L; q += 1) parts[k * L + q] += much * sharp[n * L + q]; } }
  const out = new Uint8Array(SIDE * SIDE * MANY), want = new Float64Array(16 * L), full = new Int32Array(16), total = new Int32Array(L), units = new Uint8Array(16 * L), share = new Float64Array(L);
  for (let by = 2; by < BLOCKS - 2; by += 1) for (let bx = 2; bx < BLOCKS - 2; bx += 1) {
    want.fill(0); share.fill(0); let places = 0;
    for (let c = 0; c < 16; c += 1) {
      const k = (by * 4 + (c >> 2)) * WIDE + bx * 4 + (c & 3); full[c] = water[k] !== 0 ? 0 : WHOLE; if (full[c] === 0) continue;
      places += 1; let all = 0; for (let q = 0; q < L; q += 1) all += parts[k * L + q];
      for (let q = 0; q < L; q += 1) { want[c * L + q] = all > 0 ? (parts[k * L + q] / all) * WHOLE : q === K.MEADOW ? WHOLE : 0; share[q] += want[c * L + q]; }
    }
    if (places > 0) { wholeOf(share, places * WHOLE, total); countOut(want, 16, L, full, total, units); }
    for (let c = 0; c < 16; c += 1) {
      const x = bx * 4 + (c & 3), y = by * 4 + (c >> 2), i = x - REACH + EDGE, j = y - REACH + EDGE; if (i < 0 || j < 0 || i >= SIDE || j >= SIDE) continue;
      const o = (j * SIDE + i) * MANY; if (full[c] === 0) out[o + water[y * WIDE + x]] = WHOLE; else for (let q = 0; q < L; q += 1) out[o + q] = units[c * L + q];
    }
  }
  return out;
}

/** THE LEADER of a sample: its woods count as one (they are told apart after that). Gives the kind; of water, that water. */
export function leader(u: ArrayLike<number>, o: number): number {
  if (u[o + K.SEA] > 0) return K.SEA; if (u[o + K.FRESH] > 0) return K.FRESH;
  const wood = u[o + K.BROAD] + u[o + K.NEEDLE]; let best = -1, most = -1;
  for (let q = 0; q < LAND_KINDS; q += 1) if (q !== K.BROAD && q !== K.NEEDLE && u[o + q] > most) { most = u[o + q]; best = q; }
  return wood >= most ? (u[o + K.NEEDLE] > u[o + K.BROAD] ? K.NEEDLE : K.BROAD) : best;
}
