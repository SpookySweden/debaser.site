/**
 * AUTO EVERYWHERE (Luke, 2026-12-06: "ensure it runs well even on poorer hardware, find ways with lods"): DETAIL AUTO's watch inside
 * a galaxy. The widest view has its own ladder (`sim.ts` AUTO); this one is the same governor (`governor.ts`), one for each place, so
 * what a slow star teaches it is not paid for on a world, over the whole galaxy, or on the web.
 *
 * THE DOTS GO FIRST, as on the whole map (2027-01-02): one size bigger (the page's to do: `autoDots`, `CanvasBackdrop.tsx`), once, and never back while the page is open: the same sky seen coarser, and every change of them lays the whole sky anew.
 * What is late even so goes in this order at every place, because the thing being looked at (the sun, the world, the ground, the galaxy) is never in it:
 *   1. the thin gas adrift in front, and half of the night sky's faintest specks (single cells; its far galaxies, few and soft, all stay);
 *   2. half of what was left of that, and the great clouds more coarsely worked out.
 * By beats of the screen missed, not by a middle frame: a picture that keeps up keeps everything. On a DETAIL picked only the dots may go (`mayGrow`).
 * And only when all that is gone and the ground still takes over 22 ms, its own step (Luke's D17, `skydial.ts` GROUND_GOVERN, which counts for itself).
 *
 * Pure: the caller gives the times. Whether it is asked at all (DETAIL AUTO, motion on) is the caller's too (`dive.ts`).
 */
import type { Values } from '../knobs';
import { feed, hold, JUMP_MS, newGovernor, reset, rungOf, type Governor } from './governor';

/** The reading that asks the page for the bigger dots, and what the page makes of it: only with DETAIL on AUTO and DOT SIZE as it comes (`COMES`, `def.ts`'s; one picked is kept), so 5 and never over Luke's 6. */
export const AUTO_DOTS = 'auto-dot';
export const COMES = 4;
export const autoDots = (readings: readonly { id: string }[], own: Values | null, kept = false): number => (own !== null && mayGrow(own) && (kept || readings.some((each) => each.id === AUTO_DOTS)) ? 1 : 0);
/** Whether the dots may grow by themselves for who picked DETAIL HIGH too (Luke, 2027-01-02: yes): by AUTO's own rule, once, and never more than that: on HIGH no galaxy goes, however late a picture is. */
export const ON_HIGH = { on: true };
/** The reading's value when it is the whole map that asks (1: something near): that alone is remembered (`dots-kept.ts`). */
export const MAP_DOTS = 2;
/** Whether the dots may grow by themselves: DETAIL on AUTO or HIGH, and DOT SIZE as it comes. */
export const mayGrow = (own: Values): boolean => own.cell === COMES && (own.detail === 'auto' || (ON_HIGH.on && own.detail === 'high'));

export type NearPlace = 'galaxy' | 'heart' | 'star' | 'world' | 'ground';
const PLACES: readonly NearPlace[] = ['galaxy', 'heart', 'star', 'world', 'ground'];

/**
 * `beat`: a frame this long is late for its beat of the screen, and this share of beats may be missed. `grows`: how long that is watched before the dots grow. `over`, `calm`: back up a step only where a middle frame takes at the most
 * this share of so many ms, so that a climb is only tried where it should hold. `holds`: a place counts once it has been the place this long; `settles`: and its frames
 * after this (what is made on arriving is not what staying there costs). `fades`: seconds for the night sky's whole share.
 */
export const NEAR = { over: 14, beat: { ms: 16, missed: 0.1 }, window: 2_500, grows: 5_000, least: 5, quiet: 30_000, backoff: 4, calm: [0.88, 0.88] as readonly number[], holds: 1_000, settles: 2_000, fades: 4 };
/** Each step: the sky's own level (`skydial.ts` shedOf) and how much of the night sky's faintest specks is kept. */
export const STEPS: readonly { level: number; night: number }[] = [{ level: 0, night: 1 }, { level: 2, night: 0.5 }, { level: 4, night: 0.25 }];

export type NearWatch = {
  at: Record<NearPlace, Governor>;
  place: NearPlace | null;
  /** The place come to but not yet counted, and since when; and since when the one counted is. */
  next: NearPlace | null;
  since: number;
  here: number;
  last: number;
  /** The night sky's share, on its way to its step's. */
  night: number;
  /** The dots one size bigger, for good; and the watch that asks for them. */
  dot: boolean;
  grow: Governor;
  /** Time held (`watchNear`), and the ground's own step as it was last let through, which a held picture keeps. */
  held: boolean;
  ground: number;
};

const ladder = (): Governor => newGovernor({ rungs: STEPS.length, budgetMs: NEAR.over, beat: NEAR.beat, window: NEAR.window, least: NEAR.least, quietMs: NEAR.quiet, backoff: NEAR.backoff, calm: NEAR.calm });
export const newNear = (): NearWatch => ({
  at: Object.fromEntries(PLACES.map((place) => [place, ladder()])) as Record<NearPlace, Governor>,
  grow: newGovernor({ rungs: 2, budgetMs: NEAR.over, beat: NEAR.beat, window: NEAR.grows, least: NEAR.least }),
  place: null, next: null, since: 0, here: 0, last: -1, night: 1, dot: false, held: false, ground: 0,
});

export function resetNear(n: NearWatch): void {
  for (const place of PLACES) reset(n.at[place]);
  reset(n.grow);
  Object.assign(n, { place: null, next: null, last: -1, night: 1, dot: false, held: false, ground: 0 });
}

export const stepOf = (n: NearWatch): number => (n.place === null ? 0 : rungOf(n.at[n.place]));
/** What the galaxy's own picture sheds now (`StarState.gov`). `ground`: the ground's own step as it counted it, let through after all of these. */
export function shedNear(n: NearWatch, ground: number): { level: number; night: number; ground: number } {
  n.ground = stepOf(n) !== STEPS.length - 1 ? 0 : n.held ? n.ground : ground;
  return { level: STEPS[stepOf(n)].level, night: n.night, ground: n.ground };
}

/**
 * One frame that took `ms`, at `now`. `at`: where the viewer is; null: on the way somewhere (nothing is judged); `'web'`: out of every
 * galaxy (nothing is shed from here, and each place keeps what it learnt). `dots`: whether the page may make them bigger (not where they are so already). `sheds`: whether anything else may go (DETAIL AUTO). `held`: SANDBOX's
 * time stands still, or as good as (paused, REAL TIME): the picture is one to look at, so nothing is judged, nothing steps and nothing fades;
 * a place gone to meanwhile is as it was left, and is come to afresh once time goes on.
 */
export function watchNear(n: NearWatch, at: NearPlace | 'web' | null, ms: number, now: number, dots = true, held = false, sheds = true): void {
  // (A tab hidden, a sleep: the place is come to afresh.)
  if (held || now - n.last > JUMP_MS) n.here = now;
  n.held = held;
  const dt = n.last < 0 ? 0 : Math.max(0, Math.min(0.1, (now - n.last) / 1000));
  n.last = now;
  if (at === 'web') {
    Object.assign(n, { place: null, next: null });
    return;
  }
  // (Coming in from the web, on the way to a star or not, it is the galaxy that is in view.)
  const place = at ?? (n.place === null ? 'galaxy' : null);
  if (place === null || place === n.place) n.next = null;
  else if (n.place !== null && n.next !== place) [n.next, n.since] = [place, now];
  else if (n.place === null || now - n.since >= NEAR.holds) {
    // (The first place after the web has no picture before it to go over from: its night sky is there at once as it was left.)
    // (And with time held nothing fades, so it is there at once too.)
    if (n.place === null || held) n.night = STEPS[rungOf(n.at[place])].night;
    reset(n.grow);
    [n.place, n.next, n.here] = [place, null, now];
  }
  if (n.place === null || held) return;
  const g = n.at[n.place];
  if (!sheds && rungOf(g) > 0) hold(g, 0);
  if (place === n.place && now - n.here >= NEAR.settles) {
    if (dots && !n.dot) {
      // (Grown: the page lays the same sky on the new grid, and the place is judged afresh after that.)
      if ((feed(n.grow, ms, now) ?? 0) > 0) [n.dot, n.here] = [true, now];
    } else if (sheds) feed(g, ms, now);
  }
  const to = STEPS[rungOf(g)].night;
  n.night += Math.sign(to - n.night) * Math.min(Math.abs(to - n.night), dt / NEAR.fades);
}
