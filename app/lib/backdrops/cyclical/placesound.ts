/**
 * PLACE SOUND (LIVING SKY, parked item "Sound following the place"): where you are in the galaxy's gas, as sound levels.
 * Thin in a gap (a faint high hiss of near-empty space), a low wash in a cloud (a deep soft surge that grows with the gas),
 * and a little shimmer where the old stars crowd. Pure: no DOM, no clock, no random, no engine; inputs never changed.
 *
 *   placeLevelsOf(field, at)        -> { wash, hiss, shimmer } each 0..1: the target for where the camera is now.
 *   easeLevels(prev, next, dt)      -> the levels a frame later, moving toward `next` with a time constant and never faster
 *                                      than MAX_RATE a second, so a camera jump (a click-go, a dive) is a glide, not a step.
 *
 * How levels become sound (filters, gains) is `starfieldplus/skysound.ts`'s way and the owning lane's wiring; this only
 * says how loud each voice is. All the tunable numbers are in the one exported `PLACE_SOUND`.
 */

import type { FieldAt } from './field';

/** The three voices, 0 to 1. */
export type PlaceLevels = { wash: number; hiss: number; shimmer: number };

/** What `placeLevelsOf` reads of a galaxy's field (`cyclical/field.ts`'s `Field` satisfies it). */
export type SoundField = { at: (x: number, y: number, z: number, out?: FieldAt) => { gas: number; stars?: number } };

export const PLACE_SOUND = {
  /** Gas below this makes no wash (a gap is hushed, not silent: the hiss is there). */
  washFloor: 0.04,
  /** The wash's curve: gas^washCurve, under 1 so a thin cloud is already heard. */
  washCurve: 0.8,
  /** The wash's loudest. */
  washMax: 1,
  /** The hiss in empty space, and how far thick gas takes it away (a cloud muffles the hiss to this share). */
  hissMax: 0.45,
  hissInCloud: 0.1,
  /** The shimmer where stars crowd, at most. */
  shimmerMax: 0.5,
  /** Easing: the time constant (seconds) and the fastest any level may move (levels a second). */
  tau: 0.6,
  maxRate: 1.2,
  /** A frame longer than this (a stall, a hidden tab) is treated as this long, so a stall cannot leap. */
  longestFrame: 0.1,
  /** Within this of the target, the level is the target (so it arrives, exactly). */
  arrive: 0.0005,
} as const;

/** The most a level may move in one frame at 60 fps (what the check holds the easing to). */
export const MAX_STEP_AT_60 = PLACE_SOUND.maxRate / 60;

const unit = (v: number | undefined): number => (typeof v === 'number' && Number.isFinite(v) ? (v < 0 ? 0 : v > 1 ? 1 : v) : 0);

const SCRATCH: FieldAt = { stars: 0, gas: 0, dust: 0, young: 0, arm: 0 };

/**
 * The target levels at a point. Never NaN: a field that answers NaN or nothing counts as empty space (hiss only).
 * `out`, when given, is written and returned (no garbage in a hot loop).
 */
export function placeLevelsOf(
  field: SoundField,
  at: { readonly x: number; readonly y: number; readonly z: number },
  out?: PlaceLevels,
): PlaceLevels {
  const r = out ?? { wash: 0, hiss: 0, shimmer: 0 };
  const p = PLACE_SOUND;
  const x = Number.isFinite(at.x) ? at.x : 0;
  const y = Number.isFinite(at.y) ? at.y : 0;
  const z = Number.isFinite(at.z) ? at.z : 0;
  const read = field.at(x, y, z, SCRATCH);
  const gas = unit(read?.gas);
  const stars = unit(read?.stars);
  const above = gas <= p.washFloor ? 0 : (gas - p.washFloor) / (1 - p.washFloor);
  r.wash = unit(Math.pow(above, p.washCurve) * p.washMax);
  r.hiss = unit(p.hissMax * (1 - gas * (1 - p.hissInCloud)));
  r.shimmer = unit(p.shimmerMax * stars * (1 - gas * 0.5));
  return r;
}

/**
 * One frame's easing: each level moves toward `next` by the share `1 - exp(-dt / tau)` of the gap, but never more than
 * `maxRate * dt`, and lands on the target once it is within `arrive`. `dt` in seconds; a bad or negative `dt` is no time passing.
 * Returns a new object (or fills `out`); `prev` and `next` are never changed.
 */
export function easeLevels(prev: Readonly<PlaceLevels>, next: Readonly<PlaceLevels>, dt: number, out?: PlaceLevels): PlaceLevels {
  const r = out ?? { wash: 0, hiss: 0, shimmer: 0 };
  const p = PLACE_SOUND;
  const t = Number.isFinite(dt) && dt > 0 ? Math.min(dt, p.longestFrame) : 0;
  const share = 1 - Math.exp(-t / p.tau);
  const cap = p.maxRate * t;
  const one = (a: number, b: number): number => {
    const from = unit(a);
    const to = unit(b);
    const gap = to - from;
    if (Math.abs(gap) <= p.arrive) return to;
    let move = gap * share;
    if (move > cap) move = cap;
    else if (move < -cap) move = -cap;
    return unit(from + move);
  };
  r.wash = one(prev.wash, next.wash);
  r.hiss = one(prev.hiss, next.hiss);
  r.shimmer = one(prev.shimmer, next.shimmer);
  return r;
}
