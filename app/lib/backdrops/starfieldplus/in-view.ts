/**
 * WHICH OF VERY MANY MAY BE IN VIEW (FLIGHT SPEED, 2026-12-23): a galaxy's grains and the far stars are tens of thousands, and on the way from
 * one star to another most of them lie behind you or aside. They are put in lumps once, and each picture asks the lumps. What comes back is
 * a bit for each, so those that may be seen are gone through in the order they always were: the picture is the same, cell for cell.
 *
 * A lump is let go only where every one of it is passed over by the drawing's own rules (`body.ts`, `draw-behind.ts`), with a little to spare.
 */
import { allOf, type Steps } from '../shared/slices';
import { grand } from './grand';
import type { PortraitGrains } from './portrait';
import type { Camera } from './universe';

/** Counted for the check (`Temp/check-omega-flight.cjs`): the lumps asked, and how many of what is in them was gone through. */
export const IN_VIEW = { lumps: 0, grains: 0, ways: 0 };

/** `which`: the lumps' own, one lump after another (each in rising order); `from`: where each begins; `at`: each one's middle and how far it reaches. */
type Lumps = { readonly which: Uint32Array; readonly from: Uint32Array; readonly at: Float64Array; readonly rank: Uint8Array; readonly seen: Uint32Array };

/** (In pieces: NO HITCH, it takes ten to thirty ms the first time.) */
function* lumpsOf(n: number, keyOf: (k: number) => number, keys: number, place: (k: number) => readonly [number, number, number], rankOf: (key: number) => number): Steps<Lumps> {
  const many = new Uint32Array(keys + 1);
  const key = new Uint32Array(n);
  for (let k = 0; k < n; k += 1) {
    if (k % 3000 === 2999) yield;
    many[(key[k] = keyOf(k)) + 1] += 1;
  }
  const used: number[] = [];
  for (let q = 0; q < keys; q += 1) if (many[q + 1] > 0) used.push(q);
  const next = new Uint32Array(keys);
  for (let q = 1; q < keys; q += 1) next[q] = next[q - 1] + many[q];
  const from = Uint32Array.from([...used.map((q) => next[q]), n]);
  const which = new Uint32Array(n);
  for (let k = 0; k < n; k += 1) which[next[key[k]]++] = k;
  const at = new Float64Array(used.length * 4);
  let done = 0;
  for (let l = 0; l < used.length; l += 1) {
    if (from[l] - done >= 1000) {
      done = from[l];
      yield;
    }
    const [low, high] = [[Infinity, Infinity, Infinity], [-Infinity, -Infinity, -Infinity]];
    for (let i = from[l]; i < from[l + 1]; i += 1) place(which[i]).forEach((v, d) => ([low[d], high[d]] = [Math.min(low[d], v), Math.max(high[d], v)]));
    const middle = low.map((v, d) => (v + high[d]) / 2);
    let reach = 0;
    for (let i = from[l]; i < from[l + 1]; i += 1) {
      const p = place(which[i]);
      reach = Math.max(reach, Math.hypot(p[0] - middle[0], p[1] - middle[1], p[2] - middle[2]));
    }
    at.set([...middle, reach * 1.0001 + 1e-6], l * 4);
  }
  return { which, from, at, rank: Uint8Array.from(used, rankOf), seen: new Uint32Array((n + 31) >> 5) };
}

/** A grain wheels round the heart by its `rank`, so a lump is of one rank, and turns as one. */
const ROUND = 10;
const grainLumps = new WeakMap<PortraitGrains, Lumps>();
const lumpsOfGrains = (grains: PortraitGrains): Lumps => grainLumps.get(grains) ?? allOf(grainLumpSteps(grains));
/** A galaxy's grains put in lumps ahead of its first picture (NO HITCH). */
export function* grainLumpSteps(grains: PortraitGrains): Steps<Lumps> {
  let lumps = grainLumps.get(grains);
  if (lumps === undefined) {
    const { x, y, z, rank } = grains;
    const way = (n: number): number => Math.min(ROUND - 1, Math.floor((Math.atan2(z[n], x[n]) / (Math.PI * 2) + 0.5) * ROUND));
    lumps = yield* lumpsOf(grains.n, (n) => rank[n] * ROUND + way(n), 256 * ROUND, (n) => [x[n], y[n], z[n]], (key) => Math.floor(key / ROUND));
    grainLumps.set(grains, lumps);
  }
  return lumps;
}

export type GrainsView = {
  readonly camera: Camera;
  readonly w: number;
  readonly h: number;
  /** How many ranks wheel, and each one's turn (cosine and sine). */
  readonly wheeling: number;
  readonly c: Float32Array;
  readonly s: Float32Array;
  /** Whether the hole bends them; and then the cosines of how far from straight ahead one may lie, and how far from the hole to have a twin. */
  readonly bend: boolean;
  readonly inView: number;
  readonly outward: boolean;
  readonly twins: number;
  /** How far ahead a grain is seen from (1; nearer come close to a far hole). */
  readonly least?: number;
};

const sineOf = (cosine: number): number => Math.sqrt(Math.max(0, 1 - cosine * cosine));

/** A bit for each of the first `count` grains: whether it may be in view (`view` null: all of them). */
export function seenGrains(grains: PortraitGrains, count: number, view: GrainsView | null): Uint32Array {
  const lumps = lumpsOfGrains(grains);
  const { which, from, at, rank, seen } = lumps;
  if (view === null) {
    seen.fill(0xffffffff);
    if ((count & 31) !== 0) seen[count >> 5] = 2 ** (count & 31) - 1;
    IN_VIEW.grains += count;
    return seen;
  }
  seen.fill(0);
  const { camera, wheeling, c, s, bend, inView, outward, twins } = view;
  const { x: cx, y: cy, z: cz, rx, ry, rz, ux, uy, uz, fx, fy, fz, focal } = camera;
  const [halfW, halfH] = [view.w / 2, view.h / 2];
  const [longW, longH] = [Math.hypot(focal, halfW), Math.hypot(focal, halfH)];
  const { ex, ey, ez, distance: holeAt } = grand;
  const [aside, twinAside] = [sineOf(inView), sineOf(twins)];
  const all = rank.length;
  let gone = 0;
  for (let l = 0; l < all; l += 1) {
    let dx = at[l * 4];
    const dy = at[l * 4 + 1] - cy;
    let dz = at[l * 4 + 2];
    const reach = at[l * 4 + 3] + 0.01;
    const k = rank[l];
    if (k < wheeling) [dx, dz] = [dx * c[k] - dz * s[k], dx * s[k] + dz * c[k]];
    dx -= cx;
    dz -= cz;
    const ahead = dx * fx + dy * fy + dz * fz;
    const off2 = dx * dx + dy * dy + dz * dz;
    let plain = !bend;
    if (bend) {
      // Outside the cone nothing is bent into view from.
      if (Math.sqrt(Math.max(0, off2 - ahead * ahead)) * inView - ahead * aside > reach) continue;
      const toward = dx * ex + dy * ey + dz * ez;
      // All of it nearer than the hole: seen where it is. Behind it, with the hole on the screen: what is off the screen stays off, but for a twin.
      plain = toward + reach <= holeAt || (outward && Math.sqrt(Math.max(0, off2 - toward * toward)) * twins - toward * twinAside > reach);
    }
    if (plain) {
      if (ahead + reach <= (view.least ?? 1)) continue;
      const right = dx * rx + dy * ry + dz * rz;
      if (Math.abs(right) * focal - ahead * halfW > reach * longW) continue;
      const up = dx * ux + dy * uy + dz * uz;
      if (Math.abs(up) * focal - ahead * halfH > reach * longH) continue;
    }
    for (let i = from[l], end = from[l + 1]; i < end; i += 1) {
      const n = which[i];
      if (n >= count) break;
      seen[n >> 5] |= 1 << (n & 31);
      gone += 1;
    }
  }
  IN_VIEW.lumps += all;
  IN_VIEW.grains += gone;
  return seen;
}

/** The far stars, by which way they lie (each one long): in lumps of neighbours on the six sides of a box. */
const SIDE = 5;
const wayLumps = new WeakMap<object, Lumps & { readonly count: number }>();
export function waysOf(stars: Float32Array, count: number): Lumps {
  const kept = wayLumps.get(stars);
  return kept !== undefined && kept.count === count ? kept : allOf(waySteps(stars, count));
}
/** The far stars put in lumps ahead of their first picture (NO HITCH). */
export function* waySteps(stars: Float32Array, count: number): Steps<Lumps> {
  const kept = wayLumps.get(stars);
  if (kept !== undefined && kept.count === count) return kept;
  const side = (v: number): number => Math.min(SIDE - 1, Math.max(0, Math.floor(((v + 1) / 2) * SIDE)));
  const keyOf = (n: number): number => {
    const [x, y, z] = [stars[n * 3], stars[n * 3 + 1], stars[n * 3 + 2]];
    const [ax, ay, az] = [Math.abs(x), Math.abs(y), Math.abs(z)];
    const [face, a, b, c] = ax >= ay && ax >= az ? [x > 0 ? 0 : 1, y, z, ax] : ay >= az ? [y > 0 ? 2 : 3, x, z, ay] : [z > 0 ? 4 : 5, x, y, az];
    return (face * SIDE + side(a / Math.max(1e-9, c))) * SIDE + side(b / Math.max(1e-9, c));
  };
  const lumps = { ...(yield* lumpsOf(count, keyOf, 6 * SIDE * SIDE, (n) => [stars[n * 3], stars[n * 3 + 1], stars[n * 3 + 2]], () => 0)), count };
  wayLumps.set(stars, lumps);
  return lumps;
}

/** Marks those (`lumps.seen`) that lie within `ahead` (a cosine) of the way (`fx`, `fy`, `fz`), or within `near` of (`ex`, `ey`, `ez`) (2: none do). */
export function seenWays(lumps: Lumps, count: number, fx: number, fy: number, fz: number, ahead: number, ex: number, ey: number, ez: number, near: number): void {
  const { which, from, at, seen } = lumps;
  seen.fill(0);
  let gone = 0;
  for (let l = 0; l + 1 < from.length; l += 1) {
    const [x, y, z, reach] = [at[l * 4], at[l * 4 + 1], at[l * 4 + 2], at[l * 4 + 3] + 1e-5];
    // (Two ways that far apart: their product with a third differs by no more.)
    if (x * fx + y * fy + z * fz + reach < ahead && (near > 1 || x * ex + y * ey + z * ez + reach < near)) continue;
    for (let i = from[l], end = from[l + 1]; i < end; i += 1) seen[which[i] >> 5] |= 1 << (which[i] & 31);
    gone += from[l + 1] - from[l];
  }
  IN_VIEW.lumps += from.length - 1;
  IN_VIEW.ways += gone;
}
