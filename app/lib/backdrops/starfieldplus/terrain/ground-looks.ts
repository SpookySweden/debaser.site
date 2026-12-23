/**
 * GROUND STYLES: the looks (ground-style.ts is the bench they are drawn on; off as shipped). Each has one LAW: where its detail comes from in the
 * world, so nothing on the ground is sprinkled. Design, costs and what was thrown away: I:\DEBASER\sessions\thinkers\GROUND-STYLES\DESIGN.md.
 */
import { mix, pixel, shade } from '../../engine';
import { BIOME, BIOMES } from './biome';
import { HEAP, LOD, P, PLANE, R, S, across, hash, heaps, heightOn, lod, noise2, noiseAt, planeOn, readOn, setPre, smooth, steps, tone, type Cell, type Look } from './ground-style';
import { NEAR_GROUND, NEAR_GROUND_EDGED } from './ground-near';
import { PAPERS } from './ground-paper2';
import { FA, faceOf } from './tiles';

const white = pixel(255, 255, 255);
/** 0 near the ground, 1 seen from orbit: the thin things go (packed closer than cells they only flicker), the big shapes stay. */
const farOff = (c: Cell): number => smooth(5e-4, 3e-3, c.fp);
const ink0 = pixel(14, 14, 26);
const own = (kind: number): number => kind % BIOMES;
const GROWS: Record<number, number> = {
  [BIOME.FOREST]: 0.9, [BIOME.JUNGLE]: 1, [BIOME.BOREAL]: 0.78, [BIOME.WETLAND]: 0.55, [BIOME.SAVANNA]: 0.3, [BIOME.GRASS]: 0.24, [BIOME.TUNDRA]: 0.2,
  [BIOME.COLD_DESERT]: 0.2, [BIOME.HOT_DESERT]: 0.16, [BIOME.DUNES]: 0.05, [BIOME.ROCK]: 0.22, [BIOME.SALT]: 0.02, [BIOME.SAND]: 0.05, [BIOME.ICE]: 0.12, [BIOME.SNOW]: 0.05,
};
const GREEN: ReadonlySet<number> = new Set([BIOME.GRASS, BIOME.FOREST, BIOME.BOREAL, BIOME.JUNGLE, BIOME.WETLAND, BIOME.SAVANNA]);
const COLD: ReadonlySet<number> = new Set([BIOME.ICE, BIOME.SNOW]);
/** The rock under a kind: the world's own, a little of the ground in it. */
const rockOf = (kind: number, v: number): number => mix(tone(S.graded && kind >= BIOMES ? BIOME.ROCK + BIOMES : BIOME.ROCK, v), tone(kind, v), GREEN.has(own(kind)) ? 0.18 : 0.42);
/** Shade: darker, and cooler (toward the night's blue), never grey. */
const cool = (c: number, by: number): number => mix(shade(c, 1 - by * 0.62), pixel(34, 30, 92), by * 0.3);
/** Light: warmer. */
const warm = (c: number, by: number): number => mix(c, pixel(255, 240, 196), by);

/** How near water is, 0 to 1, by how much of the ground about is water (`wide` cells of the picture). */
function shoreOf(c: Cell, wide: number): number {
  // (A round patch of points about it, each read as fine as they stand apart: the bands bend as the shore does.)
  const far = Math.min(0.05, c.fp * wide * 0.8);
  let sum = 0;
  for (let n = 0; n < 15; n += 1) {
    const r = far * Math.sqrt((n + 0.4) / 15);
    const a = c.a + Math.cos(n * 2.39996) * r;
    const b = c.b + Math.sin(n * 2.39996) * r;
    readOn(c.face, Math.min(0.99999, Math.max(-0.99999, a)), Math.min(0.99999, Math.max(-0.99999, b)), Math.max(c.fp, far * 0.3));
    sum += R.wet;
  }
  return sum / 15;
}
/**
 * Water: a pale edge at the shore, a shelf, then the deep, each a flat band; the only marks on it are the light's. (Every look shares its bands' law,
 * how far the shore is; some ink it their own way.)
 */
function water(c: Cell): number {
  const deep = tone(BIOME.SEA, 1);
  const shelf = tone(BIOME.SHELF, 2);
  const sea = c.h < -0.0005 || own(c.biome) !== BIOME.SHELF;
  const near = shoreOf(c, 7);
  const wide = shoreOf(c, 26);
  let ink = sea && c.deep > 0.3 ? deep : sea && c.deep > 0.075 ? mix(deep, shelf, 0.34) : sea ? mix(shelf, deep, 0.25) : wide > 0.96 ? mix(shelf, deep, 0.42) : mix(shelf, deep, 0.14);
  if (own(c.biome) === BIOME.SEA_ICE) ink = tone(c.biome, 2);
  if (near < 0.93 && c.fp < 1.2e-3) ink = mix(ink, white, 0.2);
  if (near < 0.72) ink = mix(ink, white, 0.3);
  return c.dark > 0 ? cool(ink, 0.5) : ink;
}

/** Land in broad quiet patches: a second tone of its own over a share of it, at two sizes, both the world's. */
function patches(c: Cell, share: number): number {
  const a = noise2(c.q, 26, 3.3);
  const b = c.fp < 0.0006 ? noise2(c.q, 190, 8.1) : 0.5;
  return a * 0.6 + b * 0.4 > 1 - share ? 1 : 0;
}

/* ------------------------------------------------------------------ shapes */

/** Steps: `f` whole tiers with a face between, `flat` the share of each that is level. Kept between tiers by how sheer the face is. */
const tier = (f: number, sheer: number): number => {
  const n = Math.floor(f);
  return n + smooth(0.5 - sheer, 0.5 + sheer, f - n);
};
/** The planes' net under a cell's footprint: the finest that still shows a plane `cells` wide, no finer than `most`. */
function planed(face: number, a: number, b: number, fp: number, cells: number, most: number): number {
  lod(fp, cells);
  const k = Math.min(most, LOD[0]);
  const h = planeOn(face, a, b, k);
  if (LOD[0] >= most || LOD[1] <= 0) return h;
  return h + (planeOn(face, a, b, k + 1) - h) * LOD[1];
}

/** Heaps standing on the ground where things grow or lie: what they add to the height, their own number and top left in CLUMP. */
const CLUMP = { up: 0, id: 0, big: 0 };
function grown(face: number, a: number, b: number, fp: number, rich: number, sizes: readonly number[], salt: number): number {
  CLUMP.up = 0;
  let add = 0;
  let small = false;
  const keeps = (ca: number, cb: number): number => {
    if (Math.abs(ca) >= 1 || Math.abs(cb) >= 1) return 0;
    readOn(face, ca, cb, Math.max(fp * 2, 6e-5));
    if (R.wet > 0.02 || R.h < 0.004) return 0;
    const steep = Math.hypot(R.sx, R.sy, R.sz);
    // Groves and clearings: where it is wetter and more sheltered more stands.
    const green = GREEN.has(R.biome);
    if (!green && small) return 0;
    const much = (GROWS[R.biome] ?? 0) * rich;
    // (Under the land about it, water gathers: more stands there. Over it, less.)
    const hollow = Math.max(-0.16, Math.min(0.2, (heightOn(face, ca, cb, 0.004) - R.h) * 2.2));
    const lie = noise2(Float64Array.of(ca * 40 + face * 7, cb * 40, 1), 1, 2) + (green ? hollow : 0);
    return much * smooth(0.62 - much * 0.5, 0.75 - much * 0.4, lie) * (1 - smooth(9, 22, steep) * 0.8);
  };
  for (const k of sizes) {
    const wide = 2 ** -k / fp;
    // (Seen from about five cells wide, whole from nine; too near and too big it lies down again.)
    const whole = smooth(4, 9, wide) * (1 - smooth(46, 88, wide));
    if (whole <= 0) continue;
    small = k < 11;
    heaps(face, a, b, k, keeps, whole, salt);
    if (HEAP.up <= 0) continue;
    const up = (HEAP.r * 0.72 * HEAP.up ** 0.7) / S.tall;
    if (up > add) {
      add = up;
      CLUMP.up = HEAP.up;
      CLUMP.id = HEAP.id;
      CLUMP.big = k;
    }
  }
  return add;
}

/* ------------------------------------------------------------------ 1. TITAN */

const TIER = 0.17;
const titanShape = (q: Float64Array, fp: number): number => {
  faceOf(q[0], q[1], q[2]);
  const [face, a, b] = FA;
  const h = heightOn(face, a, b, fp);
  if (h <= 0.002) {
    setPre(h / TIER);
    return h > 0 ? h : 0;
  }
  const p = planed(face, a, b, fp, 13, 9);
  // (Down by the shore the land is as it is: no cliff stands in the sea unless the land is high there.)
  const f = (h + (p - h) * smooth(0.02, 0.1, h)) / TIER;
  // Passes: here and there a cliff lies down into a ramp.
  const sheer = 0.05 + 0.4 * smooth(0.62, 0.78, noiseAt(q, 17, 4.4));
  const top = tier(f, sheer) * TIER;
  setPre(f);
  const step = h + (top - h) * smooth(0.015, 0.09, h);
  return Math.max(0, step + grown(face, a, b, fp, 0.8, [8, 9.5, 11, 12.5], 1));
};
const titan: Look = {
  name: 'TITAN',
  law: 'HEIGHT makes flat tops and sheer faces; what grows stands in groves on the flats',
  shape: titanShape,
  low: 0.5,
  long: 1.5,
  ink: (c) => {
    if (c.water) return water(c);
    // (Asked again for this cell: is it a heap's top, a cliff's face or the flat.)
    titanShape(c.q, c.fp);
    const clump = CLUMP.up;
    const id = CLUMP.id;
    const f = c.pre - Math.floor(c.pre);
    const wide = Math.max(1e-6, across(c.i, P.pre));
    const cliff = Math.hypot(c.g[0], c.g[1], c.g[2]) * S.tall > 0.32 && clump <= 0;
    let ink: number;
    if (clump > 0) {
      const v = 1.05 + (id > 0.6 ? 0.5 : 0) + (c.lit > 0.12 ? 1.1 : c.lit < -0.15 ? -0.65 : 0.15);
      ink = GREEN.has(own(c.kind)) || COLD.has(own(c.kind)) ? tone(c.kind, v) : rockOf(c.kind, v + 0.5);
    } else if (cliff) {
      ink = rockOf(c.kind, c.lit > 0.35 ? 3.3 : c.lit > 0.05 ? 2.3 : c.lit > -0.3 ? 1.35 : 0.7);
    } else {
      const v = 2.35 + (Math.floor(c.pre + 0.5) % 2) * 0.3 + patches(c, 0.42) * 0.45 + (c.lit > 0.3 ? 0.5 : c.lit < -0.3 ? -0.6 : 0);
      ink = tone(c.kind, v);
      // The rim: a lit edge along the top of every face; a dark foot along its bottom.
      if (c.h > 0.05 && f > 0.55 && (f - 0.55) / wide < 1.6) ink = warm(tone(c.kind, 4), 0.35);
      else if (c.fp < 2e-3 && c.h > 0.05 && f < 0.45 && (0.45 - f) / wide < 1.6) ink = cool(ink, 0.45);
      // The shore: a pale beach.
      const near = shoreOf(c, 6);
      if (near > 0.12) ink = mix(tone(BIOME.SAND, 3), ink, near > 0.3 ? 0.1 : 0.45);
    }
    return c.dark > 0 ? cool(ink, 0.62) : ink;
  },
};

/* ------------------------------------------------------------------ 2. PAPER LAND */

const SHEET = 0.075;
const paperShape = (q: Float64Array, fp: number): number => {
  faceOf(q[0], q[1], q[2]);
  const h = heightOn(FA[0], FA[1], FA[2], Math.max(fp * (2.2 + 2 * smooth(6e-4, 3e-3, fp)), 2.5e-4));
  const f = h / SHEET + 0.5;
  setPre(f);
  return h <= 0 ? 0 : Math.max(0, tier(f, 0.03) - 0.5) * SHEET;
};
const paper: Look = {
  name: 'PAPER LAND',
  law: 'HEIGHT, and nothing else: one cut sheet for every so many metres',
  tall: 1.5,
  shape: paperShape,
  low: 0.5,
  long: 1.6,
  ink: (c) => {
    const n = Math.floor(c.pre - 0.5);
    const f = c.pre - Math.floor(c.pre);
    const wide = Math.max(1e-6, across(c.i, P.pre));
    if (c.water || c.pre < 0.5) {
      // The sea is sheets too, each under the last.
      const down = Math.min(4, Math.floor(c.deep / 0.09));
      let ink = mix(mix(tone(BIOME.SHELF, 3), white, 0.12), tone(BIOME.SEA, 0), down / 4);
      const edge = c.deep / 0.09 - Math.floor(c.deep / 0.09);
      if (c.fp < 3e-4 && c.deep > 0.01 && edge < 0.12) ink = mix(ink, white, 0.22);
      return c.dark > 0 ? cool(ink, 0.55) : ink;
    }
    // Low sheets dark and full of colour, high ones pale: the height told by tone alone.
    const up = Math.min(1, Math.max(0, n / 11));
    let ink = mix(tone(c.kind, 1.5 + 2.2 * up), white, 0.04 + 0.42 * up * up);
    if (n % 2 === 1) ink = shade(ink, 0.94);
    const cliff = Math.hypot(c.g[0], c.g[1], c.g[2]) * S.tall > 0.3;
    if (cliff) ink = c.lit > 0 ? mix(ink, white, 0.62) : shade(ink, 0.62);
    else if (f > 0.5 && (f - 0.5) / wide < 1.7) ink = mix(ink, white, 0.5);
    return c.dark > 0 ? cool(ink, 0.6) : ink;
  },
};

/* ------------------------------------------------------------------ strokes that follow the land */

const W1 = new Float64Array(3);
/**
 * Strokes: a noise fixed to the ground, drawn out along a way (the fall of the slope, or across it, or the wind's), so it lies in streaks that follow it.
 * `cells` how wide a streak is on the screen. 0 to 1, evened out so its middle is 0.5.
 */
function streaks(c: Cell, wayOf: (q: Float64Array, out: Float64Array) => boolean, cells: number, reach: number): number {
  lod(Math.sqrt(c.fp * c.fpv), cells);
  let sum = 0;
  for (let part = 0; part < 2; part += 1) {
    const share = part === 0 ? 1 - LOD[1] : LOD[1];
    if (share <= 0) continue;
    const f = 2 ** (LOD[0] + part);
    let got = 0;
    let all = 0;
    const along = Float64Array.of(0, 0, 0);
    for (const sign of [1, -1]) {
      const at = Float64Array.from(c.q);
      let sx = 0;
      let sy = 0;
      let sz = 0;
      for (let n = 0; n < reach; n += 1) {
        const w = 1 - n / (reach + 1);
        if (sign === 1 || n > 0) {
          got += noiseAt(at, f, part * 5.5) * w;
          all += w;
        }
        if (!wayOf(at, along)) break;
        // (Keeps on as it was going.)
        if (sx * along[0] + sy * along[1] + sz * along[2] < 0) for (let m = 0; m < 3; m += 1) along[m] = -along[m];
        if (n === 0 && sign === -1) for (let m = 0; m < 3; m += 1) along[m] = -along[m];
        sx = along[0];
        sy = along[1];
        sz = along[2];
        for (let m = 0; m < 3; m += 1) at[m] += (along[m] * 0.75) / f;
        const l = Math.hypot(at[0], at[1], at[2]);
        for (let m = 0; m < 3; m += 1) at[m] /= l;
      }
    }
    sum += share * (got / all);
  }
  return Math.min(1, Math.max(0, 0.5 + (sum - 0.5) * 2.7));
}
/** Down the slope, read a little wide so the way is steady. */
const downhill = (fp: number) => (q: Float64Array, out: Float64Array): boolean => {
  faceOf(q[0], q[1], q[2]);
  readOn(FA[0], FA[1], FA[2], fp);
  const l = Math.hypot(R.sx, R.sy, R.sz);
  if (l < 1e-6) return false;
  out[0] = -R.sx / l;
  out[1] = -R.sy / l;
  out[2] = -R.sz / l;
  return true;
};

/** Round the world, along its latitudes. */
const abreast = (q: Float64Array, out: Float64Array): boolean => {
  const l = Math.hypot(q[0], q[2]) || 1;
  out[0] = q[2] / l;
  out[1] = 0;
  out[2] = -q[0] / l;
  return true;
};

/* ------------------------------------------------------------------ 3. PEN LINES */

const penShape = (q: Float64Array, fp: number): number => {
  faceOf(q[0], q[1], q[2]);
  const h = heightOn(FA[0], FA[1], FA[2], fp);
  setPre(h);
  return h > 0 ? h : 0;
};
const pen: Look = {
  name: 'PEN AND WASH',
  law: 'SLOPE: a stroke falls the way water would; the steeper and more in shade, the closer they stand',
  tall: 1.5,
  shape: penShape,
  low: 0.5,
  ink: (c) => {
    const line = mix(ink0, tone(c.water ? BIOME.SEA : c.kind, 0), 0.4);
    if (c.water) {
      // Lines that echo the shore, thinner and farther apart as they leave it.
      let ink = mix(tone(BIOME.SHELF, 3), white, 0.42);
      for (const [wide, at] of [[5, 0.86], [11, 0.88], [24, 0.9]] as const) {
        if (c.fp > 2e-3 && wide !== 11) continue;
        const w = shoreOf(c, wide);
        if (w < at && w > at - 0.13) ink = mix(line, ink, wide === 5 ? 0.15 : wide === 11 ? 0.4 : 0.62);
      }
      return ink;
    }
    const wash = mix(tone(c.kind, 3), white, 0.4 + (c.fp < 2e-3 ? 0.1 * patches(c, 0.5) : 0.05));
    let ink = c.lit < -0.12 ? mix(wash, tone(c.kind, 1.6), 0.42) : c.lit > 0.25 ? mix(wash, white, 0.45) : wash;
    if (c.dark > 0 && c.fp < 2e-3) ink = mix(ink, tone(c.kind, 1.2), 0.35);
    const slant = c.steep * RELIEF_K(c);
    const shadeOf = Math.min(1, Math.max(0, slant * 0.55 + Math.max(0, -c.lit) * 0.9 + (c.dark > 0 ? 0.2 : 0) - 0.16));
    {
      const s = streaks(c, downhill(c.fp * 5), 2.6 + 2.6 * farOff(c), 9);
      ink = mix(ink, tone(c.kind, 1), 0.5 * shadeOf);
      // (Gentle ground has them too, few and pale: the way it lies is never lost.)
      const some = 0.13 + 0.2 * Math.min(1, slant * 3);
      if (s < 0.1 * (1 - farOff(c)) + 0.3 * shadeOf) ink = line;
      else if (c.fp < 1.5e-3 && s < some + 0.3 * shadeOf) ink = mix(line, ink, 0.55);
    }
    // The crest of every hill against what lies behind it.
    if (edgeAt(c) > 0) ink = ink0;
    return ink;
  },
};
/** The slope made plain at this distance, as the light's is. */
const RELIEF_K = (c: Cell): number => 0.0012 * (20 + 22 * smooth(1e-4, 3e-3, c.fp));
/** 1 on the topmost cell of ground that stands in front of other ground or sky (a skyline or a hill's crest). */
function edgeAt(c: Cell): number {
  if (c.y < 2) return 0;
  const up = P.t[c.i - P.W];
  if (Number.isNaN(up)) return 1;
  const up2 = P.t[c.i - 2 * P.W];
  const own1 = Math.abs(P.t[c.i] - (c.i + P.W < P.t.length ? P.t[c.i + P.W] : P.t[c.i]));
  return up - P.t[c.i] > Math.max(own1 * 5, P.t[c.i] * 0.09) || (up2 - up > up * 0.4 && false) ? 1 : 0;
}

/* ------------------------------------------------------------------ 4. WOODCUT */

/** (From far out the cuts follow the big shapes only: fine ones came and went as the world turned.) */
const cutShape = (q: Float64Array, fp: number): number => {
  faceOf(q[0], q[1], q[2]);
  const h = heightOn(FA[0], FA[1], FA[2], fp * (1 + 3.2 * smooth(3e-4, 3e-3, fp)));
  setPre(h);
  return h > 0 ? h : 0;
};
const woodcut: Look = {
  name: 'WOODCUT',
  law: 'LIGHT: the land is cut in lines that run level round the hills, thick in the shade, gone in the sun',
  tall: 1.5,
  shape: cutShape,
  low: 0.45,
  long: 1.5,
  ink: (c) => {
    const kind = c.kind;
    const dark = mix(ink0, tone(c.water ? BIOME.SEA : kind, 0), 0.5);
    if (c.water) {
      const near = shoreOf(c, 9);
      if (near < 0.8) return mix(tone(BIOME.SHELF, 4), white, 0.3);
      // Long level cuts, broken: the light lying on water.
      return streaks(c, abreast, 2.6, 12) > 0.86 ? mix(tone(BIOME.SHELF, 3), white, 0.15) : tone(BIOME.SEA, 0.8);
    }
    const light = c.dark > 0 ? 0.12 : Math.min(1, Math.max(0, 0.66 + c.lit * 0.95));
    // The cuts: level lines of the land's height, as many as the slope leaves room for (doubling as it opens out).
    const slope = Math.max(1e-7, across(c.i, P.pre));
    const kf = -Math.log2(slope * (5.2 + 5 * smooth(3e-4, 3e-3, c.fp)));
    const k = Math.floor(kf);
    const cutAt = (n: number): number => Math.abs(((c.pre * 2 ** n + 0.5) % 1) - 0.5) * 2;
    const fine = smooth(0.35, 0.95, kf - k);
    const cut = cutAt(k) * (1 - fine) + Math.min(cutAt(k), cutAt(k + 1)) * fine;
    const thick = 1 - light;
    const flat = slope * 2 ** 9 < 0.02;
    const base = light > 0.72 ? mix(tone(kind, 4), white, 0.34) : mix(tone(kind, 2.6), white, 0.06);
    if (light < 0.2) return cut > 0.72 && !flat ? tone(kind, 1.6) : dark;
    // (From far out level land is left uncut: only what rises has lines.)
    const level = farOff(c) * (1 - smooth(0.05, 0.16, c.steep * RELIEF_K(c)));
    if (!flat && light < 0.72 && cut < (0.18 + thick * 0.85) * (1 - level) - 0.05 * level) return dark;
    if (edgeAt(c) > 0) return dark;
    return base;
  },
};

/* ------------------------------------------------------------------ 5. STRATA */

/** The beds the land was laid down in, bottom to top: how thick each is, how hard, and its ink (of a kind, at a tone, how much of the ground's own in it). */
const BEDS = 9;
const BED = 0.052;
/** Where a point lies in the beds: they were laid level, then bent (so a cliff cuts them on the slant), broad and slow. */
const bedAt = (q: Float64Array, h: number): number => (h + 0.16 * (noiseAt(q, 5.5, 2.2) - 0.5) + 0.05 * (noiseAt(q, 21, 6.1) - 0.5)) / BED + 40;
const hard = (n: number): number => hash(((n % BEDS) + BEDS) % BEDS, S.w.seed & 1023, 9);
const strataShape = (q: Float64Array, fp: number): number => {
  faceOf(q[0], q[1], q[2]);
  const h = heightOn(FA[0], FA[1], FA[2], fp);
  if (h <= 0.004) {
    setPre(bedAt(q, h));
    return h > 0 ? h : 0;
  }
  const f = bedAt(q, h);
  setPre(f);
  // Hard beds stand as ledges with a sheer front; soft ones lie back as slopes.
  const n = Math.floor(f);
  const k = hard(n);
  const r = f - n;
  const cut = k > 0.45 ? smooth(0.62, 0.86, r) : r;
  return Math.max(0, h + (cut - r) * BED * 0.95 * smooth(0.01, 0.06, h));
};
const strata: Look = {
  name: 'STRATA',
  law: 'AGE: the land was laid down in beds, one on another; wherever it is cut you see them, and the flats wear the top one',
  tall: 1.7,
  shape: strataShape,
  low: 0.55,
  ink: (c) => {
    if (c.water) return water(c);
    const n = Math.floor(c.pre);
    const wide = Math.max(1e-6, across(c.i, P.pre));
    const id = ((n % BEDS) + BEDS) % BEDS;
    const slant = c.steep * RELIEF_K(c);
    // Bare where it is steep; where it is gentle the ground's own cover lies over the beds and only their edges show.
    const bare = smooth(0.16, 0.34, slant + (GREEN.has(own(c.kind)) ? -0.05 : 0.1) + (noise2(c.q, 60, 1.7) - 0.5) * 0.16 * (1 - farOff(c))) > 0.5;
    const v = 2.1 + (c.lit > 0.3 ? 1 : c.lit > 0.05 ? 0.45 : c.lit > -0.25 ? -0.35 : -1.1);
    // Nine beds: pale, rust, dark, cream ... mixed from the world's own rock, sand and iron.
    const hue = hash(id, 3, S.w.seed & 255);
    const bed = hue < 0.3 ? mix(tone(BIOME.ROCK, v), tone(BIOME.RUST, v), 0.6) : hue < 0.52 ? mix(tone(BIOME.ROCK, v), white, 0.42) : hue < 0.74 ? tone(BIOME.ROCK, v - 0.6) : mix(tone(BIOME.SAND, v), tone(BIOME.RUST, v), 0.22);
    let ink = bare ? (wide < 0.6 ? mix(bed, tone(c.kind, v), 0.22) : mix(tone(BIOME.ROCK, v), tone(BIOME.RUST, v), 0.3)) : tone(c.kind, 2 + (c.lit > 0.2 ? 1 : c.lit < -0.2 ? -0.8 : 0.2) + patches(c, 0.4) * 0.4);
    const r = c.pre - n;
    if (hard(n) > 0.45 && wide < 0.24 && c.fp < 6e-4) {
      if (r > 0.86 && (r - 0.86) / wide < 1.4) ink = warm(ink, 0.45);
      else if (r < 0.62 && (0.62 - r) / wide < 1.2) ink = cool(ink, 0.5);
    }
    return c.dark > 0 ? cool(ink, 0.6) : ink;
  },
};

/* ------------------------------------------------------------------ 6. LONG SHADOWS */

const longLight: Look = {
  name: 'LONG SHADOWS',
  law: 'THE SUN, low: every rise throws its own shape across the land, and the detail is all shadow',
  tall: 1.7,
  low: 0.2,
  long: 2.4,
  haze: 1.25,
  shape: (q, fp) => {
    faceOf(q[0], q[1], q[2]);
    const h = heightOn(FA[0], FA[1], FA[2], fp);
    setPre(h);
    return h > 0 ? h + grown(FA[0], FA[1], FA[2], fp, 0.32, [9, 10.5, 12], 6) * 0.8 : 0;
  },
  ink: (c) => {
    const gold = pixel(255, 206, 128);
    const dusk = pixel(58, 44, 108);
    if (c.water) {
      const w = mix(water({ ...c, dark: 0 }), gold, 0.14);
      return c.dark > 0 ? mix(shade(w, 0.62), dusk, 0.42) : streaks(c, abreast, 2.6, 8) > 0.84 ? mix(w, gold, 0.6) : w;
    }
    const base = tone(c.kind, 2.5 + patches(c, 0.4) * 0.3);
    if (c.dark > 0) return mix(shade(base, c.lit < -0.2 ? 0.4 : 0.55), dusk, 0.45);
    if (c.lit < -0.12) return mix(shade(base, 0.6), dusk, 0.32);
    if (c.lit > 0.42) return mix(mix(base, white, 0.25), gold, 0.62);
    if (c.lit > 0.12) return mix(mix(base, white, 0.12), gold, 0.42);
    return mix(base, gold, 0.2);
  },
};

/* ------------------------------------------------------------------ 7. OVERGROWN */

/** (The two biggest are for the view from orbit only: low down nobody sees them stand, but their shadows fell across the land.) */
const HEAPS_FAR = [4.5, 6, 7.5, 9];
const HEAPS_NEAR = [7.5, 9, 10.5, 12, 13.5];
const overShape = (q: Float64Array, fp: number): number => {
  faceOf(q[0], q[1], q[2]);
  const [face, a, b] = FA;
  const h = heightOn(face, a, b, fp);
  setPre(h);
  if (h <= 0) return 0;
  return h + grown(face, a, b, fp, 2.4, S.out > 0.4 ? HEAPS_FAR : HEAPS_NEAR, 3) * 0.8;
};
const overgrown: Look = {
  name: 'OVERGROWN',
  law: 'WATER: cover stands thick in the hollows where it gathers, thins on the rises, and dry ground has only stones',
  tall: 1.3,
  shape: overShape,
  low: 0.5,
  long: 1.3,
  ink: (c) => {
    if (c.water) return water(c);
    overShape(c.q, c.fp);
    const up = CLUMP.up;
    const id = CLUMP.id;
    const kind = c.kind;
    if (up > 0) {
      // Each heap has its own ink out of four, a lit top, a side in shade; the biggest wear a second, smaller mottle.
      const mine = id < 0.5 ? 1.7 : id < 0.8 ? 2.3 : 1.1;
      const v = mine + (c.lit > 0.2 ? 1.15 : c.lit < -0.1 ? -0.9 : 0.1);
      let ink = GREEN.has(own(kind)) ? tone(kind, v) : COLD.has(own(kind)) ? mix(tone(BIOME.ROCK, v), tone(kind, v), 0.5) : mix(rockOf(kind, v), tone(kind, v), 0.5);
      if (id > 0.8 && GREEN.has(own(kind))) ink = mix(ink, tone(BIOME.SAVANNA, v + 0.6), 0.5);
      return c.dark > 0 ? cool(ink, 0.6) : ink;
    }
    // Between them: the bare ground, paler the drier.
    const low = shoreOf(c, 9);
    // (Darker where it lies low and damp, stony where it is steep: bare ground tells the same story as the cover.)
    const damp = c.riseWide < -0.012 ? 0.7 : c.riseWide < -0.004 ? 0.35 : 0;
    let ink = mix(tone(kind, (c.lit > 0.25 ? 3.4 : c.lit < -0.25 ? 1.6 : 2.7) - damp), tone(BIOME.SAND, 2.8), low > 0.1 ? 0.5 : 0.18 + 0.16 * patches(c, 0.4));
    if (c.steep * RELIEF_K(c) > 0.34 && !GREEN.has(own(kind))) ink = mix(ink, rockOf(kind, c.lit > 0 ? 2.6 : 1.2), 0.5);
    return c.dark > 0 ? cool(ink, 0.62) : ink;
  },
};

/* ------------------------------------------------------------------ 8. LIVING DOTS */

/**
 * Dots lying on the ground: one to a square of it (no two squares alike), as big as `share` (0 to 1) asks. The squares halve as they come nearer, the
 * finer dots growing in between the coarser. True inside a dot.
 */
function dotAt(c: Cell, cells: number, share: number): boolean {
  if (share <= 0) return false;
  lod(Math.sqrt(c.fp * c.fpv) * Math.min(2, Math.sqrt(c.fpv / c.fp) * 0.8), cells);
  for (let part = 0; part < 2; part += 1) {
    const grownIn = part === 0 ? 1 - LOD[1] : LOD[1];
    if (grownIn <= 0.05) continue;
    const n = 2 ** Math.min(24, LOD[0] + part);
    const u = c.a * n;
    const v = c.b * n;
    const i = Math.floor(u);
    const j = Math.floor(v);
    const r = Math.sqrt(share * grownIn) * 0.62;
    const du = u - i - 0.5 - (hash(i, j, 5 + part) - 0.5) * 0.42;
    const dv = v - j - 0.5 - (hash(j, i, 8 + part) - 0.5) * 0.42;
    if (du * du + dv * dv < r * r * (0.7 + 0.6 * hash(i, j, 12))) return true;
  }
  return false;
}
const dots: Look = {
  name: 'LIVING DOTS',
  law: 'WHAT IT IS MADE OF: the dots lie on the ground itself, thicker where more grows or lies; calm ground has none',
  tall: 1.4,
  shape: penShape,
  low: 0.5,
  ink: (c) => {
    if (c.water) {
      const deep = Math.min(1, c.deep / 0.5);
      const near = 1 - shoreOf(c, 22);
      const light = Math.max(near * 1.6, 0.35 - deep * 0.6);
      return near > 0.35 ? tone(BIOME.SHELF, 3.4) : dotAt(c, 4.2, light) ? tone(BIOME.SHELF, 2.6) : tone(BIOME.SEA, 1);
    }
    // Two inks a kind, never more; the light says which leads, the ground's own patches how many dots of the other.
    const lie = noise2(c.q, 34, 5.5) * 0.65 + noise2(c.q, 150, 2.5) * 0.35;
    const much = (GROWS[own(c.kind)] ?? 0.1) * 0.7;
    const thick = smooth(0.66 - much * 0.5, 0.86 - much * 0.4, lie);
    const v = c.lit > 0.24 ? 3.5 : c.lit > -0.14 ? 2.4 : 1.1;
    const base = tone(c.kind, v);
    const step = Math.floor(thick * 4.99) / 5;
    const far = 1 + 0.35 * smooth(5e-4, 3e-3, c.fp);
    let ink = dotAt(c, 3.6 * far, step) ? tone(c.kind, v - 1.3) : base;
    // The turn from light to shade is dots too, in a narrow band.
    const turn = c.lit < 0.04 && c.lit > -0.14 ? (0.04 - c.lit) * 3.4 : c.lit > 0.06 && c.lit < 0.24 ? (c.lit - 0.06) * 2.6 : 0;
    if (turn > 0 && dotAt(c, 3.6 * far, turn)) ink = tone(c.kind, v + (c.lit > 0.05 ? 1.1 : -1.3));
    if (c.dark > 0) ink = dotAt(c, 3.6, 0.3) ? tone(c.kind, 1.9) : cool(tone(c.kind, 1), 0.45);
    return ink;
  },
};

/* ------------------------------------------------------------------ 9. ATLAS */

const atlas: Look = {
  name: 'ATLAS',
  law: 'HEIGHT AS COLOUR: green lowland to gold to brown to white, under one soft light, as on an old relief map',
  tall: 1.6,
  shape: penShape,
  low: 0.6,
  ink: (c) => {
    if (c.water) {
      const d = Math.min(6, Math.floor(c.deep / 0.07));
      const near = 1 - shoreOf(c, 14);
      let ink = mix(mix(tone(BIOME.SHELF, 3), white, 0.3), tone(BIOME.SEA, 1), d / 6);
      if (d === 0) ink = mix(ink, white, 0.28 * Math.floor(near * 5) / 5);
      return ink;
    }
    const h = c.pre;
    // The tints, by height; the lowest is the ground's own kind, so a desert's atlas is a desert's.
    const lowland = tone(c.kind, 2.6);
    const gold = mix(tone(BIOME.SAVANNA, 3), tone(BIOME.SAND, 3), 0.5);
    const brown = mix(tone(BIOME.RUST, 2.6), tone(BIOME.SAND, 2.4), 0.55);
    const stone = mix(tone(BIOME.ROCK, 3), brown, 0.35);
    const snow = mix(tone(BIOME.SNOW, 3), white, 0.35);
    const AT = [0, 0.12, 0.26, 0.44, 0.68, 0.95];
    const TINTS = [mix(lowland, tone(BIOME.FOREST, 1.6), GREEN.has(own(c.kind)) ? 0.3 : 0), lowland, gold, brown, stone, snow];
    const tints = c.fp > 1.2e-3 ? 2 : 4;
    let n = 0;
    while (n < 4 && h > AT[n + 1]) n += 1;
    const f = Math.floor(Math.min(1, Math.max(0, (h - AT[n]) / (AT[n + 1] - AT[n]))) * tints) / tints;
    let ink = mix(TINTS[n], TINTS[n + 1], f);
    // Light at three sizes: the slope's own, the hill's (over or under what lies round it), the range's.
    const l = Math.max(-1, Math.min(1, c.lit * 0.95 + Math.max(-0.3, Math.min(0.3, c.rise * 6)) + Math.max(-0.22, Math.min(0.22, c.riseWide * 1.3))));
    const lights = c.fp > 1.2e-3 ? 2.5 : 5;
    const s = Math.round(l * lights) / lights;
    ink = s > 0 ? warm(mix(ink, white, s * 0.32), s * 0.4) : mix(shade(ink, 1 + s * 0.5), pixel(70, 60, 130), -s * 0.32);
    return ink;
  },
};

/* ------------------------------------------------------------------ 10. WEATHERED */

const weathered: Look = {
  name: 'WEATHERED',
  law: 'RAIN AND TIME: it runs down the faces and leaves streaks, gathers in the hollows and leaves stains, dries and leaves rings',
  tall: 1.6,
  shape: penShape,
  low: 0.5,
  ink: (c) => {
    if (c.water) return water(c);
    const slant = c.steep * RELIEF_K(c);
    const kind = c.kind;
    const v = 2.4 + (c.lit > 0.25 ? 0.9 : c.lit < -0.2 ? -0.95 : 0);
    let ink = tone(kind, v);
    const rust = mix(mix(tone(BIOME.RUST, v), tone(BIOME.SAND, v), 0.4), tone(kind, v), 0.35);
    const wet = shade(mix(tone(kind, 1.3), tone(BIOME.SHELF, 1), GREEN.has(own(kind)) ? 0.12 : 0.22), 0.86);
    const chalk = mix(tone(kind, 3.6), white, 0.42);
    // Stains in the hollows: how far under the land round it a place lies, ragged at the edge.
    const rag = (noise2(c.q, 120, 4) - 0.5) * 0.02 * Math.min(1, c.fp / 4e-5);
    const low = -(c.riseWide + rag) / Math.max(0.012, c.fp * 90);
    if (low > 0.5) ink = mix(ink, wet, low > 1.1 ? 0.75 : 0.45);
    else if (low > 0.36) ink = chalk;
    else if (low < -0.55) ink = mix(ink, rust, low < -1.3 ? 0.62 : 0.36);
    // Runs down the faces.
    if (slant > 0.07 && c.fp < 1.5e-3) {
      const s = streaks(c, downhill(c.fp * 4), 2.6, 12);
      const much = Math.min(1, slant * 1.7);
      if (s < 0.14 + 0.24 * much) ink = mix(ink, wet, 0.68);
      else if (s > 0.9 - 0.2 * much) ink = mix(ink, low < 0 ? rust : chalk, 0.62);
    }
    // Old shores round the water, each a pale ring lower than the last.
    const near = c.fp > 1.2e-3 ? 0 : shoreOf(c, 9);
    const wider = c.fp > 1.2e-3 ? 0 : shoreOf(c, 18);
    if (near > 0.1) ink = wet;
    else if (near > 0.03) ink = chalk;
    else if (wider > 0.06 && wider < 0.11) ink = mix(ink, chalk, 0.6);
    return c.dark > 0 ? cool(ink, 0.55) : ink;
  },
};

/* ------------------------------------------------------------------ 11. BROKEN GROUND */

/** The nearest two stones of a broken floor: [0] how far this one's middle is, [1] the gap to the next, [2] its number. */
const STONE = new Float64Array(5);
function stones(face: number, a: number, b: number, k: number): void {
  const n = 2 ** k;
  const u = a * n;
  const v = b * n;
  const i0 = Math.floor(u);
  const j0 = Math.floor(v);
  let one = 9;
  let two = 9;
  for (let j = j0 - 1; j <= j0 + 1; j += 1) {
    for (let i = i0 - 1; i <= i0 + 1; i += 1) {
      const cu = i + 0.12 + 0.76 * hash(i, j, face * 7 + k);
      const cv = j + 0.12 + 0.76 * hash(j, i, face * 7 + k + 100);
      const d = Math.hypot(u - cu, v - cv);
      if (d < one) {
        two = one;
        one = d;
        STONE[2] = hash(i, j, k + 300);
        STONE[3] = cu / n;
        STONE[4] = cv / n;
      } else if (d < two) two = d;
    }
  }
  STONE[0] = one;
  STONE[1] = two - one;
}
const STONE_SIZES = [3, 5, 7, 9, 11, 13];
/** The size of stone that shows: the biggest under about seventy cells wide, the next inside it once it is wide enough. */
const brokenShape = (q: Float64Array, fp: number): number => {
  faceOf(q[0], q[1], q[2]);
  const [face, a, b] = FA;
  const h = heightOn(face, a, b, fp);
  setPre(h);
  if (h <= 0.003) return h > 0 ? h : 0;
  let add = 0;
  for (const k of STONE_SIZES) {
    const wide = 2 ** -k / fp;
    const seen = smooth(7, 15, wide) * (1 - smooth(110, 230, wide));
    if (seen <= 0) continue;
    stones(face, a, b, k);
    const gap = Math.min(1, STONE[1] * wide * 0.5 / 1.6);
    // Each stone at its own height and a little tipped, the crack between them low.
    add += seen * (((STONE[2] - 0.5) * 0.24 + ((a - STONE[3]) * (hash(STONE[2] * 9999, 1, 1) - 0.5) + (b - STONE[4]) * (hash(STONE[2] * 9999, 2, 2) - 0.5)) * 2 ** k * 0.5) * 2 ** -k + (gap < 1 ? -0.1 * 2 ** -k * (1 - gap) : 0));
  }
  return Math.max(0.001, h + (add * 0.42) / S.tall);
};
const broken: Look = {
  name: 'BROKEN GROUND',
  law: 'DROUGHT AND FROST: the ground has shrunk and split into plates, big where it dries slowly, each plate split again inside',
  tall: 1.4,
  shape: brokenShape,
  low: 0.5,
  ink: (c) => {
    if (c.water) return water(c);
    let ink = 0;
    let v = 2.35 + (c.lit > 0.3 ? 0.8 : c.lit < -0.25 ? -0.8 : 0);
    let crack = 0;
    for (const k of STONE_SIZES) {
      const wide = 2 ** -k / Math.sqrt(c.fp * c.fpv);
      const seen = smooth(7, 15, wide) * (1 - smooth(110, 230, wide));
      if (seen <= 0) continue;
      stones(c.face, c.a, c.b, k);
      v += seen * (Math.floor(STONE[2] * 3) - 1) * 0.42;
      const tight = STONE[1] * (2 ** -k / c.fpv) * 0.5;
      if (tight < 0.55 + 0.5 * smooth(40, 140, wide)) crack = Math.max(crack, seen);
    }
    ink = tone(c.kind, v);
    // Moss or snow in the cracks where it is wet or cold; dark where it is dry.
    if (crack > 0.3) ink = GREEN.has(own(c.kind)) ? mix(tone(BIOME.ROCK, 0.6), tone(c.kind, 0.3), 0.5) : COLD.has(own(c.kind)) ? tone(BIOME.SHELF, 1.4) : cool(tone(c.kind, 0.9), 0.5);
    return c.dark > 0 ? cool(ink, 0.55) : ink;
  },
};

/* ------------------------------------------------------------------ 12. WINDSWEPT */

/** The wind: east or west in belts, bent by slow swirls, and turned aside by high ground. */
const wind = (q: Float64Array, out: Float64Array): boolean => {
  const l = Math.hypot(q[0], q[2]) || 1;
  const e0 = q[2] / l;
  const e2 = -q[0] / l;
  const n0 = q[1] * e2;
  const n1 = q[2] * e0 - q[0] * e2;
  const n2 = -q[1] * e0;
  const t = (noiseAt(q, 3.1, 7.7) - 0.5) * 3.4 + (noiseAt(q, 9.7, 1.1) - 0.5) * 1.3;
  const ct = Math.cos(t);
  const st = Math.sin(t);
  out[0] = e0 * ct + n0 * st;
  out[1] = n1 * st;
  out[2] = e2 * ct + n2 * st;
  return true;
};
/** Across the wind. */
const crossWind = (q: Float64Array, out: Float64Array): boolean => {
  wind(q, out);
  const x = q[1] * out[2] - q[2] * out[1];
  const y = q[2] * out[0] - q[0] * out[2];
  const z = q[0] * out[1] - q[1] * out[0];
  out[0] = x;
  out[1] = y;
  out[2] = z;
  return true;
};
const windswept: Look = {
  name: 'WINDSWEPT',
  law: 'THE WIND: grass, sand and snow are combed one way, heaped behind every rise, and scoured bare in front of it',
  tall: 1.5,
  shape: penShape,
  low: 0.5,
  ink: (c) => {
    if (c.water) {
      const base = water(c);
      return c.fp < 2e-3 && streaks(c, crossWind, 3, 9) > 0.8 ? mix(base, white, 0.3) : base;
    }
    wind(c.q, W1);
    // Which side of the hill: the wind climbing it (bare), or behind it (drifted over).
    const meets = (c.s[0] * W1[0] + c.s[1] * W1[1] + c.s[2] * W1[2]) * RELIEF_K(c);
    const v = 2.4 + (c.lit > 0.22 ? 0.8 : c.lit < -0.2 ? -0.9 : 0);
    const drift = mix(tone(c.kind, v + 0.9), white, COLD.has(own(c.kind)) ? 0.3 : 0.1);
    let ink = tone(c.kind, v);
    if (c.fp < 2e-3 && meets > 0.2) ink = mix(rockOf(c.kind, v), ink, 0.25);
    else if (c.fp < 2e-3 && meets < -0.13) ink = drift;
    // The combing, long and even, wide on open ground; two sizes of it.
    const comb = streaks(c, wind, 4, 16);
    const big = streaks(c, wind, 15 + 9 * farOff(c), 10);
    if (big > 0.66 + 0.12 * farOff(c)) ink = mix(ink, drift, 0.7);
    else if (c.fp < 1.5e-3 && big < 0.32) ink = mix(ink, tone(c.kind, v - 1.1), 0.55);
    if (c.fp < 1.5e-3 && comb < 0.24) ink = mix(ink, tone(c.kind, 0.9), 0.62);
    else if (c.fp < 1.5e-3 && comb > 0.78) ink = mix(ink, drift, 0.8);
    // Waves standing across it on level open ground: a lit crest and its shade.
    if (Math.abs(meets) < 0.14 && big > 0.4 && c.fp < 1.5e-3) {
      const wave = streaks(c, crossWind, 5.5, 9);
      if (wave > 0.76) ink = mix(tone(c.kind, v + 1.2), white, 0.14);
      else if (wave > 0.62) ink = tone(c.kind, v - 1);
    }
    return c.dark > 0 ? cool(ink, 0.55) : ink;
  },
};

/* ------------------------------------------------------------------ 13. THE CROSS */

/** TITAN's shape, the beds of STRATA in its faces, the light of LONG SHADOWS; its cover in the hollows, its dots only where one ground turns to another. */
const crossShape = (q: Float64Array, fp: number): number => {
  faceOf(q[0], q[1], q[2]);
  const [face, a, b] = FA;
  const h = heightOn(face, a, b, fp);
  if (h <= 0.002) {
    setPre(h / TIER);
    return h > 0 ? h : 0;
  }
  const p = planed(face, a, b, fp, 13, 9);
  const f = (h + (p - h) * smooth(0.02, 0.1, h)) / TIER;
  const sheer = 0.055 + 0.4 * smooth(0.6, 0.76, noiseAt(q, 17, 4.4));
  setPre(f);
  const step = h + (tier(f, sheer) * TIER - h) * smooth(0.015, 0.09, h);
  return Math.max(0, step + grown(face, a, b, fp, 0.72, [8, 9.5, 11, 12.5], 1));
};
const cross: Look = {
  name: 'THE CROSS',
  law: 'TITAN\'s flat tops and sheer faces, STRATA\'s beds in every cut, under the low sun of LONG SHADOWS',
  tall: 1.2,
  low: 0.32,
  long: 1.7,
  haze: 1.1,
  shape: crossShape,
  ink: (c) => {
    const gold = pixel(255, 214, 142);
    const dusk = pixel(52, 42, 104);
    const inShade = (ink: number): number => mix(shade(ink, 0.66), dusk, 0.3);
    if (c.water) {
      const w = water({ ...c, dark: 0 });
      if (c.dark > 0) return inShade(w);
      return streaks(c, abreast, 2.6, 8) > 0.87 ? mix(w, gold, 0.5) : w;
    }
    crossShape(c.q, c.fp);
    const clump = CLUMP.up;
    const id = CLUMP.id;
    const f = c.pre - Math.floor(c.pre);
    const wide = Math.max(1e-6, across(c.i, P.pre));
    const cliff = Math.hypot(c.g[0], c.g[1], c.g[2]) * S.tall > 0.3 && clump <= 0;
    let ink: number;
    if (clump > 0) {
      const v = 1.05 + (id > 0.6 ? 0.5 : 0) + (c.lit > 0.12 ? 1.1 : c.lit < -0.15 ? -0.65 : 0.15);
      ink = GREEN.has(own(c.kind)) ? tone(c.kind, v) : mix(rockOf(c.kind, v + 0.3), tone(c.kind, v), 0.4);
      if (c.lit > 0.12) ink = mix(ink, gold, 0.24);
    } else if (cliff) {
      // The beds, where the face cuts them: four to a tier, the same ones round every hill.
      const n = Math.floor(bedAt(c.q, c.met) * 1.25);
      const kindOf = hash(((n % BEDS) + BEDS) % BEDS, 3, S.w.seed & 255);
      const v = c.lit > 0.35 ? 3.2 : c.lit > 0.05 ? 2.4 : c.lit > -0.3 ? 1.5 : 0.9;
      const rock = rockOf(c.kind, v);
      ink = c.fp > 7e-4 ? rock : kindOf < 0.3 ? mix(rock, tone(BIOME.RUST, v), 0.42) : kindOf < 0.55 ? mix(rock, white, 0.24) : kindOf < 0.78 ? shade(rock, 0.76) : rock;
      if (c.lit > 0.35) ink = mix(ink, gold, 0.3);
    } else {
      // Two grounds to a flat, and the line between them dots, not an edge.
      const lie = noise2(c.q, 26, 3.3) * 0.6 + (c.fp < 0.0006 ? noise2(c.q, 190, 8.1) : 0.5) * 0.4;
      const share = lie > 0.6 ? 1 : lie > 0.53 ? (lie - 0.53) * 9 : 0;
      const second = share >= 1 || (share > 0 && dotAt(c, 3.4, share));
      const v = 2.35 + (Math.floor(c.pre + 0.5) % 2) * 0.28 + (second ? 0.5 : 0) + (c.lit > 0.3 ? 0.4 : c.lit < -0.3 ? -0.7 : 0);
      ink = mix(tone(c.kind, v), gold, c.lit > 0.3 ? 0.26 : 0.08);
      if (c.h > 0.05 && f > 0.555 && (f - 0.555) / wide < 1.6) ink = mix(tone(c.kind, 4), gold, 0.55);
      else if (c.fp < 2e-3 && c.h > 0.05 && f < 0.445 && (0.445 - f) / wide < 1.6) ink = inShade(ink);
      const near = shoreOf(c, 6);
      if (near > 0.12) ink = mix(tone(BIOME.SAND, 3), ink, near > 0.3 ? 0.1 : 0.45);
    }
    return c.dark > 0 ? inShade(ink) : ink;
  },
};

/* ------------------------------------------------------------------ 14 to 17. PAPER, after Luke chose it */

/**
 * PAPER LAND + LONG SHADOWS (Luke, 2026-12-23: "for the terrain, paper is in a great direction, since its readable and from afar it even feels map like, its
 * just missing something"; "i like long shadows, keep working on strata im not sure about it yet"). A sheet for every SHEET of height; sheets join two by
 * two where they would stand closer than can be read; a wall is a wall and not a line; water lies half a sheet down in the land; the light is the hour's.
 */
const TALL = 1.5;
/** A shore made to wander: the land read a little to one side, up to a few hundred metres, the same for its heights and its water. */
const wander = (q: Float64Array): void => {
  const x = (noiseAt(q, 260, 3.1) - 0.5) * 0.0026;
  const y = (noiseAt(q, 260, 13.9) - 0.5) * 0.0026;
  const z = (noiseAt(q, 260, 29.3) - 0.5) * 0.0026;
  q[0] += x;
  q[1] += y;
  q[2] += z;
  const l = Math.hypot(q[0], q[1], q[2]);
  q[0] /= l;
  q[1] /= l;
  q[2] /= l;
};
const BENT = new Float64Array(3);
/** What the last sheeted height was made of: how many times the sheets have joined, how far into the next joining, how wet, the broad slope. */
const PAPER = { level: 0, next: 0, wet: 0, slope: 0, h: 0, mount: 0 };
/** The share of water at `points` places within `far` of one (the middle counted twice). */
function wetAbout(face: number, a: number, b: number, far: number, points: number, fp: number): number {
  let sum = 0;
  for (let n = 0; n < points; n += 1) {
    const r = n === 0 ? 0 : far;
    const w = (n * 2 * Math.PI) / (points - 1);
    readOn(face, Math.min(0.99999, Math.max(-0.99999, a + Math.cos(w) * r)), Math.min(0.99999, Math.max(-0.99999, b + Math.sin(w) * r)), fp);
    sum += R.wet * (n === 0 ? 2 : 1);
  }
  return sum / (points + 1);
}
/** `h` laid in sheets `by` thick, each lying half way between its edges. */
const laid = (h: number, by: number, sheer: number): number => (tier(h / by + 0.5, sheer) - 0.5) * by;
const sheetShape = (q: Float64Array, fp: number): number => {
  BENT.set(q);
  wander(BENT);
  faceOf(BENT[0], BENT[1], BENT[2]);
  const [face, a, b] = FA;
  // (Read smoother than the picture: no edge turns back on itself inside a few cells.)
  const h = heightOn(face, a, b, Math.max(fp * 3.2, 2.2e-4));
  readOn(face, a, b, Math.max(fp * 9, 1.4e-3));
  const slope = Math.hypot(R.sx, R.sy, R.sz);
  // Water: a stream by what lies right there; a lake by nine points round a wider patch, so its shore has no teeth.
  const stream = wetAbout(face, a, b, Math.max(fp * 1.5, 1.3e-4), 5, Math.max(fp, 6e-5));
  const lake = stream > 0 || slope < 3 ? wetAbout(face, a, b, Math.max(fp * 3, 3.6e-4), 9, Math.max(fp, 1.2e-4)) : 0;
  const wet = stream + (lake - stream) * smooth(0.3, 0.42, lake);
  // Where sheets would stand under three cells apart, or (low down, seen from the side) their walls under two cells tall, two join into one.
  const low = 1 - smooth(0.03, 0.2, S.out);
  // (From orbit one step serves the whole world, as on a map: a sheet's line goes all the way round and never ends where the land grows steeper.)
  const orbit = smooth(1e-3, 2e-3, fp);
  const mount = smooth(0.5, 0.85, h) * smooth(4, 9, slope);
  PAPER.mount = mount;
  const need = Math.max((3 * (slope + (2.6 - slope) * orbit) * fp) / SHEET, ((2 * fp) / (SHEET * S.tall)) * low) * (1 - 0.5 * mount);
  const level = Math.max(0, Math.log2(Math.max(1e-6, need)));
  PAPER.level = Math.floor(level);
  PAPER.next = smooth(0.5, 1, level - PAPER.level);
  PAPER.wet = wet;
  PAPER.slope = slope;
  PAPER.h = h;
  setPre(h / SHEET);
  if (h <= 0) return 0;
  const by = SHEET * 2 ** PAPER.level;
  // (A wall takes about two cells of ground, however gently the land lies there (or an edge would fade out in the middle of nowhere); high up on a steep
  // mountain the steps lie down a little into slanting faces, so it keeps its ridges and its peak and is still paper.)
  const lean = 0.17 * mount;
  const sheer = Math.min(0.03, Math.max(0.003, (1.1 * fp * slope) / by)) + lean;
  const one = laid(h, by, sheer);
  const flat = PAPER.next > 0 ? one + (laid(h, by * 2, sheer) - one) * PAPER.next : one;
  const top = flat + (h - flat) * 0.45 * mount;
  // Water lies in the land, not on it: its bed cut half a sheet down.
  return Math.max(0, top - SHEET * 0.5 * smooth(0.4, 0.6, wet));
};
/** The hour's light on a level sheet, a wall to the sun, a wall from it, and in shadow. */
const GOLD = pixel(255, 186, 104);
const VIOLET = pixel(58, 48, 118);
function paperOf(name: string, strata: 'none' | 'edges' | 'quiet' | 'cuts'): Look {
  // The beds: each laid down in its own time, from the world's own rock, sand and iron; none louder than the sheet it lies in.
  const BED_INKS = 7;
  const bedInk = (n: number, v: number): number => {
    const roll = hash(((n % BED_INKS) + BED_INKS) % BED_INKS, 3, S.w.seed & 255);
    return roll < 0.28 ? mix(tone(BIOME.ROCK, v), tone(BIOME.RUST, v), 0.72) : roll < 0.52 ? mix(tone(BIOME.SAND, v), white, 0.34) : roll < 0.76 ? mix(tone(BIOME.ROCK, v - 1), tone(BIOME.SEA, 1), 0.25) : mix(tone(BIOME.SAND, v), tone(BIOME.RUST, v), 0.36);
  };
  return {
    name,
    law:
      strata === 'none'
        ? 'HEIGHT cuts the sheets, the SUN that is really there throws each one on the next'
        : strata === 'edges'
          ? 'as plain paper, but every sheet has its own bed\'s colour on its cut edge; the flats stay calm'
          : strata === 'quiet'
            ? 'every three sheets are one age, in one of three quiet tones'
            : 'beds show only where the land is really cut: deep valleys and old ranges',
    tall: TALL,
    trueSun: true,
    tidy: 16,
    shape: sheetShape,
    bend: wander,
    ink: (c) => {
      sheetShape(c.q, c.fp);
      const { level, next, slope } = PAPER;
      const mu = c.mu;
      const day = smooth(0.05, 0.6, mu);
      const up01 = smooth(-0.1, 0.06, mu);
      /** `base` as the light finds it: `face` 0 level, 1 a wall to the sun, -1 a wall away from it. */
      const under = (base: number, face: number, wet = false): number => {
        let ink = base;
        // (Water keeps its own blue at every hour: it gives back the sky, not the sun.)
        if (wet) ink = shade(base, 0.86 + 0.14 * day);
        else if (face > 0) ink = mix(mix(base, white, strata === 'none' ? 0.56 : 0.3), GOLD, (strata === 'none' ? 0.5 : 0.28) * (1 - day));
        else if (face < 0) ink = mix(shade(base, 0.62), VIOLET, 0.16 + 0.2 * (1 - day));
        else ink = mix(shade(base, 0.8 + 0.2 * day), GOLD, 0.2 * (1 - day));
        if (c.dark > 0 && face <= 0) {
          // (As strong as the light it keeps off: faint as the sun goes into the haze, gone with it.)
          const strong = smooth(0.004, 0.07, mu);
          ink = mix(ink, mix(shade(ink, 0.6), VIOLET, 0.3 + 0.12 * (1 - day)), Math.round(strong * 40) / 40);
        } else if (c.dark > 0) ink = mix(shade(base, 0.7), VIOLET, 0.3);
        // Dusk: soft light from the whole sky, then none.
        return up01 >= 1 ? ink : mix(mix(shade(ink, 0.12), VIOLET, 0.12), ink, Math.round(up01 * 60) / 60);
      };
      const wall = Math.hypot(c.g[0], c.g[1], c.g[2]) * S.tall > 0.3;
      if (PAPER.wet > 0.5 || c.pre <= 0) {
        // The sea and the lakes are sheets too, going down: bands by depth, and by how far the shore is.
        const near = shoreOf(c, 8);
        const down = c.pre <= 0 && c.deep > 0.02 ? Math.min(4, 1 + Math.floor(c.deep / 0.11)) : near > 0.97 ? 1.6 : near > 0.8 ? 1 : 0;
        const ink = mix(mix(tone(BIOME.SHELF, 3), white, 0.1), tone(BIOME.SEA, 1), (0.6 + down) / 4.6);
        return under(ink, 0, true);
      }
      // Tones by height: low sheets full of colour, high ones pale. Every second one a little darker, while there is room to tell.
      const by = SHEET * 2 ** level;
      const n = Math.floor(PAPER.h / by);
      const lie = (n + 0.5) * by;
      const lie2 = (Math.floor(PAPER.h / (by * 2)) + 0.5) * by * 2;
      const up = Math.min(1, Math.round(((lie + (lie2 - lie) * next) / (SHEET * 11)) * 22) / 22);
      let base = mix(tone(c.kind, 1.7 + 1.9 * up), white, 0.03 + 0.24 * up * up);
      const odd = (Math.floor(PAPER.h / by) & 1) * (1 - next) + (Math.floor(PAPER.h / (by * 2)) & 1) * next;
      base = shade(base, 1 - 0.1 * Math.round(odd * 4) / 4);
      let side = base;
      const cut = slope > 9;
      const sheet = Math.floor(c.met / SHEET + 0.5);
      if (strata === 'edges') side = mix(base, bedInk(sheet, 2.3), 0.88);
      else if (strata === 'quiet') {
        // Three ages, three sheets each: a warm one, a cool one, and the ground's own.
        const age = ((Math.floor((n * 2 ** level) / 3) % 3) + 3) % 3;
        base = age === 1 ? mix(base, tone(BIOME.SAND, 3), 0.34) : age === 2 ? mix(base, mix(tone(BIOME.ROCK, 2), tone(BIOME.SEA, 1), 0.3), 0.36) : base;
        side = age === 1 ? mix(base, tone(BIOME.SAND, 2.8), 0.5) : age === 2 ? mix(base, tone(BIOME.ROCK, 1.4), 0.5) : base;
      } else if (strata === 'cuts' && cut) {
        // (Two beds to a wall where it is tall enough to hold them.)
        const thick = (SHEET * S.tall) / c.fp;
        side = bedInk(thick > 12 ? Math.floor((c.met / SHEET + 0.5) * 2) : sheet * 2, 2.4);
      }
      if (wall || (PAPER.mount > 0.5 && Math.hypot(c.g[0], c.g[1], c.g[2]) * S.tall > 0.12)) return under(side, c.lit > 0 ? 1 : -1);
      // From high up a sheet's edge is no wall to see: two cells of it, light toward the sun, dark away from it.
      const wide = Math.max(1e-6, across(c.i, P.pre)) / 2 ** level;
      const f = c.pre / 2 ** level - Math.floor(c.pre / 2 ** level);
      // (Nearer too, on the sides that turn away from us: an outline goes all the way round.)
      if (c.fp > 1.2e-4 && next < 0.5 && wide < 0.2 && f / wide < 2.1) return under(mix(base, side, 0.7), c.gp[0] * S.sun[0] + c.gp[1] * S.sun[1] + c.gp[2] * S.sun[2] < 0 ? 1 : -1);
      return under(base, 0);
    },
  };
}

export const LOOKS: Look[] = [titan, paper, pen, woodcut, strata, longLight, overgrown, dots, atlas, weathered, broken, windswept, cross, paperOf('PAPER + SHADOWS', 'none'), paperOf('STRATA A: CUT EDGES ONLY', 'edges'), paperOf('STRATA B: THREE QUIET TONES', 'quiet'), paperOf('STRATA C: ONLY WHERE THE LAND IS CUT', 'cuts'), ...PAPERS, NEAR_GROUND, NEAR_GROUND_EDGED];
