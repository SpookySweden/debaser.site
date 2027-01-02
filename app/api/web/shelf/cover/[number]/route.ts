import { cachedFetch } from '../../../../../lib/web/search/cached-fetch';
import { shelfKeep } from '../../../../../lib/web/shelf-keep';

/**
 * A book's cover from the small copies SERVER keeps of those on the phone's shelves (lib/web/shelf-keep.ts):
 * GET /api/web/shelf/cover/<Open Library's number of it>. A number's picture never changes, so a browser may keep it for good. One
 * that is not kept (any more) is at Open Library's own address, where the browser is sent; nothing is fetched for asking.
 */

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const SAFE = { 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'; sandbox", 'X-Robots-Tag': 'noindex' };

export async function GET(_request: Request, { params }: { params: Promise<{ number: string }> }): Promise<Response> {
  const { number } = await params;
  if (!/^[1-9]\d{0,9}$/.test(number)) return new Response(null, { status: 404, headers: { ...SAFE, 'Cache-Control': 'no-store' } });
  const copy = await shelfKeep(cachedFetch).cover(Number(number));
  if (copy === null) return new Response(null, { status: 302, headers: { ...SAFE, Location: `https://covers.openlibrary.org/b/id/${number}-M.jpg`, 'Cache-Control': 'no-store' } });
  return new Response(new Uint8Array(copy), { headers: { ...SAFE, 'Content-Type': 'image/webp', 'Cache-Control': 'public, max-age=31536000, immutable' } });
}
