import { fetchTicket, pressDownload } from '../../../lib/web/download-route';

/**
 * DOWNLOAD under a MEDIA item (SPEC-downloads-playlists.md part 2, card R1201-41; Luke, 2026-12-01). Signed-in members only
 * (decision 1, "Signed-in members (Recommended)").
 * - `POST` with the item's platform, id, kind and the choice: finds and opens the platform's own file, and answers a
 *   ticket (or one plain line why not). The session proves who is asking; the address is rebuilt from the id.
 * - `GET ?ticket=…`: the file, once, as an attachment, passed through as it streams and never kept.
 * The work is in `app/lib/web/download-route.ts`.
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export function POST(request: Request): Promise<Response> {
  return pressDownload(request);
}

export function GET(request: Request): Response {
  return fetchTicket(request);
}
