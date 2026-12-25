/**
 * CLIMATE FIRST, A FROZEN SEA (docs/lanes/climate-first; `CLIMATE_FIRST.ice`): what lies on it at a place, and why.
 * - NEW SNOW is white and lies where more falls than the sun takes: the colder half of the world.
 * - OLD ICE is blue: where the sun takes more than falls, the snow goes and the ice under it, come from below and from the poles, lies bare (the "sea glaciers" of a frozen Earth: Goodman and Pierrehumbert 2003).
 * - DUST gathers on it where most is taken, for the ice goes and the dust stays (Abbot and Pierrehumbert 2010): dark, in the colour of the world's own rock.
 * - TOO COLD FOR ANY SNOW (under some -70 degrees air holds next to no water): then nothing falls. Frost still goes from where it is warmest to where it is coldest, the slower the less light there is; what is cold inside is never
 *   made new and lies old and dusty, what is warm inside is made new from below and lies white; and the more bare land, the more dust.
 * - LONG CRACKS, a quarter of the ball and more: a few on a world cold inside, a net on a warm or kneaded one (Europa). Each runs until it meets an older one and ends there. In them lies dark open water where it is mild; where
 *   it isn't, dark stuff come up from below if it is warm inside (Europa's bands), else white frost on old ice and bare blue on snow. A kneaded one is worked open and shut: a RIDGE of broken ice goes along it, and some are double.
 * Which half is the colder follows the world's lean: on one that lies on its side the ice is old at the poles.
 */
import { hash32, snoise } from './noise';
import type { Means } from './biome';
import type { World } from './planet';

export const ICED = { snow: 0, old: 1, dust: 2, open: 3 } as const;
type Iced = (typeof ICED)[keyof typeof ICED];

/** Eleven numbers a crack, oldest first: the upright of the circle it runs along; its middle on that circle; how far it reaches (cosine); half its width; how far beside it its twin runs (0: none); the older cracks that stop it
 * ahead and behind (one more than its number, minus where its middle lies on the far side of that one; 0: none). Then whether a ridge goes along it. */
const EACH = 12;
type Cracks = { many: number; at: Float64Array };
const KEPT = new WeakMap<World, Cracks>();
const share = (seed: number, n: number): number => hash32(seed, 0x1cec, n) / 4294967296;
/** How far aside of its circle a place counts: no crack runs like a rail. The same for all, so that who meets whom is told by it alone. */
const ASIDE = 0.05;
const ASIDE_FINE = 0.006;
const midAt = (w: World, x: number, y: number, z: number): number => snoise(w.contNoise, x * 5.2 - 1.8, y * 5.2 + 2.4, z * 5.2 - 9.3);
const fineAt = (w: World, x: number, y: number, z: number): number => snoise(w.ridgeNoise, x * 17 + 6.1, y * 17 - 3.7, z * 17 + 1.2);
const asideAt = (w: World, x: number, y: number, z: number): number => ASIDE * midAt(w, x, y, z) + ASIDE_FINE * fineAt(w, x, y, z);
/** How far each step goes in finding whom a crack meets (radians). */
const STRIDE = 0.05;

/** How hard its ice is worked: by its warmth inside and its sun's kneading (both in `inside`). */
const strainOf = (inside: number): number => Math.min(1, Math.max(0, (inside - 0.3) / 2.2));

function cracksOf(w: World): Cracks {
  const kept = KEPT.get(w);
  if (kept !== undefined) return kept;
  const strain = strainOf(w.first?.inside ?? 1);
  // (Kneaded and warm: many, and wide; cold right through: a few, for it shrank as it cooled.)
  const want = 9 + Math.floor(9 * strain + 2 * share(w.seed, 0));
  const at = new Float64Array(want * EACH);
  let many = 0;
  for (let n = 0; n < want; n += 1) {
    const y = 2 * share(w.seed, n * 8 + 1) - 1;
    const q = Math.sqrt(1 - y * y);
    const a = share(w.seed, n * 8 + 2) * Math.PI * 2;
    const [ux, uz] = [q * Math.cos(a), q * Math.sin(a)];
    // A point on the circle square to it: the crack's middle.
    const [px, py, pz] = Math.abs(y) < 0.9 ? [uz, 0, -ux] : [0, uz, -y];
    const long = Math.sqrt(px * px + py * py + pz * pz);
    const b = share(w.seed, n * 8 + 3) * Math.PI * 2;
    const [vx, vy, vz] = [px / long, py / long, pz / long];
    const [wx, wy, wz] = [y * vz - uz * vy, uz * vx - ux * vz, ux * vy - y * vx];
    const [c, s] = [Math.cos(b), Math.sin(b)];
    const m = [vx * c + wx * s, vy * c + wy * s, vz * c + wz * s];
    const ahead = [y * m[2] - uz * m[1], uz * m[0] - ux * m[2], ux * m[1] - y * m[0]];
    const reach = 1.25 + 0.3 * share(w.seed, n * 8 + 4);
    // It tears both ways from its middle till an older one lies across.
    const stops = [0, 0];
    let length = 0;
    for (let way = 0; way < 2; way += 1) {
      const sides = new Float64Array(many);
      let gone = 0;
      for (; gone <= reach && stops[way] === 0; gone += STRIDE) {
        const [cg, sg] = [Math.cos(gone), Math.sin(gone) * (way === 0 ? 1 : -1)];
        const o = [m[0] * cg + ahead[0] * sg, m[1] * cg + ahead[1] * sg, m[2] * cg + ahead[2] * sg];
        // (Where it truly runs: its circle, moved aside.)
        let [x, yy, z] = o;
        for (let k = 0; k < 2; k += 1) {
          const by = asideAt(w, x, yy, z);
          [x, yy, z] = [o[0] - ux * by, o[1] - y * by, o[2] - uz * by];
          const l = Math.sqrt(x * x + yy * yy + z * z);
          [x, yy, z] = [x / l, yy / l, z / l];
        }
        const by = asideAt(w, x, yy, z);
        for (let k = 0; k < many; k += 1) {
          const side = x * at[k * EACH] + yy * at[k * EACH + 1] + z * at[k * EACH + 2] + by;
          if (gone > 0 && side > 0 !== sides[k] > 0 && standsAt(at, k * EACH, x, yy, z)) { stops[way] = (k + 1) * (sides[k] > 0 ? 1 : -1); break; }
          sides[k] = side;
        }
      }
      length += Math.min(gone, reach);
    }
    // (Cut off short on both sides it is no long crack: it doesn't open.)
    if (length < 0.8) continue;
    at.set([ux, y, uz, m[0], m[1], m[2], Math.cos(reach), (0.0022 + 0.003 * strain) * (0.7 + 0.8 * share(w.seed, n * 8 + 5)), share(w.seed, n * 8 + 6) < 0.15 + 0.35 * strain ? 0.038 + 0.012 * share(w.seed, n * 8 + 7) : 0, stops[0], stops[1], share(w.seed, n * 8 + 8) < 0.3 + 0.6 * strain ? 1 : 0], many * EACH);
    many += 1;
  }
  const made = { many, at };
  KEPT.set(w, made);
  return made;
}
/** Whether the crack at `k` runs as far as here (not whether it is near). */
function standsAt(at: Float64Array, k: number, x: number, y: number, z: number): boolean {
  if (x * at[k + 3] + y * at[k + 4] + z * at[k + 5] < at[k + 6]) return false;
  const ahead = x * (at[k + 1] * at[k + 5] - at[k + 2] * at[k + 4]) + y * (at[k + 2] * at[k + 3] - at[k] * at[k + 5]) + z * (at[k] * at[k + 4] - at[k + 1] * at[k + 3]);
  return ahead > 0 ? at[k + 9] === 0 : at[k + 10] === 0;
}

/** A line is drawn no thinner than this many times the way between two samples to each side, or it breaks into dots; near the ground it is as wide as it is. (Its middle stays where it is.) */
const DRAWN = 1.3;
const RIDGE = 1.5;

/** 1: one of its long cracks runs through a place; 2: the ridge beside one; 0: neither. `by`: how far aside it counts (`asideAt`); `fp`: how fine it is looked at. */
export function crackedAt(w: World, x: number, y: number, z: number, by = asideAt(w, x, y, z), fp = 0): 0 | 1 | 2 {
  const { many, at } = cracksOf(w);
  const least = DRAWN * fp;
  const wide = Math.max(0.009, least) * RIDGE;
  let ridge = false;
  for (let k = 0; k < many * EACH; k += EACH) {
    const off = x * at[k] + y * at[k + 1] + z * at[k + 2] + by;
    if (off > 0.05 + wide || off < -wide) continue;
    const near = x * at[k + 3] + y * at[k + 4] + z * at[k + 5];
    if (near < at[k + 6]) continue;
    const ahead = x * (at[k + 1] * at[k + 5] - at[k + 2] * at[k + 4]) + y * (at[k + 2] * at[k + 3] - at[k] * at[k + 5]) + z * (at[k] * at[k + 4] - at[k + 1] * at[k + 3]);
    const stop = ahead > 0 ? at[k + 9] : at[k + 10];
    if (stop !== 0) {
      const j = (Math.abs(stop) - 1) * EACH;
      if (x * at[j] + y * at[j + 1] + z * at[j + 2] + by > 0 !== stop > 0) continue;
    }
    const half = Math.max(at[k + 7], least);
    const away = Math.abs(off);
    // (Its twin only where the two can be told apart.)
    const twin = at[k + 8] > 3 * half ? Math.abs(off - at[k + 8]) : 9;
    if (away < half || twin < half) return 1;
    if (at[k + 11] === 1 && away < half * (1 + RIDGE)) ridge = true;
  }
  return ridge ? 2 : 0;
}

/** From here down (radians a sample) the net of small cracks between the long ones is seen. */
const SMALL_FROM = 0.0008;
/** Where the ice under the snow lies bare, and where dust hides it. */
const BARE_FROM = 0.1;
const DUST_FROM = 0.42;

/** What lies on the frozen sea of `w` at a point of the unit sphere, where the year is `t` degrees and as wet as `wet`; `fp`: how fine it is looked at (small cracks come in as one comes nearer). */
export function frozenSea(w: World, m: Means, x: number, y: number, z: number, t: number, wet: number, fp: number): Iced {
  const slow = snoise(w.warpNoise, x * 1.7 + 3.3, y * 1.7 - 8.1, z * 1.7 + 6.6);
  const mid = midAt(w, x, y, z);
  const fine = fineAt(w, x, y, z);
  const inside = w.first?.inside ?? 1;
  const cracked = crackedAt(w, x, y, z, ASIDE * mid + ASIDE_FINE * fine, fp);
  const small = cracked === 0 && fp < SMALL_FROM && Math.abs(snoise(w.hillNoise, x * 26 + mid, y * 26 - fine, z * 26 + slow)) < 0.012 + 55 * fp;
  // How much the sun takes beside what falls: by how warm the place is for this world.
  const cold = Math.min(1, Math.max(0, (-50 - m.global) / 40));
  const taken = (t - m.global) / Math.max(20, m.spread);
  const thaws = 1.5 * taken + 0.32 * slow + 0.2 * mid + 0.07 * fine - 0.3 * (Math.min(1, wet) - 1);
  // (Where nothing falls: the frost's slow way to the cold side; the years, less what is made new from below; dust off the bare land.)
  const goes = Math.min(1, (w.first?.causes.light ?? 0.15) / 0.15);
  const renewed = Math.min(1, Math.max(0, (inside - 0.4) / 1.4));
  const aged = 1.3 * goes * taken + 0.42 * slow + 0.13 * mid + 0.03 * fine + 0.34 - 0.36 * renewed + 0.3 * (0.75 - w.water);
  const by = thaws + (aged - thaws) * cold;
  const lies = by > DUST_FROM ? ICED.dust : by > BARE_FROM ? ICED.old : ICED.snow;
  if (cracked === 0 && !small) return lies;
  // A ridge: broken ice, white on what is dark, and on snow its bare blue flank.
  if (cracked === 2) return lies === ICED.snow ? ICED.old : ICED.snow;
  if (m.global > -45 && t > -45) return ICED.open;
  if (lies === ICED.dust) return ICED.snow;
  // (What wells up comes through the long ones only: the small don't reach down so far.)
  return !small && inside > 0.9 ? ICED.dust : lies === ICED.snow ? ICED.old : ICED.snow;
}
