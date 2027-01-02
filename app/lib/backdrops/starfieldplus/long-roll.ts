/**
 * THE NEAR WAYS: A LONGER ROLL WHERE NOTHING IS NEAR. In the gulf before a sun, and on the way to a world still far off, a roll of the wheel carries 1.6 times as far, not 1.25. How far is told by where the roll in ends, which
 * is where a roll out from there begins: so each undoes the other to the last digit (`rolled`), and there is no place where the one is long and the other short. Pure.
 */
const SHORT = 1.25;
/** A dial: `gulf` and `world`, how much farther a long roll carries before a sun and on the way to a world; `stretch`, how many times as far out the gulf ends. At these, every number is as it was. */
export const LONG_ROLL = { gulf: 1.6, world: 1.6, stretch: 1 };
/** On the way to a world, told in its arrival distances: short up to `near`, long from `far`. */
const WORLD = { near: 5, far: 12 };
/** Before a sun, told by its zoom: long between its whole system in view and the first suns of its crowd. */
const GULF = { near: 2, far: 5, ends: 150, over: 500 };

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.max(0, Math.min(1, Math.log(x / a) / Math.log(b / a)));
  return t * t * (3 - 2 * t);
};
const between = (share: number, long: number): number => SHORT * (long / SHORT) ** share;
/** How far a roll out carries from so far off a world, or a sun. */
export const worldRoll = (off: number): number => between(smooth(WORLD.near, WORLD.far, off), LONG_ROLL.world);
const gulfRoll = (zoom: number): number => between(smooth(GULF.near, GULF.far, zoom) * (1 - smooth(GULF.ends * LONG_ROLL.stretch, GULF.over * LONG_ROLL.stretch, zoom)), LONG_ROLL.gulf);
/** Whether a sun's zoom is where its rolls are long at all, or a roll from there. */
export const inGulf = (zoom: number): boolean => zoom > GULF.near && zoom < GULF.over * LONG_ROLL.stretch;
/** One roll from `zoom`: out, or in to the place a roll out would come back here from. `long`: the farthest `by` carries. */
export function rolled(zoom: number, inward: boolean, by: (zoom: number) => number, long = LONG_ROLL.world): number {
  if (!inward) return zoom * by(zoom);
  let [lo, hi] = [zoom / long, zoom / SHORT];
  for (let n = 0; n < 60; n += 1) {
    const mid = (lo + hi) / 2;
    if (mid * by(mid) > zoom) hi = mid;
    else lo = mid;
  }
  return (lo + hi) / 2;
}
/** One roll before a sun, from its zoom; null: it is no roll of the gulf's (told by its nearer end, whichever way it goes, or one out would not undo one in). */
export function gulfRolled(zoom: number, inward: boolean): number | null {
  const to = rolled(zoom, inward, gulfRoll, LONG_ROLL.gulf);
  return inGulf(inward ? to : zoom) ? to : null;
}
