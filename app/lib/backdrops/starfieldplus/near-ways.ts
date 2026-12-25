/**
 * THE NEAR WAYS (a bench, off): what lies between a galaxy's suns and a world's air, each stretch with a look of its own and a cause for each light.
 *
 * 1. ONE LIGHT AHEAD (`glareAt`): a sun far off is a point. The light it throws into an eye falls as the square of how far it is, and an eye closes as it is dazzled, so the veil round the
 *    point grows as the fourth root of the light that comes: a little with every roll, all the way in, and more round a great sun than round a small red one. Never one size for twenty rolls.
 * 2. THE BAND ALL ROUND (`bandStep`, `bandInto`): the galaxy one is in, seen from the inside: every line of sight's own suns added up, dimmed by the dust before them. What one leaves stays as a sky.
 * 3. THE DUST OF THE WORLDS' PLANE (`dustInto`): the grains comets and belts leave, thickest toward the sun, swept thin along each world's path, heaped where a belt grinds. Lit by the sun alone;
 *    fine grains throw it on forward, so it glows most round the sun when one is out past it. From outside a tilted disc with the worlds' paths in it; in its plane a band round the whole sky.
 *
 * Pure but for the tables it keeps: no clock, no chance. Everything is summed on the corners of 4 x 4 tiles and laid in dots on empty sky alone (`layFaint`).
 */
import { foldsAt, foldsBySlices } from './nebula/folds';
import { BYTE, HEARTS, type Heart } from './hearth';
import type { SkyField } from './starsky';
import type { Camera, StarSystem } from './universe';

/** One switch; and each part's own, for looking at it alone. */
export const NEAR_WAYS = { on: false as boolean, light: true, band: true, dust: true, way: true, /** Laid together with the way down through a galaxy (another bench's): the band comes in by just so much as that galaxy, drawn as one, goes. */ seam: false };
/** How much of the band is there in the picture drawn last: so much less of the galaxy's old body is drawn (the same suns, twice). */
export const bandNow = { share: 0 };

/* ------------------------------------------------------------------ 1. one light ahead */

/** The veil's radius on a picture `WIDE` cells wide, for our sun at the earth's distance. */
const VEIL = 80;
const WIDE = 600;
/** How many cells of veil a sun of `light` Suns has at `au` earth-distances, on a picture `w` wide. */
export const glareAt = (light: number, au: number, w: number): number => VEIL * (w / WIDE) * Math.min(3, (light / Math.max(1e-6, au * au)) ** 0.25);

/**
 * How far its rays go (cells). A bright point on a plate grows with the LOGARITHM of its light (that is how suns' brightness was first measured from photographs): so much for every ten times as much.
 * So it grows by the same with every roll, from the first one a thousand light-years off to the last; close by, the eye's own veil comes on top. The first is past the brightest far star's, for the picture is
 * exposed for the one one goes to.
 */
export const raysAt = (light: number, au: number, w: number): number => (w / WIDE) * Math.max(7, RAYS.first + RAYS.ten * (Math.log10(light / Math.max(1e-6, au * au)) + RAYS.from)) + 0.5 * glareAt(light, au, w);
const RAYS = { first: 10, ten: 4.4, from: 10.2 };
/** A sun is a hard point, never a ball of mist: its light in its own colour reaches so far round it, as a share of its rays. */
export const HAZE = 0.22;
/** For a check: the light that came from it in the last picture (Suns, the earth's distance), and how far its rays went. */
export const SUN_TOLD = { light: 0, au: 0, rays: 0 };
/** The rays of a sun at a cell: four long, four short between them, each fading outward. `put`: a cell from the sun's own, and how much of its light. */
export function raysOf(long: number, put: (dx: number, dy: number, share: number) => void): void {
  for (let s = 1; s <= long; s += 1) {
    const share = Math.min(1, long - s + 0.2) * (1 - s / (long + 1)) ** 1.7;
    put(s, 0, share); put(-s, 0, share); put(0, s, share); put(0, -s, share);
  }
  const between = long * 0.3;
  for (let s = 1; s <= between; s += 1) {
    const share = 0.55 * Math.min(1, between - s + 0.2) * (1 - s / (between + 1)) ** 1.7;
    put(s, s, share); put(-s, s, share); put(s, -s, share); put(-s, -s, share);
  }
}

/* ------------------------------------------------------------------ the sheet the faint lights are summed on */

/** Light summed on the corners of tiles: every fourth cell, or (`tile` 8) every eighth, for what is smooth. */
export type Faint = { tile: number; across: number; down: number; r: Float32Array; g: Float32Array; b: Float32Array; any: boolean };
export function faintSheet(kept: Faint | null, w: number, h: number, tile = 4): Faint {
  // (The coarse one has a corner for every second of the fine one's, and one over.)
  const across = tile === 4 ? Math.ceil(w / 4) + 1 : (Math.ceil(w / 4) >> 1) + 2;
  const down = tile === 4 ? Math.ceil(h / 4) + 1 : (Math.ceil(h / 4) >> 1) + 2;
  const size = across * down;
  const sheet = kept !== null && kept.across === across && kept.down === down ? kept : { tile, across, down, r: new Float32Array(size), g: new Float32Array(size), b: new Float32Array(size), any: false };
  if (sheet.any) { sheet.r.fill(0); sheet.g.fill(0); sheet.b.fill(0); }
  sheet.any = false;
  return sheet;
}
/** The coarse sheet added to the fine one, evenly between its corners. */
export function spreadFaint(from: Faint, into: Faint): void {
  if (!from.any) return;
  into.any = true;
  for (let c = 0; c < 3; c += 1) {
    const a = c === 0 ? from.r : c === 1 ? from.g : from.b;
    const o = c === 0 ? into.r : c === 1 ? into.g : into.b;
    for (let y = 0, n = 0; y < into.down; y += 1) {
      const top = (y >> 1) * from.across, low = top + (y & 1) * from.across;
      for (let x = 0; x < into.across; x += 1, n += 1) {
        const l = x >> 1, r = l + (x & 1);
        o[n] += (a[top + l] + a[top + r] + a[low + l] + a[low + r]) * 0.25;
      }
    }
  }
}
const BAYER = Float32Array.from([0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], (n) => (n + 0.5) / 16);
/** The steps of light it is drawn in (of 255): few, so it is dots between two inks, as every glow here is. */
const STEP = 11;
/** The sheet laid on every cell that is still empty, and through what is thin and dark (never on a world: `kept`). */
export function layFaint(pixels: Uint32Array, w: number, h: number, sheet: Faint, share: number, kept: (x: number, y: number) => boolean): void {
  if (!sheet.any || share <= 0) return;
  const across = sheet.across, r = sheet.r, g = sheet.g, b = sheet.b;
  const wide = Math.ceil(w / 4);
  for (let ty = 0; ty * 4 < h; ty += 1) {
    const yEnd = Math.min(h, ty * 4 + 4);
    for (let tx = 0; tx < wide; tx += 1) {
      const p = ty * across + tx, q = p + across;
      const lp = Math.max(r[p], g[p], b[p]), lp1 = Math.max(r[p + 1], g[p + 1], b[p + 1]), lq = Math.max(r[q], g[q], b[q]), lq1 = Math.max(r[q + 1], g[q + 1], b[q + 1]);
      const all = lp + lp1 + lq + lq1;
      if (all * share < STEP / 8) continue;
      const by = share / all;
      const hr = ((r[p] + r[p + 1] + r[q] + r[q + 1]) * by) / share, hg = ((g[p] + g[p + 1] + g[q] + g[q + 1]) * by) / share, hb = ((b[p] + b[p + 1] + b[q] + b[q + 1]) * by) / share;
      const xEnd = Math.min(w, tx * 4 + 4);
      // (Six steps at the most are asked for in a tile: each made once.)
      let last = -1, ink = 0;
      for (let y = ty * 4; y < yEnd; y += 1) {
        const v = ((y & 3) + 0.5) / 4;
        const left = ((lp + (lq - lp) * v) * share) / STEP;
        const slope = (((lp1 + (lq1 - lp1) * v) * share) / STEP - left) / 4;
        const line4 = (y & 3) << 2, row = y * w;
        for (let x = tx * 4; x < xEnd; x += 1) {
          const was = pixels[row + x];
          const level = left + slope * ((x & 3) + 0.5);
          const whole = level | 0;
          const on = level - whole > BAYER[line4 + (x & 3)] ? whole + 1 : whole;
          if (on === 0) continue;
          if (was === 0) {
            if (on !== last) {
              last = on;
              ink = (0xff000000 | (Math.min(255, hb * on * STEP) << 16) | (Math.min(255, hg * on * STEP) << 8) | Math.min(255, hr * on * STEP)) >>> 0;
            }
            pixels[row + x] = ink;
            continue;
          }
          if (kept(x, y)) continue;
          // (Light adds to light: the less, the brighter what stands there already is.)
          const rest = 1 - Math.max(was & 255, (was >>> 8) & 255, (was >>> 16) & 255) / 255;
          const through = on * STEP * rest * rest;
          pixels[row + x] = (0xff000000 | (Math.min(255, ((was >>> 16) & 255) + hb * through) << 16) | (Math.min(255, ((was >>> 8) & 255) + hg * through) << 8) | Math.min(255, (was & 255) + hr * through)) >>> 0;
        }
      }
    }
  }
}

/* ------------------------------------------------------------------ 2. the band all round */

const SIDE = 96;
const WAYS = 6 * SIDE * SIDE;
/**
 * The line of sight: so many steps, each so much longer than the last, out to 2.4 radii; how much the dust on it hides; how large a block of its folds is, as a share of how far off it lies (stirred gas has folds
 * of every size, and an eye makes out those that are as wide as this from where it is), and how much flatter than wide they lie, as all the disc's gas does; how the sum becomes light. `most`: of the light of its
 * suns too close together to tell apart, so little, and only where they are thickest: the band is points. (Smooth light was a brown smoke before one.)
 */
const LINE = { steps: 20, first: 0.012, growth: 1.245, hides: 48, fold: 0.9, flat: 2.2, gain: 2, bend: 3.4, most: 38 };
/** How high the suns and the dust stand over a spiral's plane, in its radii: as the galaxy is drawn from outside and on the way in (its field has the suns 0.118 high: a wall, not a band); the dust half as high. */
const THIN = { stars: 1 / 0.045 - 1 / 0.118, dust: 1 / 0.024 - 1 / 0.041 };
/** So many lines of sight a picture while it is being made. */
const A_PICTURE = 700;
/** ...and so many rows of the stirred block. */
const ROWS = 40;
/** It comes in, and goes for the next sun's, in so many pictures. */
const COMES = 50;
/** The band is suns: so many ways round, each with its own turn at being lit and its own light; the dust before them puts them out. */
const GRAINS = 640_000;
/** So many of them are dealt a picture, and they are kept by the way they lie (so those behind one cost nothing). */
const DEALT = 11_000;
const BINS = 8;
/** Looking away from the heart the sky is darker, and the eye opens: so many times at the most, and so quickly (of the way, a picture). */
const OPENS = 2.2;
const OPENING = 0.025;
type Sky = { /** How much of the light of the galaxy's heart comes through, each way. */ veil: Float32Array; old: Float32Array; young: Float32Array; eye: number; grains: Float32Array[] };
export type Band = {
  old: Float32Array; young: Float32Array; veil: Float32Array; /** How much dust lies on each way, its folds left out. */ dim: Float32Array; field: SkyField | null; x: number; y: number; z: number; at: number;
  /** The light of its brightest seventieth: what an eye that has grown used to this sky calls bright (0: not made yet). */
  eye: number;
  /** The grains lit from here: a way (three numbers), how bright, how hot. */
  /** Dealt so far of this sky's, into which list, by the part of the sky each lies in. */
  next: number; bins: number[][];
  /** The sky that is seen: its table and its grains, and how far it has come in; and the next one, made and waiting for that to go. */
  now: Sky | null; wait: Sky | null; shown: number;
  /** How far the next one has come over it. */
  over: number;
  /** How far the eye has opened to the part of the sky it looks at (1: to the brightest there is; `OPENS` at the most). */
  open: number;
  folds: Uint8Array | null; making: Generator<void, Uint8Array, void> | null;
};
export const newBand = (): Band => ({ old: new Float32Array(WAYS), young: new Float32Array(WAYS), veil: new Float32Array(WAYS), dim: new Float32Array(WAYS), field: null, x: Infinity, y: 0, z: 0, at: WAYS, eye: 0, next: GRAINS, bins: [], now: null, wait: null, shown: 0, over: 0, open: 1, folds: null, making: null });
function wayOf(n: number, out: Float64Array): void {
  const face = Math.floor(n / (SIDE * SIDE));
  const u = (((n % SIDE) + 0.5) / SIDE) * 2 - 1;
  const v = (((Math.floor(n / SIDE) % SIDE) + 0.5) / SIDE) * 2 - 1;
  const [x, y, z] = face === 0 ? [1, v, u] : face === 1 ? [-1, v, u] : face === 2 ? [u, 1, v] : face === 3 ? [u, -1, v] : face === 4 ? [u, v, 1] : [u, v, -1];
  const l = Math.hypot(x, y, z);
  [out[0], out[1], out[2]] = [x / l, y / l, z / l];
}
const read = { stars: 0, young: 0, gas: 0, dust: 0 };
/** How thick the threads are at a place so far off (all in blocks a radius wide): of the size an eye makes out from here, going over from one size to the next. 1 on the whole. */
function threadsAt(folds: Uint8Array, x: number, y: number, z: number, t: number): number {
  const size = Math.log2(t * LINE.fold), k = Math.floor(size), over = size - k;
  const one = 2 ** -k, two = one / 2, fine = one * 3.3, up = y * LINE.flat;
  const f = 0.6 * (foldsAt(folds, x * one, up * one, z * one) * (1 - over) + foldsAt(folds, x * two, up * two, z * two) * over) + 0.4 * foldsAt(folds, x * fine, up * fine, z * fine);
  return 9 * (f * f * f) ** 2;
}
const line = new Float64Array(3);
/** Some more of the table, for a camera at (x, y, z) of the galaxy; begun again when it has gone a fiftieth of the radius. `all`: the whole of it now. */
export function bandStep(band: Band, field: SkyField, radius: number, x: number, y: number, z: number, all: boolean, age = 0, spiral = false): void {
  // (An old galaxy's dust is mostly gone into its suns: a third of it stands before its heart still, as it does in the way down to here.)
  const hides = LINE.hides * (1 - 0.72 * smooth(0.45, 0.95, age));
  // (Its dust lies as stirred gas does: the block is made first, a slice a picture.)
  if (band.folds === null) {
    const making = (band.making ??= foldsBySlices());
    for (let n = 0; (all || n < ROWS) && band.folds === null; n += 1) {
      const step = making.next();
      if (step.done === true) { band.folds = step.value; band.making = null; }
    }
    if (band.folds === null) return;
  }
  if (band.field !== field || Math.hypot(x - band.x, y - band.y, z - band.z) > radius * 0.02) Object.assign(band, { field, x, y, z, at: 0 });
  const wide = 1 / radius, heartOff = Math.hypot(band.x, band.y, band.z) * wide;
  for (let end = all ? WAYS : Math.min(WAYS, band.at + A_PICTURE); band.at < end; band.at += 1) {
    wayOf(band.at, line);
    let t = 0, step = LINE.first, clear = 1, old = 0, young = 0, dim = 0, veil = 1;
    for (let k = 0; k < LINE.steps && clear > 0.02; k += 1) {
      const d = (t + step / 2) * radius;
      const px = band.x + line[0] * d, py = band.y + line[1] * d, pz = band.z + line[2] * d;
      // (Dust outlasts the gas it came with: an old galaxy has its black lanes still.)
      read.dust = 0;
      const at = field.at(px, py, pz, read);
      const over = Math.abs(py) * wide;
      const gas = at.gas ?? 0, dust = spiral ? read.dust * Math.exp(-over * THIN.dust) : read.dust;
      const light = (spiral ? at.stars * Math.exp(-over * THIN.stars) : at.stars) * step * clear;
      old += light;
      young += light * at.young + gas * at.young * step * clear * 0.5;
      if (dust > 0.004) {
        // (Threads with thin gas between: as much on the whole as if it lay evenly.)
        clear *= Math.exp(-hides * dust * step * threadsAt(band.folds, px * wide, py * wide, pz * wide, t + step / 2));
        dim += dust * step;
      }
      t += step;
      if (t < heartOff) veil = clear;
      step *= LINE.growth;
    }
    band.old[band.at] = old;
    band.veil[band.at] = veil;
    band.dim[band.at] = dim * hides;
    band.young[band.at] = Math.min(1, young / Math.max(1e-9, old) / 0.16);
    if (band.at === WAYS - 1) {
      band.eye = Float32Array.from(band.old).sort()[Math.floor(WAYS * 0.985)];
      band.next = 0;
      band.bins = Array.from({ length: 6 * BINS * BINS }, () => []);
    }
  }
  if (band.next < GRAINS && band.bins.length > 0) grainsOf(band, band.folds, 1 / radius, all ? GRAINS : DEALT);
}
/** A grain's own numbers, the same everywhere: 0 to 1. */
const dealt = (n: number, salt: number): number => {
  let h = Math.imul(n + 1, 0x9e3779b1) ^ Math.imul(salt, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
};
/** Which grains are lit in this sky: those whose turn comes before the light there. */
function grainsOf(band: Band, folds: Uint8Array, wide: number, many: number): void {
  const end = Math.min(GRAINS, band.next + many);
  for (let k = band.next; k < end; k += 1) {
    // (More of them near the plane, where there is anything for them to be: three times as many as over one's head, and evenly fewer between.)
    const up = 2 * dealt(k, 1) - 1, turn = dealt(k, 2) * Math.PI * 2, y = up * (0.35 + 0.65 * Math.abs(up)), across = Math.sqrt(1 - y * y);
    const x = across * Math.cos(turn), z = across * Math.sin(turn);
    const ax = Math.abs(x), ay = Math.abs(y), az = Math.abs(z);
    const face = ax >= ay && ax >= az ? (x > 0 ? 0 : 1) : ay >= az ? (y > 0 ? 2 : 3) : z > 0 ? 4 : 5;
    const [u, v] = face < 2 ? [z / ax, y / ax] : face < 4 ? [x / ay, z / ay] : [x / az, y / az];
    const at = (face * SIDE + Math.min(SIDE - 1, ((v + 1) / 2) * SIDE | 0)) * SIDE + Math.min(SIDE - 1, ((u + 1) / 2) * SIDE | 0);
    const turn3 = dealt(k, 3);
    let seen = band.old[at] / band.eye;
    if (turn3 > lightOfBand(seen * OPENS)) continue;
    // (The table's ways lie a degree apart; the finest threads are finer: read for each sun by itself, on two shells about one, as dark as there is dust that way.)
    if (band.dim[at] > 0.02) {
      const [ox, oy, oz] = [band.x * wide, band.y * wide * LINE.flat, band.z * wide];
      const near = 9 / LINE.fold / 0.12, far = 9 / LINE.fold / 0.4;
      const f = 0.5 * foldsAt(folds, (ox + x * 0.12) * near, (oy + y * 0.12 * LINE.flat) * near, (oz + z * 0.12) * near) + 0.5 * foldsAt(folds, (ox + x * 0.4) * far, (oy + y * 0.4 * LINE.flat) * far, (oz + z * 0.4) * far);
      seen *= Math.exp(-Math.min(2.5, band.dim[at]) * 6 * (f * f * f) ** 2);
      if (turn3 > lightOfBand(seen * OPENS)) continue;
    }
    // (Few bright and many faint, as suns are.)
    const bin = (face * BINS + Math.min(BINS - 1, ((v + 1) / 2) * BINS | 0)) * BINS + Math.min(BINS - 1, ((u + 1) / 2) * BINS | 0);
    // (Each the brighter the more suns stand behind it: where they are few, faint points on black, not snow.)
    band.bins[bin].push(x, y, z, (0.3 + 0.7 * dealt(k, 4) ** 3) * (0.45 + 0.55 * lightOfBand(seen * 1.6)), band.young[at] * 0.7 + 0.3 * dealt(k, 5) ** 3, neededFor(turn3) / Math.max(1e-6, seen));
  }
  band.next = end;
  // (The last sky's grains stand till all of this one's are dealt.)
  if (end === GRAINS) {
    band.wait = { veil: band.veil.slice(), old: band.old.slice(), young: band.young.slice(), eye: band.eye, grains: band.bins.map((one) => Float32Array.from(one)) };
    band.bins = [];
  }
}
const corner = new Float64Array(3);
/** How much light a grain whose turn that is needs to be lit (`lightOfBand` turned round). */
const neededFor = (turn: number): number => (-Math.log(Math.max(1e-9, 1 - turn)) / 0.45) ** (1 / LINE.bend) / LINE.gain;
/** How much of all there could be a way of so much light has (1: as bright as the eye calls bright). */
const lightOfBand = (seen: number): number => 1 - Math.exp(-((seen * LINE.gain) ** LINE.bend) * 0.45);
/** The band's grains, each its own cell, on empty sky and through thin gas (never on a world: `kept`). */
export function bandGrains(pixels: Uint32Array, w: number, h: number, band: Band, sky: Sky, camera: Camera, share: number, old: number, young: number, kept: (x: number, y: number) => boolean, hidden: ((at: number) => boolean) | null): void {
  if (share <= 0) return;
  const open = band.open;
  const wideEnough = Math.cos(Math.atan(Math.hypot(w, h) / 2 / camera.focal) + 0.16);
  const { fx, fy, fz, rx, ry, rz, ux, uy, uz, focal } = camera;
  const or = old & 255, og = (old >>> 8) & 255, ob = (old >>> 16) & 255, yr = young & 255, yg = (young >>> 8) & 255, yb = (young >>> 16) & 255;
  for (let bin = 0; bin < sky.grains.length; bin += 1) {
   const lit = sky.grains[bin];
   if (lit.length === 0) continue;
   binWay(bin, corner);
   if (corner[0] * fx + corner[1] * fy + corner[2] * fz < wideEnough) continue;
   for (let i = 0; i < lit.length; i += 6) {
    // (Not lit yet to an eye no wider open than this; and it comes up, not on, as the eye opens.)
    const up = (open - lit[i + 5]) * 6;
    if (up <= 0) continue;
    const x = lit[i], y = lit[i + 1], z = lit[i + 2];
    const depth = x * fx + y * fy + z * fz;
    if (depth < 0.2) continue;
    const by = focal / depth;
    const sx = (w / 2 + (x * rx + y * ry + z * rz) * by) | 0, sy = (h / 2 - (x * ux + y * uy + z * uz) * by) | 0;
    if (sx < 0 || sy < 0 || sx >= w || sy >= h) continue;
    const at = sy * w + sx, was = pixels[at];
    if ((was !== 0 && kept(sx, sy)) || (hidden !== null && hidden(at))) continue;
    const light = lit[i + 3] * share * (up < 1 ? up : 1), hot = lit[i + 4];
    const r = Math.max(was & 255, light * (or + (yr - or) * hot)), g = Math.max((was >>> 8) & 255, light * (og + (yg - og) * hot)), b = Math.max((was >>> 16) & 255, light * (ob + (yb - ob) * hot));
    pixels[at] = (0xff000000 | (b << 16) | (g << 8) | r) >>> 0;
   }
  }
}
/** The middle of a part of the sky (64 to a face). */
function binWay(bin: number, out: Float64Array): void {
  const face = Math.floor(bin / (BINS * BINS));
  const u = (((bin % BINS) + 0.5) / BINS) * 2 - 1, v = (((Math.floor(bin / BINS) % BINS) + 0.5) / BINS) * 2 - 1;
  const l = 1 / Math.sqrt(1 + u * u + v * v);
  out[0] = (face === 0 ? 1 : face === 1 ? -1 : u) * l;
  out[1] = (face === 2 ? 1 : face === 3 ? -1 : v) * l;
  out[2] = (face === 4 ? 1 : face === 5 ? -1 : face < 2 ? u : v) * l;
}
/** One picture on: the sky seen comes in; and the next one comes over it, evenly, so there is no moment without one. Nothing appears or goes at once. Gives how far it has come in. */
export function bandComes(band: Band, still: boolean): number {
  if (band.wait !== null) {
    band.over = still || band.now === null ? 1 : Math.min(1, band.over + 1 / COMES);
    if (band.over >= 1) Object.assign(band, { now: band.wait, wait: null, over: 0 });
  }
  if (band.now !== null) band.shown = still ? 1 : Math.min(1, band.shown + 1 / COMES);
  return smooth(0, 1, band.shown);
}
/** The skies to be drawn, and how much of each. */
export function skiesOf(band: Band): (readonly [Sky, number])[] {
  const over = band.wait === null ? 0 : smooth(0, 1, band.over);
  return [...(band.now === null ? [] : [[band.now, 1 - over] as const]), ...(over > 0 && band.wait !== null ? [[band.wait, over] as const] : [])];
}
/** The band added to the sheet; `old` and `young`: the inks of its cool suns and its hot ones. */
export function bandInto(sheet: Faint, band: Band, sky: Sky, camera: Camera, w: number, h: number, share: number, old: number, young: number, hidden: ((at: number) => boolean) | null): void {
  if (share <= 0 || sky.eye <= 0) return;
  sheet.any = true;
  let sum = 0, sum2 = 0;
  const { tile, across, down, r, g, b } = sheet;
  const tableOld = sky.old, tableYoung = sky.young, by = (LINE.gain * band.open) / sky.eye, most = (LINE.most * share) / 255;
  const or = old & 255, og = (old >>> 8) & 255, ob = (old >>> 16) & 255, yr = young & 255, yg = (young >>> 8) & 255, yb = (young >>> 16) & 255;
  for (let ty = 0, n = 0; ty < down; ty += 1) {
    const up = (h / 2 - ty * tile) / camera.focal;
    for (let tx = 0; tx < across; tx += 1, n += 1) {
      const right = (tx * tile - w / 2) / camera.focal;
      const x = camera.fx + camera.rx * right + camera.ux * up, y = camera.fy + camera.ry * right + camera.uy * up, z = camera.fz + camera.rz * right + camera.uz * up;
      const ax = Math.abs(x), ay = Math.abs(y), az = Math.abs(z);
      let face = 0, u = 0, v = 0;
      if (ax >= ay && ax >= az) { face = x > 0 ? 0 : 1; u = z / ax; v = y / ax; }
      else if (ay >= az) { face = y > 0 ? 2 : 3; u = x / ay; v = z / ay; }
      else { face = z > 0 ? 4 : 5; u = x / az; v = y / az; }
      const fu = Math.max(0, Math.min(SIDE - 1.001, ((u + 1) / 2) * SIDE - 0.5)), fv = Math.max(0, Math.min(SIDE - 1.001, ((v + 1) / 2) * SIDE - 0.5));
      const iu = fu | 0, iv = fv | 0, du = fu - iu, dv = fv - iv;
      const at = (face * SIDE + iv) * SIDE + iu;
      const light = (tableOld[at] * (1 - du) + tableOld[at + 1] * du) * (1 - dv) + (tableOld[at + SIDE] * (1 - du) + tableOld[at + SIDE + 1] * du) * dv;
      sum += light;
      sum2 += light * light;
      const seen = light * by;
      // (Behind a cloud's dust: asked at the corner of each tile, for what is under the band's points is soft.)
      if (seen < 0.12 || (hidden !== null && hidden(Math.min(h - 1, ty * tile) * w + Math.min(w - 1, tx * tile)))) continue;
      const hot = (tableYoung[at] * (1 - du) + tableYoung[at + 1] * du) * (1 - dv) + (tableYoung[at + SIDE] * (1 - du) + tableYoung[at + SIDE + 1] * du) * dv;
      const full = lightOfBand((light * band.open) / sky.eye), lit = most * full * full;
      r[n] += lit * (or + (yr - or) * hot);
      g[n] += lit * (og + (yg - og) * hot);
      b[n] += lit * (ob + (yb - ob) * hot);
    }
  }
  if (sky !== band.now) return;
  // (To what the light it sees comes from, on the whole; not to the one brightest corner.)
  const want = Math.max(1, Math.min(OPENS, (0.55 * sky.eye * sum) / Math.max(1e-9, sum2)));
  band.open += (want - band.open) * OPENING;
}

/** Which way of the table a direction is, between which four and how far. */
const ofTable = { at: 0, du: 0, dv: 0 };
function tableAt(x: number, y: number, z: number): void {
  const ax = Math.abs(x), ay = Math.abs(y), az = Math.abs(z);
  let face = 0, u = 0, v = 0;
  if (ax >= ay && ax >= az) { face = x > 0 ? 0 : 1; u = z / ax; v = y / ax; }
  else if (ay >= az) { face = y > 0 ? 2 : 3; u = x / ay; v = z / ay; }
  else { face = z > 0 ? 4 : 5; u = x / az; v = y / az; }
  const fu = Math.max(0, Math.min(SIDE - 1.001, ((u + 1) / 2) * SIDE - 0.5)), fv = Math.max(0, Math.min(SIDE - 1.001, ((v + 1) / 2) * SIDE - 0.5));
  ofTable.at = (face * SIDE + (fv | 0)) * SIDE + (fu | 0);
  ofTable.du = fu - (fu | 0);
  ofTable.dv = fv - (fv | 0);
}
/**
 * THE GALAXY'S HEART, the very one it has from outside and on the way in (`hearth.ts`, `heartTable`): how much light a line of sight has by how near it passes the middle. In the same place, for it is worked out from
 * where the camera is; behind the dust this sky has before it. `unit`: the galaxy's one, in the camera's units.
 */
export function heartInto(sheet: Faint, sky: Sky, heart: Heart, camera: Camera, unit: number, w: number, h: number, share: number, hidden: ((at: number) => boolean) | null): void {
  if (share <= 0) return;
  const { tile, across, down, r, g, b } = sheet, F = heart.flat, a = heart.a, by = (share * 255) / BYTE, steps = HEARTS / Math.sqrt(heart.reach), veil = sky.veil;
  const ox = camera.x / unit, oy = (camera.y / unit) * F, oz = camera.z / unit, far2 = ox * ox + oy * oy + oz * oz, reach2 = heart.reach * heart.reach;
  for (let ty = 0, n = 0; ty < down; ty += 1) {
    const up = (h / 2 - ty * tile) / camera.focal;
    for (let tx = 0; tx < across; tx += 1, n += 1) {
      const right = (tx * tile - w / 2) / camera.focal;
      const x = camera.fx + camera.rx * right + camera.ux * up, y = camera.fy + camera.ry * right + camera.uy * up, z = camera.fz + camera.rz * right + camera.uz * up;
      const yf = y * F, to = ox * x + oy * yf + oz * z;
      const near2 = to < 0 ? Math.max(0, far2 - (to * to) / (x * x + yf * yf + z * z)) : far2;
      if (near2 >= reach2) continue;
      if (hidden !== null && hidden(Math.min(h - 1, ty * tile) * w + Math.min(w - 1, tx * tile))) continue;
      const i = Math.min(HEARTS - 1, (Math.sqrt(Math.sqrt(near2)) * steps) | 0) * 3;
      tableAt(x, y, z);
      const { at, du, dv } = ofTable;
      const through = by * ((veil[at] * (1 - du) + veil[at + 1] * du) * (1 - dv) + (veil[at + SIDE] * (1 - du) + veil[at + SIDE + 1] * du) * dv);
      if (a[i] * through < 4) continue;
      r[n] += a[i] * through;
      g[n] += a[i + 1] * through;
      // (A little less blue: so dim, its white was teal beside its gold.)
      b[n] += a[i + 2] * through * 0.8;
      sheet.any = true;
    }
  }
}

/** ...and its crowd: so many suns for good, thickest at the middle (its own suns carry a heart's light; the glow between them is only what is too small to tell apart). In the galaxy's one, five numbers each. */
const CROWD = 7000;
let crowdKept: Float32Array | null = null;
function crowdOfHeart(): Float32Array {
  if (crowdKept !== null) return crowdKept;
  crowdKept = new Float32Array(CROWD * 5);
  for (let n = 0; n < CROWD; n += 1) {
    const r = -Math.log(1 - 0.985 * dealt(n, 21)) * 0.075, turn = dealt(n, 22) * Math.PI * 2, u = dealt(n, 23) * 2 - 1, q = Math.sqrt(1 - u * u);
    crowdKept.set([r * q * Math.cos(turn), r * u * 0.62, r * q * Math.sin(turn), dealt(n, 24), dealt(n, 25)], n * 5);
  }
  return crowdKept;
}
/** `inks`: from its most to its fewest. */
export function heartSuns(pixels: Uint32Array, w: number, h: number, sky: Sky, camera: Camera, unit: number, share: number, inks: readonly number[], kept: (x: number, y: number) => boolean, hidden: ((at: number) => boolean) | null): void {
  if (share <= 0) return;
  const { veil } = sky, { fx, fy, fz, rx, ry, rz, ux, uy, uz, focal } = camera, ox = camera.x / unit, oy = camera.y / unit, oz = camera.z / unit;
  // (None of it in the picture: the ball it lies in is wholly to one side.)
  const off = Math.hypot(ox, oy, oz), ahead = -(ox * fx + oy * fy + oz * fz);
  if (ahead < off * Math.cos(Math.min(3, Math.atan(Math.hypot(w, h) / 2 / focal) + Math.asin(Math.min(1, 0.32 / Math.max(1e-6, off)))))) return;
  const suns = crowdOfHeart();
  for (let i = 0; i < suns.length; i += 5) {
    const x = suns[i] - ox, y = suns[i + 1] - oy, z = suns[i + 2] - oz, depth = x * fx + y * fy + z * fz;
    if (depth < 0.01) continue;
    const sx = (w / 2 + ((x * rx + y * ry + z * rz) * focal) / depth) | 0, sy = (h / 2 - ((x * ux + y * uy + z * uz) * focal) / depth) | 0;
    if (sx < 0 || sy < 0 || sx >= w || sy >= h) continue;
    const at = sy * w + sx, was = pixels[at];
    if ((was !== 0 && kept(sx, sy)) || (hidden !== null && hidden(at))) continue;
    tableAt(x, y, z);
    const light = share * veil[ofTable.at] * (0.3 + 0.7 * suns[i + 3] ** 3) * 1.15;
    if (light < 0.05) continue;
    const ink = inks[Math.min(inks.length - 1, (suns[i + 4] ** 1.4 * inks.length) | 0)];
    pixels[at] = (0xff000000 | (Math.max((was >>> 16) & 255, Math.min(255, ((ink >>> 16) & 255) * light)) << 16) | (Math.max((was >>> 8) & 255, Math.min(255, ((ink >>> 8) & 255) * light)) << 8) | Math.max(was & 255, Math.min(255, (ink & 255) * light))) >>> 0;
  }
}
/**
 * BESIDE A SUN SEEN AS A DISC what is faint is drowned in its glare: the band, its heart and the dust, from its edge out to some radii (or they stood before its glow, with a ring of their own colour round it).
 */
export function drowned(sheet: Faint, sx: number, sy: number, rad: number): void {
  const reach = rad * 3.2 + 6, { tile, across, down, r, g, b } = sheet;
  if (!sheet.any || !(rad > 1.5)) return;
  for (let ty = Math.max(0, Math.floor((sy - reach) / tile)); ty <= Math.min(down - 1, Math.ceil((sy + reach) / tile)); ty += 1) for (let tx = Math.max(0, Math.floor((sx - reach) / tile)); tx <= Math.min(across - 1, Math.ceil((sx + reach) / tile)); tx += 1) {
    const left = 1 - (1 - smooth(rad * 1.2, reach, Math.hypot(tx * tile - sx, ty * tile - sy))) * smooth(1.5, 5, rad), n = ty * across + tx;
    r[n] *= left;
    g[n] *= left;
    b[n] *= left;
  }
}

/* ------------------------------------------------------------------ 3. the dust of the worlds' plane */

const smooth = (a: number, b: number, x: number): number => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

const RUNGS = 512;
const SOFTER = 5;
export type Dust = { system: StarSystem | null; gear: number; /** How much there is of it, as the table was made. */ much: number; /** How far the eye has opened to it (1: not at all). */ open: number; far: number; thin: Float32Array; /** The same, each softer than the last by twice as much: for a disc so far off that a tile of the sheet is wider than its lanes (or they broke into dashes). */ soft: Float32Array[]; /** The plane it lies in at each rung (its normal): that of the worlds nearest there. */ plane: Float32Array; /** How far those lean from the middle one, at the most. */ lean: number; nx: number; ny: number; nz: number };
/** How much dust a system of so many years (in the book's steps of 42 million) has left: most is ground up and gone in its first few hundred million; what its belts still grind stays, a few hundredths. */
export const dustLeft = (steps: number): number => 1 / (1 + Math.max(0, steps) / 3) + 0.012;
export const newDust = (): Dust => ({ system: null, gear: 0, much: 0, open: 1, far: 0, thin: new Float32Array(RUNGS + 2), soft: Array.from({ length: SOFTER }, () => new Float32Array(RUNGS + 2)), plane: new Float32Array((RUNGS + 2) * 3), lean: 0, nx: 0, ny: 1, nz: 0 });
/** The plane a world's path lies in: which way is up from it. */
function planeOf(p: StarSystem['planets'][number]): [number, number, number] {
  const [x, y, z] = [p.py * p.qz - p.pz * p.qy, p.pz * p.qx - p.px * p.qz, p.px * p.qy - p.py * p.qx];
  const l = Math.hypot(x, y, z) || 1;
  return [x / l, y / l, z / l];
}
/** How thick the dust lies at each distance from its sun (`gear`: how much wider than their rails its worlds' paths are drawn). */
function dustOf(dust: Dust, system: StarSystem, gear: number, left: number): void {
  if (dust.system === system && Math.abs(dust.gear / gear - 1) < 1e-3 && Math.abs(dust.much / left - 1) < 0.02) return;
  if (dust.system !== system) dust.open = 1;
  Object.assign(dust, { system, gear, much: left });
  const { planets } = system;
  const planes = planets.map(planeOf);
  const sum = [0, 1, 2].map((c) => planes.reduce((q, one) => q + one[c], 0));
  const l = Math.hypot(sum[0], sum[1], sum[2]) || 1;
  [dust.nx, dust.ny, dust.nz] = [sum[0] / l, sum[1] / l, sum[2] / l];
  dust.lean = Math.max(...planes.map(([x, y, z]) => Math.hypot(x - dust.nx, y - dust.ny, z - dust.nz)));
  const last = planets[planets.length - 1];
  const edge = last.a * (1 + last.e) * 1.22;
  dust.far = edge * 1.25 * gear;
  // (The widest gap between two paths is where its belt grinds: `crowd/seed.ts` lays the belt itself there.)
  let [belt, wide] = [edge * 0.94, 0];
  for (let k = 0; k + 1 < planets.length; k += 1) {
    const [lo, hi] = [planets[k].a * (1 + planets[k].e), planets[k + 1].a * (1 - planets[k + 1].e)];
    if (hi - lo > wide) [wide, belt] = [hi - lo, (hi + lo) / 2];
  }
  for (let n = 0; n <= RUNGS + 1; n += 1) {
    const r = Math.max(system.radius * 0.6, (n / RUNGS) * edge * 1.25);
    // (A world pulls the dust about it into its own plane: the sheet is a little warped, and each world lies in it.)
    let out = planets.findIndex((one) => one.a > r);
    if (out < 0) out = planets.length - 1;
    const within = out > 0 && planets[out].a > r ? out - 1 : out;
    const by = within === out ? 0 : smooth(0, 1, Math.log(r / planets[within].a) / Math.log(planets[out].a / planets[within].a));
    for (let c = 0; c < 3; c += 1) dust.plane[n * 3 + c] = planes[within][c] + (planes[out][c] - planes[within][c]) * by;
    // (Close to the sun a grain is gone as smoke: there is a hole in the middle, with the sun alone in it.)
    let much = (r / planets[0].a) ** -0.9 * smooth(0.4, 0.62, r / planets[0].a);
    for (const one of planets) {
      // (A world sweeps a lane some widths of its own pull across, a great one a wide one: nearly bare, with a sharp edge; and what it throws out of it lies heaped along the outer side.)
      const lane = one.a * (0.045 + 0.1 * one.radius);
      const off = (r - one.a) / lane;
      much *= 1 - (0.93 + 0.06 * Math.min(1, one.radius * 1.5)) * (1 - smooth(0.75, 1.25, Math.abs(off)));
      much *= 1 + 0.9 * Math.exp(-(((off - 1.7) / 0.5) ** 2));
    }
    // (What the sun was born with goes in its first few hundred million years; a belt goes on grinding, and what it throws out stays the longer: an old sun has a thin ring left, and hardly more.)
    much *= left + (0.12 * left + 0.16 * Math.sqrt(left)) * 10 * Math.exp(-(((r - belt) / Math.max(0.2, wide * 0.2)) ** 2));
    dust.thin[n] = much * Math.max(0, Math.min(1, (edge * 1.12 - r) / (edge * 0.22)));
  }
  softened(dust);
}
/** The softer tables: each a mean over so many rungs, twice as many as the last. */
function softened(dust: Dust): void {
  const last = RUNGS + 1;
  for (let k = 0; k < SOFTER; k += 1) {
    const from = k === 0 ? dust.thin : dust.soft[k - 1], to = dust.soft[k], wide = 1 << k;
    for (let n = 0; n <= last; n += 1) to[n] = (from[Math.max(0, n - wide)] + 2 * from[n] + from[Math.min(last, n + wide)]) / 4;
  }
}
/** How high it lies, as a share of how far out; how strongly its grains throw light on forward. */
const HIGH = 0.036;
const ON = 0.62;
/** So many places on a stretch of a line of sight: from outside; and near and inside, where it runs long through lane after lane and each place stands for a good way: there the softer tables are read (by the sharp one the lanes' edges came out as rows of scallops and beads). */
const ROUNDS = { out: 5, within: 10 };
/** Two corners whose light is this near alike (in steps of the eye's) have nothing between them. */
const ALIKE = 0.22;
let between = new Float32Array(0);
const INSIDE_SOFT = 4;
/** So many heights over its plane the sheet is done. */
const DEEP = 2.6;
/** From so far out (in its own reach) its lanes are read at every fourth cell; nearer, and inside it, all is smooth: every eighth. */
export const FINE = 1.1;
/** So many steps of light are the brightest dust in view; and so many times at the most the eye opens to it. */
const PLAIN = 3.5;
const DARK = 60;
/** For a check: what the last picture's dust was worked from. */
export const DUST_TOLD = { open: 1, asked: 0, away: 0, far: 0, first: 0, high: 0, gear: 0, much: 0, sum: 0, fine: false };
/**
 * The dust added to the sheet. (sx, sy, sz): its sun from the camera, in the camera's own numbers. `much`: how much there is (a young system's, 1; an old one's, a third). `ink`: its sun's.
 */
export function dustInto(fine: Faint, coarse: Faint, dust: Dust, system: StarSystem, gear: number, camera: Camera, w: number, h: number, sx: number, sy: number, sz: number, much: number, ink: number): void {
  DUST_TOLD.asked += 1;
  if (much <= 0 || system.planets.length === 0) return;
  dustOf(dust, system, gear, much);
  const { far, nx, ny, nz, plane } = dust;
  const away2 = sx * sx + sy * sy + sz * sz;
  const away = Math.sqrt(away2);
  if (away > far * 60) return;
  const sheet = away > far * FINE ? fine : coarse;
  const { tile, across, down, r: red, g: green, b: blue } = sheet;
  // (Of its tables the one as soft as a tile is wide there.)
  const wide = away > far ? ((away * tile) / camera.focal) * (RUNGS / far) : 0;
  const level = away > far * FINE ? Math.min(SOFTER, Math.max(0, Math.round(Math.log2(Math.max(1, wide))))) : INSIDE_SOFT;
  const thin = level === 0 ? dust.thin : dust.soft[level - 1];
  const places = sheet === fine ? ROUNDS.out : ROUNDS.within;
  sheet.any = true;
  const first = system.planets[0].a * gear;
  // (An eye grows used to the light where it is: far out from the sun the thin light there is as plain as the thick light near it.)
  const eye = 26 * dust.open * first * (Math.max(first, Math.min(far, away)) / first) ** 2.4;
  const high = -(sx * nx + sy * ny + sz * nz); // (the camera over the plane)
  const ir = (24 * (ink & 255)) / 255, ig = (24 * ((ink >>> 8) & 255)) / 255, ib = (24 * ((ink >>> 16) & 255)) / 255;
  const far2 = far * far, up1 = 1 / HIGH, rungs = RUNGS / far, on2 = 1 + ON * ON, on1 = 1 - ON * ON, core = (system.radius * 1.5) ** 2, edge2 = (DEEP * HIGH + dust.lean) ** 2, own2 = (DEEP * HIGH * 1.1) ** 2;
  /** The light one place sends this way, `t` along the line (dx, dy, dz): how thick, how near its sun, how forward. */
  const place = (dx: number, dy: number, dz: number, t: number): number => {
    const px = dx * t - sx, py = dy * t - sy, pz = dz * t - sz;
    const r2 = px * px + py * py + pz * pz + 1e-9;
    if (r2 >= far2) return 0;
    const r = Math.sqrt(r2);
    const at = r * rungs;
    const n = at | 0;
    const m = n * 3;
    const up = ((px * plane[m] + py * plane[m + 1] + pz * plane[m + 2]) / r) * up1;
    const over = up * up;
    if (over > 8) return 0;
    const q = on2 + (2 * ON * (px * dx + py * dy + pz * dz)) / r;
    // (Close enough to a bell, and no exponential: (1 - x/8)^8.)
    let bell = 1 - over / 8;
    bell *= bell; bell *= bell; bell *= bell;
    return ((thin[n] + (thin[n + 1] - thin[n]) * (at - n)) * bell * (0.45 + on1 / (q * Math.sqrt(q)))) / r2;
  };
  /** The light of a stretch of the line: evenly by the angle seen from the sun, where its light is evenly strewn. */
  const along = (dx: number, dy: number, dz: number, near: number, b: number, t0: number, t1: number): number => {
    if (t1 <= t0) return 0;
    const from = Math.atan((t0 - near) / b);
    const step = (Math.atan((t1 - near) / b) - from) / places;
    // (The tangent of each angle from the last one's: no other function in here.)
    const turn = Math.tan(step);
    let tan = Math.tan(from + step / 2);
    let sum = 0;
    for (let k = 0; k < places; k += 1) {
      sum += place(dx, dy, dz, near + b * tan) * (1 + tan * tan);
      tan = (tan + turn) / (1 - tan * turn);
    }
    return sum * step * b;
  };
  let told = 0, most = 0;
  // (There is a faintest light an eye sees: under that the sky is black. From inside, where there is a little dust whichever way one looks, or it was a brown haze over everything in place of a band.)
  const least = 0.12 + 0.88 * (1 - smooth(0.8, 1.3, away / far));
  /** What an eye makes of the light along the line through a corner of the tiles. */
  const seenAt = (tx: number, ty: number): number => {
      const upward = (h / 2 - ty * tile) / camera.focal;
      const right = (tx * tile - w / 2) / camera.focal;
      const l = 1 / Math.sqrt(1 + upward * upward + right * right);
      const dx = (camera.fx + camera.rx * right + camera.ux * upward) * l, dy = (camera.fy + camera.ry * right + camera.uy * upward) * l, dz = (camera.fz + camera.rz * right + camera.uz * upward) * l;
      const near = dx * sx + dy * sy + dz * sz;
      const b2 = Math.max(1e-6, away2 - near * near);
      if (b2 > far2 || (near < 0 && away2 > far2)) return 0;
      const tilt = dx * nx + dy * ny + dz * nz;
      // Where the line lies in the sheet, solved: its height over the plane is under DEEP heights where (high + t tilt)^2 < edge2 (t^2 - 2 t near + away2). Between the two places, when it goes
      // through steeply; before the first and after the second, when it runs along. (Places strewn over the whole line missed the thin sheet, and drew round rings about the sun.)
      const b = Math.sqrt(b2 + core);
      const out = Math.sqrt(far2 - b2);
      const begin = Math.max(0, near - out), end = near + out;
      if (end <= begin) return 0;
      const qa = tilt * tilt - edge2, qb = high * tilt + edge2 * near, qc = high * high - edge2 * away2;
      const root2 = qb * qb - qa * qc;
      let light = 0;
      if (root2 <= 0) {
        if (qa < 0) light = along(dx, dy, dz, near, b, begin, end);
      } else {
        const root = Math.sqrt(root2);
        let one = (-qb - root) / qa, two = (-qb + root) / qa;
        if (qa > 0) {
          // (It goes through steeply: where, by the middle plane; and there by the plane the dust has at that place, closely.)
          const mid = Math.max(begin, Math.min(end, (one + two) / 2));
          const m = Math.min(RUNGS, (Math.sqrt(mid * mid - 2 * mid * near + away2) * rungs) | 0) * 3;
          const lx = plane[m], ly = plane[m + 1], lz = plane[m + 2];
          const tilt2 = dx * lx + dy * ly + dz * lz, high2 = -(sx * lx + sy * ly + sz * lz);
          const a2 = tilt2 * tilt2 - own2, b3 = high2 * tilt2 + own2 * near, c2 = high2 * high2 - own2 * away2;
          const under = b3 * b3 - a2 * c2;
          if (a2 > 0 && under > 0) {
            const half = Math.sqrt(under);
            one = (-b3 - half) / a2;
            two = (-b3 + half) / a2;
          }
        }
        if (qa > 0) light = along(dx, dy, dz, near, b, Math.max(begin, one), Math.min(end, two));
        // (One of the two is on the line's other half, behind the sun's side of it: then there is one stretch only.)
        else light = along(dx, dy, dz, near, b, begin, Math.min(end, two)) + along(dx, dy, dz, near, b, Math.max(begin, one), end);
      }
      // (An eye tells shares of light, not amounts: ten times as much is a step more.)
      if (light <= 0) return 0;
      const lit = Math.log(1 + light * eye);
      if (lit > most) most = lit;
      return Math.max(0, lit - least);
  };
  // (From outside every second corner first; one between is their middle where they are about alike, and worked out by itself only where the light changes: at the lanes' edges.)
  if (between.length < across * down) between = new Float32Array(across * down);
  const every = sheet === fine ? 2 : 1;
  for (let ty = 0; ty < down; ty += every) for (let tx = 0; tx < across; tx += every) between[ty * across + tx] = seenAt(tx, ty);
  if (every === 2) for (let ty = 0; ty < down; ty += 1) for (let tx = (ty & 1) === 1 ? 0 : 1; tx < across; tx += (ty & 1) === 1 ? 1 : 2) {
    const x0 = tx - (tx & 1), y0 = ty - (ty & 1), x1 = Math.min(across - 1 - ((across - 1) & 1), x0 + 2 * (tx & 1)), y1 = Math.min(down - 1 - ((down - 1) & 1), y0 + 2 * (ty & 1));
    const p = between[y0 * across + x0], q = between[y0 * across + x1], r = between[y1 * across + x0], s = between[y1 * across + x1];
    between[ty * across + tx] = Math.max(p, q, r, s) - Math.min(p, q, r, s) < ALIKE ? (p + q + r + s) / 4 : seenAt(tx, ty);
  }
  for (let n = 0; n < across * down; n += 1) {
      const lit = between[n];
      if (lit <= 0) continue;
      told += lit;
      red[n] += lit * ir;
      green[n] += lit * ig;
      blue[n] += lit * ib;
  }
  // (In the dark between the lanes the eye opens to what little there is; not farther than an eye can. By the light that comes, not by what is seen of it: or once all was under the faintest it stayed shut.)
  if (most > 0) dust.open *= Math.exp(Math.max(-0.05, Math.min(0.05, Math.log(Math.max(1, Math.min(DARK, dust.open * (Math.exp(PLAIN) - 1) / Math.max(1e-6, Math.exp(most) - 1))) / dust.open))));
  Object.assign(DUST_TOLD, { open: dust.open, away, far, first, high, gear, much, sum: told, fine: sheet === fine });
}

/** The dust's own grains, all round: so many fixed ways, kept by the part of the sky they lie in, a few thousand dealt a picture till all are there. */
const SPECKS = 150_000;
const specks = { next: 0, bins: null as Float32Array[] | null, filling: [] as number[][] };
function speckSteps(all: boolean): boolean {
  if (specks.bins !== null) return true;
  if (specks.filling.length === 0) specks.filling = Array.from({ length: 6 * BINS * BINS }, () => []);
  for (let end = all ? SPECKS : Math.min(SPECKS, specks.next + 6000); specks.next < end; specks.next += 1) {
    const k = specks.next, z = 2 * dealt(k, 11) - 1, turn = dealt(k, 12) * Math.PI * 2, flat = Math.sqrt(1 - z * z), x = flat * Math.cos(turn), y = flat * Math.sin(turn);
    const ax = Math.abs(x), ay = Math.abs(y), az = Math.abs(z), face = ax >= ay && ax >= az ? (x > 0 ? 0 : 1) : ay >= az ? (y > 0 ? 2 : 3) : z > 0 ? 4 : 5;
    const [u, v] = face < 2 ? [z / ax, y / ax] : face < 4 ? [x / ay, z / ay] : [x / az, y / az];
    specks.filling[(face * BINS + Math.min(BINS - 1, ((v + 1) / 2) * BINS | 0)) * BINS + Math.min(BINS - 1, ((u + 1) / 2) * BINS | 0)].push(x, y, z, dealt(k, 13), dealt(k, 14));
  }
  if (specks.next >= SPECKS) Object.assign(specks, { bins: specks.filling.map((one) => Float32Array.from(one)), filling: [] });
  return specks.bins !== null;
}
/** How far inside its dust one is (0: outside it, 1: in it). */
const insideOf = (dust: Dust, away: number): number => (dust.far <= 0 ? 0 : 1 - smooth(0.6, FINE, away / dust.far));
/**
 * FROM INSIDE THE DUST IS GRAINS: as many are lit each way as the light there is (`sheet`: the dust's alone, just made), so it is thick toward the sun and thins out to single ones; what is left of the even light under them is
 * a third. (An even light behind a world was a plain pale beam.)
 */
export function dustGrains(pixels: Uint32Array, w: number, h: number, sheet: Faint, dust: Dust, camera: Camera, away: number, share: number, still: boolean, kept: (x: number, y: number) => boolean): void {
  const inside = insideOf(dust, away) * share;
  if (inside <= 0 || !speckSteps(still) || !sheet.any || specks.bins === null) return;
  const { across, tile, r, g, b } = sheet;
  const { fx, fy, fz, rx, ry, rz, ux, uy, uz, focal } = camera, wideEnough = Math.cos(Math.atan(Math.hypot(w, h) / 2 / focal) + 0.16);
  for (let bin = 0; bin < specks.bins.length; bin += 1) {
    const list: Float32Array = specks.bins[bin];
    binWay(bin, corner);
    if (corner[0] * fx + corner[1] * fy + corner[2] * fz < wideEnough) continue;
    for (let i = 0; i < list.length; i += 5) {
      const x = list[i], y = list[i + 1], z = list[i + 2], depth = x * fx + y * fy + z * fz;
      if (depth < 0.2) continue;
      const by = focal / depth, px = w / 2 + (x * rx + y * ry + z * rz) * by, py = h / 2 - (x * ux + y * uy + z * uz) * by;
      const cx = px | 0, cy = py | 0;
      if (px < 0 || py < 0 || cx >= w || cy >= h) continue;
      const tu = px / tile, tv = py / tile, p = (tv | 0) * across + (tu | 0), du = tu - (tu | 0), dv = tv - (tv | 0), q = p + across;
      const wa = (1 - du) * (1 - dv), wb = du * (1 - dv), wc = (1 - du) * dv, wd = du * dv;
      const red = r[p] * wa + r[p + 1] * wb + r[q] * wc + r[q + 1] * wd;
      const much = (red + (b[p] * wa + b[p + 1] * wb + b[q] * wc + b[q + 1] * wd)) / 2;
      // (Each comes up from nothing as the light on it grows.)
      const up = (much / 50 - list[i + 3]) * 8;
      if (up <= 0) continue;
      const at = cy * w + cx, was = pixels[at];
      if (was !== 0 && kept(cx, cy)) continue;
      const green = g[p] * wa + g[p + 1] * wb + g[q] * wc + g[q + 1] * wd, blue = b[p] * wa + b[p + 1] * wb + b[q] * wc + b[q + 1] * wd;
      const most = Math.max(1, red, green, blue), light = (inside * (up < 1 ? up : 1) * (70 + 150 * list[i + 4] ** 3)) / most;
      pixels[at] = (0xff000000 | (Math.max((was >>> 16) & 255, Math.min(255, blue * light)) << 16) | (Math.max((was >>> 8) & 255, Math.min(255, green * light)) << 8) | Math.max(was & 255, Math.min(255, red * light))) >>> 0;
    }
  }
  // (What was laid on the coarse sheet alone: from outside the fine one has it.)
  const left = 1 - 0.67 * inside;
  for (let n = 0; n < r.length; n += 1) { r[n] *= left; g[n] *= left; b[n] *= left; }
}
/**
 * AND THE NEAREST GO BY: crumbs of comets and belts, laid as the suns on the way are (`passingSuns`): on every scale one to a box where there is as much dust as that, each in its own place about its sun, lit by it, the brighter
 * the more nearly it stands before it. `goal`: how far off what one goes to is.
 */
export function dustPassing(pixels: Uint32Array, w: number, h: number, dust: Dust, camera: Camera, sx: number, sy: number, sz: number, goal: number, share: number, ink: number, kept: (x: number, y: number) => boolean): void {
  const away = Math.hypot(sx, sy, sz), inside = insideOf(dust, away) * share;
  if (inside <= 0 || !(goal > 0)) return;
  const { far, plane } = dust, thin = dust.soft[1], { focal } = camera, top = Math.floor(Math.log2(goal)), rungs = RUNGS / far, first = 1 / Math.max(1e-6, dust.much);
  const ir = ink & 255, ig = (ink >>> 8) & 255, ib = (ink >>> 16) & 255;
  for (let level = top - 3; level <= top + 1; level += 1) {
    const box = 2 ** level, part = inside * smooth(0.08, 0.2, box / goal) * (1 - smooth(1.4, 3, box / goal));
    if (part <= 0.02) continue;
    const bx = Math.floor(-sx / box), by = Math.floor(-sy / box), bz = Math.floor(-sz / box);
    for (let i = bx - 2; i <= bx + 2; i += 1) for (let j = by - 2; j <= by + 2; j += 1) for (let k = bz - 2; k <= bz + 2; k += 1) for (let one = 0; one < 3; one += 1) {
      const x = (i + placed(i, j, k, level, 41 + one * 7)) * box, y = (j + placed(i, j, k, level, 42 + one * 7)) * box, z = (k + placed(i, j, k, level, 43 + one * 7)) * box;
      const dx = x + sx, dy = y + sy, dz = z + sz, depth = dx * camera.fx + dy * camera.fy + dz * camera.fz;
      if (depth < box * 0.04) continue;
      const px = Math.floor(w / 2 + ((dx * camera.rx + dy * camera.ry + dz * camera.rz) / depth) * focal), py = Math.floor(h / 2 - ((dx * camera.ux + dy * camera.uy + dz * camera.uz) / depth) * focal);
      if (px < 1 || py < 1 || px >= w - 1 || py >= h - 1) continue;
      const r = Math.hypot(x, y, z), n = Math.min(RUNGS, (r * rungs) | 0), m = n * 3;
      const over = (x * plane[m] + y * plane[m + 1] + z * plane[m + 2]) / Math.max(1e-9, r) / HIGH;
      if (placed(i, j, k, level, 44 + one * 7) > Math.min(1, 0.25 + 0.6 * thin[n] * first) * Math.min(1, 0.3 + dust.much ** 0.4) * Math.exp(-over * over * 0.25)) continue;
      const near = Math.hypot(dx, dy, dz) / box, before = (x * dx + y * dy + z * dz) / Math.max(1e-12, r * near * box);
      const light = part * (1 - smooth(1.4, 2.1, near)) * Math.min(1, 0.3 / near + 0.12) * (0.55 + 0.45 * Math.max(0, -before));
      if (light < 0.06) continue;
      const lay = (cx: number, cy: number, l: number): void => {
        const at = cy * w + cx, was = pixels[at];
        if (was !== 0 && kept(cx, cy)) return;
        pixels[at] = (0xff000000 | (Math.max((was >>> 16) & 255, ib * l) << 16) | (Math.max((was >>> 8) & 255, ig * l) << 8) | Math.max(was & 255, ir * l)) >>> 0;
      };
      lay(px, py, light);
      if (near < 0.4) { lay(px + 1, py, light * 0.8); lay(px, py + 1, light * 0.8); lay(px + 1, py + 1, light * 0.65); }
    }
  }
}

/**
 * On the way to a world: the nearest way to look (`out`: yaw, pitch) that runs along the plane its system's dust lies in, a little over it, on the side one is on. For by then one is in that plane, and its band stands
 * round about: behind the world, then, not over one's head.
 */
export function levelOf(system: StarSystem, planet: number, yaw: number, pitch: number, out: [number, number]): boolean {
  const p = system.planets[planet];
  if (p === undefined) return false;
  const [nx, ny, nz] = planeOf(p);
  const [x, y, z] = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
  const up = x * nx + y * ny + z * nz;
  const flat = Math.sqrt(1 - up * up);
  if (flat < 0.03) return false;
  const side = (up < 0 ? -1 : 1) * Math.sin(OVER), by = Math.cos(OVER) / flat;
  const [gx, gy, gz] = [(x - nx * up) * by + nx * side, (y - ny * up) * by + ny * side, (z - nz * up) * by + nz * side];
  const turned = Math.atan2(gx, gz) - yaw;
  out[0] = yaw + turned - Math.PI * 2 * Math.round(turned / (Math.PI * 2));
  out[1] = Math.asin(Math.max(-1, Math.min(1, gy)));
  return true;
}
const OVER = 0.09;

/* ------------------------------------------------------------------ 4. suns that pass */
/** A number of a place's own (0 to 1), the same for everybody. */
const placed = (a: number, b: number, c: number, d: number, salt: number): number => {
  let h = Math.imul(a, 0x9e3779b1) ^ Math.imul(b, 0x85ebca6b) ^ Math.imul(c, 0xc2b2ae35) ^ Math.imul(d + 77, 0x27d4eb2f) ^ Math.imul(salt + 1, 0x165667b1);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
};
/** Suns stand no nearer each other than this (the galaxy's units). */
const APART = 0.12;
/**
 * THE SUNS ON THE WAY. A galaxy has a thousand million times as many suns as can be gone to; from so far off only the great ones are seen, from nearer lesser ones too, and there are the more of a
 * kind the less it shines: so on every scale about as many are bright enough to see. Laid so: at each scale a sun to a box of space (fewer where the galaxy's suns are thin), as bright as makes it plain from
 * across its box. Each stands where it stands, for everybody; one goes by those at one's own distance from the goal, and the greater ones farther off hang back. None nearer the goal than a quarter of a box.
 */
export function passingSuns(pixels: Uint32Array, w: number, h: number, camera: Camera, seed: number, crowd: number, goal: { x: number; y: number; z: number }, share: number, inks: readonly number[], kept: (x: number, y: number) => boolean): void {
  if (share <= 0 || crowd <= 0) return;
  const { focal } = camera;
  const away = Math.hypot(goal.x - camera.x, goal.y - camera.y, goal.z - camera.z);
  const top = Math.log2(Math.max(1e-6, away));
  const lay = (px: number, py: number, ink: number, light: number): void => {
    if (px < 0 || py < 0 || px >= w || py >= h) return;
    const at = py * w + px, was = pixels[at];
    if (was !== 0 && kept(px, py)) return;
    pixels[at] = (0xff000000 | (Math.max((was >>> 16) & 255, ((ink >>> 16) & 255) * light) << 16) | (Math.max((was >>> 8) & 255, ((ink >>> 8) & 255) * light) << 8) | Math.max(was & 255, (ink & 255) * light)) >>> 0;
  };
  for (let level = Math.floor(top) - 4; level <= Math.floor(top) + 2; level += 1) {
    const box = 2 ** level;
    const part = share * smooth(0.07, 0.18, box / away) * (1 - smooth(2, 4, box / away)) * smooth(APART, APART * 2, box);
    if (part <= 0.02) continue;
    const bx = Math.floor(camera.x / box), by = Math.floor(camera.y / box), bz = Math.floor(camera.z / box);
    for (let i = bx - 2; i <= bx + 2; i += 1) for (let j = by - 2; j <= by + 2; j += 1) for (let k = bz - 2; k <= bz + 2; k += 1) {
      if (placed(i, j, k, level, seed) > crowd) continue;
      const x = (i + placed(i, j, k, level, seed + 1)) * box, y = (j + placed(i, j, k, level, seed + 2)) * box, z = (k + placed(i, j, k, level, seed + 3)) * box;
      const dx = x - camera.x, dy = y - camera.y, dz = z - camera.z;
      const depth = dx * camera.fx + dy * camera.fy + dz * camera.fz;
      if (depth < box * 0.03) continue;
      if (Math.hypot(x - goal.x, y - goal.y, z - goal.z) < box * 0.25) continue;
      const sx = Math.floor(w / 2 + ((dx * camera.rx + dy * camera.ry + dz * camera.rz) / depth) * focal), sy = Math.floor(h / 2 - ((dx * camera.ux + dy * camera.uy + dz * camera.uz) / depth) * focal);
      if (sx < -6 || sy < -6 || sx > w + 6 || sy > h + 6) continue;
      const near = Math.hypot(dx, dy, dz) / box;
      const strong = 0.5 + placed(i, j, k, level, seed + 4);
      const light = part * (1 - smooth(1.5, 2.1, near)) * Math.min(0.8, (0.42 * strong) / near + 0.25);
      if (light < 0.05) continue;
      const ink = inks[Math.floor(placed(i, j, k, level, seed + 5) * inks.length)];
      lay(sx, sy, ink, light);
      // (None as bright as the one one goes to.)
      const arm = Math.min(3, (0.8 * strong) / near);
      for (let s = 1; s <= arm; s += 1) {
        const fades = light * 0.75 * (1 - s / (arm + 1));
        lay(sx - s, sy, ink, fades); lay(sx + s, sy, ink, fades); lay(sx, sy - s, ink, fades); lay(sx, sy + s, ink, fades);
      }
    }
  }
}
