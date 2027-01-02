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
  const [u, v] = [x * fine, y * fine];
  const [U, V] = [Math.floor(u), Math.floor(v)];
  const [p, q] = [u - U, v - V];
  const at = (a: number, b: number): number => rough[((V + b + sy) & (WIDE - 1)) * WIDE + ((U + a + sx) & (WIDE - 1))];
  return (at(0, 0) * (1 - p) + at(1, 0) * p) * (1 - q) + (at(0, 1) * (1 - p) + at(1, 1) * p) * q;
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
  for (let y = 0; y < n; y += 1) for (let x = 0; x < n; x += 1) {
    const r = Math.min(RINGS - 1, Math.floor((Math.sqrt((x + 0.5 - n / 2) ** 2 + (y + 0.5 - n / 2) ** 2) / (n / 2)) * RINGS));
    many[r] += 1;
    for (let k = 0; k < MAPS; k += 1) out[r * MAPS + k] += map[(y * n + x) * MAPS + k];
  }
  for (let r = 0; r < RINGS; r += 1) for (let k = 0; k < MAPS; k += 1) out[r * MAPS + k] /= Math.max(1, many[r]);
  RINGS_OF.set(map, out);
  return out;
}

/** How thick a lump is in young suns a while old, young suns, births and gas, against the mean of a grown disc's (the maps' own one). */
const LUMP = { old: 0.1, mid: 0.5, blue: 2.6, births: 5, gas: 1.9 };
const GAS = new Float32Array(MAPS);
/** The lumps of the galaxy asked for last (one's rows are asked for one after another). */
const LAST = { seed: -1, rag: -1, lumps: [] as Lump[] };

/** The maps of its own young gas (`hearth-gas.ts` youngSteps, `n` places a side; null: not run yet), and how much of them has come (0 to 1). */
export type Ran = { readonly maps: readonly (Float32Array | null)[]; readonly share: number };
/** Between which two of `many` young ages a galaxy stands, and how far from the one to the other (the grown one after the last of them): whole lumps at the first, a whole disc at the end. */
export const alongOf = (rag: number, many: number): number => (1 - rag) * many;
/** Rows `from` to `to` of `map` (`n` places a side; `skip`: only one of so many is asked for, each way, and the rows are counted so) as galaxy `seed` has them in the shape `form`, written into `out`. Its lumps are those its own gas ran into (`ran`), and till that has run, dealt ones of the same beginning. */
export function formRows(map: Float32Array, n: number, seed: number, form: Form, out: Float32Array, from: number, to: number, ran: Ran | null = null, skip = 1): void {
  const { size, rag, arms, round } = form;
  const clouds = roughNow();
  if (LAST.seed !== seed || LAST.rag !== rag) Object.assign(LAST, { seed, rag, lumps: rag > 0 ? lumpsOf(seed, rag) : [] });
  const { lumps } = LAST;
  const even = Math.max(1 - arms, round);
  const rings = even > 0 ? ringsOf(map, n) : map;
  const [sx, sy] = [(seed >>> 3) & (WIDE - 1), (seed >>> 11) & (WIDE - 1)];
  const along = alongOf(rag, ran?.maps.length ?? 0);
  const first = Math.min((ran?.maps.length ?? 1) - 1, Math.floor(along));
  // (One that has not run yet is passed over: then it is the other alone.)
  const grown = ran !== null && first + 1 >= ran.maps.length;
  const [one, two] = ran === null ? [null, null] : [ran.maps[first], grown ? map : ran.maps[first + 1]];
  const [early, late] = [one ?? (grown ? null : two), two ?? one];
  const between = along - first;
  const dealt = ran === null || early === null || late === null ? 1 : 1 - ran.share;
  const m = n / skip;
  for (let row = from; row < to; row += 1) for (let col = 0; col < m; col += 1) {
    const q = (row * m + col) * MAPS;
    const [x, y] = [(col + 0.5) * skip - 0.5, (row + 0.5) * skip - 0.5];
    // (Where that is in the disc it grows to.)
    const u = (x + 0.5 - n / 2) / size + n / 2 - 0.5;
    const v = (y + 0.5 - n / 2) / size + n / 2 - 0.5;
    const [U, V] = [Math.floor(u), Math.floor(v)];
    if (U < 0 || V < 0 || U >= n - 1 || V >= n - 1) {
      for (let k = 0; k < MAPS; k += 1) out[q + k] = 0;
      continue;
    }
    const [a, b, c] = [u - U, v - V, (V * n + U) * MAPS];
    const [X, Z] = [((u + 0.5) / n - 0.5) * BOX, ((v + 0.5) / n - 0.5) * BOX];
    const r = (Math.sqrt(X * X + Z * Z) / (BOX / 2)) * RINGS;
    const R = Math.min(RINGS - 1, Math.floor(r));
    const s = Math.min(1, r - R);
    // (Evened out, its light thins to nothing well before its maps end, or their edge would be seen round it.)
    const rim = Math.max(0, Math.min(1, (1.2 - r * (BOX / 2 / RINGS)) / 0.45));
    const thins = rim * rim * (3 - 2 * rim);
    // (Of what it grows to, nothing is asked while its own young gas is all there is.)
    if (rag <= 0 || dealt > 0) for (let k = 0; k < MAPS; k += 1) {
      const own = (map[c + k] * (1 - a) + map[c + MAPS + k] * a) * (1 - b) + (map[c + n * MAPS + k] * (1 - a) + map[c + (n + 1) * MAPS + k] * a) * b;
      if (even <= 0) {
        out[q + k] = own;
        continue;
      }
      const all = (rings[R * MAPS + k] * (1 - s) + rings[(R + 1) * MAPS + k] * s) * thins;
      out[q + k] = own + (all - own) * even;
    }
    if (rag <= 0) continue;
    // (Faded evenly, two ages of its gas were one dull one: so it goes over place by place, by lumps some ten places wide.)
    const turns = Math.max(0, Math.min(1, (between * 1.25 - roughAt(clouds, u / n, v / n, WIDE, sx, sy)) / 0.25));
    if (early !== null && late !== null) for (let k = 0; k < MAPS; k += 1) {
      const read = (m: Float32Array): number => (m[c + k] * (1 - a) + m[c + MAPS + k] * a) * (1 - b) + (m[c + n * MAPS + k] * (1 - a) + m[c + (n + 1) * MAPS + k] * a) * b;
      GAS[k] = turns <= 0 ? read(early) : turns >= 1 ? read(late) : read(early) * (1 - turns) + read(late) * turns;
    }
    if (dealt <= 0) {
      for (let k = 0; k < MAPS; k += 1) out[q + k] = GAS[k];
      continue;
    }
    let thick = 0;
    for (const lump of lumps) {
      const d = (X - lump.x) ** 2 + (Z - lump.y) ** 2;
      const w = 1.5 * lump.wide * lump.wide;
      if (d < 6 * w) thick += lump.much * Math.exp(-d / w);
    }
    // (Torn as clouds are: thick where the roughness is, and thin stuff between the lumps.)
    const t = roughAt(clouds, x / n, y / n, 2 * WIDE, sx, sy);
    const torn = Math.max(0, (t - 0.3) / 0.35);
    const thin = Math.max(0, 1 - (X * X + Z * Z) / 0.9);
    const here = Math.min(1.5, thick * (0.25 + 1.1 * torn));
    const lots = [LUMP.old * thick, LUMP.mid * here, LUMP.blue * here + 0.12 * thin * torn, LUMP.births * here * here * here * torn, LUMP.gas * here + 0.35 * thin * (0.4 + torn)];
    for (let k = 0; k < MAPS; k += 1) {
      out[q + k] += (lots[k] - out[q + k]) * rag;
      if (early !== null && late !== null) out[q + k] = GAS[k] + (out[q + k] - GAS[k]) * dealt;
    }
  }
}
