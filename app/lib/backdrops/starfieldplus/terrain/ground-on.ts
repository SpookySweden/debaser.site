/**
 * THE NEW GROUND (docs/lanes/new-ground/BRIEF.md): its one switch. Off, the ground is the one it was, to the bit; on, it is PAPER LAND's paper, drawn anew piece by piece.
 * Each piece can be taken out by itself: `night` (0: starlight comes into the night ground, it is not switched on), `net` (A: the net lies on the land, ground-net.ts),
 * `water` (one piece of water, one ink: no single cells of the sun on it, and a world without an ocean has no depths).
 */
import { PAPER, paperRise } from './paper';

export const GROUND = { on: false, night: true, net: true, water: true };
/** Whether the ground is paper at all: by its own switch, or by this one. */
/** How much of the land stands up from so high over the world: with the net, all of it from everywhere. */
export const landRise = (high: number): number => (GROUND.on && GROUND.net ? 1 : paperRise(high));
export const papered = (): boolean => PAPER.on || GROUND.on;
