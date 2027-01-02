import { mix, pixel } from '../engine';
import { HEATED } from './one-hole';

/**
 * EACH ITS OWN FIRE (the coordinator, 2027-01-02: "fire that brightens never turns grey"): how a dot looks as it burns brighter. On a ring it climbs the run of heat every ring is drawn by, from where it stands on it: dark red to red, red to
 * orange, orange to gold, and only the hottest to cream-white; and what it was dimmed by is lifted with it. All else (a galaxy's stars, a thread of the web, a ring in another way of seeing) is its own colour, lighter. Never darker, never greyer
 * than its own fire is. Read from the ink alone, as it lies on the picture, so that it is the same however a ring is laid.
 */
export const FIRE = {
  /** How far up the run (0 to 1) at the most; less for who is at its end already. */
  climb: 0.67,
  /** How much of its light comes back to a dim one: were it ever so dim so many times as much, less one; who has more of it has less to gain, so that two never become one. */
  lift: 4,
  /** How much lighter all else is, were it ever so dark: so many times as bright, less one. What is bright already has less room, and grows by less, so that two inks never become one. */
  gain: 2.4,
  /** The brightest pales by this share toward white at the most; what is darker by less. */
  pales: 0.3,
  /** How far off the run's own colours (its blue against its red) an ink may be and still be counted to it. */
  off: 0.3,
};
/** Where on the run an ink stands goes by its green against its red, which is the same however dim it is: the run's own, from its coolest to its hottest, in so many steps. */
const STEPS = 512;
let table: { readonly of: Uint32Array; readonly at: Float32Array } | null = null;
function whereOn(run: Uint32Array): Float32Array {
  if (table !== null && table.of === run) return table.at;
  const ratio = Array.from(run, (ink) => ((ink >>> 8) & 255) / Math.max(1, ink & 255));
  const last = run.length - 1;
  const at = Float32Array.from({ length: STEPS + 1 }, (_, n) => {
    const q = n / STEPS;
    let k = 0;
    while (k < last - 1 && ratio[k + 1] < q) k += 1;
    return Math.min(1, Math.max(0, (k + Math.min(1, Math.max(0, (q - ratio[k]) / Math.max(1e-6, ratio[k + 1] - ratio[k])))) / last));
  });
  table = { of: run, at };
  return at;
}
/** One colour of the run at `s` (0 to 1): its red, green or blue (`by`: 0, 8, 16). */
function onRun(run: Uint32Array, s: number, by: number): number {
  const v = s * (run.length - 1);
  const k = Math.min(run.length - 2, Math.floor(v));
  const a = (run[k] >>> by) & 255;
  return a + (((run[k + 1] >>> by) & 255) - a) * (v - k);
}
const held = (v: number): number => Math.round(Math.min(255, Math.max(0, v)));

/** One of a colour's three (`v`), so many times as bright and then this much paler. */
const paler = (v: number, by: number, pale: number): number => held(v * by + (255 - v * by) * pale);

// (No lists and no functions made for a dot: some ten thousand are lit in one picture.)
/** An ink of its own, lighter by `much` (0 to 1): its colour stays, and the brighter it is the more it pales a little instead. */
export function lighter(ink: number, much: number): number {
  if (!(much > 0)) return ink;
  const r = ink & 255;
  const g = (ink >>> 8) & 255;
  const b = (ink >>> 16) & 255;
  const full = Math.max(r, g, b) / 255;
  const more = FIRE.gain * much;
  const by = (1 + more) / (1 + more * full);
  const pale = FIRE.pales * much * full;
  return pixel(paler(r, by, pale), paler(g, by, pale), paler(b, by, pale));
}
/** An ink of a ring as it burns hotter by `much` (0 to 1). (`ground`: what a dim dot lets through is not its fire.) */
export function hotter(ink: number, much: number, ground = 0): number {
  if (!(much > 0)) return ink;
  const through = 1 - (ink & 255) / 255;
  const r = Math.max(0, (ink & 255) - through * (ground & 255));
  const g = Math.max(0, ((ink >>> 8) & 255) - through * ((ground >>> 8) & 255));
  const b = Math.max(0, ((ink >>> 16) & 255) - through * ((ground >>> 16) & 255));
  // (Other ways of seeing have runs of their own, from any colour to any other: there a ring is simply lighter.)
  if (HEATED.now !== HEATED.natural || r < 1 || g > r || b > r) return lighter(ink, much);
  const run = HEATED.natural;
  const s = whereOn(run)[Math.round((g / r) * STEPS)];
  const light = Math.min(1, r / onRun(run, s, 0));
  const off = Math.abs(b - light * onRun(run, s, 16)) / r / FIRE.off;
  if (off >= 1) return lighter(ink, much);
  const up = s + FIRE.climb * much * (1 - s) * (0.5 + s);
  const more = FIRE.lift * much;
  const lit = (light * (1 + more)) / (1 + light * more);
  const red = held(lit * onRun(run, up, 0) + r - light * onRun(run, s, 0));
  const green = held(lit * onRun(run, up, 8) + g - light * onRun(run, s, 8));
  const blue = held(lit * onRun(run, up, 16) + b - light * onRun(run, s, 16));
  const hot = pixel(red, green, blue);
  return off > 0 ? mix(hot, lighter(ink, much), off) : hot;
}
