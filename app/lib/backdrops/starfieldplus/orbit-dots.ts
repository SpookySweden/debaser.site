/**
 * THE PICKER, part 1: an orbit as one thin line that never comes apart however near one is (pure; `draw-orbits.ts` asks it for a world's orbit and a moon's rail).
 * `orbitPieces` cuts the orbit in 8 and halves each piece until it is as good as straight on the screen; what lies wholly out of the picture is left out. `cellsAlong` runs along a piece: one cell a column where it lies more
 * across than up, one a row where it stands, so that no cell is missing and none is there twice. Some fifty places of an orbit are worked out, not a thousand.
 */
import type { Camera, Vec } from './universe';

/** An orbit as it stands in the picture's space: its middle, and from there to where it is nearest its sun (`u`) and a quarter further on (`v`). `bent`: its places asked one by one (a stretch that is not the same all round), written over the point given. */
export type Ring = { c: Vec; u: Vec; v: Vec; bent: ((angle: number, out: Vec) => void) | null };
export type Sight = { camera: Camera; w: number; h: number; bentX: number; bentY: number };
/** A piece as good as straight: where each end is on the screen, how far off, and its angle on the orbit. */
export type Piece = { x0: number; y0: number; z0: number; a0: number; x1: number; y1: number; z1: number; a1: number };
/** One cell of it: where, how far off, its angle on the orbit, and how far along its piece it is (0 to 1). */
export type PutCell = (i: number, x: number, y: number, depth: number, angle: number, along: number) => void;

/** How far (cells) a piece may bend away from straight, and how much of a turn it may be at the most. */
export const STRAIGHT = { cells: 0.35, turn: Math.PI / 16 };
/** Nearer than this in front of the eye nothing is drawn. */
export const NEAREST = 1e-3;
const PIECES = 8;
/** Halved no further, whatever comes. */
const DEEPEST = 31;

const point: Vec = { x: 0, y: 0, z: 0 };
/** The point last worked out, as the eye has it: right, down, ahead. */
let px = 0, py = 0, pz = 0;
/** What the walk under way goes by (one at a time; nothing is made for a piece). */
let ring: Ring, eye: Sight, give: (piece: Piece) => void, reach = 0;
let left = 0, right = 0, over = 0, under = 0, nLeft = 1, nRight = 1, nOver = 1, nUnder = 1;
const PIECE: Piece = { x0: 0, y0: 0, z0: 0, a0: 0, x1: 0, y1: 0, z1: 0, a1: 0 };
/** Whether the last piece ran by columns (1) or rows (2); 0: it is the first. */
let ran = 0;

function at(angle: number): void {
  if (ring.bent !== null) ring.bent(angle, point);
  else {
    const a = Math.cos(angle), b = Math.sin(angle);
    point.x = ring.c.x + ring.u.x * a + ring.v.x * b;
    point.y = ring.c.y + ring.u.y * a + ring.v.y * b;
    point.z = ring.c.z + ring.u.z * a + ring.v.z * b;
  }
  const c = eye.camera, x = point.x - c.x, y = point.y - c.y, z = point.z - c.z;
  px = x * c.rx + y * c.ry + z * c.rz;
  py = -(x * c.ux + y * c.uy + z * c.uz);
  pz = x * c.fx + y * c.fy + z * c.fz;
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
  if (az > NEAREST && bz > NEAREST && turn <= STRAIGHT.turn + 1e-9) {
    const { focal } = eye.camera;
    if (bulge * focal <= STRAIGHT.cells * Math.min(az, bz)) {
      const ka = focal / az, kb = focal / bz, mx = eye.w / 2 + eye.bentX, my = eye.h / 2 + eye.bentY;
      PIECE.x0 = mx + ax * ka; PIECE.y0 = my + ay * ka; PIECE.z0 = az; PIECE.a0 = angle;
      PIECE.x1 = mx + bx * kb; PIECE.y1 = my + by * kb; PIECE.z1 = bz; PIECE.a1 = to;
      give(PIECE);
      return;
    }
  }
  if (deep > DEEPEST) return;
  const middle = angle + turn / 2;
  at(middle);
  const mx = px, my = py, mz = pz;
  halve(angle, ax, ay, az, middle, mx, my, mz, deep + 1);
  halve(middle, mx, my, mz, to, bx, by, bz, deep + 1);
}

/** Every piece of `of` that may be in the picture, in order, to `each` (always the same object: read it, don't keep it). */
export function orbitPieces(of: Ring, sight: Sight, each: (piece: Piece) => void): void {
  ring = of; eye = sight; give = each; ran = 0;
  reach = Math.max(Math.hypot(of.u.x, of.u.y, of.u.z), Math.hypot(of.v.x, of.v.y, of.v.z));
  const { focal } = sight.camera;
  left = (-sight.w / 2 - sight.bentX) / focal; right = (sight.w / 2 - sight.bentX) / focal;
  over = (-sight.h / 2 - sight.bentY) / focal; under = (sight.h / 2 - sight.bentY) / focal;
  nLeft = Math.hypot(1, left); nRight = Math.hypot(1, right); nOver = Math.hypot(1, over); nUnder = Math.hypot(1, under);
  const step = (Math.PI * 2) / PIECES;
  at(0);
  const fx = px, fy = py, fz = pz;
  let x = fx, y = fy, z = fz;
  for (let n = 0; n < PIECES; n += 1) {
    if (n < PIECES - 1) at((n + 1) * step);
    else { px = fx; py = fy; pz = fz; }
    const bx = px, by = py, bz = pz;
    halve(n * step, x, y, z, (n + 1) * step, bx, by, bz, 0);
    x = bx; y = by; z = bz;
  }
}

/** One cell of piece `p`, `t` of its way along the screen. */
function one(p: Piece, w: number, h: number, put: PutCell, x: number, y: number, t: number): void {
  if (x < 0 || x >= w || y < 0 || y >= h) return;
  // (Evenly along the screen is not evenly along the orbit: by how far off each end is.)
  const far = 1 / p.z0, near = far + (1 / p.z1 - far) * t, along = t / p.z1 / near;
  put(Math.floor(y) * w + Math.floor(x), x, y, 1 / near, p.a0 + (p.a1 - p.a0) * along, along);
}
/** The cells of a piece in a picture `w` by `h`, one after another. */
export function cellsAlong(p: Piece, w: number, h: number, put: PutCell): void {
  const dx = p.x1 - p.x0, dy = p.y1 - p.y0, across = Math.abs(dx) >= Math.abs(dy);
  const way = across ? 1 : 2;
  // (Where the line turns from lying to standing, the cell it turns in.)
  if (ran !== way) one(p, w, h, put, p.x0, p.y0, 0);
  ran = way;
  const from = across ? p.x0 : p.y0, long = across ? dx : dy, most = across ? w : h;
  if (long === 0) return;
  // (The middles of the columns from one end up to the other, the other's own left to the next piece.)
  const on = long > 0;
  const first = on ? Math.max(0, Math.ceil(from - 0.5)) : Math.min(most - 1, Math.floor(from - 0.5));
  const last = on ? Math.min(most - 1, Math.ceil(from + long - 0.5) - 1) : Math.max(0, Math.floor(from + long - 0.5) + 1);
  for (let c = first; on ? c <= last : c >= last; c += on ? 1 : -1) {
    const t = (c + 0.5 - from) / long;
    if (across) one(p, w, h, put, c + 0.5, p.y0 + dy * t, t);
    else one(p, w, h, put, p.x0 + dx * t, c + 0.5, t);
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
