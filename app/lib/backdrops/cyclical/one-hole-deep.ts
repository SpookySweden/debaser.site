import { BEND, BENDS, soft } from './one-hole';
import { behindOf, fromOf, LIGHT } from './one-hole-light';

/**
 * ONE BLACK HOLE, near by: each galaxy is bent BY ITS OWN DEPTH. What is far behind everything (the far field, the web's threads) is one sheet, and bent as one (`bendAll`); a galaxy stands at a depth of its own in the web (`lift.ts`), so it is held back
 * from that sheet, drawn by itself, and laid once the sheet is bent: one behind a hole as the light from there goes round it (`fromOf`), the more the farther behind; one that stands before the hole as it is. And what the hole itself is going to take is no
 * light from behind: it stands in the hole's own knot, and waits; that is left as it is too. (Bent with the sheet, one of those stood right behind nearly every hole, as a thin full circle.)
 *
 * From afar (`BLENDS`, the map's zoom) a galaxy is a cell and no depth is seen: there all are bent as the sheet is, and come over to their own depth as one comes nearer, little by little.
 * Lengths are in cells, but where it says discs. Pure: no clock, no random, and only sums, products and roots.
 */
export const BLENDS = { from: 3, to: 5 };
/** So many discs behind it, and it is bent as much as the law says: at the hole's own depth, not at all. */
const COMES = 1.5;
/** Less than this (cells) is no bend: it is laid as it is. */
const LEAST = 0.4;

/** A hole that bends: its middle and half width; how far off us it is (as `lift.ts` has it: one over a zoom); and who its catch is (`catches`: one number for all holes that are ever one, -1: nobody). */
export type Glass = { x: number; y: number; r: number; off: number; catches: number };
/** All of a picture. `cells`: to a width of the map, at the holes' depth; `own`: how much each goes by its own depth; `catches`: whose each galaxy is. */
export type Held = { w: number; h: number; glasses: Glass[]; cells: number; own: number; catches: Int32Array };
export const ownAt = (zoom: number): number => soft((zoom - BLENDS.from) / (BLENDS.to - BLENDS.from));
export const heldOf = (): Held => ({ w: 0, h: 0, glasses: [], cells: 0, own: 1, catches: new Int32Array(0) });

/** Whether a galaxy at (`x`, `y`), `reach` cells to either side, is where a hole bends anything: then it is to be held back. */
export function holds({ glasses }: Held, x: number, y: number, reach: number): boolean {
  for (let k = 0; k < glasses.length; k += 1) {
    const { x: gx, y: gy, r } = glasses[k];
    const far = r * BENDS + reach;
    if ((x - gx) * (x - gx) + (y - gy) * (y - gy) < far * far) return true;
  }
  return false;
}

/** Where a galaxy is drawn by itself first, `TILE.wide` cells either way: always so many whole fours of cells off its place, so that its dither is the picture's. */
export const TILE = { wide: 512, cells: new Uint32Array(0), x: 0, y: 0 };
const fours = (v: number): number => 4 * Math.round((TILE.wide / 2 - v) / 4);

/** How far off a hole's middle what is seen so far off has its light from (both in cells, under 0: from the other side; `NOWHERE`): every half cell from the disc's edge on. */
const WAY = { n: 0, from: new Float64Array(0), edge: 0 };
const NOWHERE = -1e9;
const PER = 2;
function waysOf({ r }: Glass, depth: number, sheet: number, own: number): void {
  const reach = r * BENDS;
  WAY.edge = r;
  WAY.n = Math.ceil((reach - r) * PER) + 2;
  if (WAY.from.length < WAY.n) WAY.from = new Float64Array(WAY.n * 2);
  const whole = BEND.ring * BEND.whole;
  for (let j = 0; j < WAY.n; j += 1) {
    const b = 1 + j / PER / r;
    let moved = 0;
    if (own > 0) {
      const from = fromOf(b, depth);
      if (from === -Infinity) moved = Infinity;
      else moved += own * (b - from);
    }
    if (sheet > 0) {
      const q = (BEND.ring / b) * (BEND.ring / b);
      if (q > LIGHT.LAST) moved = Infinity;
      else moved += sheet * b * (1 - behindOf(q));
    }
    WAY.from[j] = moved === Infinity ? NOWHERE : (b - moved * (1 - soft((b - whole) / (BENDS - whole)))) * r;
  }
}
/** How far out a hole moves what stands `far` cells off its middle, about: for who moves it most, and for the others, whose bend it is moved by as a whole. */
function shift({ r }: Glass, far: number, depth: number, sheet: number, own: number): number {
  const beta = far / r;
  if (beta >= BENDS) return 0;
  const R = Math.sqrt(beta * beta + depth * depth);
  const e = own * ((LIGHT.m4 / 4) * (R + depth) * (R + depth)) / Math.max(1e-6, R) + sheet * BEND.ring * BEND.ring;
  const b = (beta + Math.sqrt(beta * beta + 4 * e)) / 2;
  return (b - beta) * (1 - soft((b - BEND.ring * BEND.whole) / (BENDS - BEND.ring * BEND.whole))) * r;
}

const SEEN = { glass: [] as Glass[], depth: [] as number[], sheet: [] as number[], own: [] as number[], moved: [] as number[] };
/**
 * Galaxy `i` at (`x`, `y`), `off` from us and reaching `reach` cells to either side, as it is seen, onto `pixels`. `draw`: draws it, with its middle there, onto that picture so wide and high.
 * Returns how far it is moved at the most, in cells (0: laid as it is).
 */
export function layHeld(pixels: Uint32Array, held: Held, i: number, x: number, y: number, off: number, reach: number, draw: (onto: Uint32Array, w: number, h: number, x: number, y: number) => void): number {
  const { w, h, glasses, cells, own: near, catches } = held;
  let n = 0;
  let most = -1;
  for (const glass of glasses) {
    const [dx, dy] = [x - glass.x, y - glass.y];
    const far = Math.sqrt(dx * dx + dy * dy);
    if (far >= glass.r * BENDS + reach) continue;
    const depth = Math.max(0, ((off - glass.off) * cells) / glass.r);
    const own = i >= 0 && catches[i] === glass.catches && glass.catches >= 0 ? 0 : near * soft(depth / COMES);
    const moved = shift(glass, Math.max(0, far - reach), depth, 1 - near, own);
    if (moved < LEAST) continue;
    SEEN.glass[n] = glass;
    SEEN.depth[n] = depth;
    SEEN.own[n] = own;
    SEEN.sheet[n] = 1 - near;
    SEEN.moved[n] = moved;
    if (most < 0 || moved > SEEN.moved[most]) most = n;
    n += 1;
  }
  if (most < 0) {
    draw(pixels, w, h, x, y);
    return 0;
  }
  const { wide } = TILE;
  if (TILE.cells.length === 0) TILE.cells = new Uint32Array(wide * wide);
  TILE.x = fours(x);
  TILE.y = fours(y);
  draw(TILE.cells, wide, wide, x + TILE.x, y + TILE.y);
  for (let k = 0; k < n; k += 1) {
    // (Moved as a whole by the other holes, and bent by this one. Its own side is seen by the one that bends it most; the other side, close round the disc, by each.)
    let [mx, my] = [0, 0];
    for (let j = 0; j < n; j += 1) {
      if (j === k) continue;
      const [dx, dy] = [x - SEEN.glass[j].x, y - SEEN.glass[j].y];
      const far = Math.max(1e-6, Math.sqrt(dx * dx + dy * dy));
      const by = shift(SEEN.glass[j], far, SEEN.depth[j], SEEN.sheet[j], SEEN.own[j]) / far;
      mx += dx * by;
      my += dy * by;
    }
    waysOf(SEEN.glass[k], SEEN.depth[k], SEEN.sheet[k], SEEN.own[k]);
    lay(pixels, w, h, SEEN.glass[k], x, y, mx, my, reach, k === most);
  }
  const [x0, x1] = [Math.max(0, Math.floor(x + TILE.x - reach) - 2), Math.min(wide, Math.ceil(x + TILE.x + reach) + 3)];
  const [y0, y1] = [Math.max(0, Math.floor(y + TILE.y - reach) - 2), Math.min(wide, Math.ceil(y + TILE.y + reach) + 3)];
  for (let b = y0; b < y1; b += 1) TILE.cells.fill(0, b * wide + x0, b * wide + x1);
  return SEEN.moved[most];
}
/** What is on the tile, a galaxy at (`x`, `y`) moved by (`mx`, `my`), as it is seen round one hole by `WAY`; `both`: on its own side too, or only on the other. */
function lay(pixels: Uint32Array, w: number, h: number, glass: Glass, x: number, y: number, mx: number, my: number, reach: number, both: boolean): void {
  const [dx, dy] = [x + mx - glass.x, y + my - glass.y];
  const far = Math.sqrt(dx * dx + dy * dy);
  const [lo, hi] = [Math.max(0, far - reach), far + reach];
  const round = reach >= far * 0.999;
  for (let side = both ? 1 : -1; side >= -1; side -= 2) {
    // How far out from the disc it is seen on this side.
    let [first, last] = [-1, -1];
    for (let j = 0; j < WAY.n; j += 1) {
      const v = WAY.from[j];
      if (v === NOWHERE || v * side < lo || v * side > hi) continue;
      if (first < 0) first = j;
      last = j;
    }
    if (first < 0) continue;
    const [b0, b1] = [WAY.edge + Math.max(0, first - 1) / PER, WAY.edge + (last + 1) / PER];
    // And how far round: the box of that piece of a ring.
    let [x0, x1, y0, y1] = [-b1, b1, -b1, b1];
    if (!round) {
      const [ux, uy] = [(side * dx) / far, (side * dy) / far];
      const s = reach / far;
      const c = Math.sqrt(1 - s * s);
      [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity];
      for (let k = 0; k < 4; k += 1) {
        const [b, t] = [k < 2 ? b0 : b1, k % 2 === 0 ? s : -s];
        const [px, py] = [(ux * c - uy * t) * b, (uy * c + ux * t) * b];
        [x0, x1, y0, y1] = [Math.min(x0, px), Math.max(x1, px), Math.min(y0, py), Math.max(y1, py)];
      }
      if (ux >= c) x1 = b1;
      if (-ux >= c) x0 = -b1;
      if (uy >= c) y1 = b1;
      if (-uy >= c) y0 = -b1;
    }
    cellsOf(pixels, w, h, glass, mx, my, b0, b1, both ? 0 : 1, Math.max(0, Math.floor(glass.x + x0) - 1), Math.min(w - 1, Math.ceil(glass.x + x1) + 1), Math.max(0, Math.floor(glass.y + y0) - 1), Math.min(h - 1, Math.ceil(glass.y + y1) + 1));
    // (Right behind, both sides are one ring, and all of it is in this box but what is nearer in: that is the other side's.)
  }
}
/** `only`: 1, only what is seen on the other side. */
function cellsOf(pixels: Uint32Array, w: number, h: number, glass: Glass, mx: number, my: number, b0: number, b1: number, only: number, x0: number, x1: number, y0: number, y1: number): void {
  const { wide, cells } = TILE;
  const { from, edge, n } = WAY;
  const [ox, oy] = [glass.x - mx + TILE.x, glass.y - my + TILE.y];
  const [near2, far2] = [b0 * b0, b1 * b1];
  for (let b = y0; b <= y1; b += 1) {
    const dy = b + 0.5 - glass.y;
    for (let a = x0; a <= x1; a += 1) {
      const dx = a + 0.5 - glass.x;
      const d2 = dx * dx + dy * dy;
      if (d2 < near2 || d2 > far2) continue;
      const d = Math.sqrt(d2);
      const at = (d - edge) * PER;
      const j = at > 0 ? Math.floor(at) : 0;
      if (j + 1 >= n) continue;
      const [v0, v1] = [from[j], from[j + 1]];
      if (v0 === NOWHERE || v1 === NOWHERE) continue;
      const v = v0 + (v1 - v0) * (at - j);
      if (only === 1 && v >= 0) continue;
      const k = v / d;
      const sx = Math.floor(ox + dx * k);
      const sy = Math.floor(oy + dy * k);
      if (sx < 0 || sy < 0 || sx >= wide || sy >= wide) continue;
      const ink = cells[sy * wide + sx];
      if (ink !== 0) pixels[b * w + a] = ink;
    }
  }
}
