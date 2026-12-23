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
import { lobesOf, WISPS as NEAR, type Wisps } from './wisps';
import { GASLIGHT as GL, lightAt, newNovaAt, newSunLight, newSunSet, novaAt, pickSuns, type Novas } from './gaslight';
import { flowAt, newFlow, wakeClearAt, type Wake } from './gasflow';
import { cloudSeen, GAS, looking, newbornInk, wispSeen } from '../seeing/looking';
import { eyeOf } from '../seeing/layers';

import { awayBy, farNow } from './faraway';

type DyeName = (typeof DYES)[number];

/** `lit`: rose and ember, where stars are being made; `blue`: light thrown back by hot clusters; `dark`: no light, it blots out what is behind it. */
export type CloudKind = 'lit' | 'blue' | 'dark';

export type Cloud = {
  readonly kind: CloudKind;
  /** One the SKY dial adds past 50: the galaxy's own are given the picture's samples first. */
  readonly extra?: boolean;
  /** Not bent round a hole: one so small that working the whole screen for it (as a bent one behind the hole is) would crowd the rest out (`deadshells.ts`). */
  readonly unbent?: boolean;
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
  /** LIVING SKY part 2: how rich the place it lies in is, 0.35 to 1, so how thick and bright it is (none given: 1). */
  readonly strength?: number;
  /** How much of its young gas the galaxy must still have for it to be there (`cloudsAt`; none given: always). */
  readonly rank?: number;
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
  /** The viewer's own clock, for what comes and goes as they move, if not `clock` (which stands when time does). */
  own?: number;
  /** Pictures that run on from one another: the gas may be drawn again as it was while what is seen has hardly moved (the site's). */
  keep?: boolean;
  /** The galaxy's radius, and how big the oval it ends as is, in cells: they fade out on the way there. */
  radius: number;
  endCells: number;
  /** The sun followed, and how far its planets go: the gas round it, as you see it, takes its colour, and thins before its planets. */
  sun?: { x: number; y: number; z: number; reach: number; colour: number } | null;
  /** The galaxy's suns, and the colour each is drawn in now (0: not shown): the four nearest a cloud light it, each round its own place in its own colour (LIVING SKY part 6); the brightest in it blows its hollow. */
  suns?: ReadonlyArray<{ readonly x: number; readonly y: number; readonly z: number; readonly radius: number; readonly heat: number }>;
  sunColour?: (k: number) => number;
  /**
   * The galaxy's giant hole, where it bends the sky (`./grand.ts`): the way each cell of every other row shows (`skyX`, `skyY`,
   * `skyZ`, as `skyFrom` works them out; all noughts: the dark), and the hole. Clouds behind it are bent round it.
   */
  sky?: { x: Float32Array; y: Float32Array; z: Float32Array; hole: { readonly ex: number; readonly ey: number; readonly ez: number; readonly distance: number; readonly ring: number; readonly edge: number } } | null;
  /** LIVING SKY part 6: the novas lighting the gas (`./gaslight.ts`; `sim.ts` starts and steps them). A cloud a shell is in is worked afresh each picture. */
  novas?: Novas | null;
  /**
   * LIVING SKY part 7 (`./gasflow.ts`; `sim.ts` steps the wake): the cloud you are in or nearest streams slowly along its arm (by
   * `clock`), and the camera's last places (`wake`) stay clear as its own hollow does, filling in. `moving` false (motion off): neither.
   */
  flow?: { wake: Wake; moving: boolean } | null;
  /** The governor's share of `MOST_SAMPLES` (`skydial.ts` `shedOf`); omit for all. */
  samples?: number;
  /** Over NEBULAE's clouds (`./nebula/live.ts`): what hides them dims them evenly and lights add, as theirs do; in dots it would leave them full of black specks. */
  soft?: boolean;
  /** LIVING SKY: a cloud the samples have no room for goes out, and comes back, over `CLOUD_FADE` seconds, not in one picture (OMEGA's). */
  fade?: boolean;
  /**
   * Whose picture this is (the sky's `StarState`): what the fades and the kept gas remember is of one sky and one visit, so a new
   * one begins from nothing, not from where the last visit's clouds were. Omit it and nothing is forgotten (a drawing with no visits).
   */
  owner?: object;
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
/** From far outside the galaxy a cloud is a stain of its own hue in the arm: how much of its light is left, its brightest there,
 * and how much deeper its ink is (its colour away from white, by so much again: so it is not grey). */
const STAIN = { light: 0.6, most: 0.26, ink: 1.2 };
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
 * much of the stars it hides (`blot`); `near`: one over how far off the gas is, by as much as each cloud there shows. `fine`: every GRID cells; `broad`: every other one of those, for the great ones.
 */
type Samples = { step: number; gw: number; gh: number; red: Float32Array; green: Float32Array; blue: Float32Array; pass: Float32Array; blot: Float32Array; near: Float32Array };
const newSamples = (step: number): Samples => ({ step, gw: 0, gh: 0, red: new Float32Array(0), green: new Float32Array(0), blue: new Float32Array(0), pass: new Float32Array(0), blot: new Float32Array(0), near: new Float32Array(0) });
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
/** What each picture did, for the checks (`cells`: those with gas in reach, lit or not; `flowed`: samples of the streaming cloud worked out). */
export const CLOUDS_DREW = { samples: 0, clouds: 0, cells: 0, blotted: 0, kept: false, flowed: 0 };

function sized(samples: Samples, w: number, h: number): void {
  const gw = Math.ceil(w / samples.step) + 3;
  const gh = Math.ceil(h / samples.step) + 3;
  if (samples.gw !== gw || samples.gh !== gh) {
    Object.assign(samples, { gw, gh });
    for (const key of ['red', 'green', 'blue', 'pass', 'blot', 'near'] as const) samples[key] = new Float32Array(gw * gh);
  } else for (const key of ['red', 'green', 'blue', 'blot', 'near'] as const) samples[key].fill(0);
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
/** Which cells the gas hides first, where it hides what is behind it: another order, or thin gas would hide the body's haze (its dots are in DITHER's lowest places) and no star. */
const HIDE = (() => {
  const inHaze = (n: number): boolean => ((n >> 3) & 1) === 0 && (n & 1) === ((n >> 4) & 1);
  const places = Array.from({ length: 64 }, (_, n) => n).sort((a, b) => DITHER[a] - DITHER[b]);
  const hazy = places.filter(inHaze);
  const other = places.filter((n) => !inHaze(n));
  const out = new Uint8Array(64);
  for (let k = 0; k < 64; k += 1) out[k % 4 === 2 ? hazy[k >> 2] : other[k - ((k + 2) >> 2)]] = Math.round(((k + 0.5) / 64) * 255);
  return out;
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
/** LIVING SKY part 6: the suns lighting the cloud being laid, their colours (red, green, blue, 0 to 1, each), and what they and the novas do at a sample. */
const litBy = newSunSet();
const litInks = new Float32Array(GL.most * 3);
const sunLight = newSunLight();
const novaHere = newNovaAt();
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
const last = { clouds: null as readonly Cloud[] | null, x: 0, y: 0, z: 0, fx: 0, fy: 0, fz: 0, rx: 0, ry: 0, rz: 0, ux: 0, uy: 0, uz: 0, focal: 0, w: 0, h: 0, thick: 0, ground: 0, held: 0, colours: '', palette: null as unknown, sky: 0, sun: 0, times: 0 };
/** How many pictures running may be drawn of one working out, and how many cells it may be out by. */
const KEEP = { times: 3, cells: 0.6 };
/**
 * SHARED OUT (the site's pictures, which run on from one another): when the gas must be worked out again, it is over so many
 * pictures, a part of it in each, so none of them waits for all of it. Till the new is done the old is drawn, each little
 * square of it moved to where that gas is seen from now (`movedBy`): by so many cells at the most, and while the camera has
 * gone no more than that share of the way to the nearest gas; past that, all of it is worked out at once.
 */
export const SHARE = { on: true, pictures: 4, cells: 96, way: 0.35 };

/** Whether the gas last worked out is of the same clouds, in the same colours. */
function alike(camera: Camera, w: number, h: number, clouds: readonly Cloud[], look: CloudLook, held: number): boolean {
  const k = last;
  const sky = look.sky === undefined || look.sky === null ? 0 : 1;
  const sun = look.sun === undefined || look.sun === null ? 0 : look.sun.colour;
  return k.clouds === clouds && k.w === w && k.h === h && k.thick === look.thick && k.ground === look.ground && k.colours === look.colours && k.palette === look.palette && k.sky === sky && k.sun === sun && Math.abs(k.focal - camera.focal) < 0.1 && Math.abs(k.held - held) < 0.02 && !shellIn(look.novas, clouds);
}

/** Whether a nova's shell (LIVING SKY part 6) is passing through any of the clouds: then the gas is worked afresh each picture till it has gone. */
function shellIn(novas: Novas | null | undefined, clouds: readonly Cloud[]): boolean {
  if (novas === undefined || novas === null) return false;
  for (const v of novas.list) {
    if (v.age >= GL.life) continue;
    const radius = GL.speed * v.age;
    for (const c of clouds) {
      const d = Math.hypot(c.x - v.x, c.y - v.y, c.z - v.z);
      if (d < radius + GL.thick / 2 + c.reach && d > radius - GL.thick / 2 - c.reach) return true;
    }
  }
  return false;
}

/** How far each little square of the gas last worked out is from where it is seen now, in cells (`movedBy`); and, for each of its samples, one over how far off its gas is. */
let shiftX = new Int8Array(0);
let shiftY = new Int8Array(0);
let nearness = new Float32Array(0);
let nearest = 0;
/** How the view has moved since the gas was last worked out: hardly, or so far that it is drawn moved, or too far. */
function movedBy(camera: Camera, w: number, h: number, clouds: readonly Cloud[]): 'hardly' | 'moved' | 'too far' {
  const k = last;
  const { focal } = camera;
  // How far the sky has turned, and how far the nearest cloud has moved by: in cells.
  const turned = Math.hypot(camera.fx - k.fx, camera.fy - k.fy, camera.fz - k.fz) * focal;
  const rolled = Math.hypot(camera.rx - k.rx, camera.ry - k.ry, camera.rz - k.rz) * w * 0.5;
  let near = Infinity;
  for (const cloud of clouds) {
    const away = Math.hypot(cloud.x - camera.x, cloud.y - camera.y, cloud.z - camera.z);
    near = Math.min(near, Math.max(cloud.r * 0.4, away - cloud.r * 0.5));
  }
  const way = Math.hypot(camera.x - k.x, camera.y - k.y, camera.z - k.z);
  const moved = (way / near) * focal;
  if (turned + moved < KEEP.cells && rolled < KEEP.cells * 2) return 'hardly';
  if (!SHARE.on || way * nearest > SHARE.way) return 'too far';
  // Each square's middle, as the old camera saw the gas that is there.
  const turn = (ax: number, ay: number, az: number): [number, number, number, number] => [
    ax * camera.rx + ay * camera.ry + az * camera.rz,
    ax * camera.ux + ay * camera.uy + az * camera.uz,
    ax * camera.fx + ay * camera.fy + az * camera.fz,
    ax * (camera.x - k.x) + ay * (camera.y - k.y) + az * (camera.z - k.z),
  ];
  const [xa, xb, xc, xd] = turn(k.rx, k.ry, k.rz);
  const [ya, yb, yc, yd] = turn(k.ux, k.uy, k.uz);
  const [za, zb, zc, zd] = turn(k.fx, k.fy, k.fz);
  const across = Math.ceil(w / GRID);
  const down = Math.ceil(h / GRID);
  const { gw } = fineGas;
  if (shiftX.length !== across * down) {
    shiftX = new Int8Array(across * down);
    shiftY = new Int8Array(across * down);
  }
  for (let j = 0, n = 0; j < down; j += 1) {
    const b = (h / 2 - (j + 0.5) * GRID) / focal;
    for (let i = 0; i < across; i += 1, n += 1) {
      const a = ((i + 0.5) * GRID - w / 2) / focal;
      const q = nearness[j * gw + i];
      const ahead = za * a + zb * b + zc + zd * q;
      if (ahead < 0.2) return 'too far';
      const x = (focal * (xa * a + xb * b + xc + xd * q)) / ahead + w / 2 - (i + 0.5) * GRID;
      const y = h / 2 - (focal * (ya * a + yb * b + yc + yd * q)) / ahead - (j + 0.5) * GRID;
      if (x > SHARE.cells || x < -SHARE.cells || y > SHARE.cells || y < -SHARE.cells) return 'too far';
      shiftX[n] = Math.round(x);
      shiftY[n] = Math.round(y);
    }
  }
  return 'moved';
}

/** The gas being worked out: from where, and how far on it is (`cloud`, and the `row` of it to go on from; -1: not begun). */
const making = { on: false, camera: {} as Camera, w: 0, h: 0, look: {} as CloudLook, clouds: null as readonly Cloud[] | null, placed: [] as Placed[], cloud: 0, row: -1, part: 0, spent: 0, held: 0, far: 0, shows: 0, broad: false };
/** How many samples have been worked out for this picture (a row begun counting as a few), of how many it may; and in the whole of the last working out. */
let looked = 0;
let allowed = Infinity;
let lastSpent = 0;
/** How much of each cloud the gas last worked out holds (its `show`), and how far a fade may get from it before the gas is worked out again. */
const LAID_STEP = 0.04;
let laid = new Map<object, number>();
let laying = new Map<object, number>();
/** LIVING SKY part 7: the cloud that streams and keeps the wake (`begin`), and its flow at a sample. */
let flowing: Cloud | null = null;
const flowNow = newFlow();

/** The gas begun on, as it is seen from here. */
function begin(camera: Camera, w: number, h: number, clouds: readonly Cloud[], look: CloudLook, held: number, far: number): void {
  sized(fineGas, w, h);
  if (above.length < fineGas.gw) above = new Float32Array(fineGas.gw);
  const broad = placed.findIndex((p) => p.step !== GRID);
  if (broad >= 0) sized(broadGas, w, h);
  let shows = far;
  let all = 0;
  placed.forEach((p, n) => {
    shows = Math.max(shows, 1 - smooth(0.6, 1.4, p.away / p.cloud.r));
    // A middling one in front of a great one goes on the great one's grid, to be laid over it.
    if (broad >= 0 && n > broad && p.wide > COARSE_FROM / 4) p.step = GRID * 2;
    all += ((Math.min(w, p.x1) - Math.max(0, p.x0)) * (Math.min(h, p.y1) - Math.max(0, p.y0))) / (p.step * p.step);
  });
  // As much as the last working out had (the first: as much as their boxes on the screen), shared out; the last of its pictures
  // has the gas to make into colours too.
  const part = Math.ceil((lastSpent > 0 ? lastSpent : all) / Math.max(0.5, SHARE.pictures - 0.5));
  // LIVING SKY part 7: the one cloud that streams and keeps the wake, the one you are in or nearest.
  flowing = null;
  if (look.flow !== undefined && look.flow !== null) {
    let best = Infinity;
    for (const p of placed) if (p.away - p.cloud.reach < best) [best, flowing] = [p.away - p.cloud.reach, p.cloud];
  }
  laying = new Map(placed.map((p) => [p.cloud.lobes, p.show]));
  Object.assign(making, { on: true, camera: { ...camera }, w, h, look, clouds, placed: placed.slice(), cloud: 0, row: -1, part, spent: 0, held, far, shows, broad: broad >= 0 });
}

/** As much more of it as `room` samples make; true when that is all, and it is what is drawn from now on. */
function goOn(room: number): boolean {
  const { camera, w, h, look, held, far } = making;
  const table = cloudNoise();
  const gain = 0.4 + look.thick;
  looked = 0;
  allowed = room;
  while (making.cloud < making.placed.length) {
    const p = making.placed[making.cloud];
    making.row = layCloud(table, p.step === GRID ? fineGas : broadGas, p, w, h, camera.focal, camera, look, gain * (p.cloud.strength ?? 1) * p.show, held, far, making.row);
    if (making.row < 0) making.cloud += 1;
    if (making.row >= 0 || (looked >= allowed && making.cloud < making.placed.length)) {
      making.spent += looked;
      return false;
    }
  }
  making.on = false;
  laid = laying;
  lastSpent = making.spent + looked;
  if (making.broad) layBroad();
  if (look.sun !== undefined && look.sun !== null && looking() === null) layBloom(w, h, camera, look.sun);
  // From outside they sink to a stain in the arms, whose stars always show over them; and from within one the stars show through.
  starsShow = making.shows;
  stain = far;
  toneUp(look.ground);
  const sky = look.sky === undefined || look.sky === null ? 0 : 1;
  const sun = look.sun === undefined || look.sun === null ? 0 : look.sun.colour;
  const { x, y, z, fx, fy, fz, rx, ry, rz, ux, uy, uz, focal } = camera;
  Object.assign(last, { clouds: making.clouds, x, y, z, fx, fy, fz, rx, ry, rz, ux, uy, uz, focal, w, h, thick: look.thick, ground: look.ground, held, colours: look.colours, palette: look.palette, sky, sun, times: 0 });
  return true;
}

type Placed = { cloud: Cloud; right: number; up: number; ahead: number; away: number; x0: number; x1: number; y0: number; y1: number; wide: number; step: number; bend: number; show: number };
const placed: Placed[] = [];

/** How long a cloud takes to go out or come in when the samples run out or come free (seconds), and how much bigger another must be to take its room. */
const CLOUD_FADE = 1.5;
const HOLD = 1.25;
/** How much of each cloud is shown (0 to 1; by its lobes, which every copy of it shares), which had room last, and where and when that was. */
let SHOWN = new WeakMap<object, number>();
let ROOM = new WeakSet<object>();
const shownAt = { clock: 0, x: 0, y: 0, z: 0 };
/** Whose picture the fades and the kept gas above and below are of (`CloudLook.owner`). */
let remembered: object | null = null;
/** A new sky or visit: every cloud's fade, who had room, the picture just before and the gas kept from it, all forgotten (as `novasHeld` is). */
function forgetClouds(): void {
  SHOWN = new WeakMap();
  ROOM = new WeakSet();
  Object.assign(shownAt, { clock: -Infinity, x: 0, y: 0, z: 0 });
  laid = new Map();
  laying = new Map();
  last.clouds = null;
  last.times = 0;
  making.on = false;
  making.cloud = 0;
  making.row = -1;
  making.placed.length = 0;
}
/** The clouds the last picture had on the screen, and how much of each (`show`): read by the flight's meter. */
export const cloudsShown = (): ReadonlyArray<{ readonly cloud: Cloud; readonly show: number; readonly x0: number; readonly x1: number; readonly y0: number; readonly y1: number }> => placed;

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

/** The screen a cloud's lobes cover, across and down (null: none of them is seen), from its middle's place before the camera. */
function lobeSpans(cloud: Cloud, right: number, up: number, ahead: number, camera: Camera, w: number, h: number): [[number, number] | null, [number, number] | null] {
  let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity];
  for (let n = 0; n < cloud.lobes.length; n += 4) {
    const [x, y, z, r] = [cloud.lobes[n], cloud.lobes[n + 1], cloud.lobes[n + 2], cloud.lobes[n + 3]];
    const lr = right + x * camera.rx + y * camera.ry + z * camera.rz;
    const lu = up + x * camera.ux + y * camera.uy + z * camera.uz;
    const la = ahead + x * camera.fx + y * camera.fy + z * camera.fz;
    if (la < -r) continue;
    const xs = spanOf(lr, la, r, camera.focal, w);
    const ys = spanOf(-lu, la, r, camera.focal, h);
    if (xs === null || ys === null) continue;
    [x0, x1, y0, y1] = [Math.min(x0, xs[0]), Math.max(x1, xs[1]), Math.min(y0, ys[0]), Math.max(y1, ys[1])];
  }
  return x0 === Infinity ? [null, null] : [[x0, x1], [y0, y1]];
}

/** A cloud goes when its galaxy's gas is `GOES` under its rank (as a share of the rank), fading over the `FADE` of gas before that; the least strength a cloud is drawn at; the share of its dust a galaxy always keeps. */
const GOES = 0.15;
const FADE = 0.2;
const WEAKEST = 0.35;
const DUST_KEEPS = 0.5;
const shownNow = { from: null as readonly Cloud[] | null, gas: -1, young: -1, factor: -1, list: [] as readonly Cloud[] };
/**
 * LIVING SKY part 2: of a galaxy's clouds, those the gas it has left still holds, as strong as it leaves them. `gas` and `young`
 * are the shares of its young gas and young blue gas left, 0 to 1 (`cyclical/field.ts`'s `gasValues`): a lit cloud is there while
 * `gas` is at its rank, a blue one while `young` is, a dark one always (the dust outlasts the gas: never under half). Each is as
 * strong as its place is now (its strength times the share, never under `WEAKEST`) and fades over the `FADE` of gas before it goes,
 * so none pops. The same list while the shares are the same to a 64th, so the gas already worked out is kept.
 */
export function cloudsAt(clouds: readonly Cloud[], gas: number, young: number, factor = 1, more?: () => readonly Cloud[]): readonly Cloud[] {
  const g = Math.round(Math.max(0, Math.min(1, gas)) * 64) / 64;
  const y = Math.round(Math.max(0, Math.min(1, young)) * 64) / 64;
  // The SKY dial (`skydial.ts` `cloudsFactor`): under 1 the last of them go, over 1 the extra ones (`more`) come, each fading at the line.
  const f = Math.round(Math.max(0, factor) * 64) / 64;
  if (shownNow.from === clouds && shownNow.gas === g && shownNow.young === y && shownNow.factor === f) return shownNow.list;
  if (g >= 1 && y >= 1 && f === 1) return clouds;
  const list: Cloud[] = [];
  const own = clouds.length;
  const extra = f > 1 && more !== undefined ? more() : [];
  for (let n = 0; n < own + extra.length; n += 1) {
    const cloud = n < own ? clouds[n] : extra[n - own];
    const line = n < own ? f * own - n : (f - 1) * own - (n - own);
    const dial = Math.max(0, Math.min(1, line));
    if (dial <= 0) continue;
    const rank = cloud.rank ?? 0;
    const have = cloud.kind === 'blue' ? y : cloud.kind === 'dark' ? (g > 0 ? Math.max(DUST_KEEPS, g) : 0) : g;
    const end = rank * (1 - GOES);
    const fade = have <= 0 ? 0 : cloud.kind === 'dark' || rank <= 0 ? 1 : Math.min(1, (have - end) / (Math.min(1, end + FADE) - end));
    if (fade <= 0) continue;
    const strength = cloud.strength ?? 1;
    const now = Math.max(Math.min(strength, WEAKEST), strength * have) * fade * dial;
    list.push(now === strength ? cloud : { ...cloud, strength: now });
  }
  Object.assign(shownNow, { from: clouds, gas: g, young: y, factor: f, list });
  return list;
}

/**
 * NIGHT SKY (`./faraway.ts`): the clouds drawn away with everything far. A cloud is a soft thing of no one size, so it draws off by
 * the root here rather than the whole way: the great ones are left as small soft patches. The same list while nothing has moved.
 */
const CLOUD_OFF = 0.42;
const offNow = { from: null as readonly Cloud[] | null, along: 0, x: 0, y: 0, z: 0, list: [] as readonly Cloud[] };
export function drawnOff(clouds: readonly Cloud[], camera: Camera): readonly Cloud[] {
  const { along } = farNow;
  if (along <= 0) return clouds;
  // (From where the camera was when they were last moved, till it has gone far enough to tell: they are kept while it stands.)
  if (offNow.from === clouds && offNow.along === along && Math.hypot(camera.x - offNow.x, camera.y - offNow.y, camera.z - offNow.z) < 2) return offNow.list;
  const { x, y, z } = camera;
  const moved = (c: Cloud): Cloud => {
    const off = Math.hypot(c.x - x, c.y - y, c.z - z);
    const by = awayBy(along, off) ** CLOUD_OFF;
    // (The one you are in, or by the edge of: by how far in, so none comes or goes at a line.)
    const left = c.kind === 'dark' ? Math.max(0, 1 - 3 * along) : 1 - along * (1 - smooth(c.r, c.r * 1.3, off));
    return { ...c, strength: (c.strength ?? 1) * left, x: x + (c.x - x) * by, y: y + (c.y - y) * by, z: z + (c.z - z) * by };
  };
  Object.assign(offNow, { from: clouds, along, x, y, z, list: clouds.map(moved).filter((c) => (c.strength as number) > 0) });
  return offNow.list;
}

/**
 * A galaxy's clouds, drawn on what is drawn so far (the far stars, the band, the body): lit ones on the empty cells, dark ones
 * over everything. Says nothing; `CLOUDS_DREW` has what it did.
 */
export function drawClouds(pixels: Uint32Array, w: number, h: number, camera: Camera, near: readonly Cloud[], look: CloudLook): void {
  const clouds = drawnOff(near, camera);
  CLOUDS_DREW.samples = CLOUDS_DREW.clouds = CLOUDS_DREW.cells = CLOUDS_DREW.blotted = CLOUDS_DREW.flowed = 0;
  CLOUDS_DREW.kept = false;
  if (look.owner !== undefined && look.owner !== remembered) {
    forgetClouds();
    remembered = look.owner;
  }
  const { focal } = camera;
  const out = Math.hypot(camera.x, camera.y, camera.z);
  // On the way to the far end the cosmos's own picture of it takes over: they go as it comes to twice the oval.
  const size = (look.radius * focal) / Math.max(1, out);
  const held = out <= look.radius ? 1 : smooth(1.5, 4, size / Math.max(1, look.endCells));
  if (look.thick <= 0 || held <= 0 || clouds.length === 0) return;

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
    // Close to, its round outline is much of the screen, all of it within its reach: what of it is seen is where its lobes are,
    // and none of a cloud whose lobes are all behind you (else, at a heart among its veils, those near took all the time and
    // the clouds ahead, and those the hole bends round it, went).
    if (away <= cloud.reach * 2) [xs, ys] = lobeSpans(cloud, right, up, ahead, camera, w, h);
    // Behind a hole that bends the sky: how much of the bend it has (all of it, as far off as the sky), and how far that moves it.
    let bend = 0;
    if (look.sky !== undefined && look.sky !== null && cloud.unbent !== true) {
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
    placed.push({ cloud, right, up, ahead, away, x0: xs[0], x1: xs[1], y0: ys[0], y1: ys[1], wide, step: GRID, bend, show: 1 });
  }
  // The galaxy's own first, so turning the SKY dial up never takes one away; then the biggest (with a fade, one that had room
  // keeps it till another is well bigger, so two of a size do not take it from each other picture by picture).
  const fade = look.fade === true;
  const size_ = (p: Placed): number => p.wide * (fade && ROOM.has(p.cloud.lobes) ? HOLD : 1);
  placed.sort((a, b) => Number(a.cloud.extra === true) - Number(b.cloud.extra === true) || size_(b) - size_(a));
  // What there is to fade from: the picture just before. None for a still picture, after a gap, or where the camera has jumped.
  const own = look.own ?? look.clock;
  const dt = own - shownAt.clock;
  const onward = fade && dt > 0 && dt < 0.5 && Math.hypot(camera.x - shownAt.x, camera.y - shownAt.y, camera.z - shownAt.z) < look.radius * 0.05;
  if (fade) Object.assign(shownAt, { clock: own, x: camera.x, y: camera.y, z: camera.z });
  const most = MOST_SAMPLES * (look.samples ?? 1);
  let spent = 0;
  let kept = 0;
  for (const p of placed) {
    const cells = Math.max(0, Math.min(w, p.x1) - Math.max(0, p.x0)) * Math.max(0, Math.min(h, p.y1) - Math.max(0, p.y0));
    // The great ones, and the middling ones once half the time is spoken for, on the broad grid.
    if (p.wide > COARSE_FROM || (p.wide > COARSE_FROM / 2 && spent + cells / (GRID * GRID) > most / 2)) p.step = GRID * 2;
    // (Counted as it is laid: every column and row its span touches, its edges' too.)
    const span = (from: number, to: number, size: number) => Math.max(0, Math.ceil(Math.min(size, to) / p.step) - Math.floor(Math.max(0, from) / p.step) + 1);
    const cost = span(p.x0, p.x1, w) * span(p.y0, p.y1, h);
    const room = spent + cost <= most;
    if (room) spent += cost;
    if (fade) {
      const was = onward ? SHOWN.get(p.cloud.lobes) : undefined;
      p.show = was === undefined ? Number(room) : room ? Math.min(1, was + dt / CLOUD_FADE) : Math.max(0, was - dt / CLOUD_FADE);
      SHOWN.set(p.cloud.lobes, p.show);
      if (room) ROOM.add(p.cloud.lobes);
      else ROOM.delete(p.cloud.lobes);
    } else p.show = Number(room);
    // (One with no room that is still going out is drawn over the samples for that moment.)
    if (p.show <= 0) continue;
    placed[kept] = p;
    kept += 1;
  }
  placed.length = kept;
  if (kept === 0) return;
  placed.sort((a, b) => b.away - a.away);
  const far = out <= look.radius ? 0 : 1 - smooth(0.45, 1, look.radius / out);
  // (Clouds a hole bends round it are moved about as the rest: as the view turns, their light comes from where it did.)
  let moved = look.keep === true && alike(camera, w, h, clouds, look, held) ? movedBy(camera, w, h, clouds) : 'too far';
  // (The kept gas holds each cloud as it was when laid: one fading is worked out again, or the fade would go in steps.)
  const faded = fade && placed.some((p) => Math.abs(p.show - (laid.get(p.cloud.lobes) ?? (p.show < 1 ? 0 : 1))) > LAID_STEP);
  if (moved === 'too far' || faded || (!SHARE.on && last.times >= KEEP.times)) {
    begin(camera, w, h, clouds, look, held, far);
    goOn(Infinity);
    moved = 'hardly';
  } else if (moved === 'hardly' && !making.on && last.times < KEEP.times) {
    last.times += 1;
    CLOUDS_DREW.kept = true;
  } else {
    if (!making.on) begin(camera, w, h, clouds, look, held, far);
    if (goOn(making.part)) moved = movedBy(camera, w, h, clouds);
    // (Begun long ago, and no use from here.)
    if (moved === 'too far') {
      begin(camera, w, h, clouds, look, held, far);
      goOn(Infinity);
    }
  }
  blit(pixels, w, h, look.ground, moved === 'moved', look.soft === true);
  gasNow = true;
  for (const p of placed) if (p.cloud.stars.length > 0 && p.bend === 0) drawNewborn(pixels, w, h, camera, p, look, held * (1 - stain) * p.show);
}

/** One cloud's gas laid over what is there so far, from its row `start` on (-1: its first); -1: all of it; else the row to go on from, there being no more room in this picture. */
/** LIVING SKY part 7: a read of the flow lighter than this is left out (the other taken whole). */
const FLOW_LEAST = 0.05;
/** What `gasAt` read besides the gas: its great lumps, and its bright threads. */
let gasLump = 0;
let gasWisp = 0;
/** The gas at (`x`, `y`, `z`), in the cloud's noise (from its middle, times its `scale`), the line of sight `through` it so much. */
function gasAt(table: Uint8Array, x: number, y: number, z: number, ox: number, oy: number, oz: number, through: number, small: number): number {
  // The great lumps first, read askew, so none of the noise's own lines lie along the galaxy's or the screen's.
  const lx = 0.36 * x + 0.48 * y - 0.8 * z;
  const ly = 0.6 * y - 0.8 * x + 0.1 * z;
  const lz = 0.48 * x + 0.64 * y + 0.6 * z;
  listen(table, lx + ox, ly + oy, lz + oz);
  const lump = heardA;
  const lane = heardB;
  gasLump = lump;
  gasWisp = 0;
  const q = 1.5 * through;
  const body = 1 - 1 / (1 + q + 0.5 * q * q);
  let d = 0;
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
      const wisp = smooth(0.6, 1, 1 - Math.abs(heardA * 2 - 1)) * lump * small;
      gasWisp = wisp;
      d *= 1 + WISPS * wisp;
      if (d > 1.4) d = 1.4;
    } else d = 0;
  }
  return d;
}

function layCloud(table: Uint8Array, samples: Samples, p: Placed, w: number, h: number, focal: number, camera: Camera, look: CloudLook, gain: number, held: number, far: number, start: number): number {
  const { cloud } = p;
  const { step, gw, gh, red, green, blue, pass, blot, near: nears } = samples;
  if (start < 0) CLOUDS_DREW.clouds += 1;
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
  const layer = looking();
  const eye = layer === null ? null : eyeOf(layer, look.palette);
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
  // LIVING SKY part 7 (`./gasflow.ts`): the cloud you are in or nearest streams along its arm (round the galaxy's middle, in its
  // plane) and keeps your wake; with motion off neither.
  const flow = look.flow !== undefined && look.flow !== null && cloud === flowing && look.flow.moving ? look.flow : null;
  const streams = flow !== null;
  const round = Math.hypot(cloud.x, cloud.z) || 1;
  const alongX = -cloud.z / round;
  const alongZ = cloud.x / round;
  const keyAt = 2 / (cloud.r * SIDE);
  const wake = flow !== null && flow.wake.n > 0 && clear > 0 ? flow.wake : null;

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
  // LIVING SKY part 6: the (up to four) shown suns nearest it light it, each round its own place in its own colour
  // (`./gaslight.ts`), in place of the one brightest's colour; a dark one none. The novas, where there are any.
  const sunColour = look.sunColour;
  const lit = dark || look.suns === undefined || sunColour === undefined ? null : pickSuns(cloud, look.suns, (k) => sunColour(k) !== 0, litBy);
  if (lit !== null) {
    for (let n = 0; n < lit.n; n += 1) {
      const colour = sunColour!(lit.k[n]);
      litInks[n * 3] = (colour & 255) / 255;
      litInks[n * 3 + 1] = ((colour >>> 8) & 255) / 255;
      litInks[n * 3 + 2] = ((colour >>> 16) & 255) / 255;
    }
  }
  const suns = lit !== null && lit.n > 0 ? lit : null;
  const novas = !dark && look.novas !== undefined && look.novas !== null && look.novas.list.length > 0 ? look.novas : null;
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
  if (start < 0) above.fill(-1);
  for (let j = start < 0 ? j0 : start; j <= j1; j += 1) {
    if (looked + worked >= allowed) {
      CLOUDS_DREW.samples += worked;
      looked += worked;
      return j;
    }
    looked += 4;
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
        const gx = fromX + deep * dx;
        const gy = fromY + deep * dy;
        const gz = fromZ + deep * dz;
        if (streams) {
          CLOUDS_DREW.flowed += 1;
          // LIVING SKY part 7: its noise read twice, each slid along the arm and starting over half a turn apart, blended so
          // neither start shows; each sample's phase moved by a coarse noise of its place (half the cloud across), so no pulse shows.
          listen(table, gz * keyAt + cloud.at.y, gx * keyAt + cloud.at.z, gy * keyAt + cloud.at.x);
          const { shiftA, shiftB, weightA, weightB } = flowAt(look.clock, heardA, cloud.r, true, flowNow);
          const [useA, useB] = [weightA >= FLOW_LEAST ? weightA : 0, weightB >= FLOW_LEAST ? weightB : 0];
          const sum = useA + useB;
          if (useA > 0) {
            d += (gasAt(table, (gx - alongX * shiftA) * scale, gy * scale, (gz - alongZ * shiftA) * scale, ox, oy, oz, through, small) * useA) / sum;
            lump += (gasLump * useA) / sum;
            wisp += (gasWisp * useA) / sum;
          }
          if (useB > 0) {
            d += (gasAt(table, (gx - alongX * shiftB) * scale, gy * scale, (gz - alongZ * shiftB) * scale, ox, oy, oz, through, small) * useB) / sum;
            lump += (gasLump * useB) / sum;
            wisp += (gasWisp * useB) / sum;
          }
        } else {
          d = gasAt(table, gx * scale, gy * scale, gz * scale, ox, oy, oz, through, small);
          lump = gasLump;
          wisp = gasWisp;
        }
        // And the camera's wake: its last places clear as its own hollow is, filling in (the union of the two).
        if (wake !== null && d > 0) d *= 1 - wakeClearAt(wake, camera.x + deep * dx, camera.y + deep * dy, camera.z + deep * dz, clear);
      }
      let dense = d * thin;
      // Clear round its sun, ragged (its lumps stand into it), and its inner edge alight.
      let edge = 0;
      if (hollow > 0 && dense > 0) {
        const hx2 = (i - sunX) * (i - sunX) + (j - sunY) * (j - sunY);
        if (hx2 < hollowTo * hollowTo) {
          // (In a cloud you are in or beside, its lumps are so big on the screen that they would cut it along a long straight line:
          // there it is rounder and fades over further.)
          const q = Math.sqrt(hx2) / hollow + (lump - 0.5) * 1.1 * (1 - 0.7 * about);
          dense *= smooth(0.75 - 0.35 * about, 1.15 + 0.25 * about, q);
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
      if (layer !== null) {
        // FOUR WAYS OF SEEING: what is here, said once (`../seeing/matter.ts`), and what the layer makes of it.
        GAS.dense = Math.min(1.2, dense * gain);
        GAS.lump = lump;
        GAS.wisp = wisp;
        GAS.facing = facing;
        GAS.edge = edge;
        GAS.near = 1 / (1 + off2 * perHot);
        GAS.hot = within < 0 || look.suns === undefined ? 0.95 : look.suns[within].heat;
        GAS.inside = inside;
        GAS.far = far;
        const seen = cloudSeen(eye!, cloud.kind, light);
        const keep = (seen.passR + seen.passG + seen.passB) / 3;
        if (!dark && look.novas !== undefined && look.novas !== null && look.novas.list.length > 0) {
          // (A nova's shell brightens the gas as it passes, and its light stays on it a while, whatever it is seen through.)
          novaAt(look.novas, camera.x + deep * dx, camera.y + deep * dy, camera.z + deep * dz, novaHere);
          const lift = novaHere.boost;
          const white = Math.max(seen.r, seen.g, seen.b);
          seen.r = (seen.r + (white - seen.r) * novaHere.white) * lift;
          seen.g = (seen.g + (white - seen.g) * novaHere.white) * lift;
          seen.b = (seen.b + (white - seen.b) * novaHere.white) * lift;
        }
        red[at] = red[at] * seen.passR + seen.r;
        green[at] = green[at] * seen.passG + seen.g;
        blue[at] = blue[at] * seen.passB + seen.b;
        pass[at] *= keep;
        nears[at] = nears[at] * keep + (1 - keep) / deep;
        blot[at] = 1 - (1 - blot[at]) * keep;
        continue;
      }
      if (dark) {
        const shade = smooth(0.12, 0.42, dense) * Math.min(1, gain) * held * (1 - far);
        // The faintest rust where the galaxy's middle lights it, so it has a shape even on an empty sky.
        const rim = light * (1 - far) * smooth(0.03, 0.5, dense) * Math.max(0, Math.min(0.2, 0.07 + 0.12 * (lump - 0.5) + facing * 0.25));
        const keep = 1 - shade;
        red[at] = red[at] * keep + r0 * rim;
        green[at] = green[at] * keep + g0 * rim;
        blue[at] = blue[at] * keep + b0 * rim;
        pass[at] *= keep;
        nears[at] = nears[at] * keep + shade / deep;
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
      let own = Math.max(glow > 0.4 ? 0.55 * smooth(0.4, 1, glow) * (0.4 + 0.6 * tint) : 0, edge * 0.75) * (1 - far);
      let bright = thick * (0.44 + 0.6 * (glow > 0.5 * inside ? glow : 0.5 * inside)) * (1 + Math.max(-0.65, Math.min(0.9, facing))) * (1 + 0.8 * edge) * light;
      const keep = 1 - Math.min(0.8, thick * 0.85);
      const k = hue < 0.5 ? hue * 2 : hue * 2 - 1;
      let r = hue < 0.5 ? r0 + (r1 - r0) * k : r1 + (r2 - r1) * k;
      let g = hue < 0.5 ? g0 + (g1 - g0) * k : g1 + (g2 - g1) * k;
      let bl = hue < 0.5 ? b0 + (b1 - b0) * k : b1 + (b2 - b1) * k;
      let [tr, tg, tb] = [sunR, sunG, sunB];
      // (Where this sample's gas is, in the galaxy.)
      const px = camera.x + deep * dx;
      const py = camera.y + deep * dy;
      const pz = camera.z + deep * dz;
      if (suns !== null) {
        // Each sun near it lends this sample its colour, as near as it is to that sun.
        lightAt(suns, px, py, pz, sunLight);
        if (sunLight.amount > 0) {
          [tr, tg, tb] = [0, 0, 0];
          for (let n = 0; n < suns.n; n += 1) {
            const s = sunLight.share[n];
            tr += s * litInks[n * 3];
            tg += s * litInks[n * 3 + 1];
            tb += s * litInks[n * 3 + 2];
          }
        }
        own = Math.max(sunLight.amount, edge * 0.75) * (1 - far);
      }
      r += (tr - r) * own;
      g += (tg - g) * own;
      bl += (tb - bl) * own;
      if (novas !== null) {
        // A nova's shell brightens and whitens it as it passes; after, the gas round the star keeps the nova's colour a while.
        novaAt(novas, px, py, pz, novaHere);
        if (novaHere.of >= 0) {
          const c = novas.list[novaHere.of].colour;
          r += ((c & 255) / 255 - r) * novaHere.glow;
          g += (((c >>> 8) & 255) / 255 - g) * novaHere.glow;
          bl += (((c >>> 16) & 255) / 255 - bl) * novaHere.glow;
        }
        r += (1 - r) * novaHere.white;
        g += (1 - g) * novaHere.white;
        bl += (1 - bl) * novaHere.white;
        bright *= novaHere.boost;
      }
      if (far > 0) {
        // From far outside, a stain in its own ink, not grey: as bright, its colour deepened away from white.
        const most = Math.max(r, g, bl);
        const deepen = 1 + STAIN.ink * far;
        r = Math.max(0, most - (most - r) * deepen);
        g = Math.max(0, most - (most - g) * deepen);
        bl = Math.max(0, most - (most - bl) * deepen);
      }
      red[at] = red[at] * keep + r * bright;
      green[at] = green[at] * keep + g * bright;
      blue[at] = blue[at] * keep + bl * bright;
      pass[at] *= keep;
      nears[at] = nears[at] * keep + (1 - keep) / deep;
      blot[at] = 1 - (1 - blot[at]) * (1 - 0.4 * (1 - keep) * (1 - inside) * (1 - far));
    }
  }
  CLOUDS_DREW.samples += worked;
  looked += worked;
  return -1;
}

/** The great clouds' grid laid over the fine one. */
function layBroad(): void {
  const { gw, gh, red, green, blue, pass, blot, near } = fineGas;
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
      near[at] = near[at] * clear + (broadGas.near[n0] + broadGas.near[n1] + broadGas.near[n2] + broadGas.near[n3]) / 4;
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
/** The gas worked out made into each sample's two tones, and how far off it is (what has none: as far as the rest). */
function toneUp(ground: number): void {
  const { red, green, blue, blot, pass, near } = fineGas;
  const room = red.length;
  if (part.length !== room) {
    tones = new Int32Array(room * 2);
    part = new Uint8Array(room);
    hides = new Uint8Array(room);
    nearness = new Float32Array(room);
  }
  let [sum, all] = [0, 0];
  nearest = 0;
  for (let n = 0; n < room; n += 1) {
    const there = 1 - pass[n];
    if (there < 0.01) {
      nearness[n] = -1;
      continue;
    }
    nearness[n] = near[n] / there;
    if (nearness[n] > nearest) nearest = nearness[n];
    sum += near[n];
    all += there;
  }
  const middling = all > 0 ? sum / all : 0;
  for (let n = 0; n < room; n += 1) if (nearness[n] < 0) nearness[n] = middling;
  const dim = 1 - (1 - STAIN.light) * stain;
  const brightest = BRIGHTEST - (BRIGHTEST - STAIN.most) * stain;
  const range = TONES + 2.2 * stain;
  const gr = ground & 255;
  const gg = (ground >>> 8) & 255;
  const gb = (ground >>> 16) & 255;
  for (let n = 0; n < room; n += 1) {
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
}

/** The gas, from its coarse grid to the picture's cells, in dots; `moved`: each little square of it from where it was (`shiftX`). */
const STEP_TO = new Int32Array(64);
let stepsFor = 0;
/** `was` behind gas that hides so much of it (0 to 255): dimmed toward the page and never darker, with the gas's own light `c` (0: none) over it, the brighter of the two in each colour. */
const veiled = (was: number, hide: number, c: number, ground: number): number => {
  const left = hide === 0 ? was : mix(ground, was, 1 - hide / 255);
  return (0xff000000 | Math.max(left & 0xff0000, c & 0xff0000) | Math.max(left & 0xff00, c & 0xff00) | Math.max(left & 0xff, c & 0xff)) | 0;
};
function blit(picture: Uint32Array, w: number, h: number, ground: number, moved: boolean, soft: boolean): void {
  // (Read and written as whole numbers with a sign: a colour is then an ordinary small number to the machine, half the time.)
  const pixels = new Int32Array(picture.buffer, picture.byteOffset, picture.length);
  const { gw } = fineGas;
  const over = starsShow * 256;
  // Dark gas is darker than a tinted ground; on a black one it is the ground.
  const deep = (ground & 255) + ((ground >>> 8) & 255) + ((ground >>> 16) & 255) > 60 ? mix(0xff000000, ground, 0.5) | 0 : 0;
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
      const left = i * GRID;
      const columns = w - left < GRID ? w - left : GRID;
      // (Out by a cell at the most: drawn where it is, its dots in their own places.)
      const dx = moved ? shiftX[j * across + i] : 0;
      const dy = moved ? shiftY[j * across + i] : 0;
      if (dx > 1 || dx < -1 || dy > 1 || dy < -1) {
        // Drawn from where this gas was, the dots themselves in their places (off the picture's edge: its edge's own).
        let some = 0;
        for (let sy = Math.max(0, j + (dy >> 2)), y1 = Math.min(down, sy + 2); sy <= y1; sy += 1) {
          for (let sx = Math.max(0, i + (dx >> 2)), x1 = Math.min(across, sx + 2); sx <= x1; sx += 1) some |= tones[(sy * gw + sx) * 2 + 1] | hides[sy * gw + sx];
        }
        // (An edge's own may be all there is to draw.)
        const edge = left + dx < 0 || left + dx + GRID >= w || j * GRID + dy < 0 || j * GRID + dy + GRID >= h;
        if (some === 0 && !edge) continue;
        for (let y = 0; y < rows; y += 1) {
          let at = (j * GRID + y) * w + left;
          let from = j * GRID + y + dy;
          from = from < 0 ? 0 : from >= h ? h - 1 : from;
          const row = (from >> 2) * gw;
          const inRow = (from & 3) << 3;
          for (let x = 0, place = ((j & 1) << 5) | (y << 3) | ((i & 1) << 2); x < columns; x += 1, place += 1, at += 1) {
            let fromX = left + x + dx;
            fromX = fromX < 0 ? 0 : fromX >= w ? w - 1 : fromX;
            const s = row + (fromX >> 2) + STEP_TO[inRow | (fromX & 3)];
            const hide = hides[s];
            const dot = DITHER[place];
            const c = tones[(s << 1) + ((dot - part[s]) >>> 31)];
            if (c === 0 && hide === 0) continue;
            // (As where it has not moved, below.)
            const was = pixels[at];
            const black = c === 0 && deep !== 0 && hide * 1.6 - 153 > dot;
            if (was === 0) {
              if (c !== 0 || black) pixels[at] = black ? deep : c;
              continue;
            }
            if (soft) pixels[at] = veiled(was, hide, hide > HIDE[place] || dot >= over ? c : 0, ground);
            else if (hide > HIDE[place]) pixels[at] = black ? deep : c;
            else if (c !== 0 && dot >= over && (was & 255) + ((was >>> 8) & 255) + ((was >>> 16) & 255) < (c & 255) + ((c >>> 8) & 255) + ((c >>> 16) & 255)) pixels[at] = c;
            else continue;
            blotted += 1;
          }
        }
        cells += rows * columns;
        continue;
      }
      const n = j * gw + i;
      const lit = (tones[n * 2 + 1] | tones[n * 2 + 3] | tones[(n + gw) * 2 + 1] | tones[(n + gw) * 2 + 3]) !== 0;
      const hid = (hides[n] | hides[n + 1] | hides[n + gw] | hides[n + gw + 1]) > 3;
      if (!lit && !hid) continue;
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
          if (soft) pixels[at] = veiled(was, hides[s], hides[s] > HIDE[place] || dot >= over ? c : 0, ground);
          else if (hides[s] > HIDE[place]) pixels[at] = c === 0 && deep !== 0 && hides[s] * 1.6 - 153 > dot ? deep : c;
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
/** FOUR WAYS OF SEEING: how much of a sun's light, `away` off and seen at this cell, comes through the gas in front of it (1: none is, or no layer is on). */
export function veilAt(sx: number, sy: number, away: number): number {
  if (looking() === null || !gasNow) return 1;
  const across = Math.round(sx / GRID);
  const down = Math.round(sy / GRID);
  if (!(across >= 0 && across < fineGas.gw && down >= 0 && down < fineGas.gh)) return 1;
  const n = down * fineGas.gw + across;
  // (Gas about as far off as the sun is half in front of it.)
  const front = smooth(0.75, 1.15, away * nearness[n]);
  return 1 - (hides[n] / 255) * front;
}
/** Whether this picture has gas laid that a sun may be behind (`drawClouds` says so; `noGas` before it, for a picture with none). */
let gasNow = false;
export const noGas = (): void => {
  gasNow = false;
};

function drawNewborn(pixels: Uint32Array, w: number, h: number, camera: Camera, p: Placed, look: CloudLook, held: number): void {
  if (held < 0.05) return;
  const { cloud } = p;
  const white = look.colours === 'rainbow' || look.colours === 'sky' ? dye(look.palette, 'white') : dye(look.palette, 'vellum');
  const ink = look.colours === 'rainbow' ? wheel(cloud.hues[2]) : dye(look.palette, cloud.inks[2]);
  const light = held * Math.max(0.4, 1 - p.away / (2.4 * look.radius)) * Math.min(1, look.thick * 2) * (cloud.strength ?? 1);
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
    const layer = looking();
    if (layer !== null) {
      const shine = (0.35 + 0.65 * tone) * flicker * light * veilAt(x, y, Math.hypot(right, up, ahead));
      if (shine <= 0.2) continue;
      const star = newbornInk(layer, look.palette, tone);
      const at = y * w + x;
      pixels[at] = mix(pixels[at] === 0 ? look.ground : pixels[at], star, layer === 'heat' ? 1 : shine);
      // (HEAT's are the brightest things in the wall, so they have the telescope's cross.)
      if (layer === 'heat') for (const arm of [at - 1, at + 1, at - w, at + w]) pixels[arm] = mix(pixels[arm] === 0 ? look.ground : pixels[arm], star, 0.35 + 0.4 * shine);
      continue;
    }
    pixels[y * w + x] = mix(look.ground, mix(ink, white, 0.35 + 0.65 * tone), (0.5 + 0.5 * tone) * flicker * light);
  }
}

/* ------------------------------------------------------------------ the near wisps (LIVING SKY part 4) */

/**
 * LIVING SKY part 2, for part 4's near wisps (`./wisps.ts`): how far a point is inside a lit or blue cloud, by that cloud's light
 * (its strength), 0 to 1: 1 deep in a lobe of a cloud at full strength, nothing outside every lobe. The wisps hold more gas there
 * (the field's gas, plus half of this), so they gather inside a great cloud. Dark ones hold no light.
 */
export function cloudLightAt(clouds: readonly Cloud[], x: number, y: number, z: number): number {
  let most = 0;
  for (const cloud of clouds) {
    if (cloud.kind === 'dark') continue;
    const dx = x - cloud.x;
    const dy = y - cloud.y;
    const dz = z - cloud.z;
    const reach = cloud.reach;
    if (dx > reach || dx < -reach || dz > reach || dz < -reach || dy > reach || dy < -reach) continue;
    const strength = cloud.strength ?? 1;
    if (strength <= most) continue;
    for (let n = 0; n < cloud.lobes.length; n += 4) {
      const r = cloud.lobes[n + 3];
      const ex = dx - cloud.lobes[n];
      const ey = dy - cloud.lobes[n + 1];
      const ez = dz - cloud.lobes[n + 2];
      const d2 = ex * ex + ey * ey + ez * ez;
      if (d2 >= r * r) continue;
      const deep = strength * (1 - smooth(0.55, 1, Math.sqrt(d2) / r));
      if (deep > most) most = deep;
    }
  }
  return most;
}

/** How far from a sun its light colours the wisps round it (units). */
const WISP_SUN = 420;
/**
 * A wisp's ink at a point: the edge ink of the nearest lit or blue cloud (by how many of its sizes away, within three), else the
 * colour of the nearest sun shown within `WISP_SUN`, else the galaxy's own cast (its dyes, as COLOURS has them). 0: none.
 */
export function wispInk(clouds: readonly Cloud[], x: number, y: number, z: number, look: Pick<CloudLook, 'palette' | 'colours' | 'suns' | 'sunColour'>): number {
  let best: Cloud | null = null;
  let nearest = 3;
  for (const cloud of clouds) {
    if (cloud.kind === 'dark') continue;
    const away = Math.hypot(x - cloud.x, y - cloud.y, z - cloud.z) / cloud.r;
    if (away < nearest) [best, nearest] = [cloud, away];
  }
  const layer = looking();
  if (best !== null) {
    if (layer !== null) return wispSeen(layer, look.palette, best.kind === 'blue' ? 'blue' : 'lit', 0);
    if (look.colours === 'rainbow') return mix(wheel(best.hues[0]), dye(look.palette, best.inks[0]), 0.5);
    if (look.colours === 'warm') return dye(look.palette, 'tangerine');
    if (look.colours === 'white') return dye(look.palette, 'ash');
    return dye(look.palette, best.inks[0]);
  }
  if (look.suns !== undefined && look.sunColour !== undefined) {
    let k = -1;
    let near2 = WISP_SUN * WISP_SUN;
    for (let n = 0; n < look.suns.length; n += 1) {
      const sun = look.suns[n];
      const dx = sun.x - x;
      const dz = sun.z - z;
      if (dx > WISP_SUN || dx < -WISP_SUN || dz > WISP_SUN || dz < -WISP_SUN) continue;
      const d2 = dx * dx + (sun.y - y) * (sun.y - y) + dz * dz;
      if (d2 < near2 && look.sunColour(n) !== 0) [k, near2] = [n, d2];
    }
    if (k >= 0) return layer !== null ? wispSeen(layer, look.palette, 'blue', look.sunColour(k)) : look.sunColour(k);
  }
  if (layer !== null) return wispSeen(layer, look.palette, 'lit', 0);
  return look.colours === 'white' ? dye(look.palette, 'ash') : look.colours === 'warm' ? dye(look.palette, 'coral') : dye(look.palette, 'orchid');
}

/** What the near wisps drew last: how many, and the samples worked out (`NEAR.mostSamples`, but for a few read coarse over it). */
export const WISPS_DREW = { wisps: 0, samples: 0, cells: 0, held: 0 };
/** And each of them (by its place): the light it adds to the screen (1: one dot of white on black), and whether it reaches the edge. */
export const WISP_EACH = { light: new Float32Array(NEAR.most), edge: new Uint8Array(NEAR.most) };
/** The light under which a wisp's ink is still coming up from the ground. */
const FIRST_LIGHT = 0.05;
const wispLobes = new Float32Array(NEAR.lobes * 4);
const seenWisp = new Float64Array(NEAR.lobes * 4);

/**
 * The near wisps (`./wisps.ts` moves them and says how bright each is, `light`, and its ink): each a few small lobes, how much gas
 * a line of sight goes through them worked out exactly (their chord) and eaten by this file's own noise, a sample every
 * `NEAR.step` cells, put down in the site's dots on the empty sky (or over fainter gas) and nowhere nearer than the gas's own.
 * Behind the systems, over the great clouds: they are the gas nearest you.
 */
export function drawWisps(pixels: Uint32Array, w: number, h: number, camera: Camera, wisps: Wisps, look: Pick<CloudLook, 'ground' | 'clock'> & { hush?: { x: number; y: number; z: number; to: number; from: number } | null }): void {
  const table = cloudNoise();
  const { focal, rx, ry, rz, ux, uy, uz, fx, fy, fz } = camera;
  let [drawn, worked, cells] = [0, 0, 0];
  const stir = look.clock * 0.01;
  WISP_EACH.light.fill(0);
  for (let i = 0; i < wisps.count; i += 1) {
    const wisp = wisps.list[i];
    // LIVING SKY part 8: round a heart there is no still cloud (`heartveil.ts`); it fades as it comes to that reach, so none vanishes.
    const hush = look.hush;
    const light = (1 - farNow.along) * (hush ? wisp.light * smooth(hush.to, hush.from, Math.hypot(wisp.x - hush.x, wisp.y - hush.y, wisp.z - hush.z)) : wisp.light);
    // (NIGHT SKY: the near gas goes too, as you come down to a star.)
    if (light <= 0.0005 || wisp.ink === 0) continue;
    const cx = wisp.x - camera.x;
    const cy = wisp.y - camera.y;
    const cz = wisp.z - camera.z;
    const lobes = lobesOf(wisps, i, wispLobes);
    // Its lobes as the camera sees them, and the box on the screen they cover.
    let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity];
    for (let n = 0; n < lobes; n += 1) {
      const lx = cx + wispLobes[n * 4];
      const ly = cy + wispLobes[n * 4 + 1];
      const lz = cz + wispLobes[n * 4 + 2];
      const r = wispLobes[n * 4 + 3];
      const right = lx * rx + ly * ry + lz * rz;
      const up = lx * ux + ly * uy + lz * uz;
      const ahead = lx * fx + ly * fy + lz * fz;
      seenWisp[n * 4] = right;
      seenWisp[n * 4 + 1] = up;
      seenWisp[n * 4 + 2] = ahead;
      seenWisp[n * 4 + 3] = r;
      if (ahead < r * 1.2) continue;
      const sx = w / 2 + (right / ahead) * focal;
      const sy = h / 2 - (up / ahead) * focal;
      const sr = (r * focal) / Math.sqrt(Math.max(1, ahead * ahead - r * r));
      x0 = Math.min(x0, sx - sr);
      x1 = Math.max(x1, sx + sr);
      y0 = Math.min(y0, sy - sr);
      y1 = Math.max(y1, sy + sr);
    }
    // Every `step` cells; a wisp so near its box would overrun what is left of the samples is read coarser (it is soft), up to 8.
    // Never left out, though it still overruns: the stepper holds the cap by fading wisps, and one skipped for a picture blinks.
    let step = NEAR.step;
    const box = (s: number): number => (Math.min(Math.ceil(w / s) - 1, Math.floor(x1 / s)) - Math.max(0, Math.floor(x0 / s)) + 1) * (Math.min(Math.ceil(h / s) - 1, Math.floor(y1 / s)) - Math.max(0, Math.floor(y0 / s)) + 1);
    while (step < 8 && worked + box(step) > NEAR.mostSamples) step *= 2;
    const i0 = Math.max(0, Math.floor(x0 / step));
    const i1 = Math.min(Math.ceil(w / step) - 1, Math.floor(x1 / step));
    const j0 = Math.max(0, Math.floor(y0 / step));
    const j1 = Math.min(Math.ceil(h / step) - 1, Math.floor(y1 / step));
    if (i1 < i0 || j1 < j0) continue;
    drawn += 1;
    // Its ink comes up from the empty sky's colour as its light does: the dither's first dots come all at once, so they come unseen.
    const bright = (0.3 + light) * smooth(0, FIRST_LIGHT, light);
    const ink = mix(look.ground, wisp.ink, bright);
    const inkSum = (ink & 255) + ((ink >>> 8) & 255) + ((ink >>> 16) & 255);
    const groundSum = (look.ground & 255) + ((look.ground >>> 8) & 255) + ((look.ground >>> 16) & 255);
    let added = 0;
    WISP_EACH.edge[i] = Number(x0 < 1 || y0 < 1 || x1 > w - 1 || y1 > h - 1);
    // Its own place in the noise, so no two are alike; the noise stands still on it.
    const ox = (i * 0.137) % 1;
    const oy = (i * 0.291) % 1;
    const oz = (i * 0.413) % 1;
    const scale = 1.6 / wisp.size;
    const midR = cx * rx + cy * ry + cz * rz;
    const midU = cx * ux + cy * uy + cz * uz;
    const midA = cx * fx + cy * fy + cz * fz;
    for (let j = j0; j <= j1; j += 1) {
      const b = (h / 2 - (j + 0.5) * step) / focal;
      for (let k = i0; k <= i1; k += 1) {
        worked += 1;
        const a = ((k + 0.5) * step - w / 2) / focal;
        const length = Math.sqrt(a * a + b * b + 1);
        // The chord through each lobe (as a share of the lobe's width), and where along the line it is thickest.
        let dense = 0;
        let [px, py, pz] = [0, 0, 0];
        for (let n = 0; n < lobes; n += 1) {
          const right = seenWisp[n * 4];
          const up = seenWisp[n * 4 + 1];
          const ahead = seenWisp[n * 4 + 2];
          const r = seenWisp[n * 4 + 3];
          const t = (right * a + up * b + ahead) / length;
          if (t <= 0) continue;
          const off2 = right * right + up * up + ahead * ahead - t * t;
          if (off2 >= r * r) continue;
          const chord = Math.sqrt(r * r - off2) / r;
          if (chord > dense) {
            dense = chord;
            [px, py, pz] = [(a * t) / length - midR, (b * t) / length - midU, t / length - midA];
          }
        }
        if (dense <= 0.05) continue;
        // (The noise is read where the line is thickest, from the wisp's middle, in the galaxy's own axes: it stays on the wisp as you turn.)
        const gx = px * rx + py * ux + pz * fx;
        const gy = px * ry + py * uy + pz * fy;
        const gz = px * rz + py * uz + pz * fz;
        listen(table, gx * scale + ox + stir, gy * scale + oy, gz * scale + oz);
        const gas = dense * (0.35 + 1.3 * heardA) - 0.55 + 0.4 * heardB;
        if (gas <= 0) continue;
        // Its dots: at most half the cells, the thinner the fewer (and fewer still the fainter it is).
        const cover = Math.min(0.5, gas * 1.4) * (light / NEAR.light) * 255;
        for (let y = j * step, ye = Math.min(h, y + step); y < ye; y += 1) {
          for (let x = k * step, xe = Math.min(w, x + step); x < xe; x += 1) {
            if (cover <= DITHER[(x & 7) | ((y & 7) << 3)]) continue;
            const at = y * w + x;
            const was = pixels[at];
            const under = (was & 255) + ((was >>> 8) & 255) + ((was >>> 16) & 255);
            if (was !== 0 && under >= inkSum) continue;
            pixels[at] = ink;
            cells += 1;
            added += inkSum - (was === 0 ? groundSum : under);
          }
        }
      }
    }
    WISP_EACH.light[i] = added / 765;
  }
  WISPS_DREW.held = wisps.held;
  WISPS_DREW.wisps = drawn;
  WISPS_DREW.samples = worked;
  WISPS_DREW.cells = cells;
}
