import { randomBytes } from 'node:crypto';
import { mkdirSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { TOOL_PLATFORMS, type DownloadChoice, type ToolPlatform } from './download-plan';
import { ACCOUNT_BUSY, SERVER_BUSY } from './download-tickets';
import type { JobStep, RunOutcome } from './download-ytdlp';
import type { ZipAsk, ZipStep } from '../playlists/zip-job';

/**
 * Downloads the server makes first (SPEC-downloads-playlists.md part 4's second half, push 3): a YouTube, Vimeo or Twitch
 * video fetched by yt-dlp, joined or made into an MP3 by FFmpeg, then handed over once. Server-only, in this server's
 * memory: a job is answered only to the account that started it, and goes if SERVER restarts.
 *
 * - Start: answers a job number at once; the work runs on.
 * - How far: the job's own words (`FETCHING FROM YOUTUBE 41%`, `PUTTING IT TOGETHER`, `MAKING THE MP3`), then READY, or
 *   FAILED with one plain line.
 * - Fetch once: `take` hands the finished file over and forgets the job; the route streams it and deletes it after.
 * - The finished file waits in the tools' tmp folder until fetched or 30 minutes, then is deleted: the only thing ever kept.
 *   The folder is emptied of anything older than that when the desk starts and whenever a job starts (no scheduled task).
 * - Two being made at a time per account and three on the server (SERVER's processor is the slow part); the folder held
 *   to 20 GB, all jobs together.
 * - A playlist zip (build 7, `app/lib/playlists/zip-job.ts`) is a job like these and counts in the same two and three, with
 *   one more rule: one zip at a time per account. And it stops when nobody is watching it: a zip asked about by no page for
 *   `ZIP_ORPHAN_MS` (the page closed, its keepalive stop lost) is stopped, its running yt-dlp with it, and nothing kept. A
 *   single video goes on as before (its line picks it up when DOWNLOADS next shows it).
 */
export type ToolJobRequest = { platform: ToolPlatform; source: string; choice: DownloadChoice; title: string };
export type ZipJobRequest = { zip: ZipAsk; title: string };
export type JobRequest = ToolJobRequest | ZipJobRequest;
export type JobRunner = (job: { id: string; request: JobRequest; outBase: string }, report: (step: Exclude<JobStep, null> | ZipStep) => void, signal: AbortSignal) => Promise<RunOutcome>;

export function isZipRequest(request: JobRequest): request is ZipJobRequest {
  return 'zip' in request;
}
export type JobView =
  | { state: 'working'; percent: number | null; words: string }
  | { state: 'ready' }
  | { state: 'handed'; title: string; extension: string }
  | { state: 'failed'; words: string };
export type TakenJob = { file: string; extension: string; size: number; request: JobRequest };

type Job = {
  id: string;
  userId: string;
  request: JobRequest;
  state: 'working' | 'ready' | 'handed' | 'failed';
  percent: number | null;
  stage: 'joining' | 'mp3' | null;
  words: string;
  file: string | null;
  extension: string;
  size: number;
  finishedAt: number | null;
  /** Stops the job's run (a zip whose page went, or a STOP). */
  controller: AbortController;
  /** When a page last asked how far it is (a zip is stopped when nobody has for `ZIP_ORPHAN_MS`). */
  seenAt: number;
  /** A zip's song count, while it is being made. */
  song: ZipStep | null;
};

export const MAX_JOBS_PER_ACCOUNT = 2;
export const ZIP_BUSY = 'ONE ZIP AT A TIME: WAIT FOR YOUR OTHER PLAYLIST ZIP TO FINISH.';
/**
 * 90 seconds: a page asks once a second, but a browser slows a hidden tab's timers to once a minute, so a zip in a tab
 * left behind another one must outlive a minute's silence. A page that closes says stop at once besides (`keepalive`).
 */
export const ZIP_ORPHAN_MS = 90_000;
const ORPHAN_CHECK_MS = 5_000;
export const MAX_JOBS_ON_SERVER = 3;
export const JOB_KEEP_MS = 30 * 60_000;
export const FOLDER_CAP_BYTES = 20 * 1024 ** 3;
export const FULL_REFUSAL = 'BUSY: THE SERVER IS FULL OF DOWNLOADS RIGHT NOW. TRY AGAIN IN A FEW MINUTES.';
export const NOT_MADE = "IT COULDN'T BE MADE JUST NOW: TRY AGAIN LATER.";

const JOB_ID = /^[A-Za-z0-9_-]{32}$/;

export function isJobId(value: unknown): value is string {
  return typeof value === 'string' && JOB_ID.test(value);
}

/** The words a working zip shows: `ZIPPING SONG 12 OF 40`, and before its first song how many it will take. */
export function zipWords(request: ZipJobRequest, song: ZipStep | null): string {
  return song === null ? `STARTING A ZIP OF ${request.zip.songs.length} ${request.zip.songs.length === 1 ? 'SONG' : 'SONGS'}` : `ZIPPING SONG ${song.song} OF ${song.of}`;
}

/** The words a working job shows. */
export function workingWords(platform: ToolPlatform, percent: number | null, stage: Job['stage']): string {
  if (stage === 'mp3') return 'MAKING THE MP3';
  if (stage === 'joining') return 'PUTTING IT TOGETHER';
  const name = TOOL_PLATFORMS[platform];
  return percent === null ? `ASKING ${name}` : `FETCHING FROM ${name} ${Math.floor(percent)}%`;
}

export type JobDeskOptions = {
  dir: string;
  run: JobRunner;
  now?: () => number;
  keepMs?: number;
  capBytes?: number;
  log?: (line: string) => void;
  /** For a check: how long a zip may go unasked, and no timer of its own (the check calls `stopOrphans`). */
  orphanMs?: number;
  noTimer?: boolean;
  /**
   * Where this process says how many jobs it is making (R1205-07): `{ running, updatedAt, pid }`, written as a job starts
   * or ends and every `statusEveryMs` (a minute) while any run. The rebuild reads it and waits before stopping the site;
   * it counts a file only while fresh (10 minutes) and its process alive. None: nothing written (the checks' desks).
   */
  statusFile?: string;
  statusEveryMs?: number;
};

export function makeJobDesk(options: JobDeskOptions) {
  const { dir, run } = options;
  const now = options.now ?? Date.now;
  const keepMs = options.keepMs ?? JOB_KEEP_MS;
  const capBytes = options.capBytes ?? FOLDER_CAP_BYTES;
  const log = options.log ?? ((line: string) => console.error(`[downloads] ${line}`));
  const orphanMs = options.orphanMs ?? ZIP_ORPHAN_MS;
  const jobs = new Map<string, Job>();
  let orphanTimer: ReturnType<typeof setInterval> | null = null;
  let statusTimer: ReturnType<typeof setInterval> | null = null;

  /** Writes how many jobs are being made, for the rebuild; never stands in a job's way. */
  function tellRunning(): void {
    const file = options.statusFile;
    if (file === undefined) return;
    let running = 0;
    for (const job of jobs.values()) if (job.state === 'working' && job.finishedAt === null) running += 1;
    try {
      mkdirSync(dirname(/* turbopackIgnore: true */ file), { recursive: true });
      // Written beside it, then renamed over it: the rebuild never reads half a file (it reads only `<pid>.json`).
      const beside = `${file}.writing`;
      writeFileSync(/* turbopackIgnore: true */ beside, JSON.stringify({ running, updatedAt: new Date().toISOString(), pid: process.pid }));
      renameSync(/* turbopackIgnore: true */ beside, file);
    } catch (failure) {
      log(`running count not written: ${String((failure as Error)?.message ?? failure)}`);
    }
    // Rewritten while any run, so a long zip never reads as a stale file; quiet once none do.
    if (running > 0 && statusTimer === null) {
      statusTimer = setInterval(tellRunning, options.statusEveryMs ?? 60_000);
      statusTimer.unref?.();
    } else if (running === 0 && statusTimer !== null) {
      clearInterval(statusTimer);
      statusTimer = null;
    }
  }

  /** Stops every zip no page has asked about for `orphanMs`; true when one was stopped. */
  function stopOrphans(): boolean {
    let stopped = false;
    let zipsLeft = 0;
    for (const job of jobs.values()) {
      if (job.state !== 'working' || !isZipRequest(job.request)) continue;
      if (now() - job.seenAt > orphanMs && !job.controller.signal.aborted) {
        job.controller.abort('nobody watching');
        log(`zip stopped: no page asked for ${Math.round(orphanMs / 1000)} s`);
        stopped = true;
      } else zipsLeft += 1;
    }
    // The timer runs only while a zip is being made.
    if (zipsLeft === 0 && orphanTimer !== null) {
      clearInterval(orphanTimer);
      orphanTimer = null;
    }
    return stopped;
  }

  const filesOf = (id: string) => {
    try {
      return readdirSync(dir).filter((name) => name.startsWith(`${id}.`));
    } catch {
      return [];
    }
  };
  const removeFilesOf = (id: string) => {
    // Every join over the tools' folder carries the tracer hint (R1204-17; why: download-tools.ts).
    for (const name of filesOf(id)) rmSync(join(/* turbopackIgnore: true */ dir, name), { force: true });
  };

  /** Forgets jobs finished more than 30 minutes ago and deletes anything in the folder that old no working job owns. */
  function sweep(): void {
    const at = now();
    for (const [id, job] of jobs) {
      if (job.finishedAt !== null && at - job.finishedAt > keepMs) {
        jobs.delete(id);
        removeFilesOf(id);
      }
    }
    let names: string[] = [];
    try {
      names = readdirSync(dir);
    } catch {
      return;
    }
    for (const name of names) {
      const owner = jobs.get(name.split('.')[0]);
      if (owner !== undefined) continue;
      try {
        if (at - statSync(join(/* turbopackIgnore: true */ dir, name)).mtimeMs > keepMs) rmSync(join(/* turbopackIgnore: true */ dir, name), { force: true, recursive: true });
      } catch {
        // Gone already, or in use: the next sweep tries again.
      }
    }
  }

  function folderBytes(): number {
    let total = 0;
    try {
      for (const name of readdirSync(dir)) {
        try {
          total += statSync(join(/* turbopackIgnore: true */ dir, name)).size;
        } catch {
          // Gone while counting.
        }
      }
    } catch {
      return 0;
    }
    return total;
  }

  async function work(job: Job): Promise<void> {
    let outcome: RunOutcome;
    try {
      const request = job.request;
      outcome = await run(
        { id: job.id, request, outBase: join(/* turbopackIgnore: true */ dir, job.id) },
        (step) => {
          if ('song' in step) {
            job.song = step;
            job.percent = Math.floor(((step.song - 1) / step.of) * 100);
          } else if ('percent' in step) {
            job.percent = step.percent;
            job.stage = null;
          } else job.stage = step.stage;
          job.words = isZipRequest(request) ? zipWords(request, job.song) : workingWords(request.platform, job.percent, job.stage);
        },
        job.controller.signal,
      );
    } catch (failure) {
      outcome = { ok: false, words: NOT_MADE, said: String((failure as Error)?.message ?? failure) };
    }
    job.finishedAt = now();
    tellRunning();
    const made = outcome.ok ? filesOf(job.id).find((name) => !/\.(part|ytdl|temp|tmp)$/i.test(name)) : undefined;
    if (!jobs.has(job.id)) {
      // Forgotten while it ran (the desk swept it): nothing is kept for nobody.
      removeFilesOf(job.id);
      return;
    }
    if (made === undefined) {
      job.state = 'failed';
      job.words = 'words' in outcome ? outcome.words : NOT_MADE;
      log(`job ${isZipRequest(job.request) ? `zip of ${job.request.zip.songs.length}` : `${job.request.platform} ${job.request.choice}`} failed: ${'said' in outcome ? outcome.said : 'no file made'}`);
      removeFilesOf(job.id);
      return;
    }
    job.file = join(/* turbopackIgnore: true */ dir, made);
    job.extension = (made.split('.').pop() ?? 'bin').toLowerCase();
    job.size = statSync(job.file).size;
    job.state = 'ready';
    job.words = 'READY';
  }

  mkdirSync(dir, { recursive: true });
  sweep();

  return {
    /** Starts a job for this account: its number, or the words why not. */
    start(userId: string, request: JobRequest): { id: string } | { refused: string } {
      sweep();
      let mine = 0;
      let all = 0;
      let myZips = 0;
      for (const job of jobs.values()) {
        if (job.state !== 'working') continue;
        all += 1;
        if (job.userId === userId) {
          mine += 1;
          if (isZipRequest(job.request)) myZips += 1;
        }
      }
      const zip = isZipRequest(request);
      if (zip && myZips > 0) return { refused: ZIP_BUSY };
      if (mine >= MAX_JOBS_PER_ACCOUNT) return { refused: ACCOUNT_BUSY };
      if (all >= MAX_JOBS_ON_SERVER) return { refused: SERVER_BUSY };
      if (folderBytes() >= capBytes) return { refused: FULL_REFUSAL };
      const id = randomBytes(24).toString('base64url');
      const words = zip ? zipWords(request, null) : workingWords(request.platform, null, null);
      const job: Job = { id, userId, request, state: 'working', percent: null, stage: null, words, file: null, extension: '', size: 0, finishedAt: null, controller: new AbortController(), seenAt: now(), song: null };
      jobs.set(id, job);
      tellRunning();
      if (zip && orphanTimer === null && options.noTimer !== true) {
        orphanTimer = setInterval(stopOrphans, ORPHAN_CHECK_MS);
        orphanTimer.unref?.();
      }
      void work(job);
      return { id };
    },
    /** STOP, or the page closing: stops this account's working job at once. True when there was one to stop. */
    stop(userId: string, id: string): boolean {
      const job = isJobId(id) ? jobs.get(id) : undefined;
      if (job === undefined || job.userId !== userId || job.state !== 'working') return false;
      job.controller.abort('stopped');
      return true;
    },
    stopOrphans,
    /** How far it is, for the account that started it only: anyone else, or a job the server no longer has, gets null. */
    view(userId: string, id: string): JobView | null {
      sweep();
      const job = isJobId(id) ? jobs.get(id) : undefined;
      if (job === undefined || job.userId !== userId) return null;
      job.seenAt = now();
      if (job.state === 'working') return { state: 'working', percent: job.percent, words: job.words };
      if (job.state === 'failed') return { state: 'failed', words: job.words };
      if (job.state === 'handed') return { state: 'handed', title: job.request.title, extension: job.extension };
      return { state: 'ready' };
    },
    /**
     * The finished file, once, for the account that started it; the file is the taker's to delete. The job stays known
     * as handed over (another tab asking hears it went to this browser, never "lost"), and its file is not swept while
     * it streams, until 30 minutes after.
     */
    take(userId: string, id: string): TakenJob | null {
      const job = isJobId(id) ? jobs.get(id) : undefined;
      if (job === undefined || job.userId !== userId || job.state !== 'ready' || job.file === null) return null;
      const taken = { file: job.file, extension: job.extension, size: job.size, request: job.request };
      job.state = 'handed';
      job.file = null;
      job.finishedAt = now();
      return taken;
    },
    /** Puts a taken file back (its ticket died unfetched), so the next ask can take it again. */
    giveBack(userId: string, id: string, taken: TakenJob): void {
      jobs.set(id, { id, userId, request: taken.request, state: 'ready', percent: 100, stage: null, words: 'READY', file: taken.file, extension: taken.extension, size: taken.size, finishedAt: now(), controller: new AbortController(), seenAt: now(), song: null });
    },
    sweep,
    /** For the check: what the desk holds. */
    counts() {
      let working = 0;
      for (const job of jobs.values()) if (job.state === 'working') working += 1;
      return { jobs: jobs.size, working };
    },
  };
}

export type JobDesk = ReturnType<typeof makeJobDesk>;
