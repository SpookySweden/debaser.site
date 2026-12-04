import { readPlaylistPage } from '../../../lib/playlists/read-route';

/**
 * A pasted Spotify or Apple Music link, read from the platform's public page (SPEC-downloads-playlists.md, build 6).
 * Signed-in members only; nothing stored. The work is in `app/lib/playlists/read-route.ts`.
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

export function POST(request: Request): Promise<Response> {
  return readPlaylistPage(request);
}
