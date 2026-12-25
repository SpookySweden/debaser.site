import type { EngineEnv, Palette } from './engine';
import type { Values } from './knobs';
import type { World } from './starfieldplus/terrain/planet';
import type { GlobeView } from './starfieldplus/terrain/globe';

/**
 * FLY THE LAND (docs/lanes/fly-the-land/BRIEF.md): the one switch, and all of it that is there while it is off. With `?land=1` in the
 * address the page's worlds are drawn by `starfieldplus/terrain/round/` over the graphics card, in the page's own sky. Without it nobody
 * makes a hand: nothing is fetched, nothing is made, and the page asks `LAND.hand === null` a few times a picture.
 *
 * `land=1`: with a real card. `land=soft`: with one the processor imitates too (slow; for the checks and films, whose machines have no other).
 */
/** The hour of OMEGA's clock the page opens in with the key, always the same one: its suns alight, half an hour left of it. (The universe is another every hour, and in some none is.) */
export const LAND_HOUR = 503.45;
export type LandKey = 'card' | 'soft';
export function landAsked(search: string): LandKey | null {
  const said = new URLSearchParams(search).get('land');
  return said === '1' ? 'card' : said === 'soft' ? 'soft' : null;
}
/** THE LINE OF NUMBERS (how long a picture takes) is for whoever measures: `&ms=1` beside the key. It is written all the same, hidden, so that a measuring page can read it. */
export const numbersAsked = (search: string): boolean => new URLSearchParams(search).get('ms') === '1';
export const isNumbers = (words: string): boolean => words.startsWith('THE NEW GROUND \u00b7 MS');

/** THE HAND ON THE LAND, its keys (`./fly-the-land-hand.ts`): what the page says was pressed; `roll`: the wheel, so many notches forward, while the hand is out. */
export type HandAsk = { down: 'raise' | 'lower' | 'back' | 'hurry' } | { up: 'raise' | 'lower' | 'back' | 'hurry' } | { drop: true } | /** All that was ever done here goes. */ { all: true } | { out: boolean } | { roll: number };
/** ...and what the page's line of words is told: whether it stands there (one is at rest, low over the land), whether the hand is out for the mouse, and what is happening while a key is held (`doing`), in words. */
export type HandSays = { shown: boolean; /** Low over the land, but not there yet (one still flies, or the card is still at what rocks are drawn with): no words, and a rock asked for already comes as soon as it can. */ waits: boolean; /** One is too high to raise anything, but sees what was raised: taking back and time are left. */ high: boolean; out: boolean; doing: 'raise' | 'hurry' | 'back' | null; busy: string; /** How many rocks and pits stand, those of earlier days too. */ stands: number; /** Said once, beside the keys: where the lake is. */ note: string };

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
  /** The picture with its land onto the canvas. 'old': put it there as ever; 'again': the card failed under a picture that has no ground, so it is drawn once more with today's. */
  show: (context: OffscreenCanvasRenderingContext2D, image: ImageData) => 'shown' | 'old' | 'again';
  /** A key of the hand's, or the mouse in its place. */
  hand: (ask: HandAsk) => void;
};
export const LAND: { hand: LandHand | null } = { hand: null };
