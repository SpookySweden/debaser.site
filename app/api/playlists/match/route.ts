import { matchSongs } from '../../../lib/playlists/match-route';

/**
 * The IMPORT window's matches (SPEC-downloads-playlists.md part 3). Signed-in members only; songs in batches; nothing
 * stored. The work is in `app/lib/playlists/match-route.ts`.
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

export function POST(request: Request): Promise<Response> {
  return matchSongs(request);
}
