import { bodyText } from '../../../lib/screens/host-server';
import { iconHelper } from '../../../lib/web/icons/helper';
import { clientAddress, makeRateLimiter } from '../../../lib/web/search/rate-limit';

/**
 * The logos SERVER keeps for SEARCH's rows (lib/web/icons/helper.ts):
 *
 *   POST /api/web/icon { hosts: [host name, ...] }   (up to 40)
 *     -> { icons: { [host]: this site's own address of the copy } }
 *
 * Only host names travel, never an address, and only platforms' hosts and ones a search here just sent are looked for. A host
 * with nothing yet is simply not in the answer, and is looked for next. Open to visitors, as SEARCH is, limited per address.
 */

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const HOSTS_MOST = 40;
const HEADERS = { 'Cache-Control': 'no-store' };
const perAddress = makeRateLimiter(60, 60_000);

export async function POST(request: Request): Promise<Response> {
  if (!perAddress.allow(clientAddress(request.headers))) return Response.json({ error: 'Too many requests. Wait a minute and try again.' }, { status: 429, headers: HEADERS });
  let hosts: unknown = null;
  try {
    hosts = (JSON.parse((await bodyText(request, 16 * 1024)) ?? 'null') as { hosts?: unknown } | null)?.hosts;
  } catch {
    // Not JSON: nothing is asked for, below.
  }
  if (!Array.isArray(hosts)) return Response.json({ error: 'Not understood.' }, { status: 400, headers: HEADERS });
  const asked = hosts.filter((host): host is string => typeof host === 'string' && host.length <= 253).slice(0, HOSTS_MOST);
  const held = await iconHelper().asked(asked);
  return Response.json({ icons: Object.fromEntries(Object.entries(held).map(([host, key]) => [host, `/api/web/icon/${key}`])) }, { headers: HEADERS });
}
