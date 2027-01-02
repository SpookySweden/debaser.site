/**
 * THE NEW LAND ON EVERY LIVING WORLD, who watches (`./land-living.ts`): which world one goes to, and so whose land is grown. ONE WORLD AT A TIME, begun as early as one can know it:
 *   a system is entered        its living worlds one after another, of each the ball alone, which is little: whoever then goes to one sees it in its new look from the first
 *   a world is flown to        that one (a flight takes some seconds, and it grows meanwhile)
 *   one has left               two minutes more, for who comes back; then all is let go
 * What is seen of it, and when it comes over today's ground, is the hand's (`./land-for-all-on.ts`). Whoever's machine can't is never asked, and nobody is told.
 */
import type { OmegaState } from './cyclical/dive';
import { CARE } from './last-hand';
import { LAND } from './fly-the-land';
import { LAND_WATCH, type LandWatch } from './land-for-all';
import { MEMORY, holds } from './land-for-all-memory';
import type { AllHand, Goal } from './land-for-all-on';
import { GROWS, type LivingKey } from './land-living';
import { bodiesOf } from './starfieldplus/layers';
import type { StarState } from './starfieldplus/state';
import { worldBasics } from './starfieldplus/terrain/planet';

/** A machine that isn't asked at all: a phone, or one that says it has too little memory. (What it doesn't say isn't held against it.) */
function mayNot(): boolean {
  const n = navigator as Navigator & { deviceMemory?: number; userAgentData?: { mobile: boolean } };
  return n.userAgentData?.mobile === true || /Android|iPhone|iPad|iPod|Mobile/i.test(n.userAgent) || (n.deviceMemory !== undefined && n.deviceMemory < MEMORY.least) || typeof OffscreenCanvas === 'undefined';
}
/** What a check reads. */
export const LIVES: { goal: Goal | null; near: 'no' | 'system' | 'world'; refused: string | null; made: number } = { goal: null, near: 'no', refused: null, made: 0 };

/** Whether rain and rivers make a planet's land, by what it is alone (its World need not be made yet). */
function lives(galaxy: StarState, system: number, planet: number): boolean {
  const sys = bodiesOf(galaxy.systems)[system], body = sys?.bodies.find((b) => b.planet === planet && b.moon === -1);
  if (body === undefined || sys.suns.length === 0) return false;
  const { kind, water } = worldBasics(body, sys.suns[0]);
  return (kind === 'temperate' || kind === 'ocean' || kind === 'desert') && water > 0;
}
type Wanted = { system: number; planet: number; near: 'system' | 'world' };
/** The world one goes to, or stands at; else the living ones of the system one is in. */
function wanted(galaxy: StarState): Wanted[] {
  const { visit } = galaxy; if (visit === null || visit.system < 0 || visit.heart !== undefined) return [];
  if (visit.planet >= 0) return lives(galaxy, visit.system, visit.planet) ? [{ system: visit.system, planet: visit.planet, near: 'world' }] : [];
  const many = galaxy.systems[visit.system]?.planets.length ?? 0, all: Wanted[] = [];
  for (let p = 0; p < many; p += 1) if (lives(galaxy, visit.system, p)) all.push({ system: visit.system, planet: p, near: 'system' });
  return all;
}

export function makeLivingWatch(key: LivingKey): LandWatch {
  CARE.soft = key === 'soft';
  let hand: AllHand | null = null, goal: Goal | null = null, sent = false, none = mayNot(), last = 0, asked = '', all: Wanted[] = [], isDressed: ((g: Goal) => boolean) | null = null, now_: Wanted | null = null;
  const letGo = (): void => { if (hand !== null) { hand.drop(); if (LAND.hand === hand) LAND.hand = null; hand = null; } goal = null; LIVES.goal = null; };
  const refuse = (why: string, forGood = false): void => { LIVES.refused = why; none ||= forGood; };
  const begin = (state: OmegaState, system: number, planet: number): void => {
    letGo(); const its: Goal = { galaxy: state.seed, system, planet, hour: null }; goal = its; LIVES.goal = its; LIVES.refused = null; sent = true;
    Promise.all([import('./last-hand'), import('./land-for-all-on')]).then(
      ([{ CARE: care }, its_]) => {
        sent = false; isDressed = its_.dressed; if (goal !== its) return;
        // (Meanwhile one may have gone on to another world, or somebody else's hand lies there: then this one is no goal any more, and the next picture asks anew.)
        if (LAND.hand !== null || now_ === null || now_.system !== system || now_.planet !== planet) { goal = null; LIVES.goal = null; return; }
        if (!care.here() || care.card === null) return refuse('no card', true); if (key !== 'soft' && !holds(care.card)) return refuse('a small card', true);
        hand = its_.makeAllHand(its, null, refuse); LAND.hand = hand; LIVES.made += 1; hand.grows();
      },
      () => { sent = false; refuse('its code did not come', true); },
    );
  };
  return {
    end() { letGo(); none = true; LAND_WATCH.now = null; /* (who comes back to this sky begins anew) */ },
    step(given) {
      if (none) { if (hand !== null) letGo(); return; }
      const state = given as OmegaState, galaxy = state.rung === 'cosmos' ? null : state.galaxy, now = performance.now(), v = galaxy?.visit ?? null;
      // (Asked once for each place one goes to, not in every picture.)
      const at = v === null ? '' : `${state.seed}/${v.system}/${v.planet}`; if (at !== asked) { asked = at; all = galaxy === null ? [] : wanted(galaxy); }
      // (In a system: the first whose ball isn't there yet; when all are, the last one stays as it is.)
      const found = all.length === 0 ? null : all[0].near === 'world' ? all[0] : (all.find((f) => isDressed === null || !isDressed({ galaxy: state.seed, system: f.system, planet: f.planet, hour: null })) ?? null);
      LIVES.near = all.length === 0 ? 'no' : all[0].near;
      if (all.length > 0) last = now;
      now_ = found; if (sent || (hand === null && LAND.hand !== null)) return;
      if (found === null) { if (hand !== null && now - last > GROWS.left) letGo(); return; }
      if (goal !== null && goal.galaxy === state.seed && goal.system === found.system && goal.planet === found.planet) { if (hand !== null && !hand.holds && hand.wants) hand.grows(); return; }
      begin(state, found.system, found.planet);
    },
  };
}
