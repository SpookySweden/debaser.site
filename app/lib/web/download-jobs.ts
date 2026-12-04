import { randomBytes } from 'node:crypto';
import { mkdirSync, readdirSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { TOOL_PLATFORMS, type DownloadChoice, type ToolPlatform } from './download-plan';
import { ACCOUNT_BUSY, SERVER_BUSY } from './download-tickets';
import type { JobStep, RunOutcome } from './download-ytdlp';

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
 */
export type JobRequest = { platform: ToolPlatform; source: string; choice: DownloadChoice; title: string };
export type JobRunner = (job: { id: string; request: JobRequest; outBase: string }, report: (step: Exclude<JobStep, null>) => void) => Promise<RunOutcome>;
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
};

export const MAX_JOBS_PER_ACCOUNT = 2;
export const MAX_JOBS_ON_SERVER = 3;
export const JOB_KEEP_MS = 30 * 60_000;
export const FOLDER_CAP_BYTES = 20 * 1024 ** 3;
export const FULL_REFUSAL = 'BUSY: THE SERVER IS FULL OF DOWNLOADS RIGHT NOW. TRY AGAIN IN A FEW MINUTES.';
export const NOT_MADE = "IT COULDN'T BE MADE JUST NOW: TRY AGAIN LATER.";

const JOB_ID = /^[A-Za-z0-9_-]{32}$/;

export function isJobId(value: unknown): value is string {
  return typeof value === 'string' && JOB_ID.test(value);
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
};

export function makeJobDesk(options: JobDeskOptions) {
  const { dir, run } = options;
  const now = options.now ?? Date.now;
  const keepMs = options.keepMs ?? JOB_KEEP_MS;
  const capBytes = options.capBytes ?? FOLDER_CAP_BYTES;
  const log = options.log ?? ((line: string) => console.error(`[downloads] ${line}`));
  const jobs = new Map<string, Job>();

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
      outcome = await run({ id: job.id, request: job.request, outBase: join(/* turbopackIgnore: true */ dir, job.id) }, (step) => {
        if ('percent' in step) {
          job.percent = step.percent;
          job.stage = null;
        } else job.stage = step.stage;
        job.words = workingWords(job.request.platform, job.percent, job.stage);
      });
    } catch (failure) {
      outcome = { ok: false, words: NOT_MADE, said: String((failure as Error)?.message ?? failure) };
    }
    job.finishedAt = now();
    const made = outcome.ok ? filesOf(job.id).find((name) => !/\.(part|ytdl|temp|tmp)$/i.test(name)) : undefined;
    if (!jobs.has(job.id)) {
      // Forgotten while it ran (the desk swept it): nothing is kept for nobody.
      removeFilesOf(job.id);
      return;
    }
    if (made === undefined) {
      job.state = 'failed';
      job.words = 'words' in outcome ? outcome.words : NOT_MADE;
      log(`job ${job.request.platform} ${job.request.choice} failed: ${'said' in outcome ? outcome.said : 'no file made'}`);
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
      for (const job of jobs.values()) {
        if (job.state !== 'working') continue;
        all += 1;
        if (job.userId === userId) mine += 1;
      }
      if (mine >= MAX_JOBS_PER_ACCOUNT) return { refused: ACCOUNT_BUSY };
      if (all >= MAX_JOBS_ON_SERVER) return { refused: SERVER_BUSY };
      if (folderBytes() >= capBytes) return { refused: FULL_REFUSAL };
      const id = randomBytes(24).toString('base64url');
      const job: Job = { id, userId, request, state: 'working', percent: null, stage: null, words: workingWords(request.platform, null, null), file: null, extension: '', size: 0, finishedAt: null };
      jobs.set(id, job);
      void work(job);
      return { id };
    },
    /** How far it is, for the account that started it only: anyone else, or a job the server no longer has, gets null. */
    view(userId: string, id: string): JobView | null {
      sweep();
      const job = isJobId(id) ? jobs.get(id) : undefined;
      if (job === undefined || job.userId !== userId) return null;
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
      jobs.set(id, { id, userId, request: taken.request, state: 'ready', percent: 100, stage: null, words: 'READY', file: taken.file, extension: taken.extension, size: taken.size, finishedAt: now() });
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
