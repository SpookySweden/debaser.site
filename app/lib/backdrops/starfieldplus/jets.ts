/**
 * ACTIVE HEARTS (OMEGA GRAND part 8): a giant galaxy's heart, and a knot's seat, throws light straight up and down out of its
 * disc of matter: two narrow cones of grains streaming out, knotted and uneven, thinning and fading to nothing well before
 * they could look like a pole. A spiral's heart and a dwarf's none: it tells the kinds apart at a glance. White near the
 * heart, then the heart's own gold. They start clear of the hole, coming up out of nothing (Luke, 2026-12-11, of black holes:
 * "do not have anything touching them"). What is behind the hole is bent by it, as every other dot is (`./grand.ts`). Dots
 * alone (the art rule).
 */
import { mix } from '../engine';
import { bendPoint, grand, grandRadius, spot } from './grand';
import type { Camera } from './universe';

/** A heart this big or bigger (`Hole.r`) throws jets: a giant's (16 up) and a seat's (36 up), never a spiral's (up to 14). */
export const JETS_FROM = 15;
/** How long each is, in its galaxy's radii (its last third is all but gone). */
export const JET_LONG = 0.95;
/** The grains in each; how wide it is (to a side, about) at its foot, in the heart's radii, and how much wider by how far out. */
export const JET_DOTS = 2600;
const JET_FOOT = 0.3;
const JET_WIDENS = 0.12;
/** How far from the hole it starts, and is whole, in its dark disc's radii. */
const CLEAR = 1.6;
const WHOLE = 3.6;
/** How much of its length all of it streams out in a second. */
export const JET_SPEED = 0.03;
/** Its knots: how many, the share of the grains that are in them, and how long each is (the least and the most), as a part of the jet's length. */
const KNOTS = 12;
const KNOTTED = 0.5;
const KNOT_LEAST = 0.012;
const KNOT_MOST = 0.05;
/** Seen this long (cells) or longer all its grains are drawn, and fewer the smaller it is, or they would run into a pole; never fewer than this share. */
const ALL_FROM = 300;
const LEAST = 0.1;
/** How much of its ink a grain shows, and the share of them that show each. */
const LIGHTS: readonly number[] = [0.3, 0.5, 0.78, 1];
const SHARES: readonly number[] = [0.5, 0.3, 0.15, 0.05];
/** It streams out faster the farther it is: the grains are closest together at its foot. */
const QUICKENS = 1.7;
/** How fast it thins out, and fades, along its length. */
const THINS = 0.8;
const FADES = 0.9;
/** One of its brightest this near (world units) has arms of light, this bright. */
const ARMS_NEAR = 2500;
const ARMS = 0.4;
/** It is white at its foot, and the heart's own colour by this far along. */
const GOLD_AT = 0.4;

/** The way the heart's matter turns about, one long (`drawGrand`'s disc: tipped 0.16 from the galaxy's own plane, toward 0.7 round). */
const TIP = 0.16;
export const JET_AXIS = { x: Math.sin(0.7) * Math.sin(TIP), y: Math.cos(TIP), z: -Math.cos(0.7) * Math.sin(TIP) };
/** Two ways across it. */
const ACROSS = { x: Math.cos(0.7), z: Math.sin(0.7) };
const OTHER = { x: JET_AXIS.y * ACROSS.z, y: JET_AXIS.z * ACROSS.x - JET_AXIS.x * ACROSS.z, z: -JET_AXIS.y * ACROSS.x };

/** Each grain of the two: how far along it starts (0 to 1), how far to each side it goes (in the cone's widths), its light, and its own number (0 to 1: the lower, the farther out it is still seen). */
const ALL = JET_DOTS * 2;
const along = new Float32Array(ALL);
const aside = new Float32Array(ALL);
const askew = new Float32Array(ALL);
const lights = new Float32Array(ALL);
const own = new Float32Array(ALL);
let seed = 5150;
const random = (): number => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
};
const bell = (): number => (random() + random() + random() - 1.5) / 1.5;
for (let jet = 0; jet < 2; jet += 1) {
  // (Not evenly: some close together, some far; some big, most small; each a little off the middle.)
  const knots = Array.from({ length: KNOTS }, (_, k) => ({ at: (k + 0.9 * random()) / KNOTS, long: KNOT_LEAST + (KNOT_MOST - KNOT_LEAST) * random(), much: 0.15 + random() ** 2, a: bell() * 0.6, b: bell() * 0.6 }));
  const all = knots.reduce((t, knot) => t + knot.much, 0);
  for (let n = jet * JET_DOTS; n < (jet + 1) * JET_DOTS; n += 1) {
    let pick = random() * all;
    const knot = random() < KNOTTED ? knots.find((of) => (pick -= of.much) <= 0) : undefined;
    along[n] = (((knot === undefined ? random() : knot.at + bell() * knot.long) % 1) + 1) % 1;
    const wide = knot === undefined ? 1 : 0.6;
    aside[n] = (knot?.a ?? 0) + bell() * wide;
    askew[n] = (knot?.b ?? 0) + bell() * wide;
    const u = random();
    lights[n] = LIGHTS[u < SHARES[0] ? 0 : u < SHARES[0] + SHARES[1] ? 1 : u < 1 - SHARES[3] ? 2 : 3];
    own[n] = random();
  }
}

/** By how far along it is, in `PARTS`: how many of its grains are left, how far out it is, how much of its light. */
const PARTS = 1024;
const leftAt = Float32Array.from({ length: PARTS + 1 }, (_, k) => (1 - k / PARTS) ** THINS);
const outAt = Float32Array.from({ length: PARTS + 1 }, (_, k) => (k / PARTS) ** QUICKENS);
const fadeAt = Float32Array.from({ length: PARTS + 1 }, (_, k) => (1 - k / PARTS) ** FADES);

/** Whether a heart of this radius throws jets. */
export const hasJets = (r: number): boolean => r >= JETS_FROM;

export type JetsLook = {
  /** The galaxy's radius, and its heart's place and radius. */
  readonly radius: number;
  readonly heart: { readonly x: number; readonly y: number; readonly z: number; readonly r: number };
  /** Seconds, for the stream (0 with reduced motion). */
  readonly clock: number;
  readonly ground: number;
  readonly white: number;
  readonly gold: number;
  /** How much of their light shows (1: all of it). */
  readonly light: number;
  /** How many times farther off than it is the heart is drawn, and its jets with it (`faraway.ts`; none given: as it is). */
  readonly away?: number;
  /** THE HOLE IS FAR: how many times smaller its foot is than the rest of it says (1); and how long one unit is there, against the galaxy's (1). */
  readonly foot?: number;
  readonly unit?: number;
};

/** Draws them over what is there; says how many grains it drew. */
export function drawJets(pixels: Uint32Array, w: number, h: number, camera: Camera, look: JetsLook): number {
  const { heart, light } = look;
  if (!hasJets(heart.r) || light <= 0) return 0;
  const away = look.away ?? 1;
  const long = (JET_LONG * look.radius) / away;
  const foot = (JET_FOOT * heart.r) / away / (look.foot ?? 1);
  const unit = look.unit ?? 1;
  const dark = grandRadius(heart.r) / away / (look.foot ?? 1);
  const start = dark * CLEAR;
  const [halfW, halfH] = [w / 2, h / 2];
  const gone = look.clock * JET_SPEED;
  const cells = (long * camera.focal) / Math.max(unit, Math.hypot(heart.x - camera.x, heart.y - camera.y, heart.z - camera.z));
  const each = Math.round(JET_DOTS * Math.max(LEAST, Math.min(1, cells / ALL_FROM)));
  let drawn = 0;
  const view = grand.on ? grand.view : Math.cos(Math.atan(Math.hypot(halfW, halfH) / camera.focal) + 0.001);
  for (let n = 0; n < ALL; n += 1) {
    if (n % JET_DOTS >= each) continue;
    const way = n < JET_DOTS ? 1 : -1;
    // (It starts again at the foot once it is lost at the tip: neither is seen.)
    const at = along[n] + gone;
    const s = at - Math.floor(at);
    // It thins: fewer and fewer of its grains, and each fainter.
    const k = (s * PARTS) | 0;
    const left = leftAt[k];
    if (own[n] > left) continue;
    const far = start + (long - start) * (outAt[k] + (outAt[k + 1] - outAt[k]) * (s * PARTS - k));
    const wide = foot + JET_WIDENS * far;
    const come = Math.min(1, (far / dark - CLEAR) / (WHOLE - CLEAR));
    const shows = lights[n] * come * fadeAt[k] * Math.min(1, ((left - own[n]) / left) * 6) * light;
    if (shows < 0.03) continue;
    const a = aside[n] * wide;
    const b = askew[n] * wide;
    const x = heart.x + way * JET_AXIS.x * far + ACROSS.x * a + OTHER.x * b;
    const y = heart.y + way * JET_AXIS.y * far + OTHER.y * b;
    const z = heart.z + way * JET_AXIS.z * far + ACROSS.z * a + OTHER.z * b;
    // (Too far round from straight ahead to be seen, bent or not.)
    const [ox, oy, oz] = [x - camera.x, y - camera.y, z - camera.z];
    if (ox * camera.fx + oy * camera.fy + oz * camera.fz < view * Math.sqrt(ox * ox + oy * oy + oz * oz)) continue;
    let near = true;
    let sx: number;
    let sy: number;
    if (grand.on && bendPoint(camera, x, y, z, w, h)) [sx, sy] = [spot.x, spot.y];
    else {
      const [dx, dy, dz] = [x - camera.x, y - camera.y, z - camera.z];
      const depth = dx * camera.fx + dy * camera.fy + dz * camera.fz;
      if (depth <= unit) continue;
      near = depth < ARMS_NEAR * unit;
      sx = halfW + ((dx * camera.rx + dy * camera.ry + dz * camera.rz) / depth) * camera.focal;
      sy = halfH - ((dx * camera.ux + dy * camera.uy + dz * camera.uz) / depth) * camera.focal;
    }
    if (!(sx >= 0 && sx < w && sy >= 0 && sy < h)) continue;
    const ink = mix(look.white, look.gold, Math.min(1, s / GOLD_AT));
    const i = (sy | 0) * w + (sx | 0);
    const put = (cell: number, much: number): void => {
      pixels[cell] = mix(pixels[cell] === 0 ? look.ground : pixels[cell], ink, much);
    };
    put(i, shows);
    if (near && lights[n] === 1 && sx >= 1 && sx < w - 1 && sy >= 1 && sy < h - 1) {
      put(i - 1, shows * ARMS);
      put(i + 1, shows * ARMS);
      put(i - w, shows * ARMS);
      put(i + w, shows * ARMS);
    }
    drawn += 1;
  }
  return drawn;
}
