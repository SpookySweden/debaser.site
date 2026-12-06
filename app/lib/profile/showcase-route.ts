import { clientAddress, makeRateLimiter, type RateLimiter } from '../web/search/rate-limit';
import { lookUpShowcase, picksFromQuery, type ShowcaseGuestReader } from './showcase';

/*
 * `GET /api/profile/showcase?p=kind:id&p=…` (SPEC-profile-pages.md, push 5b): each pick's card, or GONE, for whoever
 * is looking. One look-up for every viewer, the owner included, read as a signed-out guest (`./showcase-guest.ts`).
 *
 * In this order, before anything is read: the visitor's address is counted (at most `LOOKUPS_PER_MINUTE` a minute,
 * else 429), then the picks are checked (at most four, known kinds, ids of the right shape, none twice; else 400). The
 * request's own token and cookies are never read or passed on. Every answer is `no-store`: a pick shows only while it
 * is public at the moment of viewing.
 */

/** A profile page asks once per view, and once per pick the owner checks in the picker: room for a busy visitor. */
export const LOOKUPS_PER_MINUTE = 30;

const NO_STORE = { 'Cache-Control': 'private, no-store', 'Content-Type': 'application/json' };
const said = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: NO_STORE });

export type ShowcaseRouteDeps = {
  /** The guest reader, made once per request; `null` when the site has no database (nothing to look up). */
  reader: () => ShowcaseGuestReader | null;
  limiter?: RateLimiter;
};

export function makeShowcaseRoute({ reader, limiter = makeRateLimiter(LOOKUPS_PER_MINUTE, 60_000) }: ShowcaseRouteDeps) {
  return async function GET(request: Request): Promise<Response> {
    if (!limiter.allow(clientAddress(request.headers))) return said({ error: 'TOO MANY LOOK-UPS: TRY AGAIN IN A MINUTE.' }, 429);
    const picks = picksFromQuery(new URL(request.url).searchParams.getAll('p'));
    if (typeof picks === 'string') return said({ error: picks }, 400);
    const guest = reader();
    if (guest === null) return said({ error: 'NOTHING TO LOOK UP HERE.' }, 503);
    const answers = await lookUpShowcase(picks, guest);
    return said({ answers });
  };
}
