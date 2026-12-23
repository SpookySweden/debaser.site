/**
 * DUNES COMBED BY THE WORLD'S OWN WIND (Luke, 2026-12-23: "i want a way of terrain gen that accounts for natural structures"; of the ten lands, 4, WIND COMBS
 * THE SAND: "i like all"). A law of one place, in the stead of `../dunes.ts` `dunesAt`; where sand lies at all is still its `sandOf`. First tried in
 * `Temp/living-ground/dunes.cjs` (branch claude/laughing-tesla-a81b0e).
 *
 * 1 THE WIND is the climate's own (`../biome.ts` `beltsOf`, `beltWind`). A dune's steep side lies down it, so it turns round from belt to belt. About a belt's
 *   edge one wind passes into the other: the ridges' crest goes over with it, and midway they are the same on both sides. On an EYE world the wind blows from
 *   the dark side to the noon for ever, and the ridges stand in rings round it.
 * 2 HOW MUCH SAND there is decides the shape. Much: ridges across the wind, small ones on great ones. Little: horned dunes alone on bare ground, larger where
 *   there is more of it. None: bare ground.
 * 3 A HORNED DUNE is one curve: long and gentle up the wind, steep down it, its middle held back and its sides run on: the horns come of themselves.
 * 4 WHAT LIES THERE comes out of the same numbers as the height (`COVER`, `groundUnder`), so ink and shape can't disagree.
 *
 * ONE LAND AT EVERY HEIGHT: what is too small to be drawn from a height is a tint there (`COVER` is then the share of the ground it covers), and each dune
 * comes up out of that tint whole, by its own size, over two doublings of the fineness.
 *
 * Not built: star dunes where two winds meet (there the horned ones sink and the ridges go on); dunes that wander; sand piled up before a mountain.
 * Nothing here draws from a world's own dice, and nothing is there or not there by a last digit: every "whether" is a height going to nothing.
 */
import { BIOME, BIOME_FOOTPRINT, CLIMATE, beltWind, beltsOf, climateAt, slopeOfOut, type Biome } from '../biome';
import { DRAA_F, DRAA_TALL, DUNE, DUNE_BEND, DUNE_CLEAR, DUNE_F, DUNE_TALL, sandOf } from '../dunes';
import { isEyed } from '../eye';
import { BRUSH_ROCK, RAW } from '../finish';
import { GRAD, hash32, snoise } from '../noise';
import { OUT, sample, type World } from '../planet';

const TAU = Math.PI * 2;
const smooth = (a: number, b: number, x: number): number => {
  const t = (x - a) / (b - a);
  return t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
};
const smoothSlope = (a: number, b: number, x: number): number => {
  const t = (x - a) / (b - a);
  return t <= 0 || t >= 1 ? 0 : (6 * t * (1 - t)) / (b - a);
};
/** Whole up to 1, gone from 2 (as `planet.ts` has it for its waves). */
const fade = (k: number): number => (k <= 1 ? 1 : k >= 2 ? 0 : 2 - k);

/* ------------------------------------------------------------------ the wind */

/** How far either side of a belt's edge the two winds share the year (of a belt). */
const PASSING = 1 / 6;
/**
 * The last `windAt`: 0 how far along the wind's line a place lies (radians round the axis; on an EYE world from its noon), 1 how far across it (latitude; round
 * the noon), 2 which way it blows along the first (1 or -1, between them about a belt's edge), 3 how fast that changes across, 4 and 5 how long a radian of the
 * first and of the second is on the ground there, 6-8 and 9-11 the way each grows.
 */
export const WIND = new Float64Array(12);
export function windAt(w: World, x: number, y: number, z: number): void {
  if (isEyed(w)) {
    const out = Math.sqrt(Math.max(1e-12, y * y + z * z));
    WIND[0] = Math.PI / 2 + Math.asin(x < -1 ? -1 : x > 1 ? 1 : x);
    WIND[1] = Math.atan2(z, y);
    WIND[2] = -1;
    WIND[3] = 0;
    WIND[4] = 1;
    WIND[5] = out;
    WIND[6] = 1 / out;
    WIND[7] = 0;
    WIND[8] = 0;
    WIND[9] = 0;
    WIND[10] = -z / (out * out);
    WIND[11] = y / (out * out);
    return;
  }
  const out = Math.sqrt(Math.max(1e-12, x * x + z * z));
  const lat = Math.asin(y < -1 ? -1 : y > 1 ? 1 : y);
  const belts = beltsOf(w.spin);
  const t = (Math.abs(lat) * 2 * belts) / Math.PI;
  const edge = Math.floor(t + 0.5);
  WIND[0] = Math.atan2(z, x);
  WIND[1] = lat;
  WIND[2] = beltWind(Math.min(belts - 1, Math.floor(t)));
  WIND[3] = 0;
  if (edge > 0 && edge < belts) {
    const was = beltWind(edge - 1);
    const next = beltWind(edge);
    WIND[2] = was + (next - was) * smooth(-PASSING, PASSING, t - edge);
    WIND[3] = ((next - was) * smoothSlope(-PASSING, PASSING, t - edge) * 2 * belts * (lat < 0 ? -1 : 1)) / Math.PI;
  }
  WIND[4] = out;
  WIND[5] = 1;
  WIND[6] = -z / (out * out);
  WIND[7] = 0;
  WIND[8] = x / (out * out);
  WIND[9] = 0;
  WIND[10] = 1 / out;
  WIND[11] = 0;
}
/** The sand seas end toward a pole, where the waves crowd (`../dunes.ts` has the same). An EYE world has no poles, but its rings end before its noon. */
const polar = (x: number, y: number, z: number, eyed: boolean): number => smooth(0.25, 0.5, Math.sqrt(eyed ? y * y + z * z : x * x + z * z));

/* ------------------------------------------------------------------ how much sand */

/** The sand's own unevenness, three waves: how many to a radian, how much of each. */
const SEAS = DRAA_F / 90;
const WAVES = [[1, 1, 0], [2.9, 0.3, 17], [7.3, 0.14, 41]] as const;
/** A wave of it is drawn whole while it is this many samples long, and is gone at half that. */
const SEA_SAMPLES = 4;
/** Its slope (after `heaped` asked for one). */
const HEAP = new Float64Array(3);
/** How much of a place's sand (`sandOf`) has stayed there, 0 to 1, seen `fp` fine. */
function heaped(w: World, x: number, y: number, z: number, fp: number, slope: boolean): number {
  let sum = 0;
  let gx = 0;
  let gy = 0;
  let gz = 0;
  for (let n = 0; n < 3; n += 1) {
    const f = SEAS * WAVES[n][0];
    const k = WAVES[n][1] * fade(f * fp * SEA_SAMPLES);
    if (k <= 0) break;
    const o = WAVES[n][2];
    sum += k * snoise(w.ridgeNoise, x * f - 412.5 + o, y * f + 126.9, z * f + 317.3 - o, slope);
    if (slope) {
      gx += k * f * GRAD[0];
      gy += k * f * GRAD[1];
      gz += k * f * GRAD[2];
    }
  }
  if (slope) {
    const d = smoothSlope(-0.5, 0.5, sum);
    HEAP[0] = d * gx;
    HEAP[1] = d * gy;
    HEAP[2] = d * gz;
  }
  return smooth(-0.5, 0.5, sum);
}

/** From how much sand there are ridges, and from how much they are whole; the horned dunes end a little over where the ridges are whole. */
const RIDGES_FROM = 0.42;
const RIDGES_FULL = 0.7;
const HORNS_END = 0.72;
const HORNS_GONE = 0.8;

/* ------------------------------------------------------------------ the ridges */

/** How far the slow bend moves a great crest, in waves. (Today's whole wave folds one crest in nine back over itself, and a folded ridge has its steep side up the wind.) */
const BEND = 0.4;
/** The small ridges go with the great ones, and a little their own way: half of what they had. */
const OWN_BEND = 0.25;
/** The small ones show once their steep side is about six samples wide: at three, as the great ones have it, the farthest drew as rows of dots. */
const SMALL_CLEAR = DUNE_CLEAR * 2.2;
/** One wave's side view, `s` 0 to 1 along it, up to its crest at `a` and down after it: into SIDE its height, its slope in `s` and in `a`. */
const SIDE = new Float64Array(3);
function side(s: number, a: number): void {
  const up = s < a;
  const t = up ? s / a : (1 - s) / (1 - a);
  const d = 6 * t * (1 - t);
  SIDE[0] = t * t * (3 - 2 * t);
  SIDE[1] = up ? d / a : -d / (1 - a);
  SIDE[2] = up ? (-d * t) / a : (d * t) / (1 - a);
}

/* ------------------------------------------------------------------ the horned dunes */

/** The net they stand in: this many cells along the wind's line round the world, and so many rows across it (round an EYE's noon a whole, even number: it closes). */
const CELLS = 2400;
const CELL = TAU / CELLS;
const EYE_ROWS = 1500;
/** The tallest a horned dune can be (`planet.ts`'s heights). */
const HORNED_TALL = 0.1;
/** Its size (half its width, of a cell): the least, what more sand adds, what chance adds. The least is over a third of the greatest. */
const LEAST = 0.26;
const BY_SAND = 0.28;
const BY_CHANCE = 0.08;
/** Up the wind it is this long (of its size), down it this; and its sides run on by this. */
const GENTLE = 1.35;
const STEEP = 0.28;
const HORNS = 1.05;
/** Seen with this many samples across half its width a dune is whole, and with this few it is only a tint. */
const WHOLE_AT = 1 / 7;
const TINT_AT = 0.55;

/** The cells last worked out: one row each of where its dune's middle is (along, across), its size, how whole it is, its lean, which way it looks, its cell's shape (along, across), its rank; and how whole it is once its neighbours have had their say. */
const KEPT = 2048;
const EACH = 10;
const keys = new Int32Array(KEPT);
const cells = new Float64Array(KEPT * EACH);
let of: World | null = null;
let ofSpin = 0;
let ofLocked: boolean | undefined;

/** (Sines without `Math.sin`: the same on every machine.) `a` in -PI to PI. */
const sine = (a: number): number => {
  const b = a > Math.PI / 2 ? Math.PI - a : a < -Math.PI / 2 ? -Math.PI - a : a;
  const q = b * b;
  return b * (1 - (q / 6) * (1 - (q / 20) * (1 - (q / 42) * (1 - (q / 72) * (1 - (q / 110) * (1 - q / 156))))));
};
const turn = (a: number): number => a - TAU * Math.floor((a + Math.PI) / TAU);

const KEEP = new Float64Array(OUT.length + 6);
/** `sandOf` a place that is not the one being baked (what that one's reading left behind is put back). */
function sandThere(w: World, x: number, y: number, z: number): number {
  const n = OUT.length;
  KEEP.set(OUT);
  KEEP.set(RAW, n);
  KEEP[n + 3] = BRUSH_ROCK[0];
  KEEP[n + 4] = CLIMATE[0];
  KEEP[n + 5] = CLIMATE[1];
  const h = sample(w, x, y, z, BIOME_FOOTPRINT, true);
  const slope = slopeOfOut() * (w.eight ? 3 : 1);
  climateAt(w, x, y, z, h);
  const sand = sandOf(w, h, slope);
  for (let k = 0; k < n; k += 1) OUT[k] = KEEP[k];
  for (let k = 0; k < 3; k += 1) RAW[k] = KEEP[n + k];
  BRUSH_ROCK[0] = KEEP[n + 3];
  CLIMATE[0] = KEEP[n + 4];
  CLIMATE[1] = KEEP[n + 5];
  return sand;
}

/** How likely a cell with this much sand has a dune, and how large that is (of a cell), before chance has added its own. */
const likely = (s: number): number => 1.1 * smooth(0.04, 0.4, s) * (1 - smooth(HORNS_END, HORNS_GONE, s));
const sizeBy = (s: number): number => LEAST + BY_SAND * smooth(0.05, 0.6, s);

/** The dune of a cell by itself: `along` counted on past a whole turn, `row` as it is. Where in `cells` it is. */
function cellAt(w: World, along: number, row: number, eyed: boolean): number {
  const i = ((along % CELLS) + CELLS) % CELLS;
  const j = eyed ? ((row % EYE_ROWS) + EYE_ROWS) % EYE_ROWS : row + 800;
  const slot = ((j & 31) << 6) | (i & 63);
  const at = slot * EACH;
  const key = j * CELLS + i + 1;
  if (keys[slot] === key) return at;
  keys[slot] = key;
  const seed = (w.seed ^ 0x5a17) | 0;
  const roll = (n: number): number => hash32(seed, j * CELLS + i, n) / 4294967296;
  const wide = eyed ? TAU / EYE_ROWS : CELL;
  const u = (i - 0.5 * (j & 1) + 0.12 + 0.76 * roll(1)) * CELL;
  const v = ((eyed ? j : row) + 0.12 + 0.76 * roll(2)) * wide;
  let x: number;
  let y: number;
  let z: number;
  const cu = sine(turn(u + Math.PI / 2));
  const su = sine(turn(u));
  const cv = sine(turn(v + Math.PI / 2));
  const sv = sine(turn(v));
  if (eyed) {
    x = -cu;
    y = su * cv;
    z = su * sv;
  } else {
    x = cv * cu;
    y = sv;
    z = cv * su;
  }
  cells[at] = u;
  cells[at + 1] = v;
  cells[at + 3] = 0;
  cells[at + 9] = -1;
  const far = Math.abs(eyed ? u - Math.PI / 2 : v);
  if (far > 1.3) return at;
  const s0 = heaped(w, x, y, z, 0, false);
  if (likely(s0) <= 0 && s0 < 0.1) return at;
  const s = s0 * polar(x, y, z, eyed) * sandThere(w, x, y, z);
  windAt(w, x, y, z);
  const one = Math.abs(WIND[2]);
  const there = Math.min(1, Math.max(0, (likely(s) - roll(3)) / 0.12)) * smooth(0.6, 0.85, one);
  cells[at + 2] = Math.min(CELL * WIND[4], wide * WIND[5]) * (sizeBy(s) + BY_CHANCE * roll(4)) * (0.8 + 0.2 * there);
  cells[at + 3] = there;
  cells[at + 4] = 0.25 * (roll(5) - 0.5);
  cells[at + 5] = WIND[2] > 0 ? 1 : -1;
  cells[at + 6] = WIND[4];
  cells[at + 7] = WIND[5];
  cells[at + 8] = roll(6);
  return at;
}
/** ...and how whole it is among its neighbours: where two would stand in each other, the one of lower rank sinks. */
function standing(w: World, along: number, row: number, eyed: boolean): number {
  const at = cellAt(w, along, row, eyed);
  if (cells[at + 9] >= 0) return at;
  let whole = cells[at + 3];
  const shift = row & 1;
  for (let b = -1; b <= 1 && whole > 0; b += 1) {
    const move = b === 0 ? 0 : shift === 1 ? -1 : 0;
    for (let a = -1; a <= (b === 0 ? 1 : 2) && whole > 0; a += 1) {
      if (a === 0 && b === 0) continue;
      const o = cellAt(w, along + a + move, row + b, eyed);
      if (cells[o + 3] <= 0 || cells[o + 8] < cells[at + 8]) continue;
      const du = turn(cells[o] - cells[at]) * cells[at + 6];
      const dv = turn(cells[o + 1] - cells[at + 1]) * cells[at + 7];
      const apart = Math.sqrt(du * du + dv * dv) / (cells[o + 2] + cells[at + 2]);
      whole *= 1 - cells[o + 3] * (1 - smooth(0.8, 1.05, apart));
    }
  }
  cells[at + 9] = whole;
  return at;
}

/* ------------------------------------------------------------------ the law */

/** How much of the ground is under sand at the place `combedAt` was last asked about: 1 or 0 on a dune or beside it seen from near, the share of it all from afar. */
export const COVER = new Float64Array(1);
/** The ridges' share: at a sea's ragged edge the sand draws back out of the troughs first. `p`: how high up the great ridge the place is, 0 to 1. */
const seaCover = (much: number, p: number): number => smooth(0.14, 0.32, much - 0.45 * (1 - much) * (1 - p));
/** ...and the horned dunes' mean share where there is this much sand (measured: `Temp/dunes/try.cjs`). */
const hornCover = (s: number): number => {
  const size = sizeBy(s) + BY_CHANCE / 2;
  return Math.max(0, Math.min(1, likely(s)) - 0.06) * size * size * HORN_AREA;
};
const HORN_AREA = 1.5;
/** Evenly spread, what `heaped` is over a world: the mean of a sea too small to be seen is taken over these. */
const HEAPS = [0.02, 0.12, 0.27, 0.43, 0.58, 0.74, 0.89, 0.985] as const;

/** The dunes at a place seen `fp` fine, `sand` its share (`sandOf`): their height and slope into DUNE, as `dunesAt` leaves them, and COVER. */
export function combedAt(w: World, x: number, y: number, z: number, fp: number, sand: number): void {
  DUNE[0] = 0;
  DUNE[1] = 0;
  DUNE[2] = 0;
  DUNE[3] = 0;
  COVER[0] = 0;
  if (sand <= 0) return;
  if (of !== w || ofSpin !== w.spin || ofLocked !== w.locked) {
    of = w;
    ofSpin = w.spin;
    ofLocked = w.locked;
    keys.fill(0);
  }
  const eyed = isEyed(w);
  // From so high that the seas themselves are too small: the mean of them all.
  const seen = fade(SEAS * fp * SEA_SAMPLES);
  const ends = polar(x, y, z, eyed);
  let mean = 0;
  if (seen < 1) {
    for (const heap of HEAPS) {
      const s = sand * ends * heap;
      mean += Math.max(seaCover(smooth(RIDGES_FROM, RIDGES_FULL, s), 0.5), hornCover(s)) / HEAPS.length;
    }
    if (seen <= 0) {
      COVER[0] = mean;
      return;
    }
  }
  const s = sand * ends * heaped(w, x, y, z, fp, true);
  const sx = sand * ends * HEAP[0];
  const sy = sand * ends * HEAP[1];
  const sz = sand * ends * HEAP[2];
  windAt(w, x, y, z);
  const u = WIND[0];
  const v = WIND[1];
  const along = WIND[4];
  const across = WIND[5];
  const much = smooth(RIDGES_FROM, RIDGES_FULL, s);
  let cover = 0;
  if (much > 0) {
    const great = fade(((DRAA_F * 3) / (TAU * along)) * DUNE_CLEAR * fp);
    const small = fade(((DUNE_F * 3) / (TAU * along)) * SMALL_CLEAR * fp);
    let p = 0.5;
    if (great > 0) {
      const a = 0.5 + 0.25 * WIND[2];
      const aAcross = 0.25 * WIND[3];
      const fb = DRAA_F / DUNE_BEND;
      const bend = BEND * snoise(w.warpNoise, x * fb + 317.3, y * fb - 317.3, z * fb + 222.1, true);
      const gx = BEND * fb * GRAD[0];
      const gy = BEND * fb * GRAD[1];
      const gz = BEND * fb * GRAD[2];
      const f = DRAA_F / TAU;
      const at = f * u + bend;
      side(at - Math.floor(at), a);
      p = SIDE[0];
      let h = DRAA_TALL * great * SIDE[0];
      let k = DRAA_TALL * great * SIDE[1];
      let ka = DRAA_TALL * great * SIDE[2];
      let hx = k * (f * WIND[6] + gx);
      let hy = k * (f * WIND[7] + gy);
      let hz = k * (f * WIND[8] + gz);
      if (small > 0) {
        const fo = DUNE_F / DUNE_BEND;
        const f5 = DUNE_F / DRAA_F;
        const own = OWN_BEND * snoise(w.warpNoise, x * fo - 911.7, y * fo + 911.7, z * fo - 638.2, true);
        const at5 = f5 * at + own;
        side(at5 - Math.floor(at5), a);
        h += DUNE_TALL * small * SIDE[0];
        k = DUNE_TALL * small * SIDE[1];
        ka += DUNE_TALL * small * SIDE[2];
        hx += k * (f5 * (f * WIND[6] + gx) + OWN_BEND * fo * GRAD[0]);
        hy += k * (f5 * (f * WIND[7] + gy) + OWN_BEND * fo * GRAD[1]);
        hz += k * (f5 * (f * WIND[8] + gz) + OWN_BEND * fo * GRAD[2]);
      }
      const dm = smoothSlope(RIDGES_FROM, RIDGES_FULL, s);
      DUNE[0] = much * h;
      DUNE[1] = much * (hx + ka * aAcross * WIND[9]) + dm * h * sx;
      DUNE[2] = much * (hy + ka * aAcross * WIND[10]) + dm * h * sy;
      DUNE[3] = much * (hz + ka * aAcross * WIND[11]) + dm * h * sz;
      p = 0.5 + great * (p - 0.5);
    }
    cover = seaCover(much, p);
  }
  // The horned dunes: each from its own cell's middle, the same from every tile and every fineness.
  if (s < 0.95 && Math.abs(WIND[2]) > 0.5) {
    const unit = Math.min(CELL * along, (eyed ? TAU / EYE_ROWS : CELL) * across);
    const typical = (sizeBy(s) + BY_CHANCE / 2) * unit;
    const tint = 1 - Math.min(1, Math.max(0, (TINT_AT - fp / typical) / (TINT_AT - WHOLE_AT)));
    if (tint > 0) cover = Math.max(cover, hornCover(s) * tint);
    const most = (LEAST + BY_SAND + BY_CHANCE) * unit;
    if (fp < TINT_AT * most) {
      const wide = eyed ? TAU / EYE_ROWS : CELL;
      const row = Math.floor(v / wide);
      // (No dune reaches farther than this from its middle, and none stands in the outer eighth of its cell: of the nine cells round a place five can matter.)
      const high = v / wide - row;
      const far = (most / (wide * across)) * 1.02;
      const long = ((GENTLE > STEEP + HORNS + 0.125 ? GENTLE : STEEP + HORNS + 0.125) * most * 1.02) / (CELL * along);
      for (let b = high < far - 0.12 ? -1 : 0; b <= (high > 1.12 - far ? 1 : 0); b += 1) {
        const run = u / CELL + 0.5 * ((row + b) & 1);
        const first = Math.floor(run);
        const in1 = run - first;
        for (let c = in1 < long - 0.12 ? -1 : 0; c <= (in1 > 1.12 - long ? 1 : 0); c += 1) {
          const at = standing(w, first + c, row + b, eyed);
          const whole = cells[at + 9];
          if (whole <= 0) continue;
          const size = cells[at + 2];
          const q = (turn(v - cells[at + 1]) * cells[at + 7]) / size;
          if (q <= -1 || q >= 1) continue;
          const look = cells[at + 5];
          const lean = cells[at + 4];
          const r = (turn(u - cells[at]) * cells[at + 6] * look) / size - HORNS * q * q - lean * q;
          if (r <= -GENTLE || r >= STEEP) continue;
          const up = r < 0 ? 1 - (r * r) / (GENTLE * GENTLE) : 1 - r / STEEP;
          const sides = 1 - q * q;
          const near = Math.min(1, Math.max(0, (TINT_AT - fp / size) / (TINT_AT - WHOLE_AT)));
          if (near <= 0) continue;
          cover = Math.max(cover, near * smooth(0, 0.5, whole) * smooth(0.04, 0.16, up * sides));
          const tall = (HORNED_TALL * whole * near * size) / unit;
          const h = tall * up * sides;
          if (h <= DUNE[0]) continue;
          DUNE[0] = h;
          const dr = tall * sides * (r < 0 ? (-2 * r) / (GENTLE * GENTLE) : -1 / STEEP);
          const du = (dr * cells[at + 6] * look) / size;
          const dv = ((tall * up * -2 * q - dr * (2 * HORNS * q + lean)) * cells[at + 7]) / size;
          DUNE[1] = du * WIND[6] + dv * WIND[9];
          DUNE[2] = du * WIND[7] + dv * WIND[10];
          DUNE[3] = du * WIND[8] + dv * WIND[11];
        }
      }
    }
  }
  COVER[0] = mean * (1 - seen) + cover * seen;
  // Along the ground only.
  const out = DUNE[1] * x + DUNE[2] * y + DUNE[3] * z;
  DUNE[1] -= out * x;
  DUNE[2] -= out * y;
  DUNE[3] -= out * z;
}

/** From how little sand (`sandOf`) the ground is the desert's own again, as it is where no sand can lie: no edge is drawn along the end of the sand's country. */
const COUNTRY = 0.3;
/** What lies at the place last asked, `given` the ground `biome.ts` has for it (its climate still in CLIMATE): sand, bare ground, or from afar the two tints between them. */
export function groundUnder(w: World, given: Biome, h: number, sand: number): Biome {
  // (A desert's pans end where they end: `biome.ts` strews that edge with dots, which beside brown ground are loud.)
  const was = w.kind === 'desert' && (given === BIOME.SALT || given === BIOME.DUNES) ? (h < 0.06 && CLIMATE[1] < 0.25 ? BIOME.SALT : BIOME.DUNES) : given;
  if (was !== BIOME.DUNES && was !== BIOME.HOT_DESERT && was !== BIOME.COLD_DESERT && was !== BIOME.SALT) return was;
  const inside = smooth(0, COUNTRY, sand);
  if (was === BIOME.SALT) {
    const lies = COVER[0] * inside;
    return lies < 1 / 3 ? was : lies < 2 / 3 ? BIOME.SALT_SAND : BIOME.DUNES;
  }
  if (inside <= 0) return was;
  // (Cold desert is as brown as bare ground: there the sand thins out into it, elsewhere the bare ground does.)
  const cold = was === BIOME.COLD_DESERT;
  const lies = cold ? COVER[0] * inside : 1 - (1 - COVER[0]) * inside;
  return lies < 1 / 6 ? (cold ? was : BIOME.BARE) : lies < 1 / 2 ? BIOME.THIN_SAND : lies < 5 / 6 ? BIOME.HALF_SAND : cold ? BIOME.DUNES : was === BIOME.HOT_DESERT && COVER[0] < 0.5 ? was : BIOME.DUNES;
}
