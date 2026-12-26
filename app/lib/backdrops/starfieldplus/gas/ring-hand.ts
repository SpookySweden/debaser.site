/**
 * What the two helper threads of the near clouds do (`ring.worker.ts`), and what is said to them and back: each has the world's air for itself, keeps its own window of it, and works out a
 * stretch of a ring (`near.ts`) for the place it is told. By itself, as `hand.ts` is: a file the worker loads must never lead to the one that starts it (`rings.ts` does, by `ring-boot.ts`).
 */
import type { Curls } from './curls';
import type { GasAir } from './grow';
import { type NearSight, STRETCH_BYTES, stretch, stretchIn } from './near';
import { type RowsAsked, type RowsMade, rowsOf } from './rows-hand';
import { type Skin, makeSkin, tend } from './skin';
import { type Streets, putStreets } from './streets';

/** A world, told once: as many numbers as the page has of it. (Curls and streets are the same for all: said with the first.) */
export type RingWorld = { readonly world: number; readonly air: GasAir; readonly curls?: Curls; readonly whole: Uint8Array; readonly streets?: Streets };
/** A stretch: `many` columns from `c0`, rows `r0` to `r1`; `room`: a buffer to put it in, big enough (null: a new one). */
export type RingAsked = { readonly id: number; readonly world: number; readonly sight: Omit<NearSight, 'skin'>; readonly c0: number; readonly many: number; readonly r0: number; readonly r1: number; readonly room: ArrayBuffer | null };
/** (`ms`: how long it took. No `room`: it knows no such world.) */
export type RingMade = { readonly id: number; readonly room: ArrayBuffer | null; readonly ms: number };

/** How fine a level the clouds are set down by. */
export const SET_BY = 3;
/** (Its light isn't asked for here: any one line will do.) */
const SUN = { x: 1, y: 0, falls: 1, far: 0, key: 0 };
/** (Asked for `rows`, it keeps the page's windows instead: others than its own, for they lie round another place, and lit; begun anew where it is told to.) */
export function ringHand(say: (made: RingMade | RowsMade) => void): (said: RingWorld | RingAsked | (RowsAsked & { readonly begins: boolean })) => void {
  let skin: Skin | null = null, known = -1, windows: Skin | null = null, curls: Curls | null = null;
  return (said) => {
    if ('air' in said) { if (said.streets !== undefined) putStreets(said.streets); curls = said.curls ?? curls; if (curls === null) return; skin = makeSkin(said.air, curls, said.whole); known = said.world; windows = null; return; }
    if ('rows' in said) {
      if (skin === null || known !== said.world) return say({ levels: [], room: null, ms: 0 });
      if (windows === null || said.begins) windows = makeSkin(skin.air, skin.curls, skin.levels[0].cells);
      return say(rowsOf(windows, said));
    }
    const t = performance.now(), { id, sight, c0, many, r0, r1 } = said;
    if (skin === null || known !== said.world) return say({ id, room: null, ms: 0 });
    // (Its window is whole before anything is read from it: so both helpers always see the same clouds.)
    tend(skin, sight.x, sight.y, SET_BY, 1e9, SUN);
    const n = many * (r1 - r0), room = said.room ?? new ArrayBuffer(Math.ceil((n * STRETCH_BYTES * 1.15) / 16) * 16);
    stretch({ ...sight, skin }, c0, many, r0, r1, stretchIn(room, n));
    say({ id, room, ms: performance.now() - t });
  };
}
