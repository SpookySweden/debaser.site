/**
 * GALAXY SUNS, the small ones (docs/lanes/galaxy-suns/FEEDBACK.md): what one sees from within a small galaxy, between its last sun and where HEARTH has it whole. Few suns, loosely strewn, in clouds and gaps; no arms, no disc, no gold
 * heart: a thin glow of small suns on every side, thicker the way its middle is. The suns are `arms-suns.ts`'s, by the same law and HEARTH's own map of this galaxy, so that from outside and from within it is one.
 * It does nothing with `ARMS.on` off, nor in any other way of seeing than NATURAL. Called by `draw-behind.ts`.
 */
import type { Palette, dye as Dye } from '../engine';
import { dye } from '../engine';
import { dwarfSteps, unitOf } from '../cyclical/hearth-map';
import { ARMS } from './arms';
import { clearSeam } from './arms-seam';
import { sunsIn, sunsReady, type SunsLook } from './arms-suns';
import { armsLook } from './hearth-live';
import type { Portrait } from './portrait';
import type { StarState } from './state';
import type { Camera } from './universe';

/** How far off the sun one is at it begins, and is all there (in the galaxy's radii). Nearer the sky is the sun's own. `gives`: between so much of HEARTH's picture and so much its suns go for HEARTH's own. */
export const SMALL = { from: 0.0008, all: 0.0055, gives: [0.75, 1] };
export type SmallAsk = { readonly palette: Palette; readonly ground: number; readonly gas: number; readonly young: number; /** How much of it HEARTH draws whole (`hearthNow`). */ readonly whole: number; /** What its life has made of its size, against the full one. */ readonly size: number };
export type Small = { /** How much of what is seen is this, or HEARTH's: today's round glows and its bare body go for it. */ readonly there: number; draw(): void };

/** Each small galaxy's map, as HEARTH has it, or made a piece a picture where HEARTH has not been asked yet. */
const MAPS_OF = new Map<number, { map: Float32Array | null; work: Generator<void, Float32Array, void> | null }>();
const KEPT = 4;
function mapOf(portrait: Portrait, seed: number): { map: Float32Array | null } {
  let it = MAPS_OF.get(seed);
  if (it === undefined) {
    it = { map: null, work: dwarfSteps(seed, portrait.radius, portrait.grains) };
    MAPS_OF.set(seed, it);
    if (MAPS_OF.size > KEPT) MAPS_OF.delete(MAPS_OF.keys().next().value as number);
  }
  if (it.work !== null) {
    // (HEARTH's own, with the light of the suns one can visit in it, if it has one by now.)
    const ready = armsLook(seed)?.map ?? null;
    const step = ready === null ? it.work.next() : null;
    if (ready !== null || step?.done === true) Object.assign(it, { map: ready ?? (step?.value as Float32Array), work: null });
  }
  return it;
}
const easy = (a: number, b: number, v: number): number => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export function smallNow(state: StarState, portrait: Portrait, camera: Camera, pixels: Uint32Array, w: number, h: number, ask: SmallAsk): Small | null {
  const field = portrait.field as { readonly kind?: string; readonly seed: number } | undefined;
  if (!ARMS.on || field?.kind !== 'dwarf' || state.rushing) return null;
  const it = mapOf(portrait, field.seed);
  if (it.map === null) return null;
  const look: SunsLook = { seed: field.seed, map: it.map, gas: ask.gas, young: ask.young, ground: ask.ground, dye: (name) => dye(ask.palette, name as Parameters<typeof Dye>[1]), loose: 1, wide: (w * h) / (384 * 216) };
  if (!sunsReady(look)) return null;
  const { visit } = state;
  const to = visit === null || visit.arrive < 1 ? undefined : visit.heart ?? visit.spot ?? state.systems[visit.system];
  const away = visit !== null && visit.planet >= 0 ? 0 : to === undefined ? Infinity : Math.hypot(to.x - camera.x, to.y - camera.y, to.z - camera.z) / portrait.radius;
  const share = easy(Math.log(SMALL.from), Math.log(SMALL.all), Math.log(Math.max(1e-9, away)));
  if (share <= 0) return null;
  return {
    there: share,
    draw() {
      // (HEARTH's own suns come as it does: these go for them, so that no roll is brighter by both.)
      const much = share * (1 - easy(SMALL.gives[0], SMALL.gives[1], ask.whole));
      if (much <= 0) return;
      clearSeam(w, h);
      sunsIn(pixels, w, h, camera, unitOf('dwarf', portrait.radius) * ask.size, look, much);
    },
  };
}
