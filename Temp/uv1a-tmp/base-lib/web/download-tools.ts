import { existsSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Where the download tools are on SERVER (SPEC-downloads-playlists.md "The tools", push 3; installed 2026-12-04 on Luke's
 * "Yes, install both (Recommended)" by `scripts/tools-update.cjs`). Server-only.
 *
 * Fixed paths, outside the site's build folders, so no rebuild wipes them: `C:\DEBASER-TOOLS\yt-dlp\yt-dlp.exe` and
 * `C:\DEBASER-TOOLS\ffmpeg\bin\ffmpeg.exe`, and the one folder anything is ever kept in, `C:\DEBASER-TOOLS\tmp` (a
 * finished job's file, until it is fetched or 30 minutes pass). `YTDLP_PATH` / `FFMPEG_PATH` may point elsewhere (setting
 * them on SERVER is Luke's word, so the site does not rely on them); `DEBASER_TOOLS` moves the whole folder, for a check.
 */
export type ToolPaths = { ytdlp: string; ffmpeg: string; tmp: string; running: string };

export const TOOLS_ROOT = 'C:\\DEBASER-TOOLS';

export function toolPaths(env: Record<string, string | undefined> = process.env): ToolPaths {
  const root = env.DEBASER_TOOLS || TOOLS_ROOT;
  // Each join carries the hint that keeps the build's file tracer off it (R1204-17; the upload routes' 2026-10-21 fix,
  // Temp/check-build-trace.cjs). Unhinted, a path made from a value the build can't know is read as a pattern over the
  // project folder, so a scratch file under Temp/ lands in the routes' file lists, and one held locked crashes builds.
  return {
    ytdlp: env.YTDLP_PATH || join(/* turbopackIgnore: true */ root, 'yt-dlp', 'yt-dlp.exe'),
    ffmpeg: env.FFMPEG_PATH || join(/* turbopackIgnore: true */ root, 'ffmpeg', 'bin', 'ffmpeg.exe'),
    tmp: join(/* turbopackIgnore: true */ root, 'tmp'),
    // How many downloads each site process is making, for the rebuild to wait on (R1205-07): outside tmp, never swept.
    running: join(/* turbopackIgnore: true */ root, 'running'),
  };
}

/** Both tools there: without either, YouTube, Vimeo and Twitch rows answer `toolsRefusal` and nothing is run. */
export function toolsReady(paths: ToolPaths, exists: (path: string) => boolean = existsSync): boolean {
  return exists(paths.ytdlp) && exists(paths.ffmpeg);
}
