import { makeCycle } from './rails';
import { chooseCentre, clothAt, type Centre, type Cloth } from './web-cloth';
import { grainsOf, READINGS, type Grains } from './web-grains';
import type { Scale } from './web-paint';
import { makeRipples, type Ripples } from './web-ripples';

/** THE WEB IN DEPTH, what its helper does: asked for a cycle at a minute, it gathers the cloth and hands its grains. The ripples and the centre are made once a cycle; the cloths of the last two moments are kept, for `carry`. */
export type Moment = { u: number; n: number; spread: number; minute: number; grains: readonly [Grains, Grains, Grains]; centre: Centre; scale: Scale; /** Milliseconds: once a cycle, the gathering, the grains. */ ms: [number, number, number] };

/** The light's scale, read once a cycle and never per picture. (Cycle 456's own; others by how strongly they gather.) */
const SCALE = { thick: 5.5, hot: -5.5, amp: 3.343 };

/** `ripplesOf`: for the checks, which have them ready. */
export function makeMoments(ripplesOf = (u: number, n: number, spread: number): Ripples => makeRipples(makeCycle(u, n, { detail: 'low', spread }))): (asked: { u: number; n: number; spread: number; minute: number }) => Moment {
  let kept: { key: string; ripples: Ripples; centre: Centre; cloths: Cloth[] } | null = null;
  return ({ u, n, spread, minute }) => {
    const key = `${u} ${n} ${spread}`;
    const t0 = performance.now();
    if (kept === null || kept.key !== key) {
      kept = null;
      const ripples = ripplesOf(u, n, spread);
      kept = { key, ripples, centre: chooseCentre(ripples), cloths: [] };
    }
    const t1 = performance.now();
    const { ripples, centre, cloths } = kept;
    const cloth = clothAt(ripples, minute, centre, cloths.length > 1 ? (cloths.shift() as Cloth) : null);
    cloths.push(cloth);
    const t2 = performance.now();
    const grains = READINGS.map((reading) => grainsOf(cloth, reading)) as [Grains, Grains, Grains];
    const more = Math.log2(ripples.amp / SCALE.amp);
    return { u, n, spread, minute, grains, centre, scale: { thick: SCALE.thick + more, hot: SCALE.hot + more }, ms: [t1 - t0, t2 - t1, performance.now() - t2] };
  };
}
