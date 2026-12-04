import { jobStatus } from '../../../../lib/web/download-route';

/**
 * How far a download the server is making has got (SPEC-downloads-playlists.md part 4, push 3): a YouTube, Vimeo or
 * Twitch video fetched by yt-dlp, or an MP3 made by FFmpeg. `GET ?job=…` with the session: the job's own words and how
 * far, for the account that started it only; once READY, a ticket for `GET /api/web/download?ticket=…`, which hands the
 * file over once and deletes it. Signed-in members only. The work is in `app/lib/web/download-route.ts`.
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export function GET(request: Request): Promise<Response> {
  return jobStatus(request);
}
