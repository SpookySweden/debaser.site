/**
 * THE NEW LAND ON EVERY LIVING WORLD (docs/lanes/land-for-all/BRIEF.md, step 2): the switch, and who asks by the address. No world is prepared and nothing is fetched: the land of whatever world with seas and rain one goes to is
 * grown on the page, in threads of its own, and laid over today's ground once it can stand there. Worlds without water, and whoever's machine can't, keep today's ground.
 * This file loads nothing: the page and its drawing thread both read it. What does the work is sent for by `land-for-all-send.ts`.
 *
 * In the address: `?land=1` the new land, `?land=0` today's ground, `?land=show` the one prepared world it was first shown on (`fly-the-land.ts`). Neither: as the switch stands.
 */
export const LIVING: { on: boolean } = { on: false };
/** `soft`: a card the processor imitates will do (slow: for the checks and films, whose machines have no other). */
export type LivingKey = 'card' | 'soft';
export function livingAsked(search: string): LivingKey | null {
  const said = new URLSearchParams(search).get('land');
  return said === '1' ? 'card' : said === 'grown-soft' ? 'soft' : said === null && LIVING.on ? 'card' : null;
}

/** Whether the address itself asks for the new land, of whatever kind: then OMEGA is worn for as long as that page is open. (Not where it is only the switch that stands on.) */
export const landInAddress = (search: string): boolean => ['1', 'grown-soft', 'show', 'soft'].includes(new URLSearchParams(search).get('land') ?? '');

/** The rules, as numbers. (A check may set them.) */
export const GROWS = {
  /** The new land comes over today's from so high up only (metres). Today's ground lets nobody lower than some 19 km, so nobody ever stands on it: whoever hovers over it may see the new one come. */
  from: 15_000,
  /** Pictures so far apart (milliseconds, the middle one) for so long: today's ground, for this visit; on so many visits: for this session. (AUTO has made the dots larger long before.) */
  slow: 60,
  slowFor: 4000,
  visits: 2,
  /** So long after one has left the world all of it is let go but its small sheet (milliseconds). */
  left: 120_000,
};
