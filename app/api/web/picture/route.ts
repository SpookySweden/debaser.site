import { bodyText } from '../../../lib/screens/host-server';
import { pictureHelper } from '../../../lib/web/pictures/helper';
import { clientAddress, makeRateLimiter } from '../../../lib/web/search/rate-limit';

/**
 * The pictures SERVER has found for the cards on a page that came without one (lib/web/pictures/helper.ts):
 *
 *   POST /api/web/picture { ids: [item id, ...] }   (up to 200)
 *     -> { pictures: { [id]: this site's own address of the copy } }
 *
 * Only item ids travel, never an address, so it can't be used to fetch one. An id with nothing yet is simply not in the answer, and
 * is looked for next. Open to visitors, as all of MEDIA is, and limited per address.
 */

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const IDS_MOST = 200;
const HEADERS = { 'Cache-Control': 'no-store' };
const perAddress = makeRateLimiter(60, 60_000);

export async function POST(request: Request): Promise<Response> {
  if (!perAddress.allow(clientAddress(request.headers))) return Response.json({ error: 'Too many requests. Wait a minute and try again.' }, { status: 429, headers: HEADERS });
  let ids: unknown = null;
  try {
    ids = (JSON.parse((await bodyText(request, 32 * 1024)) ?? 'null') as { ids?: unknown } | null)?.ids;
  } catch {
    // Not JSON: nothing is asked for, below.
  }
  if (!Array.isArray(ids)) return Response.json({ error: 'Not understood.' }, { status: 400, headers: HEADERS });
  const asked = ids.filter((id): id is string => typeof id === 'string' && id.length <= 200).slice(0, IDS_MOST);
  return Response.json({ pictures: await pictureHelper().asked(asked) }, { headers: HEADERS });
}
