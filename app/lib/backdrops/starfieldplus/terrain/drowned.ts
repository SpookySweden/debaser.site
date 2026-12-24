/**
 * DROWNED WORLDS (Luke, 2026-12-12, to "Which new kinds of world should be drawn for you to judge?": "EYE worlds (Recommended),
 * SHATTERED (Recommended),DROWNED worlds,SALT worlds"): an ocean world grown old. Its last continents have worn down and lie
 * under water as pale banks; all the land left is STACKS (steep lone rocks, in flocks) and RING ISLANDS (a thin broken ring of
 * low land round a pale lagoon). Sea from pole to pole.
 *
 * No dice of its own: the world would be `ocean` by its own numbers, and its system is old (hue.ts `hueAge`).
 *
 * THE SHAPE is one rule at every height (`drownedAt`, called by planet.ts's `sampleRaw`): the noise ground is pressed under the
 * sea, then every island near the point is blended in, biggest first. An island belongs to a cell of a lattice in space (as
 * planet.ts's craters do), so it is the same one from orbit and from its own beach. Its outline, its crags and the gaps in its
 * ring are noise with ever finer octaves, so nothing about it is a circle or a cone. The slope is the height's own.
 */
import type { BIOME } from './biome';
import { GRAD, hash32, snoise, type Noise } from './noise';
import type { World } from './planet';

/** From this age (hue.ts: 0.05 young .. 0.85 old) an ocean world is a DROWNED one, and a desert world a SALT one (salt.ts). */
export const OLD = 0.6;

/** What a world of an old system is, that would be `kind` in a younger one. */
export const agedKind = (kind: World['kind']): World['kind'] => (kind === 'ocean' ? 'drowned' : kind === 'desert' ? 'salt' : kind);

/** After a shape: 0 what the slope of the height before it is multiplied by, 1-3 what is added to it (x, y, z). */
export const SHAPE = new Float64Array(4);

const smooth = (edge0: number, edge1: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
};
const smoothSlope = (edge0: number, edge1: number, x: number): number => {
  const t = (x - edge0) / (edge1 - edge0);
  return t <= 0 || t >= 1 ? 0 : (6 * t * (1 - t)) / (edge1 - edge0);
};

/* ------------------------------------------------------------------ the sea floor */

/** The old land is pressed to under this height (0 the sea), from this one up. */
const FLOOR_TOP = -0.13;
const FLOOR_FROM = -0.34;
/** Islands stand in flocks: waves of the slow noise that says where, and how much it lifts the floor into pale banks. */
const FLOCK_F = 2.3;
const FLOCK_FROM = -0.15;
const FLOCK_FULL = 0.45;
const BANK = -0.09;
const BANK_LIFT = 0.55;

const flockNoise = (w: World, x: number, y: number, z: number, slope: boolean): number => snoise(w.contNoise, x * FLOCK_F + 41.3, y * FLOCK_F - 17.9, z * FLOCK_F + 6.1, slope);

/* ------------------------------------------------------------------ the islands */

/** The great ring islands, seen from orbit: about so many places round the world, a world's own (`greatOf`); their radius, least and how much more. */
const GREAT = 150;
const GREAT_LEAST = 0.04;
const GREAT_MORE = 0.05;
const GREAT_RINGS = 0.85;
/** Every size of island under them: cells across the unit, the share of cells that hold one where the flock is thickest, its radius (radians: least, and how much more), the share that are rings. */
const SIZES: readonly (readonly [number, number, number, number, number])[] = [
  [8, 1, 0.011, 0.01, 0.4],
  [20, 1, 0.0045, 0.004, 0.25],
  [60, 0.9, 0.0014, 0.0015, 0.1],
  [180, 0.75, 0.0005, 0.0005, 0],
  [540, 0.6, 0.00016, 0.00018, 0],
];
/** A cell's middle is kept only this near the sphere (in cells), then brought onto it: so a point only has to look at 8 cells. */
const SHELL = 0.075;
/** The outline wanders by this share of the radius; an island's shoal ends at this many radii. */
const WANDER = 0.24;
const SHOAL_FROM = 1.15;
const SHOAL_TO = 1.75;
/** An island begins to sink from sight at this footprint (in its radii), and is gone at that one. */
const SINKS = 0.6;
const SUNK = 1.4;
/** The lagoon's floor, the shoal's, and a ring's crest (before planet.ts's LAND_BEND) with how far noise moves it: under 0 it is a gap. */
const LAGOON = -0.045;
const SHOAL = -0.055;
const CREST = 0.05;
const CREST_MOVES = 0.17;
const RING_WIDE = 0.24;
/** A stack is about as tall as it is wide till it is this tall (before LAND_BEND); its crags take up to this share of it. */
const TALLEST = 1.65;
const CRAGS = 1.1;

export const FB = new Float64Array(4);
/** Octaves of noise from frequency `f`, those the footprint can show (`ridged`: creased, 0 to about 1), with its slope, into FB. */
export function octaves(n: Noise, x: number, y: number, z: number, f: number, count: number, fall: number, fp: number, ridged: boolean, slope: boolean): void {
  let sum = 0;
  let sx = 0;
  let sy = 0;
  let sz = 0;
  let amp = 1;
  for (let o = 0; o < count; o += 1) {
    const k = f * fp;
    const fade = k <= 1 ? 1 : k >= 2 ? 0 : 2 - k;
    if (fade <= 0) break;
    const v = snoise(n, x * f + 3.7 * o, y * f - 5.3, z * f + 9.1, slope);
    const a = amp * fade;
    sum += a * (ridged ? Math.abs(v) : v);
    if (slope) {
      const g = a * f * (ridged && v < 0 ? -1 : 1);
      sx += g * GRAD[0];
      sy += g * GRAD[1];
      sz += g * GRAD[2];
    }
    amp *= fall;
    f *= 2.13;
  }
  FB[0] = sum;
  FB[1] = sx;
  FB[2] = sy;
  FB[3] = sz;
}

const GREATS = new WeakMap<World, Float64Array>();
/** A world's great islands: middle (x, y, z), radius (under 0: a stack), its own number (0 to 1), five each. */
function greatOf(w: World): Float64Array {
  let out = GREATS.get(w);
  if (out === undefined) {
    const list: number[] = [];
    for (let n = 0; n < GREAT; n += 1) {
      const h = hash32(w.seed, 0xd20e, n);
      const at = (k: number): number => hash32(h, k) / 4294967296;
      const y = 1 - (2 * (n + 0.2 + 0.6 * at(1))) / GREAT;
      const q = Math.sqrt(1 - y * y);
      const a = n * 2.399963229728653 + 0.12 * (at(2) - 0.5) / Math.max(0.1, q) + w.seed;
      const [x, z] = [q * Math.cos(a), q * Math.sin(a)];
      if (at(3) > 0.5 + 0.45 * smooth(FLOCK_FROM, FLOCK_FULL, flockNoise(w, x, y, z, false))) continue;
      const u = at(4);
      const ring = at(5) < GREAT_RINGS;
      list.push(x, y, z, ring ? GREAT_LEAST + GREAT_MORE * u * u : -0.6 * GREAT_LEAST, at(6));
    }
    out = Float64Array.from(list);
    GREATS.set(w, out);
  }
  return out;
}

/** Whether the place last asked for lies on the reef of a ring, wide enough to be seen (0), and that ring's middle (1-3): for REEFS AND RINGS (grown/reefs.ts), whose rings grown old these are. */
export const RIM = new Float64Array(4);
/** How much of a ring's width is its reef, how deep it may lie, and from how many samples wide it is seen. */
const REEF_WIDE = 0.62;
const REEF_DEEP = -0.04;
const REEF_SEEN = 2.4;

/** The height so far, its slope's added parts, and what is left of the ground's own slope, as the islands are blended in. */
const AT = new Float64Array(5);

/** One island blended in: its middle (mx, my, mz), its radius `size` (under 0: a stack), `own` its own number. */
function island(w: World, x: number, y: number, z: number, fp: number, slope: boolean, mx: number, my: number, mz: number, size: number, own: number): void {
  const ring = size > 0;
  const r = ring ? size : -size;
  const reach = (r * SHOAL_TO) / (1 - WANDER);
  const ex = x - mx;
  if (ex > reach || ex < -reach) return;
  const ey = y - my;
  const ez = z - mz;
  const d = Math.sqrt(ex * ex + ey * ey + ez * ez);
  // An island too small for this footprint sinks away, never cut off.
  const seen = 1 - smooth(SINKS * r, SUNK * r, fp);
  if (d > reach || seen <= 0) return;
  octaves(w.ridgeNoise, x, y, z, 0.9 / r, 4, 0.5, fp, false, slope);
  const out = 1 + (WANDER / 1.9) * FB[0];
  const q = (d * out) / r;
  if (q >= SHOAL_TO) return;
  let ox = 0;
  let oy = 0;
  let oz = 0;
  if (slope) {
    const a = d > 1e-12 ? out / (r * d) : 0;
    const b = ((WANDER / 1.9) * d) / r;
    ox = a * ex + b * FB[1];
    oy = a * ey + b * FB[2];
    oz = a * ez + b * FB[3];
  }
  // What the island makes the height here (`to`), its slope by `q` (`dq`) and by the noise on it (`dn`).
  let to = SHOAL;
  let dq = 0;
  let dn = 0;
  let reef = 0;
  if (ring) {
    const wide = RING_WIDE * (1 + 0.4 * (own - 0.5));
    const edge = smooth(1, 1 + wide, q);
    to = LAGOON + (SHOAL - LAGOON) * edge;
    dq = (SHOAL - LAGOON) * smoothSlope(1, 1 + wide, q);
    const t = (q - 1) / wide;
    if (t > -1 && t < 1) {
      const bump = (1 - t * t) * (1 - t * t);
      octaves(w.hillNoise, x, y, z, 2.2 / r, 9, 0.55, fp, false, slope);
      const top = CREST - LAGOON + CREST_MOVES * FB[0];
      to += bump * top;
      if (t > -REEF_WIDE && t < REEF_WIDE && to > REEF_DEEP && 2 * REEF_WIDE * wide * r > REEF_SEEN * fp) reef = 1;
      dq += ((-4 * t * (1 - t * t)) / wide) * top;
      dn = bump * CREST_MOVES;
    }
  } else if (q < 1) {
    const tall = Math.min(TALLEST, Math.pow(650 * r, 0.6)) * (0.65 + 0.35 * own);
    // Sheer sides from a worn crown, a foot of fallen rock.
    const p = 1 - 0.86 * smooth(0.3, 0.72, q) - 0.14 * smooth(0.5, 1, q);
    const dp = -0.86 * smoothSlope(0.3, 0.72, q) - 0.14 * smoothSlope(0.5, 1, q);
    octaves(w.hillNoise, x, y, z, 1.7 / r, 10, 0.52, fp, true, slope);
    const worn = 1.1 / (1 + CRAGS * FB[0]);
    to = SHOAL + p * (tall * worn - SHOAL);
    dq = dp * (tall * worn - SHOAL);
    dn = (-p * tall * CRAGS * worn * worn) / 1.1;
  }
  const k1 = seen * (1 - smooth(SHOAL_FROM, SHOAL_TO, q));
  if (k1 > 0.5) {
    RIM[0] = reef;
    RIM[1] = mx;
    RIM[2] = my;
    RIM[3] = mz;
  }
  const h = AT[0];
  if (slope) {
    const dk = -seen * smoothSlope(SHOAL_FROM, SHOAL_TO, q) * (to - h) + k1 * dq;
    const a = k1 * dn;
    AT[1] = AT[1] * (1 - k1) + dk * ox + a * FB[1];
    AT[2] = AT[2] * (1 - k1) + dk * oy + a * FB[2];
    AT[3] = AT[3] * (1 - k1) + dk * oz + a * FB[3];
  }
  AT[4] *= 1 - k1;
  AT[0] = h + k1 * (to - h);
}

/** The height `lin` (0 the sea) of a DROWNED world at a point of the unit sphere: the old ground under the sea, and the islands. */
export function drownedAt(w: World, lin: number, x: number, y: number, z: number, fp: number, slope: boolean): number {
  // The old land pressed down: as it was in the deeps, never over FLOOR_TOP.
  const room = FLOOR_TOP - FLOOR_FROM;
  const e = lin > FLOOR_FROM ? Math.exp(-(lin - FLOOR_FROM) / room) : 1;
  let h = lin > FLOOR_FROM ? FLOOR_TOP - room * e : lin;
  let keep = e;
  // Pale banks where the flocks are.
  const c = flockNoise(w, x, y, z, slope);
  const lift = BANK_LIFT * smooth(FLOCK_FROM, FLOCK_FULL, c);
  const dl = slope ? BANK_LIFT * smoothSlope(FLOCK_FROM, FLOCK_FULL, c) * FLOCK_F * (BANK - h) : 0;
  const gx = dl * GRAD[0];
  const gy = dl * GRAD[1];
  const gz = dl * GRAD[2];
  h += lift * (BANK - h);
  keep *= 1 - lift;

  RIM[0] = 0;
  const great = greatOf(w);
  AT[0] = h;
  AT[1] = gx;
  AT[2] = gy;
  AT[3] = gz;
  AT[4] = keep;
  for (let n = 0; n < great.length; n += 5) island(w, x, y, z, fp, slope, great[n], great[n + 1], great[n + 2], great[n + 3], great[n + 4]);
  for (let n = 0; n < SIZES.length; n += 1) {
    const [s, share, least, more, rings] = SIZES[n];
    // (Too fine for this footprint, and so are all after it.)
    if (fp > (least + more) * SUNK) break;
    const px = x * s;
    const py = y * s;
    const pz = z * s;
    const ix = Math.floor(px) - (px - Math.floor(px) < 0.5 ? 1 : 0);
    const iy = Math.floor(py) - (py - Math.floor(py) < 0.5 ? 1 : 0);
    const iz = Math.floor(pz) - (pz - Math.floor(pz) < 0.5 ? 1 : 0);
    for (let k = 0; k < 8; k += 1) {
      // (By which of its numbers are odd, never by where the point is: two islands that touch are laid in one order from every side.)
      const cx = ix + ((ix ^ k) & 1);
      const cy = iy + ((iy ^ (k >> 1)) & 1);
      const cz = iz + ((iz ^ (k >> 2)) & 1);
      const h0 = hash32(cx, cy, hash32(cz, n + 71, w.seed));
      if (h0 / 4294967296 > share) continue;
      const h1 = hash32(h0, 1);
      const h2 = hash32(h0, 2);
      const mx = cx + (h1 & 0xffff) / 65536;
      const my = cy + (h1 >>> 16) / 65536;
      const mz = cz + (h2 & 0xffff) / 65536;
      const ml = Math.sqrt(mx * mx + my * my + mz * mz);
      if (ml < s - SHELL || ml > s + SHELL) continue;
      const u = (h2 >>> 16) / 65536;
      const r = least + more * u * u;
      const reach = (r * SHOAL_TO) / (1 - WANDER);
      const ex = x - mx / ml;
      const ey = y - my / ml;
      const ez = z - mz / ml;
      if (ex * ex + ey * ey + ez * ez > reach * reach) continue;
      if (h0 / 4294967296 > share * smooth(FLOCK_FROM, FLOCK_FULL, flockNoise(w, mx / ml, my / ml, mz / ml, false))) continue;
      const h3 = hash32(h0, 3);
      island(w, x, y, z, fp, slope, mx / ml, my / ml, mz / ml, (h3 & 0xffff) / 65536 < rings ? r : -r, ((h3 >>> 16) & 255) / 255);
    }
  }
  SHAPE[0] = AT[4];
  SHAPE[1] = AT[1];
  SHAPE[2] = AT[2];
  SHAPE[3] = AT[3];
  return AT[0];
}

/** What the land is made of at height `h` and slope (radii per radian), `j` the dither (-0.5 to 0.5): beach, green, and the stacks' bare rock. */
export function drownedGround(w: World, x: number, y: number, z: number, h: number, slope: number, t: number, j: number): keyof typeof BIOME {
  if (h < 0.006 + 0.004 * j) return 'SAND';
  const patch = snoise(w.ridgeNoise, x * 190 + 2.2, y * 190 - 7.4, z * 190 + 5.8);
  if (slope > 0.4 + 0.2 * patch + 0.1 * j || h > 0.5 + 0.25 * patch) return 'ROCK';
  return t > 16 ? 'JUNGLE' : t > 6 ? 'FOREST' : 'GRASS';
}
