/**
 * GALAXIES THAT LIVE, seen whole: WHERE A SPIRAL'S SUNS STAND BY NOW (`hearth-dots.ts` draws them). A sun is born where the gas is pressed, so while a galaxy is young its young suns stand on its gas, at the fires, and the
 * older ones have drifted off and are spread all round; they come to where the grown galaxy has them as it grows; and as its arms go, their suns go round and are spread along their circle.
 * Before this each stood from the first where the grown galaxy has it: in strings along arms that were not there yet, in empty dark beside the gas.
 *
 * Every sun has a share of its own for good: how far out it is among its sort, and how far round among those as far out (`sharesOf`, by where it stands when grown). At any age the same share is the place it has then, by
 * how that age's suns lie (`../cyclical/hearth-gas.ts` lieOf). So between two ages each goes a short way, inward or outward and round its circle, each in its own time.
 */
import { LIE, LIE_ROW } from '../cyclical/form-look';
import type { Dots } from './hearth-dots';
import { BOX } from './hearth';

/** Its sort (0 newborn with its gas: a sun of the arms; 1 older), its two shares, the lots it has for when it goes and how far round it ends; and where it stands when grown. */
export type Shares = { readonly sort: Uint8Array; readonly out: Float32Array; readonly round: Float32Array; readonly when: Float32Array; readonly ends: Float32Array; readonly far: Float32Array; readonly turn: Float32Array };
const TAU = 2 * Math.PI;
/** So many rings its suns are told off in. */
const BANDS = 24;
const lot = (n: number, by: number): number => ((Math.imul(Math.imul(n + by, 0x9e3779b1) ^ (n >>> 3), 0x85ebca6b) >>> 12) & 0xfffff) / 0x100000;
export function sharesOf({ n, at, onArm }: Dots): Shares {
  const row = (of: (i: number) => number): Float32Array => Float32Array.from({ length: n }, (_, i) => of(i));
  const far = row((i) => Math.sqrt(at[i * 3] ** 2 + at[i * 3 + 2] ** 2));
  const turn = row((i) => {
    const t = Math.atan2(at[i * 3 + 2], at[i * 3]) / TAU;
    return t - Math.floor(t);
  });
  const [out, round] = [new Float32Array(n), new Float32Array(n)];
  const sort = Uint8Array.from({ length: n }, (_, i) => (onArm[i] === 1 ? 0 : 1));
  for (const which of [0, 1]) {
    const own: number[] = [];
    for (let i = 0; i < n; i += 1) if (sort[i] === which) own.push(i);
    own.sort((a, b) => far[a] - far[b] || a - b);
    for (let k = 0; k < own.length; k += 1) out[own[k]] = (k + 0.5) / own.length;
    const wide = Math.max(1, Math.ceil(own.length / BANDS));
    for (let from = 0; from < own.length; from += wide) {
      const band = own.slice(from, from + wide).sort((a, b) => turn[a] - turn[b] || a - b);
      for (let k = 0; k < band.length; k += 1) round[band[k]] = (k + lot(band[k], 11)) / band.length;
    }
  }
  return { sort, out, round, when: row((i) => lot(i, 101)), ends: row((i) => lot(i, 907)), far, turn };
}

/** The place in an age's table (`lie`) of every sun: how far out, how far round (a share of a turn). */
export type Stand = { readonly far: Float32Array; readonly turn: Float32Array };
export function standOf({ sort, out, round }: Shares, lie: Float32Array): Stand {
  const n = sort.length;
  const [far, turn] = [new Float32Array(n), new Float32Array(n)];
  for (let i = 0; i < n; i += 1) {
    const base = sort[i] * LIE.rings * LIE_ROW;
    let [lo, hi] = [0, LIE.rings - 1];
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (lie[base + mid * LIE_ROW] < out[i]) lo = mid + 1;
      else hi = mid;
    }
    const under = lo === 0 ? 0 : lie[base + (lo - 1) * LIE_ROW];
    far[i] = ((lo + Math.min(1, (out[i] - under) / Math.max(1e-9, lie[base + lo * LIE_ROW] - under))) / LIE.rings) * (BOX / 2);
    const row = base + lo * LIE_ROW + 1;
    let [a, b] = [0, LIE.round - 1];
    while (a < b) {
      const mid = (a + b) >> 1;
      if (lie[row + mid] < round[i]) a = mid + 1;
      else b = mid;
    }
    const before = a === 0 ? 0 : lie[row + a - 1];
    turn[i] = (a + Math.min(1, (round[i] - before) / Math.max(1e-9, lie[row + a] - before))) / LIE.round;
  }
  return { far, turn };
}

/** How much of the way from one age to the next a sun takes for its own going. */
const GOES = 0.5;
/**
 * The places themselves, into `at` (three numbers a sun; its height stays): the suns of a galaxy `along` the way from one of `stands` to the next (the grown one after the last; a stand not known yet is passed over), with so
 * much of its arms left.
 */
export function stood(shares: Shares, stands: readonly (Stand | null)[], along: number, arms: number, at: Float32Array): void {
  const { sort, when, ends, far, turn } = shares;
  const last = stands.length;
  const first = Math.min(last, Math.floor(along));
  const grown: Stand = { far, turn };
  const [a, b] = [stands[first] ?? stands[first + 1] ?? grown, first + 1 >= last ? grown : stands[first + 1] ?? stands[first] ?? grown];
  const on = first >= last ? 0 : along - first;
  for (let i = 0; i < sort.length; i += 1) {
    const t = Math.max(0, Math.min(1, (on - (1 - GOES) * when[i]) / GOES));
    const s = t * t * (3 - 2 * t);
    const off = b.turn[i] - a.turn[i];
    const r = a.far[i] + (b.far[i] - a.far[i]) * s;
    // (The shorter way round; and an arm's suns along their circle as it goes.)
    const th = (a.turn[i] + (off - Math.round(off)) * s + (sort[i] === 0 ? (1 - arms) * (ends[i] - 0.5) : 0)) * TAU;
    at[i * 3] = r * Math.cos(th);
    at[i * 3 + 2] = r * Math.sin(th);
  }
}
