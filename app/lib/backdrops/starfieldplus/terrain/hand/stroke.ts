/**
 * THE HAND: a STROKE is one hand on one face of a world for up to three seconds, and all that is ever kept or sent of what somebody did: whole numbers only, about
 * a hundred bytes. No letters can stand in one (`readStroke`). The land is worked out from the list of them, in the list's order (past.ts).
 */
import { HANDS, NARROW, WIDE, act } from './hands';
import type { Land } from './land';
import { ACROSS, ALONG, keyOf } from './places';

export const STEPS_A_SECOND = 90;
/** The longest a stroke is (steps), its points at most, and how many steps lie between two. */
export const LONGEST = 270;
export const POINTS = 16;
export const BETWEEN = LONGEST / (POINTS - 1);

/** The layout of the galaxy its worlds are of: `LAYOUT_VERSION` in cyclical/layout.ts, whose file is too heavy for a helper (the check holds the two together). */
export const LAYOUT = 5;

export type Stroke = {
  /** Whose it is (a number drawn once in each browser), and which of theirs. */
  who: number;
  n: number;
  /** When it began, in steps of the clock everybody shares (ninetieths of a second since 1970). */
  at: number;
  face: number;
  /** Which hand (`HANDS`), whether it takes, how wide. */
  hand: number;
  take: number;
  wide: number;
  /** How many steps it lasted, where it began (places along the face), and from there each next point as a step from the one before: x, y, x, y. */
  long: number;
  x: number;
  y: number;
  path: number[];
  /** What it costs: nothing yet. */
  cost: number;
};
export type StrokeId = readonly [who: number, n: number];

const SPAN = ALONG * ACROSS;
/** How far a point may lie from the one before (places). */
export const STRIDE = 2047;
const HEAD = 12;

/** As it is kept and sent: numbers in a row. */
export const packStroke = (s: Stroke): number[] => [LAYOUT, s.who, s.n, s.at, s.face, s.hand, s.take, s.wide, s.long, s.x, s.y, s.cost, ...s.path];

/** A stroke out of what was kept or sent; null for anything that is not one, or of another layout of the galaxy (its worlds are others). */
export function readStroke(raw: unknown): Stroke | null {
  if (!Array.isArray(raw) || raw.length < HEAD || raw.length > HEAD + (POINTS - 1) * 2 || (raw.length - HEAD) % 2 !== 0) return null;
  if (!raw.every((v: unknown) => Number.isSafeInteger(v))) return null;
  const [layout, who, n, at, face, hand, take, wide, long, x, y, cost, ...path] = raw as number[];
  const within = (v: number, least: number, most: number): boolean => v >= least && v <= most;
  const good = layout === LAYOUT && who >= 0 && n >= 0 && at >= 0 && within(face, 0, 5) && within(hand, 0, HANDS.length - 1) && within(take, 0, 1) && within(wide, NARROW, WIDE) &&
    within(long, 1, LONGEST) && within(x, 0, SPAN - 1) && within(y, 0, SPAN - 1) && cost === 0 && path.length / 2 === Math.ceil(long / BETWEEN) && path.every((v) => within(v, -STRIDE, STRIDE));
  if (!good) return null;
  let [px, py] = [x, y];
  for (let k = 0; k < path.length; k += 2) {
    px += path[k];
    py += path[k + 1];
    if (!within(px, 0, SPAN - 1) || !within(py, 0, SPAN - 1)) return null;
  }
  return { who, n, at, face, hand, take, wide, long, x, y, path, cost };
}

/** The list's order, the same for everybody whenever each of them arrived: when it began, then whose, then which. */
export const before = (a: Stroke, b: Stroke): number => a.at - b.at || a.who - b.who || a.n - b.n;
export const sameStroke = (a: Stroke, [who, n]: StrokeId): boolean => a.who === who && a.n === n;

/** Where a stroke's hand is in its step `s`, in places along its face: straight from point to point. */
const SPOT = new Int32Array(2);
function spotAt(k: Stroke, s: number): void {
  const leg = (s / BETWEEN) | 0;
  let [x, y] = [k.x, k.y];
  for (let p = 0; p < leg; p += 1) {
    x += k.path[p * 2];
    y += k.path[p * 2 + 1];
  }
  const span = Math.min(BETWEEN, k.long - leg * BETWEEN);
  const on = s - leg * BETWEEN;
  SPOT[0] = x + Math.round((k.path[leg * 2] * on) / span);
  SPOT[1] = y + Math.round((k.path[leg * 2 + 1] * on) / span);
}

/** One step of a stroke, its own `s`-th, on a land. */
export function strokeStep(L: Land, k: Stroke, s: number): void {
  spotAt(k, s);
  act(L, HANDS[k.hand], keyOf(k.face, SPOT[0] >> 4, SPOT[1] >> 4), SPOT[0] & 15, SPOT[1] & 15, k.wide, k.take === 1);
}

/** A stroke in the making: told of the hand's place at every step it works, it keeps those it needs. */
export type Making = Omit<Stroke, 'path'> & { points: number[]; lastX: number; lastY: number };
export const beginStroke = (who: number, n: number, at: number, face: number, hand: number, take: number, wide: number, x: number, y: number): Making => ({ who, n, at, face, hand, take, wide, long: 0, x, y, points: [], lastX: x, lastY: y, cost: 0 });
export function growStroke(m: Making, x: number, y: number): void {
  if (m.long > 0 && m.long % BETWEEN === 0) m.points.push(x, y);
  m.long += 1;
  m.lastX = x;
  m.lastY = y;
}
/** Done: its points as steps from one to the next, the last where the hand was lifted. */
export function endStroke(m: Making): Stroke {
  const all = [...m.points, m.lastX, m.lastY];
  const path: number[] = [];
  let [px, py] = [m.x, m.y];
  for (let k = 0; k < all.length; k += 2) {
    const dx = Math.max(-STRIDE, Math.min(STRIDE, all[k] - px));
    const dy = Math.max(-STRIDE, Math.min(STRIDE, all[k + 1] - py));
    path.push(dx, dy);
    px += dx;
    py += dy;
  }
  const { who, n, at, face, hand, take, wide, long, x, y, cost } = m;
  return { who, n, at, face, hand, take, wide, long, x, y, path, cost };
}
