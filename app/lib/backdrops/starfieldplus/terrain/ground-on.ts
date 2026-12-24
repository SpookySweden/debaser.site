/** THE NEW GROUND's switch (ground-switch.ts), and what of paper goes by it. */
import { GROUND } from './ground-switch';
import { PAPER, paperRise } from './paper';

export { GROUND };
/** How much of the land stands up from so high over the world: with the net, all of it from everywhere. */
export const landRise = (high: number): number => (GROUND.on && GROUND.net ? 1 : paperRise(high));
/** Whether the ground is paper at all: by its own switch, or by this one. */
export const papered = (): boolean => PAPER.on || GROUND.on;
