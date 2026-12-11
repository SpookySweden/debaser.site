/**
 * ACTIVE HEARTS (OMEGA GRAND part 8): a giant galaxy's heart, and a knot's seat, throws two thin lines of light straight up
 * and down out of its disc of matter, far past the galaxy's stars, with bright beads travelling out along them. A spiral's
 * heart and a dwarf's none: it tells the kinds apart at a glance. White near the heart, then the heart's own gold, then nothing.
 * They start clear of the hole, coming up out of nothing (Luke, 2026-12-11, of black holes: "do not have anything touching
 * them"). What is behind the hole is bent by it, as every other dot is (`./grand.ts`). Dots alone (the art rule).
 */
import { mix } from '../engine';
import { bendPoint, grand, grandRadius, spot } from './grand';
import type { Camera } from './universe';

/** A heart this big or bigger (`Hole.r`) throws jets: a giant's (16 up) and a seat's (36 up), never a spiral's (up to 14). */
export const JETS_FROM = 15;
/** How long each is, in its galaxy's radii. */
export const JET_LONG = 1.3;
/** The dots in each; how wide it is at its foot (in the heart's radii) and at its tip (world units). */
export const JET_DOTS = 1100;
export const JET_FOOT = 0.3;
export const JET_TIP = 40;
/** How far from the hole it starts, and is whole, in its dark disc's radii. */
const CLEAR = 1.6;
const WHOLE = 3.6;
/** A bead to every this much of it, moving out by this much of it a second; and how long a bead is, as a part of the way to the next. */
export const BEAD_EVERY = 0.12;
export const BEAD_SPEED = 0.05;
const BEAD_LONG = 0.3;
/** How much of its ink a dot shows: between beads, and in one. */
const DIM = 0.68;
const BRIGHT = 1;
/** Every so many-th dot is its veil: this much wider, and this much of the light. */
const VEIL_OF = 3;
const VEIL_WIDE = 3.2;
const VEIL_LIGHT = 0.5;
/** A dot in the middle of a bead this near (world units) has arms of light, this bright. */
const ARMS_NEAR = 3000;
const ARMS = 0.45;
/** It is white at its foot, and the heart's own colour by this far along. */
const GOLD_AT = 0.3;

/** The way the heart's matter turns about, one long (`drawGrand`'s disc: tipped 0.16 from the galaxy's own plane, toward 0.7 round). */
const TIP = 0.16;
export const JET_AXIS = { x: Math.sin(0.7) * Math.sin(TIP), y: Math.cos(TIP), z: -Math.cos(0.7) * Math.sin(TIP) };
/** Two ways across it. */
const ACROSS = { x: Math.cos(0.7), z: Math.sin(0.7) };
const OTHER = { x: JET_AXIS.y * ACROSS.z, y: JET_AXIS.z * ACROSS.x - JET_AXIS.x * ACROSS.z, z: -JET_AXIS.y * ACROSS.x };

/** Each dot: how far along it lies (0 to 1, closer together near the foot), and how far to each side (about -2 to 2); the same in every galaxy. */
const along = new Float32Array(JET_DOTS);
const aside = new Float32Array(JET_DOTS);
const askew = new Float32Array(JET_DOTS);
for (let n = 0; n < JET_DOTS; n += 1) {
  const u = (n + 0.5) / JET_DOTS;
  along[n] = u ** 1.8;
  const turn = n * 2.39996;
  const out = Math.sqrt(-1.4 * Math.log(1 - ((n * 0.7548777 + 0.31) % 1) * 0.97));
  aside[n] = Math.cos(turn) * out * 0.5;
  askew[n] = Math.sin(turn) * out * 0.5;
}

/** Whether a heart of this radius throws jets. */
export const hasJets = (r: number): boolean => r >= JETS_FROM;

export type JetsLook = {
  /** The galaxy's radius, and its heart's place and radius. */
  readonly radius: number;
  readonly heart: { readonly x: number; readonly y: number; readonly z: number; readonly r: number };
  /** Seconds, for the beads (0 with reduced motion). */
  readonly clock: number;
  readonly ground: number;
  readonly white: number;
  readonly gold: number;
  /** How much of their light shows (1: all of it). */
  readonly light: number;
};

/** Draws them over what is there; says how many dots it drew. */
export function drawJets(pixels: Uint32Array, w: number, h: number, camera: Camera, look: JetsLook): number {
  const { heart, light } = look;
  if (!hasJets(heart.r) || light <= 0) return 0;
  const long = JET_LONG * look.radius;
  const foot = JET_FOOT * heart.r;
  const dark = grandRadius(heart.r);
  const [halfW, halfH] = [w / 2, h / 2];
  let drawn = 0;
  for (let way = 1; way >= -1; way -= 2) {
    for (let n = 0; n < JET_DOTS; n += 1) {
      const s = along[n];
      const far = dark * CLEAR + (long - dark * CLEAR) * s;
      const wide = foot + (JET_TIP - foot) * s;
      // The beads, moving out; each a little fatter than the jet between them.
      const from = (s - look.clock * BEAD_SPEED) / BEAD_EVERY;
      const off = Math.abs(from - Math.round(from));
      const bead = off < BEAD_LONG / 2 ? 1 - off / (BEAD_LONG / 2) : 0;
      const veil = n % VEIL_OF === 0;
      const spread = wide * (1 + 0.6 * bead) * (veil ? VEIL_WIDE : 1);
      const a = aside[n] * spread;
      const b = askew[n] * spread;
      const x = heart.x + way * JET_AXIS.x * far + ACROSS.x * a + OTHER.x * b;
      const y = heart.y + way * JET_AXIS.y * far + OTHER.y * b;
      const z = heart.z + way * JET_AXIS.z * far + ACROSS.z * a + OTHER.z * b;
      let near = true;
      let sx: number;
      let sy: number;
      if (grand.on && bendPoint(camera, x, y, z, w, h)) [sx, sy] = [spot.x, spot.y];
      else {
        const [dx, dy, dz] = [x - camera.x, y - camera.y, z - camera.z];
        const depth = dx * camera.fx + dy * camera.fy + dz * camera.fz;
        if (depth <= 1) continue;
        near = depth < ARMS_NEAR;
        sx = halfW + ((dx * camera.rx + dy * camera.ry + dz * camera.rz) / depth) * camera.focal;
        sy = halfH - ((dx * camera.ux + dy * camera.uy + dz * camera.uz) / depth) * camera.focal;
      }
      if (!(sx >= 0 && sx < w && sy >= 0 && sy < h)) continue;
      const come = Math.min(1, (far / dark - CLEAR) / (WHOLE - CLEAR));
      const shows = (DIM + (BRIGHT - DIM) * bead) * come * (1 - s) ** 0.8 * light * (veil ? VEIL_LIGHT : 1);
      if (shows < 0.04) continue;
      const ink = mix(look.white, look.gold, Math.min(1, s / GOLD_AT));
      const i = (sy | 0) * w + (sx | 0);
      const put = (at: number, much: number): void => {
        pixels[at] = mix(pixels[at] === 0 ? look.ground : pixels[at], ink, Math.min(1, much));
      };
      put(i, shows);
      if (near && !veil && bead > 0.6 && sx >= 1 && sx < w - 1 && sy >= 1 && sy < h - 1) {
        put(i - 1, shows * ARMS);
        put(i + 1, shows * ARMS);
        put(i - w, shows * ARMS);
        put(i + w, shows * ARMS);
      }
      drawn += 1;
    }
  }
  return drawn;
}
