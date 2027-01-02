import { mayAsk } from '../../../lib/door/words';
import { readGiphy } from '../../../lib/watch/chat-images';
import { buildUrl, safeFetchJson } from '../../../lib/web/safe-fetch';
import { clientAddress, makeRateLimiter } from '../../../lib/web/search/rate-limit';

/**
 * Moving pictures for somebody at the door, who has no account yet and is picking a face:
 *
 *   GET /api/door/gifs?q=<words>  ->  { results: [{ id, title, thumb, url }] }
 *
 * The chat's own picture search (`/api/watch/images`) is for people with an account and asks GIPHY for PG-13; this one is open to
 * anybody, so it asks for G, GIPHY's strictest, and spends at most HOUSE of the key's hundred searches an hour, so that the
 * chat always has its share. Without a key, or over the limit, it says so and the door shows free pictures instead.
 * Only the words leave the site; the pictures are shown from GIPHY, never copied.
 */

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 15;

const HOUR_MS = 60 * 60 * 1000;
const perAddress = makeRateLimiter(12, 60_000);
const HOUSE = 50;
const house = makeRateLimiter(HOUSE, HOUR_MS);
const LIMIT = 18;

function json(body: Record<string, unknown>, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': status === 200 ? 'private, max-age=300' : 'no-store' },
  });
}

export async function GET(request: Request): Promise<Response> {
  const words = (new URL(request.url).searchParams.get('q') ?? '').replace(/\s+/g, ' ').trim().slice(0, 60);
  if (words.length < 2 || !mayAsk(words)) return json({ results: [] }, 200);
  const key = process.env.GIPHY_API_KEY ?? '';
  if (key === '') return json({ error: 'GIF SEARCH IS NOT SET UP.' }, 503);
  // (The address first, so that one visitor over their own limit does not use up everybody's.)
  if (!perAddress.allow(clientAddress(request.headers)) || !house.allow('all')) return json({ error: 'TOO MANY SEARCHES. WAIT A LITTLE.' }, 429);
  try {
    const answer = await safeFetchJson(
      buildUrl('api.giphy.com', ['v1', 'gifs', 'search'], [
        ['api_key', key],
        ['q', words],
        ['limit', String(LIMIT)],
        ['rating', 'g'],
      ]),
      { allowedHosts: ['api.giphy.com'] },
    );
    return json({ results: readGiphy(answer) }, 200);
  } catch {
    // The key never reaches an answer, nor does the platform's own error text.
    return json({ error: 'THE SEARCH DID NOT ANSWER. TRY AGAIN.' }, 502);
  }
}
