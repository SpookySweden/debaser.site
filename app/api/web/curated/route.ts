import { hiddenKeysOf } from '../../../lib/web/curation/marks';
import { curationDir, readMarks } from '../../../lib/web/curation/store';

/**
 * GET /api/web/curated -> { hidden }: the results Luke took out of MEDIA's feed (app/lib/web/curation/marks.ts), as the feed's own keys and
 * nothing else: what he marked GOOD or INVESTIGATE, and his notes, stay with /api/admin/curate. Asked by every reader's feed
 * (app/lib/web/curated-hidden.ts). Never cached: a minute-old answer would put back what he has just hidden. 503 when the file can't be read, so a reader keeps the list they had.
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(): Promise<Response> {
  try {
    return Response.json({ hidden: hiddenKeysOf(await readMarks(curationDir())) }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return Response.json({ error: 'Not available.' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
}
