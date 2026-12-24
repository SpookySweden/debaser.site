/**
 * LAND GROWN BY RAIN (Luke, 2026-12-23: "Yes, build it"), its one switch and the one place the picture calls it from. Everything else of it
 * (the laws, the pieces, the helpers' new job) is loaded only once the switch is on and a world is being looked at: see `boot.ts`.
 */
import type { World } from '../planet';
import type { WorldTiles } from '../tiles';
import type { Land } from './pieces';

/** OFF: today's land, cell for cell; nothing more is loaded and no helper is asked. */
export const GROWN = { rain: false as boolean };

/** Where the camera is over a world: the place on the ground under it (a unit point in the planet's own frame) and how high it is (radii over the ground). */
export type Over = { x: number; y: number; z: number; high: number; /** The place in the middle of the picture (a unit point), where that is ground. */ mid?: readonly [number, number, number] };
type See = (w: World, wt: WorldTiles, at: Over, all?: boolean) => void;
/** What is called for every picture of a world, once it is loaded (`live.ts`; a check or a bench puts its own here); and where a world's land is to be read, as far as it is grown (`ask.ts` reads it). */
export const landHand: { see: See | null; landOf: ((w: World) => Land | undefined) | null; gaveUp: ((w: World) => boolean) | null; asked: boolean } = { see: null, landOf: null, gaveUp: null, asked: false };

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
export function growFor(w: World, wt: WorldTiles, camera: { px: number; py: number; pz: number; dx?: number; dy?: number; dz?: number } | undefined, frame: ArrayLike<number>, away: number, all = false): void {
  if (landHand.see === null) {
    if (!landHand.asked) void landFiles();
    landHand.asked = true;
    return;
  }
  const x = camera === undefined ? -frame[2] : camera.px;
  const y = camera === undefined ? -frame[5] : camera.py;
  const z = camera === undefined ? -frame[8] : camera.pz;
  const l = Math.sqrt(x * x + y * y + z * z);
  landHand.see(w, wt, { x: x / l, y: y / l, z: z / l, high: (camera === undefined ? away : l) - 1, mid: middleOf(camera) }, all);
}
/** Where the middle of a camera's picture meets the ball, if it does. */
function middleOf(c: { px: number; py: number; pz: number; dx?: number; dy?: number; dz?: number } | undefined): [number, number, number] | undefined {
  if (c?.dx === undefined || c.dy === undefined || c.dz === undefined) return undefined;
  const b = c.px * c.dx + c.py * c.dy + c.pz * c.dz;
  const d = b * b - (c.px * c.px + c.py * c.py + c.pz * c.pz - 1);
  const t = d < 0 ? -1 : -b - Math.sqrt(d);
  return t <= 0 ? undefined : [c.px + c.dx * t, c.py + c.dy * t, c.pz + c.dz * t];
}

/** A world met is shown once its coarse land is in: never today's old land first, with other rivers than the ones that then take their place. But it is waited for no longer than this (milliseconds), nor after an error. */
const AWAITED_MS = 6000;
/** Whether that is still to come, for a world made and not shown yet, `since` when it was made: it is asked for here, once a picture (globe.ts `madeSome`; the planet keeps the look it had meanwhile). */
export function landAwaited(w: World, wt: WorldTiles, since: number, now: number): boolean {
  if (!GROWN.rain || now - since > AWAITED_MS) return false;
  if (landHand.see === null) return landFiles() !== null;
  // (From so far that nothing but the whole world's land is wanted.)
  landHand.see(w, wt, { x: 1, y: 0, z: 0, high: 1e3 });
  const land = landHand.landOf?.(w);
  return land !== undefined && land.world === null && landHand.gaveUp?.(w) !== true;
}
