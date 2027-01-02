import { searchText } from '../../../lib/web/search';
import { cachedFetch } from '../../../lib/web/search/cached-fetch';
import { clientAddress, makeRateLimiter } from '../../../lib/web/search/rate-limit';
import { BOOK_SORTS, isBookSort, isPaperDay, isSoundShelf, isSoundSort, MAGAZINE_DECADES, SOUND_SORTS } from '../../../lib/web/shelf';
import { shelfKeep } from '../../../lib/web/shelf-keep';
import { SHELF_PAGES } from '../../../lib/web/shelf-read';

/**
 * The shelves the phone's MEDIA shows before anybody has searched (lib/web/shelf.ts, shelf-read.ts):
 *
 *   GET /api/web/shelf?of=books&sort=<loved|adventure|...>     [&page=<from the last answer>]
 *   GET /api/web/shelf?of=day&day=<1927-01-02>                 the newspapers of that day
 *   GET /api/web/shelf?of=magazines&decade=<1930>
 *   GET /api/web/shelf?of=papers&q=<words>                     newspapers and magazines by name
 *   GET /api/web/shelf?of=songs|aloud|radio&sort=<jazz|...>    what one hears; with &q=<words> by name or maker instead
 *     -> { items, next, problem }
 *
 * Open to signed-out visitors, like all of MEDIA. The last good answer of a shelf everybody sees is kept and given at once, and
 * renewed behind it once a day (shelf-keep.ts); a search's rests in the server's day-long cache. Nothing about who asks is sent, kept or logged.
 */

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const perAddress = makeRateLimiter(60, 60_000);
const perInstance = makeRateLimiter(400, 60_000);

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'private, no-store' } });
}

export async function GET(request: Request): Promise<Response> {
  if (!perAddress.allow(clientAddress(request.headers)) || !perInstance.allow('all')) return json({ error: 'Too many requests. Wait a minute and try again.' }, 429);
  const params = new URL(request.url).searchParams;
  const of = params.get('of');
  const sort = params.get('sort') ?? (isSoundShelf(of) ? SOUND_SORTS[of][0].id : BOOK_SORTS[0].id);
  const day = params.get('day') ?? '';
  const decade = Number(params.get('decade') ?? MAGAZINE_DECADES[0]);
  const q = params.get('q') ?? '';
  const page = Number(params.get('page') ?? '1');
  const words = q.length > 300 ? '' : (searchText(q) ?? '');
  const known =
    Number.isInteger(page) && page >= 1 && page <= SHELF_PAGES &&
    ((of === 'books' && isBookSort(sort)) || (of === 'day' && isPaperDay(day)) || (of === 'magazines' && MAGAZINE_DECADES.includes(decade)) || (of === 'papers' && words !== '') || (isSoundShelf(of) && (words !== '' || (q === '' && isSoundSort(of, sort)))));
  if (!known) return json({ error: 'There is no such shelf.' }, 400);
  return json(await shelfKeep(cachedFetch).answer({ of, sort, day, decade, words, page }), 200);
}
