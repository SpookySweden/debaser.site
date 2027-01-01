import { readFilms } from '../../../lib/web/films-read';
import { FILM_DECADES, isFilmSource } from '../../../lib/web/films';
import { viewerCountry } from '../../../lib/web/kino-sources';
import { isFilmPart } from '../../../lib/web/media-parts';
import { pictureGuard } from '../../../lib/web/pictures/guard';
import { searchText } from '../../../lib/web/search';
import { cachedFetch } from '../../../lib/web/search/cached-fetch';
import { clientAddress, makeRateLimiter } from '../../../lib/web/search/rate-limit';
import { noteSeenLater } from '../../../lib/web/seen-items';

/**
 * MOVIES and SHOWS on MEDIA (films.ts, films-read.ts):
 *
 *   GET /api/web/films?part=<movies|shows>&source=<tmdb|jellyfin|archive|youtube>[&q=<words>][&decade=<1980>][&page=<from the last answer>]
 *     -> { items, next, problem, silent?, searchOnly? }
 *
 * One source a request, so none waits for another. Open to signed-out visitors, like all of MEDIA. The viewer's country
 * chooses what YouTube may offer and is not kept or logged. The platforms' answers rest in the server's day-long cache
 * (cached-fetch.ts), so the same words asked again cost nothing; the page asks only when SEARCH is pressed.
 */

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

/** A part asks four sources at once, so 80 a minute is twenty searches. */
const perAddress = makeRateLimiter(80, 60_000);
const perInstance = makeRateLimiter(600, 60_000);

function json(body: Record<string, unknown>, status: number): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'private, no-store' } });
}

export async function GET(request: Request): Promise<Response> {
  if (!perAddress.allow(clientAddress(request.headers)) || !perInstance.allow('all')) return json({ error: 'Too many requests. Wait a minute and try again.' }, 429);

  const params = new URL(request.url).searchParams;
  const part = params.get('part');
  const source = params.get('source');
  const q = params.get('q') ?? '';
  const page = params.get('page');
  const decade = params.get('decade') === null ? null : Number(params.get('decade'));
  if (decade !== null && !FILM_DECADES.includes(decade)) return json({ error: 'There is no such decade.' }, 400);
  if (!isFilmPart(part) || !isFilmSource(source)) return json({ error: 'There is no such source.' }, 400);
  if (q.length > 600 || (page !== null && page.length > 900)) return json({ error: 'That search is too long.' }, 400);

  const answer = await readFilms(
    // Only the words of a search go anywhere (`searchText`: letters and digits, at most 8 words).
    { source, part, words: searchText(q) ?? '', page, decade },
    {
      fetch: cachedFetch,
      env: { TMDB_READ_TOKEN: process.env.TMDB_READ_TOKEN, YOUTUBE_API_KEY: process.env.YOUTUBE_API_KEY },
      country: viewerCountry(request.headers),
    },
  );
  // Names only, once the answer has gone, and the ids the picture helper may look for (as /api/web/search does).
  noteSeenLater(request, answer.items);
  pictureGuard().sent(answer.items.map((item) => item.id));
  return json(answer, 200);
}
