/**
 * LAND GROWN BY RAIN (Luke, 2026-12-23: "Yes, build it"), its one switch and the one place the picture calls it from. Everything else of it
 * (the laws, the pieces, the helpers' new job) is loaded only once the switch is on and a world is being looked at: see `boot.ts`.
 */
import type { World } from '../planet';
import type { WorldTiles } from '../tiles';
import type { Land } from './pieces';

/** OFF: today's land, cell for cell; nothing more is loaded and no helper is asked. */
export const GROWN = { rain: false as boolean };
/** CANYONS IN BEDS (`strata.ts`, which passes this on as its own `GROWN`; `canyon.ts`). OFF: the grown land as it is, sample for sample. It asks for `GROWN.rain` too. (Here, so that what draws the picture reads it and loads nothing of theirs.) */
export const GROWN_BEDS = { beds: false as boolean };

/** Where the camera is over a world: the place on the ground under it (a unit point in the planet's own frame) and how high it is (radii over the ground). */
export type Over = { x: number; y: number; z: number; high: number };
type See = (w: World, wt: WorldTiles, at: Over, all?: boolean) => void;
/** What is called for every picture of a world, once it is loaded (`live.ts`; a check or a bench puts its own here); and where a world's land is to be read, as far as it is grown (`ask.ts` reads it). */
export const landHand: { see: See | null; landOf: ((w: World) => Land | undefined) | null; asked: boolean } = { see: null, landOf: null, asked: false };

/** The land's own files, fetched once: what a picture that stands alone waits for (motion off: no later one would show the land). Null: nothing to wait for (off, or they are here, or they failed to load: today's land). */
const files: { on: Promise<void> | null; done: boolean } = { on: null, done: false };
export function landFiles(): Promise<void> | null {
  if (!GROWN.rain || files.done || landHand.see !== null) return null;
  const done = (): void => {
    files.done = true;
  };
  files.on ??= import('./boot').then(done, done);
  return files.on;
}

/** `camera` where it is, in radii and the planet's frame (camera.ts); with none, `frame` (globe.ts: facing to the planet's) and `away`. `all`: a picture that stands alone, its land grown before it is shown. */
export function growFor(w: World, wt: WorldTiles, camera: { px: number; py: number; pz: number } | undefined, frame: ArrayLike<number>, away: number, all = false): void {
  if (landHand.see === null) {
    if (!landHand.asked) void landFiles();
    landHand.asked = true;
    return;
  }
  const x = camera === undefined ? -frame[2] : camera.px;
  const y = camera === undefined ? -frame[5] : camera.py;
  const z = camera === undefined ? -frame[8] : camera.pz;
  const l = Math.sqrt(x * x + y * y + z * z);
  landHand.see(w, wt, { x: x / l, y: y / l, z: z / l, high: (camera === undefined ? away : l) - 1 }, all);
}
