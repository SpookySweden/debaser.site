/**
 * THE PICKER, part 1: where the dots of an orbit go, so that it never comes apart however near one is (pure; `draw-orbits.ts` asks it for a world's orbit and a moon's rail).
 * The orbit is cut in 8, and each piece halved while its ends stand more than `least` cells apart on the screen. A dot's light grows with the piece it halved: none at `least`, all of it at `most`. So two neighbours are
 * never more than `least` apart, full ones about `most`; none pops in, and none crawls, for each has its one place on the orbit. What lies wholly out of the picture is left out.
 */
import type { Camera, Vec } from './universe';

/** An orbit as it stands in the picture's space: its middle, and from there to where it is nearest its sun (`u`) and a quarter further on (`v`). `bent`: its places asked one by one (a stretch that is not the same all round), written over the point given. */
export type Ring = { c: Vec; u: Vec; v: Vec; bent: ((angle: number, out: Vec) => void) | null };
export type Sight = { camera: Camera; w: number; h: number; bentX: number; bentY: number };
/** One dot: where on the screen, how far off, its angle on the orbit, how much of its light. */
export type PutDot = (x: number, y: number, depth: number, angle: number, light: number) => void;

/** The gaps, in cells: of a line of fine dots, and of an unbroken one. */
export const FINE = { least: 2, most: 4 };
export const UNBROKEN = { least: 0.7, most: 1.4 };
/** Nearer than this in front of the eye nothing is drawn. */
export const NEAREST = 1e-3;
const PIECES = 8;
/** Halved no further, whatever comes (2^34 dots on an orbit). */
const DEEPEST = 31;

const point: Vec = { x: 0, y: 0, z: 0 };
/** The point last worked out, as the eye has it: right, down, ahead. */
let px = 0, py = 0, pz = 0;
/** What the walk under way goes by (one at a time; nothing is made for a dot). */
let ring: Ring, eye: Sight, put: PutDot, least = 2, most = 4, reach = 0;
let left = 0, right = 0, over = 0, under = 0, nLeft = 1, nRight = 1, nOver = 1, nUnder = 1;

function at(angle: number): void {
  if (ring.bent !== null) ring.bent(angle, point);
  else {
    const [a, b] = [Math.cos(angle), Math.sin(angle)];
    point.x = ring.c.x + ring.u.x * a + ring.v.x * b;
    point.y = ring.c.y + ring.u.y * a + ring.v.y * b;
    point.z = ring.c.z + ring.u.z * a + ring.v.z * b;
  }
  const c = eye.camera, x = point.x - c.x, y = point.y - c.y, z = point.z - c.z;
  px = x * c.rx + y * c.ry + z * c.rz;
  py = -(x * c.ux + y * c.uy + z * c.uz);
  pz = x * c.fx + y * c.fy + z * c.fz;
}

function dot(x: number, y: number, z: number, angle: number, light: number): void {
  if (z <= NEAREST) return;
  const k = eye.camera.focal / z, sx = eye.w / 2 + x * k + eye.bentX, sy = eye.h / 2 + y * k + eye.bentY;
  if (sx >= 0 && sx < eye.w && sy >= 0 && sy < eye.h) put(sx, sy, z, angle, light);
}

function halve(angle: number, ax: number, ay: number, az: number, to: number, bx: number, by: number, bz: number, deep: number): void {
  const turn = to - angle;
  // (No point between two of an orbit's stands farther from the straight way between them than this.)
  const bulge = (reach * turn * turn) / 8;
  if (az < NEAREST - bulge && bz < NEAREST - bulge) return;
  if (ax - left * az < -bulge * nLeft && bx - left * bz < -bulge * nLeft) return;
  if (ax - right * az > bulge * nRight && bx - right * bz > bulge * nRight) return;
  if (ay - over * az < -bulge * nOver && by - over * bz < -bulge * nOver) return;
  if (ay - under * az > bulge * nUnder && by - under * bz > bulge * nUnder) return;
  let gap = Infinity;
  if (az > NEAREST && bz > NEAREST) {
    const { focal } = eye.camera;
    // (Seen edge on, two places either side of the orbit's end lie on each other, and the end itself is a way off: so by the bulge too.)
    gap = Math.max(Math.hypot(ax / az - bx / bz, ay / az - by / bz) * focal, (2 * bulge * focal) / Math.max(az, bz));
    if (gap <= least) return;
  }
  if (deep > DEEPEST) return;
  const middle = angle + turn / 2;
  at(middle);
  const [mx, my, mz] = [px, py, pz];
  dot(mx, my, mz, middle, Math.min(1, (gap - least) / (most - least)));
  halve(angle, ax, ay, az, middle, mx, my, mz, deep + 1);
  halve(middle, mx, my, mz, to, bx, by, bz, deep + 1);
}

/** Every dot of `of` that is in the picture, to `each`; two neighbours never more than `gaps.least` cells apart. */
export function orbitDots(of: Ring, sight: Sight, gaps: { least: number; most: number }, each: PutDot): void {
  [ring, eye, put, least, most] = [of, sight, each, gaps.least, gaps.most];
  reach = Math.max(Math.hypot(of.u.x, of.u.y, of.u.z), Math.hypot(of.v.x, of.v.y, of.v.z));
  const { focal } = sight.camera;
  [left, right] = [(-sight.w / 2 - sight.bentX) / focal, (sight.w / 2 - sight.bentX) / focal];
  [over, under] = [(-sight.h / 2 - sight.bentY) / focal, (sight.h / 2 - sight.bentY) / focal];
  [nLeft, nRight, nOver, nUnder] = [Math.hypot(1, left), Math.hypot(1, right), Math.hypot(1, over), Math.hypot(1, under)];
  const step = (Math.PI * 2) / PIECES;
  at(0);
  const [fx, fy, fz] = [px, py, pz];
  let [x, y, z] = [fx, fy, fz];
  for (let n = 0; n < PIECES; n += 1) {
    dot(x, y, z, n * step, 1);
    if (n < PIECES - 1) at((n + 1) * step);
    const [bx, by, bz] = n < PIECES - 1 ? [px, py, pz] : [fx, fy, fz];
    halve(n * step, x, y, z, (n + 1) * step, bx, by, bz, 0);
    [x, y, z] = [bx, by, bz];
  }
}

/** How near and how far an orbit comes, ahead of the eye (never less than nothing). */
export function ringReach(of: Ring, camera: Camera, out: { near: number; far: number }): void {
  const ahead = (v: Vec) => v.x * camera.fx + v.y * camera.fy + v.z * camera.fz;
  const middle = (of.c.x - camera.x) * camera.fx + (of.c.y - camera.y) * camera.fy + (of.c.z - camera.z) * camera.fz;
  const wide = Math.hypot(ahead(of.u), ahead(of.v));
  out.near = Math.max(0, middle - wide);
  out.far = Math.max(0, middle + wide);
}
