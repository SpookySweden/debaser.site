/**
 * THE HAND's door: all that the rest of OMEGA knows of it. Its own files (sky.ts and what that needs) are fetched the first time a hand is opened with the switch
 * on; until then every one of these is null, and nothing is asked, drawn or downloaded.
 */
import type { EngineEnv, Palette } from '../../../engine';
import type { CameraBasis } from '../camera';
import type { WorldTiles } from '../tiles';
import { HAND } from './switch';

/** The ground as one picture has it: its world's tiles, the camera over it, half the screen as an angle, the picture's clock and its colours. */
export type HandView = { tiles: WorldTiles; basis: CameraBasis; fovHalf: number; frame: number; clock: number; palette: Palette };
export type HandDoor = {
  act: ((word: string) => void) | null;
  /** Where the pointer is, once a step. */
  point: ((pointer: EngineEnv['pointer']) => void) | null;
  /** Over the ground just drawn. */
  draw: ((pixels: Uint32Array, w: number, h: number, view: HandView) => void) | null;
  /** The middle button holds the view: its drag moves the camera as the left one's does without a hand. */
  view: boolean;
  /** A hand is out: the camera does not wander off over the land by itself. */
  steady: boolean;
};
export const handDoor: HandDoor = { act: null, point: null, draw: null, view: false, steady: false };
/** The action words the page sends begin so (`hand on`, `hand off`, `hand give`, `hand take`, `hand lift`, `hand view`, `hand drop`, `hand width 12`, `hand rain` and the other seven). */
export const HAND_ACTION = 'hand ';
/** How low over the ground (radii) the hand is offered. */
export const HAND_FROM = 0.05;

let asked = false;
/** A word from the page. The first one fetches the hand; what comes before it is there is kept for it. */
const waiting: string[] = [];
export function handAct(action: string): void {
  if (!HAND.on) return;
  const word = action.slice(HAND_ACTION.length);
  if (handDoor.act !== null) return handDoor.act(word);
  waiting.push(word);
  if (asked) return;
  asked = true;
  import('./sky').then(
    (sky) => {
      sky.openHand();
      for (const each of waiting.splice(0)) handDoor.act?.(each);
    },
    // (Its files did not come: the next word asks again.)
    () => {
      asked = false;
      waiting.length = 0;
    },
  );
}
