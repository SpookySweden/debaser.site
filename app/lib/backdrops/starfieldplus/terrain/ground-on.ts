/**
 * THE NEW GROUND (docs/lanes/new-ground/BRIEF.md): its one switch. Off, the ground is the one it was, to the bit; on, it is PAPER LAND's paper, drawn anew piece by piece.
 * Each piece can be taken out by itself: `night` (0: starlight comes into the night ground, it is not switched on), `net` (A: the net lies on the land, ground-net.ts).
 */
import { PAPER } from './paper';

export const GROUND = { on: false, night: true, net: true };
/** Whether the ground is paper at all: by its own switch, or by this one. */
export const papered = (): boolean => PAPER.on || GROUND.on;
