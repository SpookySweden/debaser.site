/**
 * LAND WITHOUT WATER (docs/lanes/land-without-water/BRIEF.md): the one switch, and all of it that is there while it is off: a word, and one question when OMEGA is put on. On, whoever goes to a world on which nothing flows finds
 * the new ground there, from space to his feet, made on the page (`./land-without-water-on.ts`, `starfieldplus/terrain/round/dead-land.ts`); nothing is fetched but the code.
 *
 * WHEN it begins and when it gives way is told below (`RULES`): not before such a world is followed or its disc is over 40 cells wide; today's ground until the ball stands, never changed under anybody's
 * feet; two minutes after one has left, all of it gone but a small sheet; who can't, has today's.
 */
import type { World } from './starfieldplus/terrain/planet';
import { noSea } from './starfieldplus/terrain/past';
import { LAND } from './fly-the-land';
import type { DeadLandHand } from './land-without-water-on';
import type { OmegaState } from './cyclical/dive';

/** WHEN it comes and gives way. (The numbers are those of claude/land-for-all, `RULES`: on the day that lane is on main they are one table.) */
export const RULES = {
  /** The new land comes over today's from so high up only (metres), and would still be so high when all of it is there. */
  from: 100_000,
  /** So long after one has left it all is let go but its small sheet (milliseconds). */
  left: 120_000,
  /** Pictures so far apart (milliseconds, the middle one) for so long: today's ground, for this visit; so many visits: for this session. */
  slow: 25,
  slowFor: 3000,
  visits: 2,
};
/** (Whoever puts it on puts `PASTS.on` on with it, past.ts, in the file: who kneads a body is told when the bodies are made, bodies.ts, and never again.) */
export const LAND_WITHOUT_WATER = { on: false as boolean, /** Beside `on`: the dry worlds too, with air and no sea to speak of (`dry-square.ts`). */ dry: false as boolean };
/** A world on which nothing flows, whatever it is called: no sea, and less than a tenth of a full air. */
export const isDead = (w: Pick<World, 'kind' | 'hasSea' | 'thick'>): boolean => !w.hasSea && w.thick < 0.1 && w.kind !== 'gas' && w.kind !== 'anomaly';

/** A world with air and no sea to speak of (past.ts `noSea`: under a tenth of the ball; a frozen one under a fifth). Salt, eye, drowned and shattered worlds have lands of their own. */
export const isDry = (w: Pick<World, 'kind' | 'hasSea' | 'thick' | 'water' | 'first'>): boolean => !isDead(w) && DRY_KINDS.includes(w.kind) && noSea(w.water, w.first?.global);
const DRY_KINDS: readonly World['kind'][] = ['desert', 'volcanic', 'metal', 'ice', 'airless'];
/** Whose ground this is, as the switches stand. */
export const takesWorld = (w: World): boolean => isDead(w) || (LAND_WITHOUT_WATER.dry && isDry(w));

/** A machine that isn't asked at all: a phone, or one with less than 4 GB. */
function mayNot(): boolean {
  const n = navigator as Navigator & { deviceMemory?: number; userAgentData?: { mobile: boolean } };
  return n.userAgentData?.mobile === true || /Android|iPhone|iPad|iPod|Mobile/i.test(n.userAgent) || (n.deviceMemory !== undefined && n.deviceMemory < 4) || typeof OffscreenCanvas === 'undefined';
}
let hand: DeadLandHand | null = null, sent = false, none = false;
/** Once a step, with the switch on: whether one is at a dead world, and then its hand. It takes the page's one place for a hand only while nobody else has it, and gives it back when it holds nothing. */
export function watchDead(given: unknown): void {
  if (none) return;
  const state = given as OmegaState, galaxy = state.cosmos !== undefined && state.rung !== 'cosmos' ? state.galaxy : null, visit = galaxy?.visit ?? null;
  const w = visit === null ? null : (galaxy?.terrain.worlds.get(`${visit.system}:${visit.planet}:-1`) ?? null), there = w !== null && takesWorld(w);
  if (hand !== null) {
    // (Not before it has let go: its land gives way by the patch, and its threads and squares with it.)
    if (hand.over_ && !hand.holds) { none = true; if (LAND.hand === hand) LAND.hand = null; hand = null; return; }
    if (there && LAND.hand === null) LAND.hand = hand;
    // (At a living world the place is free for whoever has land for that.)
    else if (!there && LAND.hand === hand && (w !== null || !hand.holds)) { hand.drop(); LAND.hand = null; }
    return;
  }
  if (!there || sent) return;
  if (mayNot()) { none = true; return; }
  sent = true;
  import('./land-without-water-on').then((its) => { hand = its.makeDeadHand(); }, () => { none = true; }); // (it didn't come: today's ground)
}
/** Another background is worn: nothing of it is kept. */
export function endDead(): void { hand?.drop(); if (LAND.hand === hand) LAND.hand = null; }
