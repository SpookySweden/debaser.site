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
/** The run read once: its three colours by themselves, and where on it each step stands. */
type Run = { readonly of: Uint32Array; readonly at: Float32Array; readonly r: Float64Array; readonly g: Float64Array; readonly b: Float64Array };
let table: Run | null = null;
function readRun(run: Uint32Array): Run {
  if (table !== null && table.of === run) return table;
  const ratio = Array.from(run, (ink) => ((ink >>> 8) & 255) / Math.max(1, ink & 255));
  const last = run.length - 1;
  const at = Float32Array.from({ length: STEPS + 1 }, (_, n) => {
    const q = n / STEPS;
    let k = 0;
    while (k < last - 1 && ratio[k + 1] < q) k += 1;
    return Math.min(1, Math.max(0, (k + Math.min(1, Math.max(0, (q - ratio[k]) / Math.max(1e-6, ratio[k + 1] - ratio[k])))) / last));
  });
  const one = (by: number): Float64Array => Float64Array.from(run, (ink) => (ink >>> by) & 255);
  table = { of: run, at, r: one(0), g: one(8), b: one(16) };
  return table;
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
  const run = readRun(HEATED.natural);
  const last = run.r.length - 1;
  const s = run.at[Math.round((g / r) * STEPS)];
  // (Between which two of the run's steps it stands, and how far from the first to the second.)
  const k = Math.min(last - 1, Math.floor(s * last));
  const part = s * last - k;
  const light = Math.min(1, r / (run.r[k] + (run.r[k + 1] - run.r[k]) * part));
  const blueOf = run.b[k] + (run.b[k + 1] - run.b[k]) * part;
  const off = Math.abs(b - light * blueOf) / r / FIRE.off;
  if (off >= 1) return lighter(ink, much);
  // (And as it burns.)
  const up = (s + FIRE.climb * much * (1 - s) * (0.5 + s)) * last;
  const to = Math.min(last - 1, Math.floor(up));
  const on = up - to;
  const more = FIRE.lift * much;
  const lit = (light * (1 + more)) / (1 + light * more);
  const red = held(lit * (run.r[to] + (run.r[to + 1] - run.r[to]) * on) + r - light * (run.r[k] + (run.r[k + 1] - run.r[k]) * part));
  const green = held(lit * (run.g[to] + (run.g[to + 1] - run.g[to]) * on) + g - light * (run.g[k] + (run.g[k + 1] - run.g[k]) * part));
  const blue = held(lit * (run.b[to] + (run.b[to + 1] - run.b[to]) * on) + b - light * blueOf);
  const hot = pixel(red, green, blue);
  return off > 0 ? mix(hot, lighter(ink, much), off) : hot;
}
