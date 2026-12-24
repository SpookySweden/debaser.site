/**
 * THE HAND's door: all that the rest of OMEGA knows of it. Its own files (sky.ts and what that needs) are fetched the first time a hand is opened with the switch
 * on; until then every one of these is null, and nothing is asked, drawn or downloaded.
 */
import type { EngineEnv, Palette } from '../../../engine';
import type { CameraBasis } from '../camera';
import type { WorldTiles } from '../tiles';
import type { HandStore } from './store';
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
  /** The worlds somebody has shaped, as far as is known here. */
  shaped: Set<string>;
  /** What the page's keys show: what is left in his well (of 1), how many strokes of his this world has, whether its land is being worked out. */
  state: { well: number; mine: number; works: boolean };
};
export const handDoor: HandDoor = { act: null, point: null, draw: null, view: false, steady: false, shaped: new Set(), state: { well: 1, mine: 0, works: false } };
/** The action words the page sends begin so (`hand on`, `hand off`, `hand give`, `hand take`, `hand lift`, `hand view`, `hand drop`, `hand width 12`, `hand back last`, `hand back all`, `hand rain` and the other seven). */
export const HAND_ACTION = 'hand ';
/** How low over the ground (radii) the hand is offered. */
export const HAND_FROM = 0.05;

/** Worlds the store was asked about. */
const known = new Set<string>();
let store: Promise<HandStore> | null = null;
/** The ground of a world is in the picture: has anybody shaped it? If so the hand's files are fetched, whether he puts a hand out or not. */
export function handNear(world: string): void {
  if (!HAND.on || known.has(world)) return;
  known.add(world);
  store ??= import('./store').then(({ HAND_STORE }) => {
    const mine = HAND_STORE.of();
    mine.watch(({ world: where, add }) => {
      if (add !== undefined) shape(where);
    });
    return mine;
  });
  store.then(async (its) => {
    if ((await its.strokesOf(world)).length > 0) shape(world);
  }, () => {
    store = null;
    known.delete(world);
  });
}
function shape(world: string): void {
  handDoor.shaped.add(world);
  fetchHand();
}

let asked = false;
/** A word from the page. The first one fetches the hand; what comes before it is there is kept for it. */
const waiting: string[] = [];
export function handAct(action: string): void {
  if (!HAND.on) return;
  const word = action.slice(HAND_ACTION.length);
  if (handDoor.act !== null) return handDoor.act(word);
  waiting.push(word);
  fetchHand();
}
function fetchHand(): void {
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
