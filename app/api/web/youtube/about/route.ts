import { clientAddress, makeRateLimiter } from '../../../../lib/web/search/rate-limit';
import { aboutIds, makeAboutReader } from '../../../../lib/web/youtube-about';

/**
 *   GET /api/web/youtube/about?ids=<video id>,<video id>...  ->  { videos: { <id>: { category, channel } } }
 *
 * For UP NEXT's same-format rule (lib/web/youtube-about.ts, where the limits are). Open to visitors, like the rest of
 * MEDIA: the question is public videos' ids and nothing about the person goes to YouTube. The key stays on the server.
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const perAddress = makeRateLimiter(30, 60_000);
const read = makeAboutReader();

function json(body: Record<string, unknown>, status: number): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': status === 200 ? 'private, max-age=3600' : 'no-store' } });
}

export async function GET(request: Request): Promise<Response> {
  const address = clientAddress(request.headers);
  if (!perAddress.allow(address)) return json({ error: 'Too many requests. Wait a minute.' }, 429);
  const ids = aboutIds(new URL(request.url).searchParams.get('ids'));
  if (ids === null) return json({ error: 'Ask about 1 to 50 videos by their ids.' }, 400);
  return json({ videos: await read(ids, address, { key: process.env.YOUTUBE_API_KEY }) }, 200);
}
