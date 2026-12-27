import { bendFor, HOLDS, layBent } from './out-bend';
import type { Level } from './under-bend';
import { makeCycle } from './rails';
import { ripplesTaken } from './web-gather';
import { chooseCentre, clothAt, type Centre } from './web-cloth';
import { pointsAll } from './web-points-fast';
import { FIRST_READINGS, READINGS, type Grains } from './web-points';
import { fallingOf, fallsOf, waveOf, type Falling, type Scale } from './web-paint';
import { livesFor, placesAt, type Asked, type Places } from './web-places';
import { beginRipples, endRipples, within, type Begun, type Ripples } from './web-ripples';

/** THE WEB IN DEPTH, what its helper does: asked for a cycle at a minute, it gathers the cloth and hands its grains. The ripples and the centre are made once a cycle; the cloth itself is gone when the next is asked for. */
export type Moment = { u: number; n: number; spread: number; minute: number; grains: readonly [Grains, Grains]; centre: Centre; scale: Scale; /** Where the places asked for are at this moment (`web-places.ts`). */ places: Places | null; /** Milliseconds: once a cycle, the gathering, the grains. */ ms: [number, number, number]; /** How the shape falls off over its grains' boxes, and at each of the places: reckoned here, for on the page it took as long as a picture. */ falling?: readonly [Falling, Falling]; falls?: Float32Array; /** This is the first cloth, coarse, and the fine one comes after it. */ first?: boolean };

/** The light's scale, read once a cycle and never per picture: how much a point is worth. A cycle that gathers more strongly has more in its threads, and the same light. (Cycle 456's own is 1.) */
const AMP = 3.343;
export const scaleOf = (amp: number): Scale => ({ light: AMP / amp });

/** What is made once a cycle. `ms`: how long it took. */
export type Made = { ripples: Ripples; centre: Centre; ms: number; /** For the first cloth, on its own squares (`within`). */ first?: boolean };
/** The first half of it: enough for the first cloth. THE CENTRE IS CHOSEN THERE, for the fine one too: they are one web, and nothing may move as the one takes over from the other. */
export type Half = { begun: Begun; centre: Centre; ms: number };
export function makeHalf({ u, n, spread }: { u: number; n: number; spread: number }): Half {
  const t0 = performance.now();
  const begun = beginRipples(makeCycle(u, n, { detail: 'low', spread }), false);
  const centre = within(() => chooseCentre(begun.coarse));
  return { begun, centre, ms: performance.now() - t0 };
}
export function makeOnce(asked: { u: number; n: number; spread: number }, { begun, centre, ms }: Half = makeHalf(asked)): Made {
  const t0 = performance.now();
  return { ripples: endRipples(begun), centre, ms: ms + performance.now() - t0 };
}
/** What the first cloth is made of. */
export const firstOf = ({ begun, centre, ms }: Half): Made => ({ ripples: begun.coarse, centre, ms, first: true });

const NONE = new Float32Array(0);
const ownOf = (ripples: Ripples): Made => ({ ripples, centre: chooseCentre(ripples), ms: 0 });
/** `ripplesOf`: for the checks, which have them ready. */
export function makeMoments(ripplesOf?: (u: number, n: number, spread: number) => Ripples): (asked: { u: number; n: number; spread: number; minute: number; places?: Asked | null; /** What is made once a cycle, if another helper has made it (`web-thread.ts`). */ made?: Made | null; /** Where the map's galaxies are at that minute (x, y; NaN: gone): then the web is bent to them (`out-bend.ts`). */ map?: Float32Array | null }) => Moment {
  let kept: { key: string; ripples: Ripples; centre: Centre; lives: { id: number; its: Places['lives'] }; bend: { minute: number; level: Level } | null } | null = null;
  const momentOf = ({ u, n, spread, minute, places = null, made = null, map = null }: Parameters<ReturnType<typeof makeMoments>>[0]): Moment => {
    const key = `${u} ${n} ${spread}`;
    let once = 0;
    // (The fine one after the first: another cloth, and the same bend.)
    if (kept === null || kept.key !== key || made !== null) {
      const bend = kept?.key === key ? kept.bend : null;
      kept = null;
      const its = made ?? (ripplesOf === undefined ? makeOnce({ u, n, spread }) : ownOf(ripplesOf(u, n, spread)));
      once = its.ms;
      kept = { key, ripples: its.ripples, centre: its.centre, lives: { id: NaN, its: undefined }, bend };
    }
    const t1 = performance.now();
    const { ripples, centre } = kept;
    const cloth = clothAt(ripples, minute, centre, true);
    // (Its far ripples lie in the kernel's memory from here on, 67 MB: once is enough. Those another helper has made are nobody else's.)
    if (made !== null && ripplesTaken() !== null) kept.ripples = { ...ripples, at: [NONE, ripples.at[1]] };
    if (map !== null) {
      if (kept.bend === null || Math.abs(minute - kept.bend.minute) >= HOLDS) kept.bend = { minute, level: bendFor(cloth, map) };
      layBent(cloth, kept.bend.level);
    }
    const t2 = performance.now();
    if (places !== null && kept.lives.id !== places.id) kept.lives = { id: places.id, its: livesFor(places, ripples.at[0].length > 0 ? ripples : { ...ripples, at: [ripplesTaken() ?? ripples.at[0], ripples.at[1]] }) };
    const grains = pointsAll(cloth, made?.first === true ? FIRST_READINGS : READINGS);
    const its = places === null ? null : { ...placesAt(cloth, places), ...(kept.lives.its === undefined ? {} : { lives: kept.lives.its }) };
    const m = centre.middle;
    const wave = waveOf(n);
    const falling = [fallingOf(grains[0], m, wave), fallingOf(grains[1], m, wave)] as const;
    const falls = its === null ? undefined : fallsOf(its.at, m, wave);
    return { u, n, spread, minute, grains, centre, scale: scaleOf(ripples.amp), places: its, falling, ...(falls === undefined ? {} : { falls }), ms: [once, t2 - t1, performance.now() - t2], ...(made?.first === true ? { first: true } : {}) };
  };
  return (asked) => (asked.made?.first === true ? within(() => momentOf(asked)) : momentOf(asked));
}
