/**
 * THE NEW GROUND (docs/lanes/new-ground/BRIEF.md): its one switch. Off, the ground is the one it was, to the bit; on, it is PAPER LAND's paper, drawn anew piece by piece.
 * Each piece can be taken out by itself: `night` (0: starlight comes into the night ground, it is not switched on), `net` (A: the net lies on the land, ground-net.ts),
 * `water` (one piece of water, one ink: no single cells of the sun on it, and a world without an ocean has no depths),
 * `light` (B: no rings; the land in three lights), `steps` (A's even steps near the ground as well: off since B, for a line at every height is a ring),
 * `great` (C: the great steps, only where the land truly falls: ground-great.ts), `folds` (C: dunes in the sand, told by their light),
 * `inks` (D: an ink to each thing that lies on the ground, by the world's sun: ground-inks.ts; and a lake is a lake at every height: ground-kinds.ts),
 * `hour` (E: the light of the hour, ground-hour.ts: dusk, night, a moon, several suns, every ink by its sun; and the evening's sky over it, sunair.ts, which waits by itself for the ground there was).
 */
import { PAPER, paperRise } from './paper';

export const GROUND = { on: false, night: true, net: true, water: true, light: true, steps: false, great: true, folds: true, inks: true, hour: true };
/** How much of the land stands up from so high over the world: with the net, all of it from everywhere. */
export const landRise = (high: number): number => (GROUND.on && GROUND.net ? 1 : paperRise(high));
/** Whether the ground is paper at all: by its own switch, or by this one. */
export const papered = (): boolean => PAPER.on || GROUND.on;
