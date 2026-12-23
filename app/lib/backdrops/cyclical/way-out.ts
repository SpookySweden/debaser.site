import { pixel, mix } from '../engine';
import { ease, RESCALE_FROM, STILL_FROM } from './cycle';
import { SWALLOW_AT, type FateBuf } from './fate';
import { H, W, type Cycle } from './rails';
import type { Cam } from './sim';

/**
 * OUT BEFORE THE END (Luke, 2026-12-22, his pick: inside a galaxy as a hole takes it, in, a few seconds of dark, then out above
 * the web). The law: nobody is inside a galaxy that the map says is gone. When its hole takes it, at POINT B at the latest (every
 * galaxy is taken by then), or when its cycle has turned over (a tab left alone, time jumped in SANDBOX), the picture goes to the
 * page's dark, you are put on the web over the hole that has it, and the light comes back (`dive.ts` runs it). With motion off
 * there is no dark: one still, then the next.
 * Taken by its hole you look at the hole; at the end of the cycle you look at everything, so the shrink, the fall and the next
 * opening are seen whole: put out by the hour or the turn you see the whole web, and a view over a hole that nobody has touched
 * since draws out to it between POINT B and the shrink (`drawnOut`).
 */
export const WAY_OUT = {
  /** Steps (60 a second) the picture takes to go dark, stays dark, and takes to come back. */
  fade: 120,
  hold: 120,
  back: 60,
  /** The web's zoom over the hole. */
  zoom: 6,
};

/**
 * A galaxy's life as it is taken up at a dive: its fate, its cycle, the hole that will have it (by `Hole.id`), and its kind in words. `edge`: no hole
 * will, the edge of the dark comes for it (`drawing-in.ts`): where it set out on the web, for you are put out over where it stood.
 */
export type Life = { fate: FateBuf; n: number; hole: number; kind: string; edge?: { x: number; y: number } };

/** Whether that galaxy is gone at this moment (`cycleAt`'s). One put back from another cycle's save has no life: gone with all the rest from POINT B. */
export const goneAt = (life: Life | null, now: { n: number; f: number }): boolean => now.f >= STILL_FROM || (life !== null && (now.n !== life.n || now.f >= life.fate[SWALLOW_AT]));

/** Why you are put out: its hole has it, the edge of the dark has, the cycle's end has come, or its cycle is over. */
export type Why = 'hole' | 'edge' | 'end' | 'turned';
export function whyGone(life: Life | null, now: { n: number; f: number }): Why | null {
  if (!goneAt(life, now)) return null;
  if (life !== null && now.n !== life.n) return 'turned';
  return now.f >= STILL_FROM ? 'end' : life?.edge === undefined ? 'hole' : 'edge';
}

/** The camera at `f` of a view left over a hole at `from`: there until POINT B, then out to `to`, the whole web, by the shrink (`gone`: the cycle is over). */
export function drawnOut(from: Cam, to: Cam, f: number, gone: boolean): Cam {
  const u = gone ? 1 : ease((f - STILL_FROM) / (RESCALE_FROM - STILL_FROM));
  if (u >= 1) return { ...to };
  const z = from.z * (to.z / from.z) ** u;
  // (Its place moves with its zoom, so the view opens evenly on every side.)
  const k = (to.z * (z - from.z)) / (z * (to.z - from.z));
  const near = (d: number, size: number): number => d - size * Math.round(d / size);
  const fold = (x: number, size: number): number => ((x % size) + size) % size;
  return { x: fold(from.x + near(to.x - from.x, W) * k, W), y: fold(from.y + near(to.y - from.y, H) * k, H), z, lift: 0 };
}

/** The dark a step on: 0 none, 1 all of it, over 1 the hold still to run. */
export function darken(dark: number, gone: boolean): number {
  return gone ? Math.min(1, dark + 1 / WAY_OUT.fade) : Math.max(0, dark - 1 / WAY_OUT.back);
}
/** The dark as you come out above the web: whole, and held. */
export const HELD = 1 + WAY_OUT.hold / WAY_OUT.back;

/** The picture brought down to the page's own dark (a cell of 0 shows the page). */
export function dim(pixels: Uint32Array, dark: number, ground: number | undefined): void {
  if (dark <= 0) return;
  if (dark >= 1) {
    pixels.fill(0);
    return;
  }
  const to = ground === undefined || ground === 0 ? pixel(0, 0, 0) : ground;
  const part = dark * dark * (3 - 2 * dark);
  for (let i = 0; i < pixels.length; i += 1) if (pixels[i] !== 0) pixels[i] = mix(pixels[i], to, part);
}

/** What each hole of a cycle holds that you were inside of. */
const HOLDS = new WeakMap<Cycle, Map<number, string>>();
export function holdsNow(cycle: Cycle, life: Life): void {
  if (life.n !== cycle.n || life.edge !== undefined) return;
  if (!HOLDS.has(cycle)) HOLDS.set(cycle, new Map());
  HOLDS.get(cycle)?.set(life.hole, life.kind);
}
/** The hole's hover: ` · HOLDS YOUR SPIRAL`, or nothing. */
export function holdsWords(cycle: Cycle, hole: number): string {
  const kind = HOLDS.get(cycle)?.get(cycle.holes[hole].id);
  return kind === undefined ? '' : ` · HOLDS YOUR ${kind}`;
}
