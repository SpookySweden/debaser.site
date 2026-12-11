/**
 * NEBULAE (OMEGA GRAND part 3, for CYCLICAL OMEGA; Luke, 2026-12-11: "the nebulae needs to feel fuller"): great clouds of gas
 * in three dimensions, each made of a handful of round lobes eaten away by noise. A galaxy whose portrait has `clouds`
 * (CYCLICAL's `clouds.ts` makes them) is drawn with these in place of STARFIELDPLUS's own nine; with none, nothing here runs.
 *
 * How it is drawn, so that a cloud may fill the screen and still cost about a millisecond: the gas is worked out on a coarse
 * grid (a sample every GRID cells; every other one for a cloud that is big on the screen, whose shapes are big too), the
 * clouds laid over each other there from the farthest to the nearest, as light and as darkness; then each cell takes the
 * light of the sample its own place in the dither picks, in a few tones, and every edge and every shade is the site's own dots.
 * Nothing is drawn by hand: round lobes, seeded noise, the theme's dyes.
 *
 * A lobe is a ball: how much gas a line of sight goes through is worked out exactly (its chord), so a cloud is right from far
 * off, from close by and from within, and its lobes slide past each other as you fly. The noise is three-dimensional and
 * stands still on the cloud, but for a slow stirring (none under reduced motion). PORTABLE: a pure function on a buffer.
 */
import { dye, mix, wheel, type DYES, type Palette } from '../engine';
import { seeded, type Camera } from './universe';

type DyeName = (typeof DYES)[number];

/** `lit`: rose and ember, where stars are being made; `blue`: light thrown back by hot clusters; `dark`: no light, it blots out what is behind it. */
export type CloudKind = 'lit' | 'blue' | 'dark';

export type Cloud = {
  readonly kind: CloudKind;
  /** Its middle, in the galaxy's units, and its size. */
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly r: number;
  /** How far from its middle anything of it is. */
  readonly reach: number;
  /** Its lobes: where each is from its middle, and its radius, four numbers a lobe, in the galaxy's units. */
  readonly lobes: Float32Array;
  /** Where its newborn stars are, what lights it, from its middle. */
  readonly hot: { readonly x: number; readonly y: number; readonly z: number };
  /** Its newborn stars: where each is from its middle and a number of its own from 0 to 1, four numbers a star (none in a dark one). */
  readonly stars: Float32Array;
  /** Its colours by name, from its ragged edge in to its heart, and the same on the colour wheel (COLOURS RAINBOW), in turns. */
  readonly inks: readonly [DyeName, DyeName, DyeName];
  readonly hues: readonly [number, number, number];
  /** Where in the noise it is, so no two are alike, and how fine its noise is. */
  readonly at: { readonly x: number; readonly y: number; readonly z: number };
  readonly fine: number;
};

export type CloudLook = {
  /** The NEBULAE knob, 0 to 1. */
  thick: number;
  palette: Palette;
  /** The COLOURS knob. */
  colours: string;
  /** What the empty sky is painted. */
  ground: number;
  /** Seconds, for the slow stirring and the stars' twinkle; 0 (reduced motion): both still. */
  clock: number;
  /** Pictures that run on from one another: the gas may be drawn again as it was while what is seen has hardly moved (the site's). */
  keep?: boolean;
  /** The galaxy's radius, and how big the oval it ends as is, in cells: they fade out on the way there. */
  radius: number;
  endCells: number;
  /** The sun followed, and how far its planets go: the gas round it, as you see it, takes its colour, and thins before its planets. */
  sun?: { x: number; y: number; z: number; reach: number; colour: number } | null;
  /** The galaxy's suns, and the colour each is drawn in now (0: not shown): a lit cloud's heart takes the colour of the brightest one in it. */
  suns?: ReadonlyArray<{ readonly x: number; readonly y: number; readonly z: number; readonly radius: number; readonly heat: number }>;
  sunColour?: (k: number) => number;
  /**
   * The galaxy's giant hole, where it bends the sky (`./grand.ts`): the way each cell of every other row shows (`skyX`, `skyY`,
   * `skyZ`, as `skyFrom` works them out; all noughts: the dark), and the hole. Clouds behind it are bent round it.
   */
  sky?: { x: Float32Array; y: Float32Array; z: Float32Array; hole: { readonly ex: number; readonly ey: number; readonly ez: number; readonly distance: number; readonly ring: number; readonly edge: number } } | null;
};

/** A sample of the gas every this many cells; every other one for a cloud wider on the screen than `COARSE_FROM` cells each way. */
export const GRID = 4;
const COARSE_FROM = 150;
/** The most samples one picture works out: the smallest clouds go without past it. */
export const MOST_SAMPLES = 14_000;
/** How much gas shows at the most when you are inside its cloud, so it does not smother the system you are at. */
const WITHIN = 0.75;
/** The air round you there is clear for so much of the cloud's size: what you see is its far walls. */
const CLEAR = 0.58;
const FAR_PART = 0.45;
/** The hollow a sun has blown in its cloud: how big, as a share of the cloud's size and at the most of the picture's width. */
const HOLLOW = { size: 0.28, most: 0.19, least: 0.09, near: 2.2 };
/** From far outside the galaxy a cloud is a stain of its own hue in the arm: how much of its light is left, and its brightest there. */
const STAIN = { light: 0.6, most: 0.26 };
/** How bright it is at the most before the planets you are at. */
const THIN = 0.2;
/** How dark its dark threads are, and how bright its bright ones. */
const THREADS = 0.45;
const WISPS = 0.7;
/** How many tones a colour has, and the brightest the gas gets. */
const TONES = 6;
const SPARSE = 2;
const BRIGHTEST = 0.86;

/* ------------------------------------------------------------------ the noise */

/** The noise's side (it repeats after that many), and its two layers side by side, 0 to 255, every value as common as any other. */
const SIDE = 32;
let noise: Uint8Array | null = null;

/** The noise, made once from a seed (about 15 ms). `clouds.ts` asks for it with a galaxy's clouds, so no picture waits for it. */
export function cloudNoise(): Uint8Array {
  if (noise !== null) return noise;
  const out = new Uint8Array(SIDE ** 3 * 2);
  const random = seeded(70717);
  const sum = new Float32Array(SIDE ** 3);
  const ease = (f: number): number => f * f * f * (f * (f * 6 - 15) + 10);
  for (let layer = 0; layer < 2; layer += 1) {
    sum.fill(0);
    // Four sizes of lump (slopes at each corner, eased between: no squares in it), each about half as strong as the one before.
    for (const [cells, strength] of [[2, 1], [4, 0.62], [8, 0.38], [16, layer === 0 ? 0.22 : 0.14]]) {
      const slope = new Float32Array(cells ** 3 * 3);
      for (let n = 0; n < cells ** 3; n += 1) {
        const up = random() * 2 - 1;
        const turn = random() * Math.PI * 2;
        const flat = Math.sqrt(1 - up * up);
        slope[n * 3] = flat * Math.cos(turn);
        slope[n * 3 + 1] = up;
        slope[n * 3 + 2] = flat * Math.sin(turn);
      }
      const mask = cells - 1;
      const at = (x: number, y: number, z: number, fx: number, fy: number, fz: number): number => {
        const n = (((z & mask) * cells + (y & mask)) * cells + (x & mask)) * 3;
        return slope[n] * fx + slope[n + 1] * fy + slope[n + 2] * fz;
      };
      for (let z = 0, n = 0; z < SIDE; z += 1) {
        const vz = ((z + 0.5) * cells) / SIDE;
        const iz = Math.floor(vz);
        const fz = vz - iz;
        const ez = ease(fz);
        for (let y = 0; y < SIDE; y += 1) {
          const vy = ((y + 0.5) * cells) / SIDE;
          const iy = Math.floor(vy);
          const fy = vy - iy;
          const ey = ease(fy);
          for (let x = 0; x < SIDE; x += 1, n += 1) {
            const vx = ((x + 0.5) * cells) / SIDE;
            const ix = Math.floor(vx);
            const fx = vx - ix;
            const ex = ease(fx);
            const a = at(ix, iy, iz, fx, fy, fz) * (1 - ex) + at(ix + 1, iy, iz, fx - 1, fy, fz) * ex;
            const b = at(ix, iy + 1, iz, fx, fy - 1, fz) * (1 - ex) + at(ix + 1, iy + 1, iz, fx - 1, fy - 1, fz) * ex;
            const c = at(ix, iy, iz + 1, fx, fy, fz - 1) * (1 - ex) + at(ix + 1, iy, iz + 1, fx - 1, fy, fz - 1) * ex;
            const d = at(ix, iy + 1, iz + 1, fx, fy - 1, fz - 1) * (1 - ex) + at(ix + 1, iy + 1, iz + 1, fx - 1, fy - 1, fz - 1) * ex;
            sum[n] += strength * ((a * (1 - ey) + b * ey) * (1 - ez) + (c * (1 - ey) + d * ey) * ez);
          }
        }
      }
    }
    // Each value by how many are below it, so half of the noise is under a half.
    let [least, most] = [Infinity, -Infinity];
    for (const v of sum) {
      least = Math.min(least, v);
      most = Math.max(most, v);
    }
    const bins = new Float32Array(1024);
    const binOf = (v: number) => Math.min(1023, Math.floor(((v - least) / (most - least)) * 1024));
    for (const v of sum) bins[binOf(v)] += 1;
    for (let n = 1; n < 1024; n += 1) bins[n] += bins[n - 1];
    for (let n = 0; n < sum.length; n += 1) out[n * 2 + layer] = Math.round((bins[binOf(sum[n])] / sum.length) * 255);
  }
  noise = out;
  return out;
}

/** The two layers of the noise at a place (in turns of it), 0 to 1. */
let heardA = 0;
let heardB = 0;
function listen(table: Uint8Array, x: number, y: number, z: number): void {
  const tx = x * SIDE;
  const ty = y * SIDE;
  const tz = z * SIDE;
  const ix = Math.floor(tx);
  const iy = Math.floor(ty);
  const iz = Math.floor(tz);
  const fx = tx - ix;
  const fy = ty - iy;
  const fz = tz - iz;
  const x0 = (ix & 31) << 1;
  const x1 = ((ix + 1) & 31) << 1;
  const y0 = (iy & 31) << 6;
  const y1 = ((iy + 1) & 31) << 6;
  const z0 = (iz & 31) << 11;
  const z1 = ((iz + 1) & 31) << 11;
  const n00 = y0 + z0;
  const n10 = y1 + z0;
  const n01 = y0 + z1;
  const n11 = y1 + z1;
  let p = table[n00 + x0];
  let q = table[n10 + x0];
  let a = p + (table[n00 + x1] - p) * fx;
  let b = q + (table[n10 + x1] - q) * fx;
  const low = a + (b - a) * fy;
  p = table[n01 + x0];
  q = table[n11 + x0];
  a = p + (table[n01 + x1] - p) * fx;
  b = q + (table[n11 + x1] - q) * fx;
  heardA = (low + (a + (b - a) * fy - low) * fz) / 255;
  p = table[n00 + x0 + 1];
  q = table[n10 + x0 + 1];
  a = p + (table[n00 + x1 + 1] - p) * fx;
  b = q + (table[n10 + x1 + 1] - q) * fx;
  const low2 = a + (b - a) * fy;
  p = table[n01 + x0 + 1];
  q = table[n11 + x0 + 1];
  a = p + (table[n01 + x1 + 1] - p) * fx;
  b = q + (table[n11 + x1 + 1] - q) * fx;
  heardB = (low2 + (a + (b - a) * fy - low2) * fz) / 255;
}

/* ------------------------------------------------------------------ the picture's scratch */

/**
 * A grid of samples: their light in three colours, how much of what is behind it comes through the gas (`pass`), and how
 * much of the stars it hides (`blot`). `fine`: every GRID cells; `broad`: every other one of those, for the great ones.
 */
type Samples = { step: number; gw: number; gh: number; red: Float32Array; green: Float32Array; blue: Float32Array; pass: Float32Array; blot: Float32Array };
const newSamples = (step: number): Samples => ({ step, gw: 0, gh: 0, red: new Float32Array(0), green: new Float32Array(0), blue: new Float32Array(0), pass: new Float32Array(0), blot: new Float32Array(0) });
const fineGas = newSamples(GRID);
const broadGas = newSamples(GRID * 2);
/** Each sample's two tones, side by side: the lower, and the one above it. */
let tones = new Int32Array(0);
let part = new Uint8Array(0);
let hides = new Uint8Array(0);
/** The row of one cloud's gas above the one being worked out. */
let above = new Float32Array(0);
/** A cloud's lobes as the camera has them: right, up, forward, radius squared, how far off squared, first and last row. */
const PER_LOBE = 7;
const seenLobes = new Float64Array(16 * PER_LOBE);
const rowLobes = new Float64Array(16 * 5);
const NO_SKY = new Float32Array(0);
/** What each picture did, for the checks (`cells`: those with gas in reach, lit or not). */
export const CLOUDS_DREW = { samples: 0, clouds: 0, cells: 0, blotted: 0, kept: false };

function sized(samples: Samples, w: number, h: number): void {
  const gw = Math.ceil(w / samples.step) + 3;
  const gh = Math.ceil(h / samples.step) + 3;
  if (samples.gw !== gw || samples.gh !== gh) {
    Object.assign(samples, { gw, gh });
    for (const key of ['red', 'green', 'blue', 'pass', 'blot'] as const) samples[key] = new Float32Array(gw * gh);
  } else for (const key of ['red', 'green', 'blue', 'blot'] as const) samples[key].fill(0);
  samples.pass.fill(1);
}

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (from: number, to: number, v: number): number => {
  const k = clamp01((v - from) / (to - from));
  return k * k * (3 - 2 * k);
};

/** An 8 by 8 ordered dither, 0 to 255. */
const DITHER = (() => {
  let m = [0];
  for (let side = 1; side < 8; side *= 2) {
    const next = new Array<number>(side * side * 4);
    for (let y = 0; y < side; y += 1) {
      for (let x = 0; x < side; x += 1) {
        const v = m[y * side + x] * 4;
        next[y * side * 2 + x] = v;
        next[y * side * 2 + x + side] = v + 2;
        next[(y + side) * side * 2 + x] = v + 3;
        next[(y + side) * side * 2 + x + side] = v + 1;
      }
    }
    m = next;
  }
  return Uint8Array.from(m, (v) => Math.round(((v + 0.5) / 64) * 255));
})();
/**
 * Which of the four samples round it a cell takes its light from (0 to 3), by its place in an 8 by 8 tile: the nearer one the
 * likelier, two small dithers of their own (so the change from one sample to the next is dots too, and not steps).
 */
const JITTER = [0, 2, 3, 1, 1, 3, 2, 0, 2, 0, 1, 3, 3, 1, 0, 2];
const CORNER = Uint8Array.from({ length: 64 }, (_, n) => {
  const [x, y] = [n & 3, (n >> 3) & 3];
  const right = x + JITTER[x + y * 4] >= GRID ? 1 : 0;
  const down = y + JITTER[y + ((x + y * 2 + 1) & 3) * 4] >= GRID ? 2 : 0;
  return right | down;
});

/** A cloud's three colours, as red, green and blue from 0 to 1, for these settings. */
const threeInks = new Float32Array(9);
function inksOf(cloud: Cloud, look: CloudLook): void {
  const { palette, colours } = look;
  for (let n = 0; n < 3; n += 1) {
    let ink: number;
    if (colours === 'rainbow') ink = mix(wheel(cloud.hues[n]), dye(palette, cloud.inks[n]), 0.5);
    else if (colours === 'warm') ink = dye(palette, (['deep-red', 'tangerine', 'daffodil'] as const)[n]);
    else if (colours === 'white') ink = dye(palette, (['ash', 'white', 'white'] as const)[n]);
    else ink = dye(palette, cloud.inks[n]);
    threeInks[n * 3] = (ink & 255) / 255;
    threeInks[n * 3 + 1] = ((ink >>> 8) & 255) / 255;
    threeInks[n * 3 + 2] = ((ink >>> 16) & 255) / 255;
  }
}

/** Which sun of those drawn now is the brightest within 0.8 of a cloud's size of its middle; -1: none. */
export function sunWithin(cloud: Cloud, look: Pick<CloudLook, 'suns' | 'sunColour'>): number {
  if (look.suns === undefined || look.sunColour === undefined) return -1;
  let best = -1;
  let most = 0;
  const reach = cloud.r * 0.8;
  for (let k = 0; k < look.suns.length; k += 1) {
    const sun = look.suns[k];
    const dx = sun.x - cloud.x;
    const dz = sun.z - cloud.z;
    if (dx > reach || dx < -reach || dz > reach || dz < -reach) continue;
    const dy = sun.y - cloud.y;
    if (dx * dx + dy * dy + dz * dz > reach * reach) continue;
    const bright = sun.radius * (0.5 + sun.heat);
    if (bright <= most || look.sunColour(k) === 0) continue;
    best = k;
    most = bright;
  }
  return best;
}

/** The gas as last worked out, and from where: while what is seen has hardly moved it is drawn again as it is (`CloudLook.keep`). */
const last = { clouds: null as readonly Cloud[] | null, x: 0, y: 0, z: 0, fx: 0, fy: 0, fz: 0, rx: 0, ry: 0, rz: 0, focal: 0, w: 0, h: 0, thick: 0, ground: 0, held: 0, colours: '', palette: null as unknown, sky: 0, sun: 0, times: 0 };
/** How many pictures running may be drawn of one working out, and how many cells it may be out by. */
const KEEP = { times: 3, cells: 0.6 };
/** Whether the gas last worked out will do for this picture. */
function stillGood(camera: Camera, w: number, h: number, clouds: readonly Cloud[], look: CloudLook, held: number): boolean {
  const k = last;
  const sky = look.sky === undefined || look.sky === null ? 0 : 1;
  const sun = look.sun === undefined || look.sun === null ? 0 : look.sun.colour;
  const same = k.clouds === clouds && k.w === w && k.h === h && k.thick === look.thick && k.ground === look.ground && k.colours === look.colours && k.palette === look.palette && k.sky === sky && k.sun === sun && Math.abs(k.focal - camera.focal) < 0.1;
  if (look.keep === true && same && k.times < KEEP.times && Math.abs(k.held - held) < 0.02) {
    // How far the sky has turned, and how far the nearest cloud has moved by: in cells.
    const turned = Math.hypot(camera.fx - k.fx, camera.fy - k.fy, camera.fz - k.fz) * camera.focal;
    const rolled = Math.hypot(camera.rx - k.rx, camera.ry - k.ry, camera.rz - k.rz) * w * 0.5;
    let near = Infinity;
    for (const cloud of clouds) {
      const away = Math.hypot(cloud.x - camera.x, cloud.y - camera.y, cloud.z - camera.z);
      near = Math.min(near, Math.max(cloud.r * 0.4, away - cloud.r * 0.5));
    }
    const moved = (Math.hypot(camera.x - k.x, camera.y - k.y, camera.z - k.z) / near) * camera.focal;
    if (turned + moved < KEEP.cells && rolled < KEEP.cells * 2) {
      k.times += 1;
      return true;
    }
  }
  Object.assign(k, { clouds, x: camera.x, y: camera.y, z: camera.z, fx: camera.fx, fy: camera.fy, fz: camera.fz, rx: camera.rx, ry: camera.ry, rz: camera.rz, focal: camera.focal, w, h, thick: look.thick, ground: look.ground, held, colours: look.colours, palette: look.palette, sky, sun, times: 0 });
  return false;
}

type Placed = { cloud: Cloud; right: number; up: number; ahead: number; away: number; x0: number; x1: number; y0: number; y1: number; wide: number; step: number; bend: number };
const placed: Placed[] = [];

/** From which cell to which a ball is on the screen, one way across: `side` cells off its line, `ahead` in front; null: not at all. */
function spanOf(side: number, ahead: number, reach: number, focal: number, size: number): [number, number] | null {
  const off = Math.hypot(side, ahead);
  if (off <= reach) return [0, size];
  const turn = Math.atan2(side, ahead);
  const half = Math.asin(reach / off);
  const edge = Math.atan(size / 2 / focal) + 0.02;
  if (turn - half > edge || turn + half < -edge) return null;
  const at = (a: number) => size / 2 + focal * Math.tan(Math.max(-edge, Math.min(edge, a)));
  return [at(turn - half), at(turn + half)];
}

/**
 * A galaxy's clouds, drawn on what is drawn so far (the far stars, the band, the body): lit ones on the empty cells, dark ones
 * over everything. Says nothing; `CLOUDS_DREW` has what it did.
 */
export function drawClouds(pixels: Uint32Array, w: number, h: number, camera: Camera, clouds: readonly Cloud[], look: CloudLook): void {
  CLOUDS_DREW.samples = CLOUDS_DREW.clouds = CLOUDS_DREW.cells = CLOUDS_DREW.blotted = 0;
  CLOUDS_DREW.kept = false;
  const { focal } = camera;
  const out = Math.hypot(camera.x, camera.y, camera.z);
  // On the way to the far end the cosmos's own picture of it takes over: they go as it comes to twice the oval.
  const size = (look.radius * focal) / Math.max(1, out);
  const held = out <= look.radius ? 1 : smooth(1.5, 4, size / Math.max(1, look.endCells));
  if (look.thick <= 0 || held <= 0 || clouds.length === 0) return;
  const table = cloudNoise();

  // Where each is on the screen; the biggest there kept, as many as there is time for.
  placed.length = 0;
  for (const cloud of clouds) {
    const dx = cloud.x - camera.x;
    const dy = cloud.y - camera.y;
    const dz = cloud.z - camera.z;
    const right = dx * camera.rx + dy * camera.ry + dz * camera.rz;
    const up = dx * camera.ux + dy * camera.uy + dz * camera.uz;
    const ahead = dx * camera.fx + dy * camera.fy + dz * camera.fz;
    const away = Math.hypot(dx, dy, dz);
    if (ahead < -cloud.reach) continue;
    let xs = spanOf(right, ahead, cloud.reach, focal, w);
    let ys = spanOf(-up, ahead, cloud.reach, focal, h);
    // Behind a hole that bends the sky: how much of the bend it has (all of it, as far off as the sky), and how far that moves it.
    let bend = 0;
    if (look.sky !== undefined && look.sky !== null) {
      const { hole } = look.sky;
      const along = dx * hole.ex + dy * hole.ey + dz * hole.ez;
      const past = along - hole.distance;
      bend = past > 0 ? past / (past + hole.distance) : 0;
      if (bend < 0.03) bend = 0;
      if (bend > 0) {
        const off = Math.acos(Math.max(-1, Math.min(1, along / Math.max(1e-6, away)))) - Math.asin(Math.min(1, cloud.reach / away));
        if (off < hole.ring * 5 + hole.edge) [xs, ys] = [[0, w], [0, h]];
        else if (xs !== null && ys !== null) {
          const moved = ((hole.ring * hole.ring) / off) * focal * 1.5;
          [xs, ys] = [[xs[0] - moved, xs[1] + moved], [ys[0] - moved, ys[1] + moved]];
        }
      }
    }
    if (xs === null || ys === null) continue;
    // Its size, whole: what is off the screen's edges counted too.
    const wide = away <= cloud.reach ? Infinity : (cloud.reach * focal) / away;
    if (wide < 1.5) continue;
    placed.push({ cloud, right, up, ahead, away, x0: xs[0], x1: xs[1], y0: ys[0], y1: ys[1], wide, step: GRID, bend });
  }
  placed.sort((a, b) => b.wide - a.wide);
  let spent = 0;
  let kept = 0;
  for (const p of placed) {
    const cells = Math.max(0, Math.min(w, p.x1) - Math.max(0, p.x0)) * Math.max(0, Math.min(h, p.y1) - Math.max(0, p.y0));
    // The great ones, and the middling ones once half the time is spoken for, on the broad grid.
    if (p.wide > COARSE_FROM || (p.wide > COARSE_FROM / 2 && spent + cells / (GRID * GRID) > MOST_SAMPLES / 2)) p.step = GRID * 2;
    const cost = cells / (p.step * p.step);
    if (spent + cost > MOST_SAMPLES) continue;
    spent += cost;
    placed[kept] = p;
    kept += 1;
  }
  placed.length = kept;
  if (kept === 0) return;
  placed.sort((a, b) => b.away - a.away);
  if (stillGood(camera, w, h, clouds, look, held)) {
    CLOUDS_DREW.kept = true;
    blit(pixels, w, h, look.ground, false);
    for (const p of placed) if (p.cloud.stars.length > 0 && p.bend === 0) drawNewborn(pixels, w, h, camera, p, look, held * (1 - stain));
    return;
  }
  sized(fineGas, w, h);
  if (above.length < fineGas.gw) above = new Float32Array(fineGas.gw);
  const broad = placed.findIndex((p) => p.step !== GRID);
  if (broad >= 0) sized(broadGas, w, h);

  // From outside they sink to a stain in the arms, whose stars always show over them; and from within one the stars show through.
  const far = out <= look.radius ? 0 : 1 - smooth(0.45, 1, look.radius / out);
  starsShow = far;
  for (const p of placed) starsShow = Math.max(starsShow, 1 - smooth(0.6, 1.4, p.away / p.cloud.r));
  stain = far;
  const gain = 0.4 + look.thick;
  placed.forEach((p, n) => {
    // A middling one in front of a great one goes on the great one's grid, to be laid over it.
    if (broad >= 0 && n > broad && p.wide > COARSE_FROM / 4) p.step = GRID * 2;
    layCloud(table, p.step === GRID ? fineGas : broadGas, p, w, h, focal, camera, look, gain, held, far);
  });
  if (broad >= 0) layBroad();
  if (look.sun !== undefined && look.sun !== null) layBloom(w, h, camera, look.sun);
  blit(pixels, w, h, look.ground, true);
  for (const p of placed) if (p.cloud.stars.length > 0 && p.bend === 0) drawNewborn(pixels, w, h, camera, p, look, held * (1 - stain));
}

/** One cloud's gas laid over what is there so far. */
function layCloud(table: Uint8Array, samples: Samples, p: Placed, w: number, h: number, focal: number, camera: Camera, look: CloudLook, gain: number, held: number, far: number): void {
  const { cloud } = p;
  const { step, gw, gh, red, green, blue, pass, blot } = samples;
  CLOUDS_DREW.clouds += 1;
  const i0 = Math.max(0, Math.floor(p.x0 / step));
  const i1 = Math.min(gw - 1, Math.ceil(p.x1 / step));
  const j0 = Math.max(0, Math.floor(p.y0 / step));
  const j1 = Math.min(gh - 1, Math.ceil(p.y1 / step));
  const lobes = cloud.lobes.length / 4;
  for (let n = 0; n < lobes; n += 1) {
    const x = cloud.lobes[n * 4];
    const y = cloud.lobes[n * 4 + 1];
    const z = cloud.lobes[n * 4 + 2];
    const r = cloud.lobes[n * 4 + 3];
    const right = p.right + x * camera.rx + y * camera.ry + z * camera.rz;
    const up = p.up + x * camera.ux + y * camera.uy + z * camera.uz;
    const ahead = p.ahead + x * camera.fx + y * camera.fy + z * camera.fz;
    const m = n * PER_LOBE;
    seenLobes[m] = right;
    seenLobes[m + 1] = up;
    seenLobes[m + 2] = ahead;
    seenLobes[m + 3] = r * r;
    seenLobes[m + 4] = right * right + up * up + ahead * ahead;
    const rows = p.bend > 0 ? [0, h] : ahead < -r ? null : spanOf(-up, ahead, r, focal, h);
    seenLobes[m + 5] = rows === null ? Infinity : Math.floor(rows[0] / step);
    seenLobes[m + 6] = rows === null ? -Infinity : Math.ceil(rows[1] / step);
  }
  // Nearer its middle than its size you are in it: it thins, so what you came to see is still seen, and what is close is clear air.
  const inside = 1 - smooth(0.35, 1.15, p.away / cloud.r);
  const about = 1 - smooth(0.9, 1.5, p.away / cloud.r);
  const clear = CLEAR * cloud.r * about;
  // (Its far walls, the thicker for it.)
  const wall = 1 + 0.5 * about + 1.2 * (1 - smooth(0.1, 0.45, p.away / cloud.r));
  const thin = 1 - (1 - WITHIN) * inside;
  const dark = cloud.kind === 'dark';
  // Half its light lost across the galaxy; from outside, counted from the galaxy's near edge.
  const outside = Math.max(0, Math.hypot(camera.x, camera.y, camera.z) - look.radius);
  const light = held * Math.max(0.25, 1 - (0.6 * Math.max(0, p.away - cloud.r - outside)) / (1.2 * look.radius)) * (1 - 0.2 * inside);
  const scale = cloud.fine / cloud.r;
  // How much of the small noise the samples are close enough together to show.
  const texel = (focal * cloud.r) / (Math.max(p.away, cloud.r * 0.6) * cloud.fine * 1.9 * SIDE);
  const small = Math.max(0.35, clamp01((texel * 2.4) / step));
  // A slow stirring.
  const stir = look.clock * 0.004;
  const ox = cloud.at.x + stir;
  const oy = cloud.at.y - stir * 0.6;
  const oz = cloud.at.z + stir * 0.4;
  const fromX = camera.x - cloud.x;
  const fromY = camera.y - cloud.y;
  const fromZ = camera.z - cloud.z;

  // Lit by the brightest sun in it, else by its newborn stars: what faces them is brighter, what is turned away falls into shade.
  const within = dark ? -1 : sunWithin(cloud, look);
  const hot = within < 0 || look.suns === undefined ? cloud.hot : { x: look.suns[within].x - cloud.x, y: look.suns[within].y - cloud.y, z: look.suns[within].z - cloud.z };
  // (A dark one by the galaxy's bright middle.)
  const lampX = dark ? -camera.x : cloud.x + hot.x - camera.x;
  const lampY = dark ? -camera.y : cloud.y + hot.y - camera.y;
  const lampZ = dark ? -camera.z : cloud.z + hot.z - camera.z;
  const hx = lampX * camera.rx + lampY * camera.ry + lampZ * camera.rz;
  const hy = lampX * camera.ux + lampY * camera.uy + lampZ * camera.uz;
  const hf = Math.max(lampX * camera.fx + lampY * camera.fy + lampZ * camera.fz, cloud.r * 0.15);
  const hotX = (w / 2 + (hx / hf) * focal) / step;
  const hotY = (h / 2 - (hy / hf) * focal) / step;
  const hotR = Math.max(3, (cloud.r * 0.8 * focal) / Math.max(hf, cloud.r * 0.6) / step);
  const perHot = 1.6 / (hotR * hotR);
  inksOf(cloud, look);
  const [r0, g0, b0, r1, g1, b1, r2, g2, b2] = threeInks;
  let [sunR, sunG, sunB] = [r2, g2, b2];
  if (within >= 0 && look.sunColour !== undefined) {
    const colour = look.sunColour(within);
    sunR = (colour & 255) / 255;
    sunG = ((colour >>> 8) & 255) / 255;
    sunB = ((colour >>> 16) & 255) / 255;
  }
  // The hollow a sun has blown in it, seen clear round that sun: the sun you follow's (a great one if it is in this cloud or close
  // by, else clear of its planets and no more), else the brightest's there is in it.
  let [sunX, sunY, hollow] = [0, 0, 0];
  const mine = look.sun ?? null;
  const blown = mine ?? (within >= 0 ? look.suns?.[within] : null) ?? null;
  if (blown !== null && (mine !== null || p.bend === 0)) {
    const [sx, sy, sz] = [blown.x - camera.x, blown.y - camera.y, blown.z - camera.z];
    const off = sx * camera.fx + sy * camera.fy + sz * camera.fz;
    if (off > 0) {
      sunX = (w / 2 + ((sx * camera.rx + sy * camera.ry + sz * camera.rz) / off) * focal) / step;
      sunY = (h / 2 - ((sx * camera.ux + sy * camera.uy + sz * camera.uz) / off) * focal) / step;
      const beside = Math.hypot(blown.x - cloud.x, blown.y - cloud.y, blown.z - cloud.z) < cloud.r * HOLLOW.near;
      const system = mine === null ? 0 : (mine.reach * 1.5 * focal) / Math.max(off, mine.reach);
      const great = beside ? (cloud.r * HOLLOW.size * focal) / Math.max(off, p.away) : 0;
      hollow = Math.min(w * (beside ? HOLLOW.most : HOLLOW.least), Math.max(system, great)) / step;
    }
  }
  const hollowTo = hollow * 2.2;
  const facingGain = step === GRID ? 2 : 1.6;
  const { rx, ry, rz, ux, uy, uz, fx, fy, fz } = camera;
  const { bend } = p;
  const skyX = look.sky?.x ?? NO_SKY;
  const skyY = look.sky?.y ?? NO_SKY;
  const skyZ = look.sky?.z ?? NO_SKY;
  const across = (w + 1) >> 1;
  const down = (h + 1) >> 1;
  let worked = 0;
  above.fill(-1);
  for (let j = j0; j <= j1; j += 1) {
    const b = (h / 2 - j * step) / focal;
    let here = 0;
    for (let n = 0; n < lobes; n += 1) {
      const m = n * PER_LOBE;
      if (j < seenLobes[m + 5] || j > seenLobes[m + 6]) continue;
      rowLobes[here] = seenLobes[m];
      rowLobes[here + 1] = seenLobes[m + 1];
      rowLobes[here + 2] = seenLobes[m + 2];
      rowLobes[here + 3] = seenLobes[m + 3];
      rowLobes[here + 4] = seenLobes[m + 4];
      here += 5;
    }
    const bx = fx + b * ux;
    const by = fy + b * uy;
    const bz = fz + b * uz;
    const bb = 1 + b * b;
    const skyRow = Math.min(down - 1, (j * step) >> 1) * across;
    const ty = hotY - j;
    let beside = -1;
    for (let i = i0; i <= i1; i += 1) {
      // The way this sample looks: its way out to the right, up and ahead, and its way in the galaxy.
      let a = (i * step - w / 2) / focal;
      let up1 = b;
      let ahead1 = 1;
      let dx = bx + a * rx;
      let dy = by + a * ry;
      let dz = bz + a * rz;
      let dd = bb + a * a;
      let shown = here;
      if (bend > 0) {
        // Bent: where the hole sends it (nowhere, in its dark).
        const n = skyRow + Math.min(across - 1, (i * step) >> 1);
        const [x, y, z] = [skyX[n], skyY[n], skyZ[n]];
        if (x === 0 && y === 0 && z === 0) shown = 0;
        else {
          const one = (1 - bend) / Math.sqrt(dd);
          dx = dx * one + x * bend;
          dy = dy * one + y * bend;
          dz = dz * one + z * bend;
          a = dx * rx + dy * ry + dz * rz;
          up1 = dx * ux + dy * uy + dz * uz;
          ahead1 = dx * fx + dy * fy + dz * fz;
          dd = dx * dx + dy * dy + dz * dz;
        }
      }
      let through = 0;
      let depths = 0;
      const open = clear * Math.sqrt(dd);
      for (let n = 0; n < shown; n += 5) {
        const k = rowLobes[n] * a + rowLobes[n + 1] * up1 + rowLobes[n + 2] * ahead1;
        const r = rowLobes[n + 3];
        const left = (r - rowLobes[n + 4]) * dd + k * k;
        if (left <= 0) continue;
        const c = Math.sqrt(left);
        const end = k + c;
        if (end <= 0) continue;
        // (No nearer than the clear air reaches; of a lobe all within that, its far part.)
        const air = open < end * FAR_PART ? open : end * FAR_PART;
        const near = k - c > air ? k - c : air;
        const chord = end - near;
        // The line of sight's way through it, over the longest there is, squared: a ball with no hard edge.
        const weight = (wall * chord * chord) / (4 * r * dd);
        through += weight;
        depths += weight * (near + end);
      }
      let d = 0;
      let deep = 0;
      let wisp = 0;
      let lump = 0;
      if (through > 0.015) {
        worked += 1;
        deep = depths / (2 * through * dd);
        const x = (fromX + deep * dx) * scale;
        const y = (fromY + deep * dy) * scale;
        const z = (fromZ + deep * dz) * scale;
        // The great lumps first, read askew, so none of the noise's own lines lie along the galaxy's or the screen's.
        const lx = 0.36 * x + 0.48 * y - 0.8 * z;
        const ly = 0.6 * y - 0.8 * x + 0.1 * z;
        const lz = 0.48 * x + 0.64 * y + 0.6 * z;
        listen(table, lx + ox, ly + oy, lz + oz);
        lump = heardA;
        const lane = heardB;
        const q = 1.5 * through;
        const body = 1 - 1 / (1 + q + 0.5 * q * q);
        if (body * 1.6 > (1 - (0.55 * lump + 0.45)) * 1.1) {
          // They push the small ones about, so these curl.
          const px = lump - 0.5;
          const py = lane - 0.5;
          listen(table, (ly + px * 0.36) * 1.9 + oy, (lz + py * 0.36) * 1.9 + oz, (lx + (px - py) * 0.24) * 1.9 + ox);
          const fineA = 0.5 + (heardA - 0.5) * small;
          const grain = 0.55 * lump + 0.45 * fineA;
          // Eaten from its edges in; then its broad lanes of dust, its dark threads and its bright ones.
          d = body * 1.6 - (1 - grain) * 1.1;
          if (d > 0) {
            d *= 0.6 + 0.7 * fineA;
            d *= 0.2 + 0.8 * smooth(0.12, 0.5, lane);
            d *= 1 - THREADS * small * smooth(0.62, 1, 1 - Math.abs(heardB * 2 - 1));
            wisp = smooth(0.6, 1, 1 - Math.abs(heardA * 2 - 1)) * lump * small;
            d *= 1 + WISPS * wisp;
            if (d > 1.4) d = 1.4;
          } else d = 0;
        }
      }
      let dense = d * thin;
      // Clear round its sun, ragged (its lumps stand into it), and its inner edge alight.
      let edge = 0;
      if (hollow > 0 && dense > 0) {
        const hx2 = (i - sunX) * (i - sunX) + (j - sunY) * (j - sunY);
        if (hx2 < hollowTo * hollowTo) {
          const q = Math.sqrt(hx2) / hollow + (lump - 0.5) * 1.1;
          dense *= smooth(0.75, 1.15, q);
          edge = q < 1 ? smooth(0.7, 1, q) : 1 - smooth(1, 1.75, q);
        }
      }
      // (What is beside it and above it: the last few, so the light falls on its shapes and not on its grain.)
      if (beside < 0) beside = dense;
      const up = above[i] < 0 ? dense : above[i];
      const tx = hotX - i;
      const off2 = tx * tx + ty * ty;
      const facing = (-((dense - beside) * tx + (dense - up) * ty) / Math.sqrt(off2 + 1)) * facingGain;
      beside += (dense - beside) * 0.45;
      above[i] = up + (dense - up) * 0.45;
      if (dense <= 0.01) continue;
      const at = j * gw + i;
      if (dark) {
        const shade = smooth(0.12, 0.42, dense) * Math.min(1, gain) * held * (1 - far);
        // The faintest rust where the galaxy's middle lights it, so it has a shape even on an empty sky.
        const rim = light * (1 - far) * smooth(0.03, 0.5, dense) * Math.max(0, Math.min(0.2, 0.07 + 0.12 * (lump - 0.5) + facing * 0.25));
        const keep = 1 - shade;
        red[at] = red[at] * keep + r0 * rim;
        green[at] = green[at] * keep + g0 * rim;
        blue[at] = blue[at] * keep + b0 * rim;
        pass[at] *= keep;
        blot[at] = 1 - (1 - blot[at]) * keep;
        continue;
      }
      const glow = 1 / (1 + off2 * perHot);
      let thick = dense * gain;
      if (thick > 1.1) thick = 1.1;
      const tint = clamp01(0.62 * d + 0.5 * (lump - 0.5) + 0.2 * wisp);
      let hue = clamp01(tint * 0.85 + glow * 0.4 - 0.12 + facing * 0.3);
      hue -= Math.max(0, hue - 0.4) * far;
      // Its heart, round the sun in it, in that sun's colour.
      const own = Math.max(glow > 0.4 ? 0.55 * smooth(0.4, 1, glow) * (0.4 + 0.6 * tint) : 0, edge * 0.75) * (1 - far);
      const bright = thick * (0.44 + 0.6 * (glow > 0.5 * inside ? glow : 0.5 * inside)) * (1 + Math.max(-0.65, Math.min(0.9, facing))) * (1 + 0.8 * edge) * light;
      const keep = 1 - Math.min(0.8, thick * 0.85);
      const k = hue < 0.5 ? hue * 2 : hue * 2 - 1;
      let r = hue < 0.5 ? r0 + (r1 - r0) * k : r1 + (r2 - r1) * k;
      let g = hue < 0.5 ? g0 + (g1 - g0) * k : g1 + (g2 - g1) * k;
      let bl = hue < 0.5 ? b0 + (b1 - b0) * k : b1 + (b2 - b1) * k;
      r += (sunR - r) * own;
      g += (sunG - g) * own;
      bl += (sunB - bl) * own;
      red[at] = red[at] * keep + r * bright;
      green[at] = green[at] * keep + g * bright;
      blue[at] = blue[at] * keep + bl * bright;
      pass[at] *= keep;
      blot[at] = 1 - (1 - blot[at]) * (1 - 0.4 * (1 - keep) * (1 - inside) * (1 - far));
    }
  }
  CLOUDS_DREW.samples += worked;
}

/** The great clouds' grid laid over the fine one. */
function layBroad(): void {
  const { gw, gh, red, green, blue, pass, blot } = fineGas;
  const wide = broadGas.gw;
  for (let j = 0; j < gh; j += 1) {
    const bj = j >> 1;
    const down = (j & 1) * wide;
    if (bj + 1 >= broadGas.gh) break;
    for (let i = 0; i < gw; i += 1) {
      const bi = i >> 1;
      if (bi + 1 >= wide) break;
      const n0 = bj * wide + bi;
      const n1 = n0 + (i & 1);
      const n2 = n0 + down;
      const n3 = n1 + down;
      const clear = (broadGas.pass[n0] + broadGas.pass[n1] + broadGas.pass[n2] + broadGas.pass[n3]) / 4;
      if (clear >= 0.999) continue;
      const at = j * gw + i;
      red[at] = red[at] * clear + (broadGas.red[n0] + broadGas.red[n1] + broadGas.red[n2] + broadGas.red[n3]) / 4;
      green[at] = green[at] * clear + (broadGas.green[n0] + broadGas.green[n1] + broadGas.green[n2] + broadGas.green[n3]) / 4;
      blue[at] = blue[at] * clear + (broadGas.blue[n0] + broadGas.blue[n1] + broadGas.blue[n2] + broadGas.blue[n3]) / 4;
      pass[at] *= clear;
      blot[at] = 1 - (1 - blot[at]) * (1 - (broadGas.blot[n0] + broadGas.blot[n1] + broadGas.blot[n2] + broadGas.blot[n3]) / 4);
    }
  }
}

/** The gas round the sun followed, as you see it, takes its colour; before its planets it is thin enough that their orbits show through it. */
function layBloom(w: number, h: number, camera: Camera, sun: NonNullable<CloudLook['sun']>): void {
  const { gw, gh, red, green, blue } = fineGas;
  const dx = sun.x - camera.x;
  const dy = sun.y - camera.y;
  const dz = sun.z - camera.z;
  const depth = dx * camera.fx + dy * camera.fy + dz * camera.fz;
  if (depth <= 0) return;
  const sx = (w / 2 + ((dx * camera.rx + dy * camera.ry + dz * camera.rz) / depth) * camera.focal) / GRID;
  const sy = (h / 2 - ((dx * camera.ux + dy * camera.uy + dz * camera.uz) / depth) * camera.focal) / GRID;
  const reach = gw * 0.3;
  const system = Math.min(gw * 0.5, ((sun.reach * camera.focal) / Math.max(depth, sun.reach)) / GRID);
  const wide = Math.max(reach, system * 1.6);
  const cr = (sun.colour & 255) / 255;
  const cg = ((sun.colour >>> 8) & 255) / 255;
  const cb = ((sun.colour >>> 16) & 255) / 255;
  const j1 = Math.min(gh - 1, Math.ceil(sy + wide));
  const i1 = Math.min(gw - 1, Math.ceil(sx + wide));
  for (let j = Math.max(0, Math.floor(sy - wide)); j <= j1; j += 1) {
    for (let i = Math.max(0, Math.floor(sx - wide)); i <= i1; i += 1) {
      const at = j * gw + i;
      const there = Math.max(red[at], green[at], blue[at]);
      if (there <= 0) continue;
      const off2 = (i - sx) * (i - sx) + (j - sy) * (j - sy);
      const d2 = Math.min(1, off2 / (reach * reach));
      const k = (1 - d2) * (1 - d2) * 0.5;
      let lift = there * (1 + 0.5 * k);
      if (system > 4 && lift > THIN) {
        const clear = 1 - smooth(system * 0.8, system * 1.6, Math.sqrt(off2));
        const thinned = lift + (THIN - lift) * clear;
        red[at] *= thinned / lift;
        green[at] *= thinned / lift;
        blue[at] *= thinned / lift;
        lift = thinned;
      }
      red[at] += (cr * lift - red[at]) * k;
      green[at] += (cg * lift - green[at]) * k;
      blue[at] += (cb * lift - blue[at]) * k;
    }
  }
}

/** How far the stars drawn already show over the gas, however bright it is, and how far the gas is but a stain, 0 to 1. */
let starsShow = 0;
let stain = 0;
/** The gas, from its coarse grid to the picture's cells, in dots. */
const STEP_TO = new Int32Array(64);
let stepsFor = 0;
function blit(picture: Uint32Array, w: number, h: number, ground: number, fresh: boolean): void {
  // (Read and written as whole numbers with a sign: a colour is then an ordinary small number to the machine, half the time.)
  const pixels = new Int32Array(picture.buffer, picture.byteOffset, picture.length);
  const { gw, red, green, blue, blot } = fineGas;
  const room = red.length;
  if (part.length !== room) {
    tones = new Int32Array(room * 2);
    part = new Uint8Array(room);
    hides = new Uint8Array(room);
  }
  const dim = 1 - (1 - STAIN.light) * stain;
  const brightest = BRIGHTEST - (BRIGHTEST - STAIN.most) * stain;
  const over = starsShow * 256;
  const range = TONES + 2.2 * stain;
  const gr = ground & 255;
  const gg = (ground >>> 8) & 255;
  const gb = (ground >>> 16) & 255;
  for (let n = 0; n < room && fresh; n += 1) {
    hides[n] = blot[n] * 255;
    const r = red[n];
    const g = green[n];
    const b = blue[n];
    const most = r > g ? (r > b ? r : b) : g > b ? g : b;
    if (most < 0.02) {
      tones[n * 2] = 0;
      tones[n * 2 + 1] = 0;
      part[n] = 0;
      continue;
    }
    // Thin gas is single dots with the sky between them; past the second tone every cell of it is lit. Its brightest is held back.
    const held = ((most * 1.25) / (1 + 0.5 * most)) * dim;
    const level = (held > brightest ? brightest : held) * TONES;
    const low = level < SPARSE ? 0 : level | 0;
    part[n] = level < SPARSE ? (level / SPARSE) * 255 : (level - low) * 255;
    // Its colour at full strength, less the ground: each tone is so far from the ground to it.
    const lift = 255 / most;
    const dr = (r * lift - gr) / range;
    const dg = (g * lift - gg) / range;
    const db = (b * lift - gb) / range;
    tones[n * 2] = low === 0 ? 0 : (0xff000000 | (((gb + db * low) | 0) << 16) | (((gg + dg * low) | 0) << 8) | ((gr + dr * low) | 0)) | 0;
    const high = low === 0 ? SPARSE : low + 1;
    tones[n * 2 + 1] = (0xff000000 | (((gb + db * high) | 0) << 16) | (((gg + dg * high) | 0) << 8) | ((gr + dr * high) | 0)) | 0;
  }
  // Dark gas is darker than a tinted ground; on a black one it is the ground.
  const deep = gr + gg + gb > 60 ? mix(0xff000000, ground, 0.5) | 0 : 0;
  // Which sample each cell of the tile takes its light from, as a step in the grid.
  if (stepsFor !== gw) {
    stepsFor = gw;
    for (let n = 0; n < 64; n += 1) STEP_TO[n] = (CORNER[n] & 1) + (CORNER[n] >> 1) * gw;
  }
  const across = Math.ceil(w / GRID);
  const down = Math.ceil(h / GRID);
  let cells = 0;
  let blotted = 0;
  for (let j = 0; j < down; j += 1) {
    const rows = Math.min(GRID, h - j * GRID);
    for (let i = 0; i < across; i += 1) {
      const n = j * gw + i;
      const lit = (tones[n * 2 + 1] | tones[n * 2 + 3] | tones[(n + gw) * 2 + 1] | tones[(n + gw) * 2 + 3]) !== 0;
      const hid = (hides[n] | hides[n + 1] | hides[n + gw] | hides[n + gw + 1]) > 3;
      if (!lit && !hid) continue;
      const left = i * GRID;
      const columns = w - left < GRID ? w - left : GRID;
      for (let y = 0; y < rows; y += 1) {
        let at = (j * GRID + y) * w + left;
        for (let place = ((j & 1) << 5) | (y << 3) | ((i & 1) << 2), end = place + columns; place < end; place += 1, at += 1) {
          const s = n + STEP_TO[place];
          const dot = DITHER[place];
          // (The higher tone where the dither's dot is under its part: worked out, not asked, which is twice as fast.)
          const c = tones[(s << 1) + ((dot - part[s]) >>> 31)];
          const was = pixels[at];
          if (was === 0) {
            pixels[at] = c === 0 && hid && deep !== 0 && hides[s] * 1.6 - 153 > dot ? deep : c;
            continue;
          }
          // A star stays but for where the gas hides it, or is brighter than it.
          if (hides[s] > dot) pixels[at] = c === 0 && deep !== 0 && hides[s] * 1.6 - 153 > dot ? deep : c;
          else if (c !== 0 && dot >= over && (was & 255) + ((was >>> 8) & 255) + ((was >>> 16) & 255) < (c & 255) + ((c >>> 8) & 255) + ((c >>> 16) & 255)) pixels[at] = c;
          else continue;
          blotted += 1;
        }
      }
      if (lit) cells += rows * columns;
    }
  }
  CLOUDS_DREW.cells = cells;
  CLOUDS_DREW.blotted = blotted;
}

/** A lit cloud's newborn stars: single cells, hot and pale, close together at its heart. */
function drawNewborn(pixels: Uint32Array, w: number, h: number, camera: Camera, p: Placed, look: CloudLook, held: number): void {
  if (held < 0.05) return;
  const { cloud } = p;
  const white = look.colours === 'rainbow' || look.colours === 'sky' ? dye(look.palette, 'white') : dye(look.palette, 'vellum');
  const ink = look.colours === 'rainbow' ? wheel(cloud.hues[2]) : dye(look.palette, cloud.inks[2]);
  const light = held * Math.max(0.4, 1 - p.away / (2.4 * look.radius)) * Math.min(1, look.thick * 2);
  for (let n = 0; n < cloud.stars.length; n += 4) {
    const right = p.right + cloud.stars[n] * camera.rx + cloud.stars[n + 1] * camera.ry + cloud.stars[n + 2] * camera.rz;
    const up = p.up + cloud.stars[n] * camera.ux + cloud.stars[n + 1] * camera.uy + cloud.stars[n + 2] * camera.uz;
    const ahead = p.ahead + cloud.stars[n] * camera.fx + cloud.stars[n + 1] * camera.fy + cloud.stars[n + 2] * camera.fz;
    if (ahead < 120) continue;
    const x = Math.floor(w / 2 + (right / ahead) * camera.focal);
    const y = Math.floor(h / 2 - (up / ahead) * camera.focal);
    if (x < 1 || x >= w - 1 || y < 1 || y >= h - 1) continue;
    const tone = cloud.stars[n + 3];
    const flicker = 0.85 + 0.15 * Math.sin(look.clock * (0.8 + tone * 2) + tone * 40);
    pixels[y * w + x] = mix(look.ground, mix(ink, white, 0.35 + 0.65 * tone), (0.5 + 0.5 * tone) * flicker * light);
  }
}
