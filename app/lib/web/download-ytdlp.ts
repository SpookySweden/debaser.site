import { spawn, type ChildProcess } from 'node:child_process';
import type { DownloadChoice, ToolPlatform } from './download-plan';

/**
 * How yt-dlp is run for a download (SPEC-downloads-playlists.md "The tools", push 3). Server-only.
 * - The address is built here from the item's id, checked first, never taken from the browser.
 * - A fixed argument list, no shell: nothing the browser sends reaches yt-dlp but the checked id inside that address,
 *   after `--`, so it can't be read as an option.
 * - `--no-config` (no settings file anywhere is read), `--no-update` (the site never updates it: `npm run tools:update`
 *   does, on the coordinator's word), `--no-playlist` (one video), no cookies, no sign-in.
 * - YouTube needs a JavaScript runtime to read its player: SERVER's own Node (the one running the site), named in full.
 * - One job per call, stopped at 30 minutes, its whole process tree with it.
 */

/** The item's own page, from its id, or null when the id isn't one that platform uses. */
export function jobSource(platform: ToolPlatform, externalId: string): string | null {
  if (platform === 'youtube') return /^[A-Za-z0-9_-]{11}$/.test(externalId) ? `https://www.youtube.com/watch?v=${externalId}` : null;
  if (platform === 'vimeo') return /^\d{1,12}$/.test(externalId) ? `https://vimeo.com/${externalId}` : null;
  // A Twitch past broadcast (a live is refused before this); the stream itself only offers lives today.
  const vod = /^v?(\d{5,12})$/.exec(externalId);
  return vod ? `https://www.twitch.tv/videos/${vod[1]}` : null;
}

/** The largest single file a job may make (all jobs together are held to 20 GB in the folder). */
export const MAX_JOB_FILE = '8G';

/** What each choice asks yt-dlp for: the video up to 1080p as MP4, its sound as it comes (M4A first), or MP3. */
const CHOICE_ARGS: Readonly<Partial<Record<DownloadChoice, readonly string[]>>> = {
  video: ['-f', 'bv*[height<=1080][ext=mp4]+ba[ext=m4a]/b[height<=1080][ext=mp4]/bv*[height<=1080]+ba/b[height<=1080]/b', '--merge-output-format', 'mp4'],
  audio: ['-f', 'ba[ext=m4a]/ba/b'],
  mp3: ['-f', 'ba/b', '-x', '--audio-format', 'mp3', '--audio-quality', '0'],
};

export function isJobChoice(choice: DownloadChoice): boolean {
  return CHOICE_ARGS[choice] !== undefined;
}

/** The whole argument list. `outBase` is the job's own name in the folder (`<tmp>\<job id>`), with no extension. */
export function ytdlpArgs(source: string, choice: DownloadChoice, outBase: string, ffmpeg: string, node: string = process.execPath, maxFile: string = MAX_JOB_FILE): string[] {
  const asked = CHOICE_ARGS[choice];
  if (asked === undefined) throw new Error(`yt-dlp: no download as ${choice}`);
  return [
    '--no-config',
    '--no-update',
    '--no-playlist',
    '--no-mtime',
    '--no-part',
    '--newline',
    '--color',
    'never',
    '--js-runtimes',
    `node:${node}`,
    '--ffmpeg-location',
    ffmpeg,
    '--max-filesize',
    maxFile,
    ...asked,
    '-o',
    `${outBase}.%(ext)s`,
    '--',
    source,
  ];
}

/** How far a job has got, from one line yt-dlp prints. */
export type JobStep = { percent: number } | { stage: 'joining' | 'mp3' } | null;

export function readStep(line: string): JobStep {
  const got = /^\[download\]\s+(\d{1,3}(?:\.\d+)?)%/.exec(line.trim());
  if (got) return { percent: Math.min(100, Math.max(0, Number(got[1]))) };
  if (/^\[Merger\]/.test(line.trim())) return { stage: 'joining' };
  if (/^\[ExtractAudio\]/.test(line.trim())) return { stage: 'mp3' };
  return null;
}

/** yt-dlp's own "ERROR:" line as one plain line for the reader; the line itself goes to the server's log. */
export function failureWords(errorLine: string): string {
  const said = errorLine.toLowerCase();
  if (said.includes('sign in to confirm') || said.includes('not a bot')) return 'THE PLATFORM ASKED THE SERVER TO SIGN IN: IT CAN\'T FETCH THAT ONE JUST NOW.';
  if (said.includes('private video') || said.includes('unavailable') || said.includes('has been removed') || said.includes('members-only') || said.includes('age-restricted') || said.includes('confirm your age')) return 'THAT VIDEO ISN\'T AVAILABLE TO DOWNLOAD.';
  if (said.includes('max-filesize') || said.includes('file is larger')) return 'THAT ONE IS TOO BIG TO MAKE ON THE SERVER.';
  if (said.includes('update') || said.includes('yt-dlp -u') || said.includes('nsig') || said.includes('signature')) return 'THE PLATFORM CHANGED SOMETHING: THE SERVER\'S DOWNLOADER NEEDS AN UPDATE.';
  return 'IT COULDN\'T BE MADE JUST NOW: TRY AGAIN LATER.';
}

export const TIME_LIMIT_MS = 30 * 60_000;
export const TIMED_OUT = 'IT TOOK TOO LONG (30 MINUTES): TRY AGAIN LATER.';
/** A run stopped from outside (a playlist zip whose page went): the words are the stopper's. */
export const STOPPED_RUN = 'STOPPED.';

export type RunOutcome = { ok: true } | { ok: false; words: string; said: string };

type Spawn = (command: string, args: readonly string[], options: { windowsHide: boolean; shell: false; stdio: ['ignore', 'pipe', 'pipe'] }) => ChildProcess;

/** Stops yt-dlp and whatever it started (FFmpeg): on Windows the whole tree, as killing yt-dlp alone leaves FFmpeg. */
function stopTree(child: ChildProcess): void {
  if (child.pid === undefined || child.exitCode !== null) return;
  if (process.platform === 'win32') {
    spawn('taskkill', ['/pid', String(child.pid), '/T', '/F'], { windowsHide: true, shell: false, stdio: 'ignore' }).on('error', () => child.kill());
  } else child.kill('SIGKILL');
}

/** Runs one yt-dlp job, reporting each step; ends with ok or one plain line why not. */
export function runYtdlp(
  exe: string,
  args: readonly string[],
  onStep: (step: Exclude<JobStep, null>) => void,
  options: { limitMs?: number; spawnImpl?: Spawn; signal?: AbortSignal } = {},
): Promise<RunOutcome> {
  return new Promise((resolve) => {
    const child = (options.spawnImpl ?? (spawn as unknown as Spawn))(exe, args, { windowsHide: true, shell: false, stdio: ['ignore', 'pipe', 'pipe'] });
    let lastError = '';
    let timedOut = false;
    let stopped = false;
    let settled = false;
    const finish = (outcome: RunOutcome) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      options.signal?.removeEventListener('abort', stop);
      resolve(outcome);
    };
    const timer = setTimeout(() => {
      timedOut = true;
      stopTree(child);
    }, options.limitMs ?? TIME_LIMIT_MS);
    // Stopped from outside: the whole tree goes at once (yt-dlp and the FFmpeg it started), not after the song.
    function stop() {
      stopped = true;
      stopTree(child);
    }
    if (options.signal?.aborted) stop();
    else options.signal?.addEventListener('abort', stop, { once: true });
    const read = (stream: NodeJS.ReadableStream | null) => {
      let carried = '';
      stream?.setEncoding('utf8');
      stream?.on('data', (chunk: string) => {
        const lines = (carried + chunk).split(/\r?\n|\r/);
        carried = lines.pop() ?? '';
        for (const line of lines) {
          if (/^ERROR:/.test(line.trim())) lastError = line.trim();
          const step = readStep(line);
          if (step !== null) onStep(step);
        }
      });
    };
    read(child.stdout);
    read(child.stderr);
    child.on('error', (error) => finish({ ok: false, words: failureWords(''), said: `yt-dlp did not start: ${error.message}` }));
    child.on('close', (code) => {
      if (stopped) finish({ ok: false, words: STOPPED_RUN, said: 'yt-dlp stopped from outside' });
      else if (timedOut) finish({ ok: false, words: TIMED_OUT, said: 'yt-dlp stopped at the time limit' });
      else if (code === 0) finish({ ok: true });
      else finish({ ok: false, words: failureWords(lastError), said: lastError || `yt-dlp ended with ${code}` });
    });
  });
}
