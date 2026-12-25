import { widthAt } from './cosmology';
import { CYCLICAL_SEED, hash } from './rails';
import { ease } from './web-ripples';

/**
 * THE LIFE OF THE SHAPE, the dark: how far the one dark has come, how it pulls, and what has gone in, at a minute. ONE FUNCTION that points, cloth and galaxies all read (`fallen`), reckoned while drawing: so it moves
 * at every cycle's pace, however slowly the cloth itself is made.
 *
 * Places are ANGLES FROM THE CENTRE: 0 there, pi at the one place farthest off. A place falls towards the centre by the pull of what lies there (strong near by, nothing at the far point, where it draws alike from every
 * side); the dark reaches as far round as its share of all there is, but never runs faster than `fast` (a choice; past halfway it alone gives the last place its minutes). Close to the edge what is there is drawn out towards it.
 * What comes to the edge has gone in: it is not drawn. Whatever has not is OUTSIDE the dark, to the last moment. Before 36:00 nothing moves.
 */
export const DARK = {
  from: 36, /** Minutes a place halfway round takes to fall all the way. */ falls: 26.1, /** Radians a minute. */ fast: 0.6, /** Its share at the beginning. */ share: 0.02, /** So long it takes to come in at all (minutes). */ comes: 5,
  /** Drawn out: over how much of the way before the edge (radians), and how far for so much. */ reach: 0.1, pull: 1.2,
  /** The light: over so much before the edge it is pressed together and gold, then red, then gone. */ band: 0.3,
};
const within = (x: number): number => (x - Math.sin(x) * Math.cos(x)) / Math.PI;
const pull = (x: number): number => (x > Math.PI - 1e-4 ? 0 : (1 - within(x)) / Math.max(1e-6, Math.sin(x) * Math.sin(x)));
const STEPS = 4000;
/** How much of its way is left to a thing that falls, by the share of its time: straight in, from rest. */
const FALLS = ((): Float64Array => {
  const out = new Float64Array(STEPS + 1);
  let e = 0;
  for (let k = 0; k <= STEPS; k += 1) {
    const want = (Math.PI * k) / STEPS;
    while (e < Math.PI && e + Math.sin(e) < want) e += 0.0002;
    out[k] = (1 + Math.cos(Math.min(Math.PI, e))) / 2;
  }
  return out;
})();
const fallOf = (tau: number): number => {
  if (tau <= 0) return 1;
  if (tau >= 1) return 0;
  const x = tau * STEPS;
  const k = Math.floor(x);
  return FALLS[k] + (FALLS[k + 1] - FALLS[k]) * (x - k);
};
const HALF = Math.sqrt(Math.PI / 2 / pull(Math.PI / 2));
const timeOf = (x: number): number => (x > Math.PI - 1e-3 ? 1e9 : (DARK.falls * Math.sqrt(x / Math.max(1e-9, pull(x)))) / HALF);
/** Where a place has fallen to, `t` minutes on, without the edge's own drawing out. */
const placeAt = (x: number, t: number): number => x * fallOf(t / timeOf(x));

const DT = 0.01;
const MANY = 1600;
/** How far the edge has come, by hundredths of a minute after 36:00. */
const EDGE = ((): Float64Array => {
  const out = new Float64Array(MANY + 1);
  let x = 0.002;
  let e = 0;
  const share = (v: number): number => DARK.share + (1 - DARK.share) * within(v);
  for (let i = 0; i <= MANY; i += 1) {
    const t = i * DT;
    e = Math.min(Math.PI * share(x), i === 0 ? 0 : e + DARK.fast * DT) * ease(t / DARK.comes);
    while (x < Math.PI && placeAt(x, t) <= e) x += 0.001;
    out[i] = Math.max(i === 0 ? 0 : out[i - 1], Math.min(e, Math.PI));
    e = out[i];
  }
  return out;
})();
export function edgeAt(minute: number): number {
  const u = Math.max(0, Math.min(MANY, (minute - DARK.from) / DT));
  const k = Math.min(MANY - 1, Math.floor(u));
  return EDGE[k] + (EDGE[k + 1] - EDGE[k]) * (u - k);
}
/** WHICH SIDE of the map the centre lies on: 1, its left; -1, its right. The map's own line, number for number (`massSide` in drawing-in.ts on `claude/drawing-out`); when that is in this branch, take it from there. */
export const sideOf = ({ u, n }: { u: number; n: number }): 1 | -1 => ((hash(CYCLICAL_SEED, 61, u, n) >>> 16) % 2 === 0 ? -1 : 1);
/** How far round from the centre the map's middle lies (docs/lanes/life-of-the-shape/ONE-DARK.md). */
export const MAP_AT = (96 * Math.PI) / 180;
/** When a place that began `x` round from the centre goes in (minutes of the hour; Infinity: never). */
export function dateOf(x: number): number {
  for (let i = 1; i <= MANY; i += 1) {
    if (placeAt(x, i * DT) > EDGE[i]) continue;
    const [a, b] = [placeAt(x, (i - 1) * DT) - EDGE[i - 1], placeAt(x, i * DT) - EDGE[i]];
    return DARK.from + (i - 1 + (a > b ? a / (a - b) : 1)) * DT;
  }
  return Infinity;
}
/** What there is to know of a place at a minute, as a table over the way round (`FALL.n` steps from 0 to pi, one more): where it has fallen to, how far that is before the edge (0 and under: gone), and how hard it is pressed together there. */
export const FALL = { n: 2048 };
export type Fallen = { minute: number; edge: number; /** How wide the band of light before the edge is now. */ band: number; to: Float32Array; pressed: Float32Array };
let kept: Fallen | null = null;
export function fallenAt(minute: number): Fallen {
  if (kept !== null && kept.minute === minute) return kept;
  const { n } = FALL;
  const law = edgeAt(minute);
  const t = Math.max(0, minute - DARK.from);
  const to = new Float32Array(n + 1);
  const pressed = new Float32Array(n + 1);
  // (A small dark has a small band; and the last place is no band from side to side.)
  const small = Math.min(1, law / 0.7, 0.3 + (Math.PI - law) / 0.8);
  const reach = Math.max(1e-6, DARK.reach * small);
  // (What the law has at the edge is drawn out as far as anything ever is: that is where the dark's body ends. So nothing goes in sooner or later than its date.)
  const edge = Math.max(0, law - DARK.pull * reach);
  for (let i = 0; i <= n; i += 1) {
    const x = (Math.PI * i) / n;
    const p = t === 0 ? x : placeAt(x, t);
    to[i] = law === 0 ? p : p - DARK.pull * reach * Math.exp(-Math.max(0, p - law) / reach);
  }
  // (How much closer things lie there than they did: across the way it has gone, and along it.)
  for (let i = 0; i <= n; i += 1) {
    const x = (Math.PI * Math.max(1, Math.min(n - 1, i))) / n;
    const p = Math.max(1e-3, to[Math.max(1, Math.min(n - 1, i))]);
    const along = ((to[Math.min(n, i + 1)] - to[Math.max(0, i - 1)]) * n) / (Math.PI * (Math.min(n, i + 1) - Math.max(0, i - 1)));
    const across = Math.sin(p) / Math.sin(x);
    pressed[i] = 1 / Math.max(0.02, Math.max(0.02, along) * across * across);
  }
  kept = { minute, edge, band: DARK.band * small, to, pressed };
  return kept;
}
/** How large the whole is drawn at a minute, 1 at its widest: the site's own true width. */
export const sizeAt = (minute: number): number => widthAt(minute / 60) / widthAt(0.6);
