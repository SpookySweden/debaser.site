import type { Biome } from './biome';
import type { Water } from './grown/life';
import { OUT, sample, type World } from './planet';

/**
 * LAND GROWN BY RAIN (grown/): the ground under a tile's samples, where a world has land of its own making. This is the one place the two meet: whatever draws or stands on the tiles
 * (either look of the ground, the camera, the lights, the weather) has the grown land by reading them, and nothing else asks for it. `read` answers for a place seen with samples so wide apart,
 * into `UNDER`; false: today's ground there. `water`, asked straight after it: the water of that place as who lives there needs it (`grown/banks.ts`), null for none known. Both null (and nothing loaded) while `GROWN.rain` is off. Set by the thread that bakes: the helpers' own (`grown/helper.ts`), and the page's (`grown/live.ts`).
 */
export const landUnder: { read: ((w: World, x: number, y: number, z: number, wide: number) => boolean) | null; water: ((w: World, x: number, y: number, z: number, h: number, fp: number) => Water | null) | null; /** Whether the place now asked about has it (whoever reads a place says so), for what asks for other places on the way: `lieOf`. */ on: boolean; /** ICE (`grown/ice.ts`), where `UNDER` says that law speaks: what lies at a place whose table says `biome`; and whether a lake there is frozen. */ ice: { kind(w: World, x: number, y: number, z: number, h: number, slope: number, fp: number, biome: Biome): Biome; frozen(w: World, x: number, y: number, z: number, h: number): boolean } | null; /** CANYONS IN BEDS (`grown/ground.ts` `bedAt`): the bed of the rock at a place, or at a height somebody names there; null for none. */ bed: ((w: World, x: number, y: number, z: number, wide: number, height?: number) => { ink: number; hard: boolean; bare: number; shows: number } | null) | null; /** Goes up by one whenever land comes in: what was worked out of the land before it is worked out anew. */ turn: number } = { read: null, water: null, ice: null, bed: null, on: false, turn: 0 };
/** Its height; its slope over the ball (x, y, z, heights a radian); how far off a river's middle runs (radians; 9: none near) and half the river's width; how fine it is (2: the finest there is); ICE: how thick it lies (heights), what the place wins or loses, how high a lake stands about here (0: none), and whether that law speaks at all (2: as on a frozen world); a frozen world's tongue of ice (`grown/flow.ts`): how far out from its middle (1: its edge; 9: none), how far from its seam, half its width, how far to its end and from its beginning (radians); 16: in a lake that is paid for, how far in from its shore (0: none; `grown/lakes.ts`); 17: how steep it is without the beds in its rock (`grown/strata.ts`; only while they are on). */
export const UNDER = new Float64Array(18);
/**
 * THE LIE OF THE LAND at a place that is not the one being baked, for what hangs on it (where sand gathers, which way a slope falls): its height is given back, its slope is in OUT.
 * On grown land it is that land, read `wide` (radians) and no finer than what is sure to be there wherever it is asked; elsewhere the world's own, `fp` fine. Whoever asks keeps OUT and UNDER.
 */
export function lieOf(w: World, x: number, y: number, z: number, fp: number, wide: number): number {
  if (!landUnder.on || landUnder.read === null || !landUnder.read(w, x, y, z, wide)) return sample(w, x, y, z, fp, true);
  OUT[1] = UNDER[1];
  OUT[2] = UNDER[2];
  OUT[3] = UNDER[3];
  return UNDER[0];
}
