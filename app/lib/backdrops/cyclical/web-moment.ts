import { bendFor, HOLDS, layBent } from './out-bend';
import type { Level } from './under-bend';
import { makeCycle } from './rails';
import { chooseCentre, clothAt, type Centre } from './web-cloth';
import { pointsAll } from './web-points-fast';
import type { Grains } from './web-points';
import type { Scale } from './web-paint';
import { livesFor, placesAt, type Asked, type Places } from './web-places';
import { makeRipples, type Ripples } from './web-ripples';

/** THE WEB IN DEPTH, what its helper does: asked for a cycle at a minute, it gathers the cloth and hands its grains. The ripples and the centre are made once a cycle; the cloth itself is gone when the next is asked for. */
export type Moment = { u: number; n: number; spread: number; minute: number; grains: readonly [Grains, Grains]; centre: Centre; scale: Scale; /** Where the places asked for are at this moment (`web-places.ts`). */ places: Places | null; /** Milliseconds: once a cycle, the gathering, the grains. */ ms: [number, number, number] };

/** The light's scale, read once a cycle and never per picture: how much a point is worth. A cycle that gathers more strongly has more in its threads, and the same light. (Cycle 456's own is 1.) */
const AMP = 3.343;
export const scaleOf = (amp: number): Scale => ({ light: AMP / amp });

/** What is made once a cycle. `ms`: how long it took. */
export type Made = { ripples: Ripples; centre: Centre; ms: number };
export function makeOnce({ u, n, spread }: { u: number; n: number; spread: number }, ripplesOf = (a: number, b: number, c: number): Ripples => makeRipples(makeCycle(a, b, { detail: 'low', spread: c }))): Made {
  const t0 = performance.now();
  const ripples = ripplesOf(u, n, spread);
  const centre = chooseCentre(ripples);
  return { ripples, centre, ms: performance.now() - t0 };
}

/** `ripplesOf`: for the checks, which have them ready. */
export function makeMoments(ripplesOf?: (u: number, n: number, spread: number) => Ripples): (asked: { u: number; n: number; spread: number; minute: number; places?: Asked | null; /** What is made once a cycle, if another helper has made it (`web-thread.ts`). */ made?: Made | null; /** Where the map's galaxies are at that minute (x, y; NaN: gone): then the web is bent to them (`out-bend.ts`). */ map?: Float32Array | null }) => Moment {
  let kept: { key: string; ripples: Ripples; centre: Centre; lives: { id: number; its: Places['lives'] }; bend: { minute: number; level: Level } | null } | null = null;
  return ({ u, n, spread, minute, places = null, made = null, map = null }) => {
    const key = `${u} ${n} ${spread}`;
    let once = 0;
    if (kept === null || kept.key !== key) {
      kept = null;
      const its = made ?? makeOnce({ u, n, spread }, ripplesOf);
      once = its.ms;
      kept = { key, ripples: its.ripples, centre: its.centre, lives: { id: NaN, its: undefined }, bend: null };
    }
    const t1 = performance.now();
    const { ripples, centre } = kept;
    const cloth = clothAt(ripples, minute, centre, true);
    if (map !== null) {
      if (kept.bend === null || Math.abs(minute - kept.bend.minute) >= HOLDS) kept.bend = { minute, level: bendFor(cloth, map) };
      layBent(cloth, kept.bend.level);
    }
    const t2 = performance.now();
    if (places !== null && kept.lives.id !== places.id) kept.lives = { id: places.id, its: livesFor(places, ripples) };
    const grains = pointsAll(cloth);
    return { u, n, spread, minute, grains, centre, scale: scaleOf(ripples.amp), places: places === null ? null : { ...placesAt(cloth, places), ...(kept.lives.its === undefined ? {} : { lives: kept.lives.its }) }, ms: [once, t2 - t1, performance.now() - t2] };
  };
}
