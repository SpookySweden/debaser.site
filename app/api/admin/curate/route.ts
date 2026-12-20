import { ownerIsAsking, realDeps } from '../../../lib/screens/host-server';
import { readAsked } from '../../../lib/web/curation/marks';
import { curationDir, readMarks, saveMark } from '../../../lib/web/curation/store';

/**
 * CURATING THE MEDIA FEED (app/lib/web/curation/marks.ts), for Luke's account only:
 *
 *   GET  /api/admin/curate   (Authorization: Bearer <session token>)  -> { rows }   every mark, newest first
 *   POST /api/admin/curate   one result with its mark, or mark null to take it back  -> { rows }
 *   403 for everyone else · 400 for anything that is not a mark · 500 when the file can't be read or written
 *
 * The owner is known as in /api/admin/ops. A file on SERVER, no database.
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const KEPT_NOWHERE = { 'Cache-Control': 'private, no-store' };
const MOST_CHARACTERS = 16_000;

const refused = () => Response.json({ error: 'Not available.' }, { status: 403, headers: KEPT_NOWHERE });
const broken = () => Response.json({ error: 'The marks could not be read or kept.' }, { status: 500, headers: KEPT_NOWHERE });

export async function GET(request: Request): Promise<Response> {
  if (!(await ownerIsAsking(request, realDeps()))) return refused();
  try {
    return Response.json({ rows: await readMarks(curationDir()) }, { headers: KEPT_NOWHERE });
  } catch {
    return broken();
  }
}

export async function POST(request: Request): Promise<Response> {
  if (!(await ownerIsAsking(request, realDeps()))) return refused();
  const text = await request.text();
  let sent: unknown = null;
  try {
    sent = text.length > MOST_CHARACTERS ? null : JSON.parse(text);
  } catch {
    /* not JSON: refused below */
  }
  const asked = readAsked(sent);
  if (asked === null) return Response.json({ error: 'Not a mark.' }, { status: 400, headers: KEPT_NOWHERE });
  try {
    return Response.json({ rows: await saveMark(curationDir(), asked) }, { headers: KEPT_NOWHERE });
  } catch {
    return broken();
  }
}
