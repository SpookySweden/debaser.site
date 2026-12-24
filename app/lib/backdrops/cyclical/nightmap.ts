import type { Cycle } from './rails';
import { BY_EDGE, GREAT } from './drawing-in';
import { mix, pixel } from '../engine';
import { WEBSKY, type SkyGalaxy } from './websky';

/**
 * CYCLICAL OMEGA, THE SKY FOLLOWS THE MAP: what the night sky close to a star (`starfieldplus/nightsky.ts`) is told of the web's galaxies at this moment, read
 * off the rails: which of the neighbours it was entered among are alight, and how many of all there are. So a galaxy seen in that sky is one that is on the map,
 * in its own direction and ink; none is seen before the first is lit, and none once its hole has taken it, or once the cycle has turned.
 *
 * All the way out: close to a star by `nightOf`, from there to the galaxy's far end by `skyLit`.
 *
 * PURE: the cycle's own lists and a share of it; nothing is kept but the last answer.
 */
export const NIGHTMAP = {
  /** How long one takes to come alight, and to go out before its hole has it (shares of a cycle). */
  comes: 0.012,
  goes: 0.012,
  /** How many have a shape in that sky: the nearest to the one you are in, and no other when one of them is gone. */
  shapes: 4,
  /** The answers are worked out again this many times a cycle. */
  steps: 1200,
};
const ease = (u: number): number => { const t = Math.max(0, Math.min(1, u)); return t * t * (3 - 2 * t); };
type Lives = Pick<Cycle, 'ignite' | 'swallow'> & Partial<Pick<Cycle, 'by'>>;
/** When a galaxy goes from a night sky: with its hole; one the edge takes goes, from one side, by the sky's own rule (`great-sky.ts`), not by its date. */
const goneBy = (cycle: Lives, i: number): number => (GREAT.on && cycle.by?.[i] === BY_EDGE ? Infinity : cycle.swallow[i]);
/** How much dot `i`'s galaxy is alight at share `f` of its cycle, 0 to 1. */
export const alight = (cycle: Lives, i: number, f: number): number =>
  !(f < 1) ? 0 : ease((f - cycle.ignite[i]) / NIGHTMAP.comes) * (1 - ease((f - goneBy(cycle, i)) / NIGHTMAP.goes + 1));

let shared: { of: object | null; step: number; share: number } = { of: null, step: -1, share: 0 };
/** How many of the galaxies that are ever alight are so at `f`, 0 to 1. */
export function shareAlight(cycle: Lives, f: number): number {
  if (!(f >= 0 && f < 1)) return 0;
  const step = Math.floor(f * NIGHTMAP.steps);
  if (shared.of === cycle && shared.step === step) return shared.share;
  let [now, ever] = [0, 0];
  for (let i = 0; i < cycle.ignite.length; i += 1) {
    if (!(cycle.ignite[i] < 1)) continue;
    ever += 1;
    if (cycle.ignite[i] <= f && f < goneBy(cycle, i)) now += 1;
  }
  shared = { of: cycle, step, share: ever === 0 ? 0 : now / ever };
  return shared.share;
}

/** One of the map's galaxies as the night sky is given it: its direction, how big it is if it has a shape (over 0, to 1; 0: one cell), its flatness and lean, its ink, and how much it is alight. */
export type NightGalaxy = { x: number; y: number; z: number; shape: number; flat: number; lean: number; ink: number; lit: number; /** THE DARK FROM ONE SIDE: on the rim of its patch, the way along it: drawn as a short arc. */ rim?: { x: number; y: number; z: number } };
let kept: { of: readonly SkyGalaxy[] | null; cycle: object | null; step: number; palette: unknown; ground: number; list: NightGalaxy[] } = { of: null, cycle: null, step: -1, palette: null, ground: 0, list: [] };
const NONE: NightGalaxy[] = [];
let litKept: { of: readonly SkyGalaxy[] | null; cycle: object | null; step: number; palette: unknown; ground: number; list: SkyGalaxy[] } = { of: null, cycle: null, step: -1, palette: null, ground: 0, list: [] };
/**
 * The same out in the gulf and on to the galaxy's far end, where the sky is the web's own ovals (`websky.ts`, listed as you went in): those of them alight at `f`,
 * as strong as they are alight, in the ink the web gives them now. (All 160 stood there before the first was lit, till LOOSE ENDS, 2026-12-23.)
 */
export function skyLit(cycle: Lives, sky: readonly SkyGalaxy[], f: number, inks: () => (dot: number) => number, palette: unknown = null, ground = 0): SkyGalaxy[] {
  const step = f >= 0 && f < 1 ? Math.floor(f * NIGHTMAP.steps) : -1;
  if (litKept.of === sky && litKept.cycle === cycle && litKept.step === step && litKept.palette === palette && litKept.ground === ground) return litKept.list;
  const list: SkyGalaxy[] = [];
  const black = pixel(0, 0, 0);
  const lit = step < 0 ? [] : sky.filter((g) => alight(cycle, g.dot, f) > 0);
  if (lit.length > 0) {
    const inkOf = inks();
    for (const g of lit) list.push({ ...g, ink: mix(black, inkOf(g.dot), WEBSKY.light * alight(cycle, g.dot, f)) });
  }
  litKept = { of: sky, cycle, step, palette, ground, list };
  return list;
}
/** The neighbours in `sky` (`websky.ts`, made as you went in) that are alight at `f`; `inks`: the web's inks as they are now, in the way of seeing looked through, asked for only when they are worked out again (`palette`, `ground`: another theme's are). */
export function nightOf(cycle: Lives, sky: readonly SkyGalaxy[] | null, f: number, inks: () => (dot: number) => number, palette: unknown = null, ground = 0): NightGalaxy[] {
  if (sky === null || !(f >= 0 && f < 1)) return NONE;
  const step = Math.floor(f * NIGHTMAP.steps);
  if (kept.of === sky && kept.cycle === cycle && kept.step === step && kept.palette === palette && kept.ground === ground) return kept.list;
  // (`sky` is nearest first.)
  const biggest = sky.slice(0, NIGHTMAP.shapes).reduce((most, g) => Math.max(most, g.size), 1e-9);
  const inkOf = inks();
  const list: NightGalaxy[] = [];
  for (let n = 0; n < sky.length; n += 1) {
    const g = sky[n];
    const lit = alight(cycle, g.dot, f);
    if (lit > 0) list.push({ x: g.x, y: g.y, z: g.z, shape: n < NIGHTMAP.shapes ? Math.max(0.01, Math.min(1, g.size / biggest)) : 0, flat: g.flat, lean: g.lean, ink: inkOf(g.dot), lit });
  }
  kept = { of: sky, cycle, step, palette, ground, list };
  return list;
}
