/**
 * GALAXIES THAT LIVE, seen whole (HEARTH): a galaxy's five maps (`hearth-map.ts`) as its life has made them by now (`form.ts`). Its own maps are what it grows to; here they are read through its form: as small
 * as it is yet, its light and gas in the lumps it began as, its arms evened out as their gas goes. Row by row, as its dress is made, so that no one picture has it all to do.
 */
import { BOX, MAPS } from '../starfieldplus/hearth';
import { lumpsOf, type Form, type Lump } from './form-look';

/** A roughness 0 to 1, once for the page, that goes on past its own edges; each galaxy reads it from a place of its own. */
const WIDE = 128;
let rough: Float32Array | null = null;
function roughNow(): Float32Array {
  if (rough !== null) return rough;
  rough = new Float32Array(WIDE * WIDE);
  const at = (x: number, y: number, n: number): number => ((Math.imul(Math.imul((x % n) + 53 * n, 374761393) ^ Math.imul((y % n) + 17, 668265263), 1274126177) >>> 8) & 0xffff) / 65535;
  const one = (x: number, y: number, n: number): number => {
    const [u, v] = [(x * n) / WIDE, (y * n) / WIDE];
    const [X, Y] = [Math.floor(u), Math.floor(v)];
    const [p, q] = [u - X, v - Y].map((t) => t * t * (3 - 2 * t));
    return (at(X, Y, n) * (1 - p) + at(X + 1, Y, n) * p) * (1 - q) + (at(X, Y + 1, n) * (1 - p) + at(X + 1, Y + 1, n) * p) * q;
  };
  for (let y = 0; y < WIDE; y += 1) for (let x = 0; x < WIDE; x += 1) rough[y * WIDE + x] = (one(x, y, 8) + 0.6 * one(x, y, 16) + 0.4 * one(x, y, 32)) / 2;
  return rough;
}
/** The roughness at a place of the disc (shares of its maps' width), from a galaxy's own place in it, `fine` of its squares to the width; smooth between them. */
function roughAt(rough: Float32Array, x: number, y: number, fine: number, sx: number, sy: number): number {
  const u = x * fine;
  const v = y * fine;
  const U = Math.floor(u);
  const V = Math.floor(v);
  const p = u - U;
  const q = v - V;
  const a = ((V + sy) & (WIDE - 1)) * WIDE;
  const b = ((V + 1 + sy) & (WIDE - 1)) * WIDE;
  const c = (U + sx) & (WIDE - 1);
  const d = (U + 1 + sx) & (WIDE - 1);
  return (rough[a + c] * (1 - p) + rough[a + d] * p) * (1 - q) + (rough[b + c] * (1 - p) + rough[b + d] * p) * q;
}
/** (Made ahead.) */
export const readyForms = (): void => void roughNow();

/** What a map has all round at each distance from its middle: what its arms come to when they are evened out. */
const RINGS = 96;
const RINGS_OF = new WeakMap<Float32Array, Float32Array>();
function ringsOf(map: Float32Array, n: number): Float32Array {
  const known = RINGS_OF.get(map);
  if (known !== undefined) return known;
  const out = new Float32Array((RINGS + 1) * MAPS);
  const many = new Float32Array(RINGS + 1);
  const by = (2 * RINGS) / n;
  const half = n / 2 - 0.5;
  for (let y = 0, q = 0; y < n; y += 1) for (let x = 0; x < n; x += 1, q += MAPS) {
    const r = Math.min(RINGS - 1, Math.floor(Math.sqrt((x - half) * (x - half) + (y - half) * (y - half)) * by));
    many[r] += 1;
    for (let k = 0; k < MAPS; k += 1) out[r * MAPS + k] += map[q + k];
  }
  for (let r = 0; r < RINGS; r += 1) for (let k = 0; k < MAPS; k += 1) out[r * MAPS + k] /= Math.max(1, many[r]);
  RINGS_OF.set(map, out);
  return out;
}

/** How thick a lump is in young suns a while old, young suns, births and gas, against the mean of a grown disc's (the maps' own one). */
const LUMP = { old: 0.1, mid: 0.5, blue: 2.6, births: 5, gas: 1.9 };
const GAS = new Float32Array(MAPS);
const SMALL = new Float32Array(MAPS);
/** A place between two maps, `turns` of the way from the one to the other. */
function between(into: Float32Array, was: Float32Array, comes: Float32Array, turns: number, c: number, row1: number, w00: number, w10: number, w01: number, w11: number): void {
  for (let k = 0; k < MAPS; k += 1) {
    const p = turns >= 1 ? 0 : was[c + k] * w00 + was[c + MAPS + k] * w10 + was[c + row1 + k] * w01 + was[c + row1 + MAPS + k] * w11;
    const o = turns <= 0 ? 0 : comes[c + k] * w00 + comes[c + MAPS + k] * w10 + comes[c + row1 + k] * w01 + comes[c + row1 + MAPS + k] * w11;
    into[k] = p * (1 - turns) + o * turns;
  }
}
/** The lumps of the galaxy asked for last (one's rows are asked for one after another). */
const LAST = { seed: -1, rag: -1, lumps: [] as Lump[] };

/** The maps of its own young gas (`hearth-gas.ts` youngSteps, `n` places a side; null: not run yet), and how much of them has come (0 to 1); and what they come over (`quick`: the small run of the same). */
export type Ran = { readonly maps: readonly (Float32Array | null)[]; readonly share: number; readonly quick?: Ran | null };
/** The two maps of a run a galaxy stands between at `along` (one that has not run is passed over: then it is the other alone), or none. */
function pairOf(ran: Ran | null | undefined, along: number, grown: Float32Array): readonly [Float32Array, Float32Array] | null {
  if (ran === null || ran === undefined || ran.share <= 0) return null;
  const first = Math.min(ran.maps.length - 1, Math.floor(along));
  const last = first + 1 >= ran.maps.length;
  const one = ran.maps[first];
  const two = last ? grown : ran.maps[first + 1];
  if (one === null && (last || two === null)) return null;
  return [one ?? (two as Float32Array), two ?? (one as Float32Array)];
}
/** Between which two of `many` young ages a galaxy stands, and how far from the one to the other (the grown one after the last of them): whole lumps at the first, a whole disc at the end. */
export const alongOf = (rag: number, many: number): number => (1 - rag) * many;
/** How wide a middle its heart's blaze blows clear at the most (radii), how much is left there, and how much thicker the gas stands in the rim it was pushed to. */
const HOLLOW = { wide: 0.42, left: 0.05, rim: 1.4, births: 2.5 } as const;
/** The rows just made with their middle blown clear. */
function cleared(out: Float32Array, m: number, from: number, to: number, clear: number): void {
  const reach = HOLLOW.wide * Math.sqrt(clear);
  const wide = BOX / m;
  for (let row = from; row < to; row += 1) {
    const Z = (row + 0.5 - m / 2) * wide;
    if (Math.abs(Z) > 1.6 * reach) continue;
    for (let col = Math.max(0, Math.floor(m / 2 - (1.6 * reach) / wide)); col < Math.min(m, m / 2 + (1.6 * reach) / wide); col += 1) {
      const X = (col + 0.5 - m / 2) * wide;
      const r = Math.sqrt(X * X + Z * Z) / reach;
      const t = Math.max(0, Math.min(1, (r - 0.75) / 0.3));
      const in1 = 1 + ((HOLLOW.left - 1) * (1 - t * t * (3 - 2 * t))) * Math.min(1, 2 * clear);
      const rim = clear * Math.max(0, 1 - Math.abs(r - 1.2) / 0.25);
      const q = (row * m + col) * MAPS;
      out[q + 2] *= in1 * (1 + HOLLOW.rim * rim);
      out[q + 3] *= in1 * (1 + HOLLOW.births * rim);
      out[q + 4] *= in1 * (1 + HOLLOW.rim * rim);
    }
  }
}
/** Rows `from` to `to` of `map` (`n` places a side; `skip`: only one of so many is asked for, each way, and the rows are counted so) as galaxy `seed` has them in the shape `form`, written into `out`. Its lumps are those its own gas ran into (`ran`), and till that has run, dealt ones of the same beginning. */
export function formRows(map: Float32Array, n: number, seed: number, form: Form, out: Float32Array, from: number, to: number, ran: Ran | null = null, skip = 1, clear = 0): void {
  const { size, rag, arms, round } = form;
  const clouds = roughNow();
  if (LAST.seed !== seed || LAST.rag !== rag) Object.assign(LAST, { seed, rag, lumps: rag > 0 ? lumpsOf(seed, rag) : [] });
  const { lumps } = LAST;
  const even = Math.max(1 - arms, round);
  const rings = even > 0 ? ringsOf(map, n) : map;
  const [sx, sy] = [(seed >>> 3) & (WIDE - 1), (seed >>> 11) & (WIDE - 1)];
  const along = alongOf(rag, ran?.maps.length ?? 0);
  const on = along - Math.min((ran?.maps.length ?? 1) - 1, Math.floor(along));
  const fine = pairOf(ran, along, map);
  const quick = pairOf(ran?.quick, along, map);
  const fineShare = fine === null ? 0 : (ran as Ran).share;
  // (Nothing is asked of what lies under a run that has come wholly.)
  const quickShare = quick === null || fineShare >= 1 ? 0 : (ran?.quick as Ran).share;
  const dealt = fineShare < 1 && quickShare < 1;
  const m = n / skip;
  // (Sixteen thousand places a picture: plain sums, and nothing made for any of them.)
  const own = rag <= 0 || dealt;
  const row1 = n * MAPS;
  const half = n / 2;
  const wide = BOX / n;
  const many = lumps.length;
  for (let row = from; row < to; row += 1) for (let col = 0; col < m; col += 1) {
    const q = (row * m + col) * MAPS;
    const x = (col + 0.5) * skip - 0.5;
    const y = (row + 0.5) * skip - 0.5;
    // (Where that is in the disc it grows to.)
    const u = (x + 0.5 - half) / size + half - 0.5;
    const v = (y + 0.5 - half) / size + half - 0.5;
    const U = Math.floor(u);
    const V = Math.floor(v);
    if (U < 0 || V < 0 || U >= n - 1 || V >= n - 1) {
      for (let k = 0; k < MAPS; k += 1) out[q + k] = 0;
      continue;
    }
    const a = u - U;
    const b = v - V;
    const c = (V * n + U) * MAPS;
    const w00 = (1 - a) * (1 - b);
    const w10 = a * (1 - b);
    const w01 = (1 - a) * b;
    const w11 = a * b;
    const X = (u + 0.5 - half) * wide;
    const Z = (v + 0.5 - half) * wide;
    // (Of what it grows to, nothing is asked while its own young gas is all there is.)
    if (own) {
      for (let k = 0; k < MAPS; k += 1) out[q + k] = map[c + k] * w00 + map[c + MAPS + k] * w10 + map[c + row1 + k] * w01 + map[c + row1 + MAPS + k] * w11;
      if (even > 0) {
        const r = (Math.sqrt(X * X + Z * Z) / (BOX / 2)) * RINGS;
        const R = Math.min(RINGS - 1, Math.floor(r));
        const s = Math.min(1, r - R);
        // (Evened out, its light thins to nothing well before its maps end, or their edge would be seen round it.)
        const rim = Math.max(0, Math.min(1, (1.2 - r * (BOX / 2 / RINGS)) / 0.45));
        const thins = rim * rim * (3 - 2 * rim);
        for (let k = 0; k < MAPS; k += 1) {
          const all = (rings[R * MAPS + k] * (1 - s) + rings[(R + 1) * MAPS + k] * s) * thins;
          out[q + k] += (all - out[q + k]) * even;
        }
      }
    }
    if (rag <= 0) continue;
    // (Faded evenly, two ages of its gas were one dull one: so it goes over place by place, by lumps some ten places wide.)
    const turns = fine === null && quickShare <= 0 ? 0 : Math.max(0, Math.min(1, (on * 1.25 - roughAt(clouds, u / n, v / n, WIDE, sx, sy)) / 0.25));
    if (fine !== null) between(GAS, fine[0], fine[1], turns, c, row1, w00, w10, w01, w11);
    if (fineShare >= 1) {
      for (let k = 0; k < MAPS; k += 1) out[q + k] = GAS[k];
      continue;
    }
    if (quickShare > 0 && quick !== null) between(SMALL, quick[0], quick[1], turns, c, row1, w00, w10, w01, w11);
    if (!dealt) {
      for (let k = 0; k < MAPS; k += 1) out[q + k] = fineShare > 0 ? SMALL[k] + (GAS[k] - SMALL[k]) * fineShare : SMALL[k];
      continue;
    }
    let thick = 0;
    for (let k = 0; k < many; k += 1) {
      const lump = lumps[k];
      const d = (X - lump.x) * (X - lump.x) + (Z - lump.y) * (Z - lump.y);
      const w = 1.5 * lump.wide * lump.wide;
      if (d < 6 * w) thick += lump.much * Math.exp(-d / w);
    }
    // (Torn as clouds are: thick where the roughness is, and thin stuff between the lumps.)
    const t = roughAt(clouds, x / n, y / n, 2 * WIDE, sx, sy);
    const torn = Math.max(0, (t - 0.3) / 0.35);
    const thin = Math.max(0, 1 - (X * X + Z * Z) / 0.9);
    const here = Math.min(1.5, thick * (0.25 + 1.1 * torn));
    out[q] += (LUMP.old * thick - out[q]) * rag;
    out[q + 1] += (LUMP.mid * here - out[q + 1]) * rag;
    out[q + 2] += (LUMP.blue * here + 0.12 * thin * torn - out[q + 2]) * rag;
    out[q + 3] += (LUMP.births * here * here * here * torn - out[q + 3]) * rag;
    out[q + 4] += (LUMP.gas * here + 0.35 * thin * (0.4 + torn) - out[q + 4]) * rag;
    if (quickShare > 0) for (let k = 0; k < MAPS; k += 1) out[q + k] += (SMALL[k] - out[q + k]) * quickShare;
    if (fineShare > 0) for (let k = 0; k < MAPS; k += 1) out[q + k] += (GAS[k] - out[q + k]) * fineShare;
  }
  if (clear > 0) cleared(out, m, from, to, clear);
}
