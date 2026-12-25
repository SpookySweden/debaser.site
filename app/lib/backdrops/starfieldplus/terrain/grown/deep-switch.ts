/**
 * WORLD LADDER: its one switch and its door, in a file of its own that loads nothing (the page, the tiles and the helpers may all read it). OFF: nothing under COUNTRY is grown, asked for
 * or loaded. It asks for `GROWN.rain` (`by-rain.ts`) too.
 */
import type { World } from '../planet';
import type { Deep } from './deep';
import type { Land } from './pieces';

/** What one of its pieces takes (PIECE.md, 4). */
export const DEEP_BYTES = 160 * 160 * 12 + 200;
/** ...and what THE LAND'S BONES (`bones.ts`) add to one. */
export const BONE_BYTES = 160 * 160 * 6;

export const GROWN = { deep: false as boolean };

/** What the grown land calls of the ladder, there once its files are (`deepFiles`): a piece grown; and the ladder's land laid over what `groundAt` has read. */
export const DOOR: { steps: ((land: Land, name: number) => Generator<undefined, Deep>) | null; at: ((land: Land, x: number, y: number, z: number, wide: number) => void) | null } = { steps: null, at: null };
const files: { on: Promise<void> | null } = { on: null };
/** The ladder's files, fetched once. Null: nothing to wait for (off, or they are here). */
export function deepFiles(): Promise<void> | null {
  if (!GROWN.deep || DOOR.steps !== null) return null;
  files.on ??= import('./deep-at').then((its) => its.openDoor());
  return files.on;
}

/** The kinds of world the ladder is made for: all that have grown land (`pieces.ts` isGrown). */
const KINDS: ReadonlySet<World['kind']> = new Set(['temperate', 'ocean', 'desert', 'ice']);
export const hasDeep = (w: World): boolean => GROWN.deep && KINDS.has(w.kind);
