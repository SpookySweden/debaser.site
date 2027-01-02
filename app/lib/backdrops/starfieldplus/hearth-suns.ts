/**
 * GALAXIES THAT LIVE, seen whole: WHERE A SPIRAL'S SUNS STAND BY NOW (`hearth-dots.ts` draws them). A sun is born where the gas is pressed, so while a galaxy is young its young suns stand on its gas, at the fires, and the
 * older ones have drifted off and are spread all round; they come to where the grown galaxy has them as it grows; and as its arms go, their suns go round and are spread along their circle.
 * Before this each stood from the first where the grown galaxy has it: in strings along arms that were not there yet, in empty dark beside the gas.
 *
 * Every sun has a share of its own for good: how far out it is among its sort, and how far round among those as far out (`sharesOf`, by where it stands when grown). At any age the same share is the place it has then, by
 * how that age's suns lie (`../cyclical/hearth-gas.ts` lieOf). So between two ages each goes a short way, inward or outward and round its circle, each in its own time.
 */
import { LIE, LIE_ROW, lumpsOf } from '../cyclical/form-look';
import type { Dots } from './hearth-dots';
import { BOX } from './hearth';

/** Its sort (0 newborn with its gas: a sun of the arms; 1 older), its two shares, the lots it has for when it goes and how far round it ends; and where it stands when grown. */
export type Shares = { readonly sort: Uint8Array; readonly out: Float32Array; readonly round: Float32Array; readonly when: Float32Array; readonly ends: Float32Array; readonly far: Float32Array; readonly turn: Float32Array };
const TAU = 2 * Math.PI;
/** So many rings its suns are told off in. */
const BANDS = 24;
const lot = (n: number, by: number): number => ((Math.imul(Math.imul(n + by, 0x9e3779b1) ^ (n >>> 3), 0x85ebca6b) >>> 12) & 0xfffff) / 0x100000;
export function sharesOf({ n, at, onArm }: Pick<Dots, 'n' | 'at' | 'onArm'>): Shares {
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

const [COS, SIN] = [Math.cos, Math.sin].map((of) => Float32Array.from({ length: LIE.round }, (_, k) => of(((k + 0.5) / LIE.round) * TAU)));
/** Where its suns stand in the lumps it is dealt (`../cyclical/form-look.ts` lumpsOf), as `lieOf` has it of a run's maps: till its own gas has run, or for some seconds it was clouds without a sun. */
export function dealtLie(seed: number): Float32Array {
  const lumps = lumpsOf(seed, 1);
  const out = new Float32Array(LIE.sorts * LIE.rings * LIE_ROW);
  for (let sort = 0; sort < LIE.sorts; sort += 1) {
    let all = 0;
    for (let ring = 0; ring < LIE.rings; ring += 1) {
      const row = (sort * LIE.rings + ring) * LIE_ROW;
      const r = ((ring + 0.5) / LIE.rings) * (BOX / 2);
      let sum = 0;
      for (let k = 1; k <= LIE.round; k += 1) {
        const X = r * COS[k - 1];
        const Y = r * SIN[k - 1];
        let here = sort === 0 ? 1e-4 : Math.exp(-r / 0.3) + (r < 1 ? 0.03 : 1e-6);
        if (sort === 0) for (const { x, y, wide, much } of lumps) {
          const d = ((X - x) * (X - x) + (Y - y) * (Y - y)) / (1.5 * wide * wide);
          if (d < 6) here += much * Math.exp(-d);
        }
        sum = out[row + k] = sum + here * r;
      }
      for (let k = 1; k <= LIE.round; k += 1) out[row + k] /= sum;
      all = out[row] = all + sum;
    }
    for (let ring = 0; ring < LIE.rings; ring += 1) out[(sort * LIE.rings + ring) * LIE_ROW] /= all;
  }
  return out;
}
/** Two runs of the same gas, `share` of the way from the small one to the whole one: each sun goes over in its own time. */
function mixedStand({ when }: Shares, a: Stand, b: Stand, share: number): Stand {
  const n = when.length;
  const [far, turn] = [new Float32Array(n), new Float32Array(n)];
  for (let i = 0; i < n; i += 1) {
    const t = Math.max(0, Math.min(1, share * 2 - when[i]));
    const s = t * t * (3 - 2 * t);
    const off = b.turn[i] - a.turn[i];
    far[i] = a.far[i] + (b.far[i] - a.far[i]) * s;
    turn[i] = a.turn[i] + (off - Math.round(off)) * s;
  }
  return { far, turn };
}
/** The tables of a run, as far as they are known, and how much of it has come. */
export type Lies = { readonly lies: readonly (Float32Array | null)[]; readonly share: number };
/** Where its suns stand at each of its young ages, by the runs there are, the later over the one before. `kept`: what has been worked out of them already, a row for each run. */
export function standsBy(shares: Shares, runs: readonly Lies[], kept: (Stand | null)[][]): (Stand | null)[] {
  const at: (Stand | null)[] = Array.from({ length: runs[0]?.lies.length ?? 0 }, () => null);
  runs.forEach(({ lies, share }, r) => {
    const own = (kept[r] ??= []);
    lies.forEach((lie, k) => {
      if (lie === null) return;
      const stand = (own[k] ??= standOf(shares, lie));
      const under = at[k];
      if (under === null || share >= 1) at[k] = stand;
      else if (share > 0) at[k] = mixedStand(shares, under, stand, share);
    });
  });
  return at;
}
/** How much of the way from one age to the next a sun takes for its own going. */
const GOES = 0.5;
const SPREADS = 0.7;
/**
 * How much of a sun is left when its arm has gone (`spent`, 0 to 1): most of an arm's suns are the great ones, which die with it. Of those that stay there are the fewer the farther out, as of any old disc's. By a luck
 * of its own, so each goes once and for good. ESTIMATES, by the bench's old one.
 */
const STAYS = { near: 0.9, long: 0.38 } as const;
export const staysBy = (shares: Shares, i: number, far: number, spent: number): number =>
  shares.sort[i] !== 0 || spent <= 0 ? 1 : Math.max(0, Math.min(1, 4 * (STAYS.near * Math.exp(-far / STAYS.long) + (1 - spent) * 1.25 - shares.ends[i])));
/**
 * The places themselves, into `at` (three numbers a sun; its height stays): the suns of a galaxy `along` the way from one of `stands` to the next (the grown one after the last; for one not known yet the nearest known one before it stands in, or else the next), with so
 * much of its arms left. (`from`, `to`: these of them alone.)
 */
export function stood(shares: Shares, stands: readonly (Stand | null)[], along: number, arms: number, at: Float32Array, from = 0, to = shares.sort.length): void {
  const { sort, when, ends, far, turn } = shares;
  const last = stands.length;
  const first = Math.min(last, Math.floor(along));
  const grown: Stand = { far, turn };
  const known = (k: number): Stand => {
    if (k >= last) return grown;
    for (let q = k; q >= 0; q -= 1) if (stands[q]) return stands[q] as Stand;
    return stands.find((one) => one !== null) ?? grown;
  };
  const [a, b] = [known(first), known(first + 1)];
  const on = first >= last ? 0 : along - first;
  for (let i = from; i < to; i += 1) {
    const t = Math.max(0, Math.min(1, (on - (1 - GOES) * when[i]) / GOES));
    const s = t * t * (3 - 2 * t);
    const off = b.turn[i] - a.turn[i];
    // (As an arm goes its suns also spread in and out a little, or its end would stay as a rim.)
    const r = (a.far[i] + (b.far[i] - a.far[i]) * s) * (sort[i] === 0 ? 1 + SPREADS * (1 - arms) * (when[i] - 0.65) : 1);
    // (The shorter way round; and an arm's suns along their circle as it goes.)
    const th = (a.turn[i] + (off - Math.round(off)) * s + (sort[i] === 0 ? (1 - arms) * (ends[i] - 0.5) : 0)) * TAU;
    at[i * 3] = r * Math.cos(th);
    at[i * 3 + 2] = r * Math.sin(th);
  }
}

/** The grains one flies among (`body.ts`), as its own young gas and its size have those of them that are seen from far outside: the same suns as its dots, so that rolled in or out they are in one place. */
type Flown = { readonly n: number; readonly x: Float32Array; readonly z: Float32Array; readonly far?: Uint8Array };
export type Swarm<G extends Flown> = { readonly of: G; readonly grains: G; readonly which: Uint32Array; readonly shares: Shares; readonly kept: (Stand | null)[][]; stands: (Stand | null)[]; named: string; readonly at: Float32Array; next: number; readonly born: { of: Uint32Array | null; much: number; bits: Uint32Array } };
/** What the runs are by now, in a word: another word, other places. */
export const namedBy = (runs: readonly Lies[]): string => runs.map(({ lies, share }) => `${share}:${lies.map((lie) => (lie === null ? 0 : 1)).join('')}`).join('|');
/** So many pictures for all of them to be brought on by: each goes a little way at a time, and no picture has them all to do. */
const PARTS = 8;
export function swarmOf<G extends Flown>(of: G, unit: number): Swarm<G> {
  const { far } = of;
  const which = Uint32Array.from({ length: of.n }, (_, i) => i).filter((i) => far !== undefined && far[i] > 0);
  const at = new Float32Array(which.length * 3);
  for (let k = 0; k < which.length; k += 1) [at[k * 3], at[k * 3 + 2]] = [of.x[which[k]] / unit, of.z[which[k]] / unit];
  const shares = sharesOf({ n: which.length, at, onArm: Uint8Array.from(which, (i) => (far !== undefined && far[i] === 3 ? 1 : 0)) });
  return { of, grains: { ...of, x: Float32Array.from(of.x), z: Float32Array.from(of.z) }, which, shares, kept: [], stands: [], named: '', at, next: -1, born: { of: null, much: -1, bits: new Uint32Array(0) } };
}
/** Its grains brought on by a picture (`runs`: its young ages' tables; `unit`: the disc's own one, as small as it is). */
export function flown<G extends Flown>(swarm: Swarm<G>, runs: readonly Lies[], along: number, arms: number, unit: number): G {
  const { shares, which, at, grains } = swarm;
  const first = swarm.next < 0;
  const named = namedBy(runs);
  if (swarm.named !== named) Object.assign(swarm, { named, stands: standsBy(shares, runs, swarm.kept) });
  const wide = Math.ceil(which.length / PARTS);
  const part = first ? 0 : swarm.next;
  const [from, to] = first ? [0, which.length] : [part * wide, Math.min(which.length, (part + 1) * wide)];
  stood(shares, swarm.stands, along, arms, at, from, to);
  for (let k = from; k < to; k += 1) {
    grains.x[which[k]] = at[k * 3] * unit;
    grains.z[which[k]] = at[k * 3 + 2] * unit;
  }
  swarm.next = (part + 1) % PARTS;
  return grains;
}
/** Of a young one's grains those that are lit (`../cyclical/form-field.ts` bornGrains), but of the ones brought on so `much` of them, by a luck of their own: they stand where there is light. */
export function bornIn({ which, shares, born, at }: Swarm<Flown>, bits: Uint32Array | null, much: number, spent: number, n: number): Uint32Array {
  const [lit, gone] = [Math.round(much * 50) / 50, Math.round(spent * 50) / 50];
  const step = lit + 2 * gone;
  if (born.of === bits && born.much === step && born.bits.length > 0) return born.bits;
  const out = bits === null ? new Uint32Array((n + 31) >> 5).fill(0xffffffff) : Uint32Array.from(bits);
  for (let k = 0; k < which.length; k += 1) {
    const i = which[k];
    if (shares.ends[k] < lit && (gone <= 0 || staysBy(shares, k, Math.sqrt(at[k * 3] ** 2 + at[k * 3 + 2] ** 2), gone) > 0.5)) out[i >> 5] |= 1 << (i & 31);
    else out[i >> 5] &= ~(1 << (i & 31));
  }
  Object.assign(born, { of: bits, much: step, bits: out });
  return out;
}
