/**
 * TRUE WORLDS (docs/lanes/true-worlds, 2026-12-25): a world as big against its sun as it is, and where each has been. ONE switch, `TRUE_WORLDS.on`, off: every picture as it was. It does nothing unless `NEAR_WAYS.on` is: the way
 * to a world is the near ways' (`world-way.ts`). Its files: `true-bodies.ts` (`size`: how big a world and all about it is drawn, and the sunlight it throws back, by which one finds it), `trails.ts` (`trails`: where each world has been).
 */
import { NEAR_WAYS } from './near-ways';

export const TRUE_WORLDS = {
  on: false as boolean,
  /** A world, its rings and its moons at their true size against their sun, and the camera as much nearer. */
  size: true,
  /** Each world's way behind it in dots of its own colour, in the place of its dotted circle. */
  trails: true,
};
/** Whether a part of it is on. */
export const truly = (part: 'size' | 'trails'): boolean => NEAR_WAYS.on && TRUE_WORLDS.on && TRUE_WORLDS[part];
