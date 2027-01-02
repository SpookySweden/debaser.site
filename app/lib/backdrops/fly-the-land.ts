import type { EngineEnv, Palette } from './engine';
import type { Values } from './knobs';
import type { World } from './starfieldplus/terrain/planet';
import type { GlobeView } from './starfieldplus/terrain/globe';

/**
 * FLY THE LAND (docs/lanes/fly-the-land/BRIEF.md): the one switch, and all of it that is there while it is off. With `?land=show` in the
 * address (`?land=1` is any living world's by now: `land-living.ts`) the page's worlds are drawn by `starfieldplus/terrain/round/` over the graphics card, in the page's own sky. Without it nobody
 * makes a hand: nothing is fetched, nothing is made, and the page asks `LAND.hand === null` a few times a picture.
 *
 * `land=show`: with a real card. `land=soft`: with one the processor imitates too (slow; for the checks and films, whose machines have no other).
 */
/** The hour of OMEGA's clock the page opens in with the key, always the same one: its suns alight, half an hour left of it. (The universe is another every hour, and in some none is.) */
export const LAND_HOUR = 503.45;
/** ...and THE VALLEY, another prepared world: from above or on foot by its brook, with a real card or (`-soft`) an imitated one. */
export type ValleyKey = 'valley' | 'valley-brook' | 'valley-soft' | 'valley-brook-soft';
export type LandKey = 'card' | 'soft' | ValleyKey;
/** `?valley=1`, `?valley=brook`; for the checks, whose machines have no card, `soft` and `brook-soft`. */
const VALLEY: Readonly<Record<string, ValleyKey>> = { 1: 'valley', brook: 'valley-brook', soft: 'valley-soft', 'brook-soft': 'valley-brook-soft' };
export const isValley = (key: LandKey | null): key is ValleyKey => key !== null && key.startsWith('valley');
/** So much of the sky's time has gone by, when so much has on the clock: THE VALLEY stands still, and so does its sky from the eighth minute on (left to run, its galaxy ends some minutes later, and the valley with it). */
export const landTime = (key: LandKey | null | undefined, passed: number): number => (isValley(key ?? null) ? Math.min(passed, 480_000) : passed);
export function landAsked(search: string): LandKey | null {
  const valley = new URLSearchParams(search).get('valley'); if (valley !== null && Object.hasOwn(VALLEY, valley)) return VALLEY[valley];
  const said = new URLSearchParams(search).get('land');
  return said === 'show' ? 'card' : said === 'soft' ? 'soft' : null;
}

/** What the page's thread asks, once it is there (`./fly-the-land-on.ts`). */
export type LandHand = {
  /** Before a step of the world: the page put over the prepared one (another world than the one it was handed, once), and the camera's floor and walk. */
  step: (state: unknown, values: Values, env: EngineEnv, palette: Palette) => unknown;
  /** Whether the card draws this world's ground in this picture. Then the page draws its sky alone, seen from so many radii higher (the ground's own height there); null: today's ground. */
  takes: (world: World, view: GlobeView, w: number, h: number) => number | null;
  /** A WORLD FROM AFAR: the ball laid into the page's cells, where the land's own drawer isn't under the terrain camera: small, by the page itself; larger, by the card. False: today's ball. */
  afar: (world: World, view: GlobeView, pixels: Uint32Array, w: number, h: number) => boolean;
  /** ...whether that is what is drawn of this world where its disc is `r` cells wide to a side (under 2.5 it is a point); how it stands there is kept for its colour. */
  small: (world: World | null | undefined, view: Pick<GlobeView, 'r' | 'away' | 'lx' | 'ly' | 'lz' | 'spin' | 'tilt' | 'frame' | 'palette'>) => boolean;
  /** ...and a point's colour: the mean of that ball's lit half, as it stands now. Null: another world's. */
  ink: (world: World | null | undefined) => number | null;
  /** LAND FOR EVERYBODY: today's ball has just been drawn into the cells; what of the new one has come over it already is laid on it. */
  over?: (world: World, pixels: Uint32Array, w: number, h: number) => void;
  /** ...and whether the new land is all that is seen of this world: then today's clouds aren't, and no storm of theirs has its mark. */
  bare?: (world: World | null | undefined) => boolean;
  /** From how high up the clouds overhead come in over that world, and how much lower they are whole (radii); null: as over today's ground. */
  deck?: (world: World) => { from: number; fade: number } | null;
  /** The picture with its land onto the canvas. 'old': put it there as ever; 'again': the card failed under a picture that has no ground, so it is drawn once more with today's. */
  show: (context: OffscreenCanvasRenderingContext2D, image: ImageData) => 'shown' | 'old' | 'again';
};
export const LAND: { hand: LandHand | null } = { hand: null };
