/**
 * CLIMATE FIRST, A FROZEN SEA (docs/lanes/climate-first; `CLIMATE_FIRST.ice`): what lies on it at a place, and why.
 * - NEW SNOW is white and lies where more falls than the sun takes: the colder half of the world.
 * - OLD ICE is blue: where the sun takes more than falls, the snow goes and the ice under it, come from below and from the poles, lies bare (the "sea glaciers" of a frozen Earth: Goodman and Pierrehumbert 2003).
 * - DUST gathers on it where most is taken, for the ice goes and the dust stays (Abbot and Pierrehumbert 2010): dark, in the colour of the world's own rock.
 * - TOO COLD FOR ANY SNOW (under some -70 degrees air holds next to no water): then nothing falls. Frost still goes from where it is warmest to where it is coldest, the slower the less light there is; what is cold inside is never
 *   made new and lies old, what is warm inside is made new from below and lies white.
 * - WHERE DUST LIES: in a torn belt where most ice is taken, and in streaks down the wind from high bare ground (`leeOf`), for that is where it comes from; drawn out along the wind of its latitude, never in round spots.
 * - LONG CRACKS, a quarter of the ball and more: some on a world cold inside, a net on a warm or kneaded one (Europa). Each runs until it meets an older one and ends there. A sea that froze through swelled as it froze and its
 *   skin tore wide (Charon's chasms: Beyer and others 2017): so the colder inside, the fewer and the wider. In them lies the deep sea's own water where it is mild, or so warm inside that they never close; frozen else, clear and
 *   dark blue; rust with dust where bare land gives it. NOTHING GREEN: green is life, and nothing lives here. A kneaded one is worked open and shut: a RIDGE of broken ice goes along it, and some are double.
 * Which half is the colder follows the world's lean: on one that lies on its side the ice is old at the poles.
 */
import { hash32, snoise } from './noise';
import { MEAN_LAT, MEAN_LON, type Means } from './biome';
import type { World } from './planet';

export const ICED = { snow: 0, old: 1, dust: 2, open: 3, dark: 4 } as const;
type Iced = (typeof ICED)[keyof typeof ICED];

/** Twelve numbers a crack, oldest first: the upright of the circle it runs along; its middle on that circle; how far it reaches (cosine); half its width; how far beside it its twin runs (0: none); the older cracks that stop it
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
/** So many places are asked where a crack could open. */
const PLACES = 6;
/** How far each step goes in finding whom a crack meets (radians). */
const STRIDE = 0.05;

/** How hard its ice is worked: by its warmth inside and its sun's kneading (both in `inside`). */
const strainOf = (inside: number): number => Math.min(1, Math.max(0, (inside - 0.3) / 2.2));

function cracksOf(w: World): Cracks {
  const kept = KEPT.get(w);
  if (kept !== undefined) return kept;
  const strain = strainOf(w.first?.inside ?? 1);
  // (Kneaded and warm: a net; frozen through: fewer, and torn wide.)
  const want = 12 + Math.floor(6 * strain + 2 * share(w.seed, 0));
  const at = new Float64Array(want * EACH);
  let many = 0;
  for (let n = 0; n < want; n += 1) {
    // (Where it opens: a crack takes the strain off the ice round it, so of the places where the next could, the one farthest from all before.)
    let [ux, y, uz] = [0, 0, 0];
    let m = [0, 0, 0];
    let free = -1;
    for (let k = 0; k < PLACES; k += 1) {
      const from = 1000 + (n * PLACES + k) * 3;
      const cy = 2 * share(w.seed, from) - 1;
      const cq = Math.sqrt(1 - cy * cy);
      const ca = share(w.seed, from + 1) * Math.PI * 2;
      const c = [cq * Math.cos(ca), cy, cq * Math.sin(ca)];
      let away = 1;
      for (let o = 0; o < many * EACH; o += EACH) if (standsAt(at, o, c[0], c[1], c[2])) away = Math.min(away, Math.abs(c[0] * at[o] + c[1] * at[o + 1] + c[2] * at[o + 2]));
      if (away <= free) continue;
      free = away;
      m = c;
      // Which way it runs from there: the upright of its circle, square to the place.
      const [px, py, pz] = Math.abs(cy) < 0.9 ? [c[2], 0, -c[0]] : [0, c[2], -cy];
      const l = Math.sqrt(px * px + py * py + pz * pz);
      const [vx, vy, vz] = [px / l, py / l, pz / l];
      const b = share(w.seed, from + 2) * Math.PI * 2;
      const [cb, sb] = [Math.cos(b), Math.sin(b)];
      [ux, y, uz] = [vx * cb + (cy * vz - c[2] * vy) * sb, vy * cb + (c[2] * vx - c[0] * vz) * sb, vz * cb + (c[0] * vy - cy * vx) * sb];
    }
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
    at.set([ux, y, uz, m[0], m[1], m[2], Math.cos(reach), (0.0095 - 0.0045 * Math.min(1, 2 * strain)) * (0.7 + 0.8 * share(w.seed, n * 8 + 5)), share(w.seed, n * 8 + 6) < 0.15 + 0.35 * strain ? 0.038 + 0.012 * share(w.seed, n * 8 + 7) : 0, stops[0], stops[1], share(w.seed, n * 8 + 8) < 0.3 + 0.6 * strain ? 1 : 0], many * EACH);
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
/** No crack is wider than this to each side (radians). */
const WIDEST = 0.0095 * 1.5;

/** 1: one of its long cracks runs through a place; 2: the ridge beside one; 0: neither. `by`: how far aside it counts (`asideAt`); `fp`: how fine it is looked at. */
export function crackedAt(w: World, x: number, y: number, z: number, by = asideAt(w, x, y, z), fp = 0): 0 | 1 | 2 {
  const { many, at } = cracksOf(w);
  const least = DRAWN * fp;
  const wide = Math.max(WIDEST, least) * (1 + RIDGE);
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

/** THE LEE OF HIGH GROUND: how much dust the wind has carried to each cell of the climate's grid (0 to 1): taken up over bare land, the more the higher it stands, dropped little by little along the wind of its row. Made once a world. */
const LEES = new WeakMap<Means, Float32Array>();
const CARRIED = 0.55;
function leesOf(m: Means): Float32Array {
  const had = LEES.get(m);
  if (had !== undefined) return had;
  const out = new Float32Array(MEAN_LAT * MEAN_LON);
  for (let j = 0; j < MEAN_LAT; j += 1) {
    const c = Math.cos(((-90 + ((j + 0.5) * 180) / MEAN_LAT) * Math.PI) / 180);
    const keeps = Math.max(0, 1 - ((Math.PI * 2 * c) / MEAN_LON) / CARRIED);
    let has = 0;
    for (let n = 0; n < 2 * MEAN_LON; n += 1) {
      const i = m.wind[j] > 0 ? n % MEAN_LON : MEAN_LON - 1 - (n % MEAN_LON);
      const h = m.height[j * MEAN_LON + i];
      has = Math.max(has * keeps, h > 0 ? Math.min(1, 0.35 + 1.3 * h) : 0);
      out[j * MEAN_LON + i] = has;
    }
  }
  LEES.set(m, out);
  return out;
}
/** ...at a place, evenly between the cells. */
export function leeOf(m: Means, x: number, y: number, z: number): number {
  const grid = leesOf(m);
  const row = Math.max(0, Math.min(MEAN_LAT - 1.001, (Math.asin(Math.max(-1, Math.min(1, y))) / Math.PI + 0.5) * MEAN_LAT - 0.5));
  let col = (Math.atan2(z, x) / (Math.PI * 2)) * MEAN_LON - 0.5;
  col -= Math.floor(col / MEAN_LON) * MEAN_LON;
  const [j, i] = [Math.floor(row), Math.floor(col) % MEAN_LON];
  const [v, u] = [row - j, col - Math.floor(col)];
  const k = (i + 1) % MEAN_LON;
  const [a, b] = [j * MEAN_LON, (j + 1) * MEAN_LON];
  return (grid[a + i] * (1 - u) + grid[a + k] * u) * (1 - v) + (grid[b + i] * (1 - u) + grid[b + k] * u) * v;
}

/** From here down (radians a sample) the net of small cracks between the long ones is seen. */
const SMALL_FROM = 0.0008;
/** Where the ice under the snow lies bare, and where dust hides it. */
const BARE_FROM = 0.1;
const DUST_FROM = 0.42;
/** So warm inside that its long cracks are open whatever the cold above. */
const STAYS_OPEN = 2.5;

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
  // (Where nothing falls: the frost's slow way to the cold side; the years, less what is made new from below.)
  const goes = Math.min(1, (w.first?.causes.light ?? 0.15) / 0.15);
  const renewed = Math.min(1, Math.max(0, (inside - 0.4) / 1.4));
  const aged = 1.3 * goes * taken + 0.42 * slow + 0.13 * mid + 0.03 * fine + 0.42 - 0.4 * renewed;
  const by = thaws + (aged - thaws) * cold;
  // Dust: the wind draws it out along its latitude (the noise asked wide along it, narrow across).
  const streak = snoise(w.hillNoise, x * 2.6 + 9.4, y * 15 - 4.4 + 0.5 * mid, z * 2.6 + 5.5) + 0.2 * snoise(w.ridgeNoise, x * 6 - 2.7, y * 38 + 0.5 * fine, z * 6 + 8.1);
  const dusty = 1.9 * taken * (0.45 + 0.55 * goes) + 0.85 * leeOf(m, x, y, z) + 0.34 * streak + 0.1 * slow - 0.3 * renewed;
  const lies = by > BARE_FROM - 0.1 && dusty > DUST_FROM ? ICED.dust : by > BARE_FROM ? ICED.old : ICED.snow;
  if (cracked === 0 && !small) return lies;
  // A ridge: broken ice, white on what is dark, and on snow its bare blue flank.
  if (cracked === 2) return lies === ICED.snow ? ICED.old : ICED.snow;
  // (The small ones don't reach down to the water, unless it is mild; nor does what lies there come up through them.)
  if (m.global > -45 && t > -45) return ICED.open;
  if (!small && inside > STAYS_OPEN) return ICED.open;
  if (small) return lies === ICED.snow ? ICED.old : ICED.snow;
  return inside > 0.9 && w.water < 0.75 ? ICED.dust : ICED.dark;
}
