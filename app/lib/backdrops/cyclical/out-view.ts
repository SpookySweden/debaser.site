import { nearest } from './web-cloth';
import { eyeOf, lensFor, lookOf, SIZES, type Stand, type V3 } from './web-eye';
import { H, W } from './rails';
import type { Look } from './web-paint';
import { ease } from './web-ripples';

/**
 * ONE MORE ROLL OUT, the way: ONE CAMERA, from the whole map to the shape and back. Everything goes by `k` alone, how many times larger the view is than the map as it stands on the screen (its logarithm: 0 is
 * the map, `farOf` the shape). At 0 the map's own plane lies at depth 0 exactly as the chart has it. Pure: the same `k`, the same picture.
 */
export const OUT = {
  /** By this much of the way (times the map's width) all of the depth is in; until then only a layer about the map, `thin` map widths each way at first. */
  all: 1.5, thin: 0.03,
  /** The web goes on past the window's sides up to the first of these; at the second it ends as the shape does. */
  ends: [1.45, 2.75] as const,
  /** By here its galaxies stand as deep as they do in the block. */
  deep: 1.4,
  /** By here the map's own dust has given way to the web's threads. */
  dust: 1.32,
  /** By here all that is of the map has the web's own ink, and nothing is left of the rings about its holes: within the first notch. */
  ink: 1.16,
  /** By here nothing is left of the map shown again beside itself; and so far off it (map widths) it is thinner sooner. */
  again: 1.32, beside: 0.3,
  /** A dot of the map: how much of its light it keeps from ever farther off, and the least. */
  dims: 1.2, dot: 0.26,
  /** How much more light the web has where it fills the window. */
  light: 1.8,
  /** Not ready yet: so far the map gives. */
  gives: 1.05,
  /** So much nearer than the block is looked at from: the shape fills the window from top to bottom, and only its loose ends go over it. */
  near: 0.93,
  /** How the shape hangs, if no hand has turned it. */
  turn: 0.35, tip: 0.21,
};
/** A step of the hand and how the view follows it: `notch` (as the wheel's own steps are), how soon (about four over `soft` steps), and at most so much a step. `home`: steps for the whole way back. */
export const ROLLS = { notch: Math.log(1 / 0.8), soft: 0.075, most: 0.0135, home: 62, glide: 0.93, spin: 0.06, back: 0.965 };

/** Where the chart stands: the map's place in the window's middle, and how many cells a map is wide. */
export type Chart = { x: number; y: number; per: number };
/** What the hand has done: how far out, turned and tipped by how much of its own, and slid (map widths). */
export type Pose = { k: number; turn: number; tip: number; slide: V3 };
export const newPose = (): Pose => ({ k: 0, turn: 0, tip: 0, slide: [0, 0, 0] });

/** The view's size with the whole map as the chart has it. */
export const sizeOf = (per: number, w: number, h: number): number => w / 2 / lensFor(w, h) / per;
export const farOf = (per: number, w: number, h: number): number => Math.max(Math.log(OUT.all * 1.1), Math.log((OUT.near * SIZES.far) / sizeOf(per, w, h)));
/** How much of the hand's own turning and sliding there may be: none at the map. */
export const freeAt = (k: number): number => ease(k / Math.log(1.7));

/** The camera. `middle`: the shape's, once it is known. */
export function standOf(chart: Chart, pose: Pose, middle: V3 | null, w: number, h: number): Stand {
  const { k } = pose;
  const far = farOf(chart.per, w, h);
  const size = sizeOf(chart.per, w, h) * Math.exp(k);
  const t = ease((k / far - 0.35) / 0.65);
  const turn = pose.turn + OUT.turn * t;
  const tip = Math.max(-1.45, Math.min(1.45, pose.tip + OUT.tip * t));
  const from: V3 = [chart.x, chart.y, 0];
  // (It begins to go to the shape's middle only once the map has given: until then nobody knows where that is.)
  const on = ease((k - Math.log(OUT.gives)) / (far - Math.log(OUT.gives)));
  const to = from.map((v, q) => v + (middle === null ? 0 : nearest(middle[q] - v)) * on + pose.slide[q]);
  const { ahead } = eyeOf({ at: [0, 0, 0], turn, tip, size });
  return { at: [to[0] - ahead[0] * size, to[1] - ahead[1] * size, to[2] - ahead[2] * size], turn, tip, size };
}

/** How far from the eye the map's plane lies along the middle of the view. */
export const planeAt = (s: Stand): number => {
  const { ahead } = eyeOf(s);
  return ahead[2] > 0.05 ? -s.at[2] / ahead[2] : s.size;
};
/** How much of the whole depth is in. */
export const deepAt = (k: number): number => ease(k / Math.log(OUT.all));
/** What is seen from there: at first only a layer as thin as the map about its plane, then more before and behind it. */
export function lookOut(s: Stand, k: number, middle: V3 | null): Look {
  const full = lookOf(s, null, middle, 1 - ease((k - Math.log(OUT.ends[0])) / Math.log(OUT.ends[1] / OUT.ends[0])));
  const t = deepAt(k);
  if (t >= 1) return full;
  const d = planeAt(s);
  const thick = OUT.thin * Math.pow(1 / OUT.thin, t);
  const go = (a: number, b: number): number => a + (b - a) * t;
  return { ...full, near: go(Math.max(full.near, d - thick), full.near), clear: go(Math.max(full.near + 1e-3, d - 0.5 * thick), full.clear), from: go(d + 0.5 * thick, full.from), haze: go(0.5 * thick, full.haze), cap: full.cap };
}
/** THE WOVEN CLOTH FROM OUT HERE (`wideCloth` in `under-pane.ts`): how deep it is lit, before and behind (picture widths): as thin as at the map at first, all of it at last; where the map's own patch ends (from the block's middle; at first past the window); and the shape's end, from far outside inwards. */
export const CLOTH = { layer: [0.06, 0.6] as const, past: 0.06, wider: 0.32, closes: 1.12, ink: 2.4, stars: 2.4, shape: 0.84, from: 2.4 };
export function clothLook(k: number, open: number, centre: V3 | null): { shine: number; half: number; box: readonly [number, number]; ends?: { at: V3; far: number } } {
  const [thin, all] = CLOTH.layer;
  const t = deepAt(k);
  const more = CLOTH.past + CLOTH.wider * (1 - ease(k / Math.log(CLOTH.closes)));
  return { shine: dotAt(k) * (1 - ease(k / Math.log(CLOTH.stars))), half: thin * Math.pow(all / thin, t), box: [W / 2 + more, H / 2 + more], ...(open >= 1 || centre === null ? {} : { ends: { at: centre, far: CLOTH.shape * (1 + CLOTH.from * open) } }) };
}
/** The map's dust: how much of it is there still; the map shown again beside itself; and a dot's light. */
export const dustAt = (k: number): number => 1 - ease(k / Math.log(OUT.dust));
/** How far what is of the map has given up its own colour for the web's: one matter, one ink. */
export const inkAt = (k: number, /** On the woven cloth, which has the map's own gold: slowly, as they become a crowd. */ woven = false): number => ease(k / Math.log(woven ? CLOTH.ink : OUT.ink));
export function againAt(k: number): (off: number) => number {
  const e = ease(k / Math.log(OUT.again));
  const most = 1.15 * (1 - e);
  const less = Math.min(1, e * 6);
  return (off) => Math.max(0, Math.min(1, (most - Math.min(1, off / OUT.beside) * less) / 0.15));
}
/** The web's light: beside the map, where only a thin layer of it is in, and while it fills the window, more than at the shape, where all of it lies behind itself. */
export const lightAt = (k: number): number => 1 + OUT.light * (1 - ease((k - 0.45) / 0.65));
export const dotAt = (k: number): number => Math.max(OUT.dot, Math.exp(-OUT.dims * k));

/** The hand's own turning and sliding on the way back in: less and less of it, and none at the map. */
export function rolledIn(pose: Pose, k: number): Pose {
  const by = pose.k <= 0 ? 0 : freeIn(k) / Math.max(1e-9, freeIn(pose.k));
  // (Several times round is the same as none.)
  const turn = pose.turn - 2 * Math.PI * Math.round(pose.turn / (2 * Math.PI));
  return { k, turn: turn * by, tip: pose.tip * by, slide: [pose.slide[0] * by, pose.slide[1] * by, pose.slide[2] * by] };
}
const freeIn = (k: number): number => ease(k / 1.1);
