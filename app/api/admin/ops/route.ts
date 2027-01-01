import { devOpen, ownerIsAsking, realDeps } from '../../../lib/screens/host-server';
import { hasFolder, fixtureFolders, readOps, savedChats, SERVER_FOLDERS } from '../../../lib/ops/read-ops';
import { readLive, readWishes } from '../../../lib/ops/read-live';

/**
 * OPS (SPEC-free-models.md step 7): the board of requests and what the free models did, for Luke's account only.
 *
 *   GET /api/admin/ops   (Authorization: Bearer <session token>)
 *     -> { here: true, data }   the owner, on SERVER
 *     -> { here: false }        the owner, on a host that keeps neither folder
 *     -> 403                    everyone else
 *   GET /api/admin/ops?view=live   the same door, LIVE's numbers: { here: true, live }
 *   GET /api/admin/ops?view=wishes the same door, the list of wishes: { here: true, wishes, now }
 *
 * The owner is the same one account as THE PC's screen (SCREENS_OWNER_ID), known from the session token only. With the
 * mock accounts the made-up files in `app/lib/ops/fixtures/` are read, and only on a server that is NOT a production one,
 * started with SCREENS_DEV_OPEN=1 (`devOpen`). Reads files, writes nothing, never cached.
 */

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const KEPT_NOWHERE = { 'Cache-Control': 'private, no-store' };

export async function GET(request: Request): Promise<Response> {
  const deps = realDeps();
  if (!(await ownerIsAsking(request, deps))) return Response.json({ error: 'Not available.' }, { status: 403, headers: KEPT_NOWHERE });
  const folders = devOpen(deps.env) ? fixtureFolders(process.cwd()) : SERVER_FOLDERS;
  // `?view=live` (the top of the page, asked every few seconds) leaves the board and the other panels alone.
  const view = new URL(request.url).searchParams.get('view');
  if (view === 'live' || view === 'wishes') {
    if (!(await hasFolder(folders.sessions))) return Response.json({ here: false }, { headers: KEPT_NOWHERE });
    if (view === 'wishes') return Response.json({ here: true, wishes: await readWishes(folders.sessions), now: folders.clock ?? new Date().toISOString() }, { headers: KEPT_NOWHERE });
    const live = await readLive({ sessions: folders.sessions, chats: savedChats(folders), clock: folders.clock, models: folders.models, steps: folders.steps, githubFile: folders.githubFile });
    return Response.json({ here: true, live }, { headers: KEPT_NOWHERE });
  }
  const data = await readOps(folders);
  return Response.json(data === null ? { here: false } : { here: true, data }, { headers: KEPT_NOWHERE });
}
