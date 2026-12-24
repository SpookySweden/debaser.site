/**
 * TRUE SIZES 3, LOW OVER A WORLD (docs/lanes/true-sizes, 2026-12-24): the clouds at their true height. They stood 0.022 of the world's radius up, 140 km on an Earth, eleven times too
 * high: coming down one had them overhead from there on, and from higher up they were painted on the ground. Here the deck is a shell `high` up, some 13 km on an Earth:
 *
 * - from over it a line of sight meets it before the ground, so each cloud stands off the land and slides across it, and hides what is behind it, to the horizon and a little over it;
 * - its shadow lies where the sun puts it: `high` over the sine of the sun's height, along the ground away from the sun, so beside its cloud, and longer as the sun sinks (`thrown`);
 * - its edge toward the sun is bright, the one turned away a step darker;
 * - the wheel goes on down through it to `low`, in the very steps it had, and going through is pale for a few pictures (`paleAt`), where there is cloud there; then it is overhead;
 * - it follows the ground under the camera, as that is drawn (the mountains are still five times too tall: their true height is the new ground's);
 * - a storm stands as much lower (`inside.ts` TALL).
 * `TRUE_DECK.on` is its one switch.
 */
export const TRUE_DECK = {
  on: false,
  /** How high the deck stands, and the lowest the camera goes (radii over the ground). */
  high: 0.022 / 11,
  low: 0.0011,
  /** What a storm's height is taken by (it was as much too tall). */
  storms: 1 / 11,
};

/** The deck is seen over the horizon's line from as high as this (radii): farther up it is a cell or two. */
export const DECK_SEEN = 0.022;
/** The lowest the sun is taken to stand (its sine) for a shadow's length: the shadow itself is gone by then (`SHADOW_LOW`). */
const SUN_LEAST = 0.05;
/** How far along the ground a cloud's shadow falls, in shares of `step`, with the sun's height (sine) `mu`. */
export const thrown = (mu: number, step: number): number => TRUE_DECK.high / (Math.max(SUN_LEAST, mu) * step);

/** Going through: this far either side of the deck (e-folds of the height), how white at the most, and how much of that is left to one who stays there. */
const THROUGH = 0.2;
const WHITEST = 0.94;
const RESTING = 0.45;
/** How fast it thins once the camera rests (a picture's share). */
const SETTLES = 0.04;
let [was, still] = [Number.NaN, 1];
/** How white the picture is, `high` over the ground with this much cloud there (`cloudAt`'s cover): 0 but for the few pictures of the way through. */
export function paleAt(high: number, cover: number): number {
  const at = Math.log(Math.max(1e-6, high));
  const moved = Math.abs(at - was);
  was = at;
  const off = Math.abs(at - Math.log(TRUE_DECK.high)) / THROUGH;
  if (!(off < 1)) {
    still = 1;
    return 0;
  }
  still += ((moved > 0.002 ? 1 : RESTING) - still) * SETTLES;
  // (Between two clouds there is mist there still, half as white.)
  const there = 0.5 + 0.5 * Math.min(1, Math.max(0, (cover + 0.25) / 0.3));
  const in_ = 1 - off;
  return WHITEST * still * there * Math.min(1, in_ * in_ * (3 - 2 * in_) * 1.5);
}

/** From this height down (radii) the clouds' shapes go by at the pace they had there: right over one's head they would race, a sky a second. */
const PACE_FROM = 0.022;
const slowed = new Map<string, { clock: number; lag: number }>();
/** The air's clock as world `key`'s cloud shapes go by it, seen from `high` up. Only the shapes: where there is cloud, and how much, is the climate's own hour. */
export function shapesClock(key: string, clock: number, high: number): number {
  const kept = slowed.get(key);
  if (kept === undefined) {
    if (slowed.size > 40) slowed.clear();
    slowed.set(key, { clock, lag: 0 });
    return clock;
  }
  const gone = clock - kept.clock;
  kept.clock = clock;
  if (Math.abs(gone) < 1) kept.lag += gone * (1 - Math.min(1, high / PACE_FROM));
  return clock - kept.lag;
}
