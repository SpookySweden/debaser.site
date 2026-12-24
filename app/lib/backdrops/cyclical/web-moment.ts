import { makeCycle } from './rails';
import { chooseCentre, clothAt, type Centre, type Cloth } from './web-cloth';
import { grainsAll } from './web-grains-fast';
import type { Grains } from './web-grains';
import type { Scale } from './web-paint';
import { placesAt, type Asked, type Places } from './web-places';
import { makeRipples, type Ripples } from './web-ripples';

/** THE WEB IN DEPTH, what its helper does: asked for a cycle at a minute, it gathers the cloth and hands its grains. The ripples and the centre are made once a cycle; the cloths of the last two moments are kept, for `carry`. */
export type Moment = { u: number; n: number; spread: number; minute: number; grains: readonly [Grains, Grains, Grains]; centre: Centre; scale: Scale; /** Where the places asked for are at this moment (`web-places.ts`). */ places: Places | null; /** Milliseconds: once a cycle, the gathering, the grains. */ ms: [number, number, number] };

/** The light's scale, read once a cycle and never per picture. (Cycle 456's own; others by how strongly they gather.) */
const SCALE = { thick: 5.5, hot: -5.5, amp: 3.343 };

export function scaleOf(amp: number): Scale {
  const more = Math.log2(amp / SCALE.amp);
  return { thick: SCALE.thick + more, hot: SCALE.hot + more };
}

/** What is made once a cycle. `ms`: how long it took. */
export type Made = { ripples: Ripples; centre: Centre; ms: number };
export function makeOnce({ u, n, spread }: { u: number; n: number; spread: number }, ripplesOf = (a: number, b: number, c: number): Ripples => makeRipples(makeCycle(a, b, { detail: 'low', spread: c }))): Made {
  const t0 = performance.now();
  const ripples = ripplesOf(u, n, spread);
  const centre = chooseCentre(ripples);
  return { ripples, centre, ms: performance.now() - t0 };
}

/** `ripplesOf`: for the checks, which have them ready. */
export function makeMoments(ripplesOf?: (u: number, n: number, spread: number) => Ripples): (asked: { u: number; n: number; spread: number; minute: number; places?: Asked | null; /** What is made once a cycle, if another helper has made it (`web-thread.ts`). */ made?: Made | null }) => Moment {
  let kept: { key: string; ripples: Ripples; centre: Centre; cloths: Cloth[] } | null = null;
  return ({ u, n, spread, minute, places = null, made = null }) => {
    const key = `${u} ${n} ${spread}`;
    let once = 0;
    if (kept === null || kept.key !== key) {
      kept = null;
      const its = made ?? makeOnce({ u, n, spread }, ripplesOf);
      once = its.ms;
      kept = { key, ripples: its.ripples, centre: its.centre, cloths: [] };
    }
    const t1 = performance.now();
    const { ripples, centre, cloths } = kept;
    const cloth = clothAt(ripples, minute, centre, cloths.length > 1 ? (cloths.shift() as Cloth) : null);
    cloths.push(cloth);
    const t2 = performance.now();
    const grains = grainsAll(cloth);
    return { u, n, spread, minute, grains, centre, scale: scaleOf(ripples.amp), places: places === null ? null : placesAt(cloth, places), ms: [once, t2 - t1, performance.now() - t2] };
  };
}
