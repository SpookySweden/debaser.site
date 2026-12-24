import { randomBytes } from 'node:crypto';
import { createReadStream, mkdirSync, readdirSync, renameSync, rmSync, statSync, statfsSync } from 'node:fs';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import type { ReadableStream as NodeWebStream } from 'node:stream/web';
import { ZIP_MAX_BYTES } from '../playlists/zip-file';
import { BROWSER_ONLY, LEFT_OUT, type ExportGathered, type ExportMember } from './contents';
import { exportFiles, type ExportLeftOut } from './export-files';
import { exportPage } from './open-me';
import type { ExportFetch } from './repository';
import { openZipStream, ZipEntryTooBig, type ZipStream } from './zip-stream';

/**
 * DOWNLOAD MY THINGS, the SERVER job (SPEC-download-my-things.md push 2). Server-only, in this server's memory: it goes
 * if SERVER restarts, as the downloads' jobs do (`web/download-jobs.ts`, whose shape this follows).
 *
 * The coordinator's rules (2026-12-06) and the security read's guards (notes: r1130-69-push2-security-read.md):
 * - One export being built at a time on the whole server; one job per account. The build's place is freed when the BUILD
 *   ends, never held until the file is fetched.
 * - Once a day per account, counted only when the browser has read the file's last byte (add 1, option A): a fetch that
 *   breaks part way deletes the file and the member may press again. Start-abort loops are held by 3 builds an hour.
 * - Disk (add 4 and the push-2 add 3): refused while the export folder's drive has under 10 GB free, AND when a zip of the
 *   full 3.5 GB would take it under 10 GB (`statfsSync`, the drive's free bytes for this process). Checked again before
 *   every upload while the zip is written, which then stops with the same words.
 * - Files are flat in the export folder, named from the job's random id only (`<id>.part` while built, `<id>.zip` once
 *   done), never a title. Swept after 30 minutes (and at start-up, `sweepExportFolder`, called from instrumentation.ts),
 *   except a file being streamed, which its transfer deadline ends.
 * - The member's sign-in token lives only in this desk's closure (`tokens`), deleted the moment the build ends, ok or
 *   not: never in a job, a progress line or a log. Logs carry fixed words and counts only.
 * - Deadlines: the build 20 minutes (aborts), the transfer 45 minutes (cancels the stream, deletes the file). A build no
 *   page has asked about for 90 seconds is stopped (the page closed), its files deleted.
 */

export const EXPORT_DAY_MS = 24 * 60 * 60_000;
export const EXPORT_BUILDS_PER_HOUR = 3;
export const EXPORT_BUILD_MS = 20 * 60_000;
export const EXPORT_TRANSFER_MS = 45 * 60_000;
export const EXPORT_KEEP_MS = 30 * 60_000;
export const EXPORT_ORPHAN_MS = 90_000;
export const EXPORT_UPLOAD_MAX = 300 * 1024 * 1024;
export const EXPORT_MIN_FREE = 10 * 1024 ** 3;
export const EXPORT_FOLDER_CAP = 20 * 1024 ** 3;

export const SHORT_OF_ROOM = 'THE SERVER IS SHORT OF ROOM: TRY LATER';
export const EXPORT_BUSY = 'ANOTHER MEMBER\'S THINGS ARE BEING GATHERED: TRY AGAIN IN A FEW MINUTES.';
export const EXPORT_YOURS_BUSY = 'YOUR THINGS ARE ALREADY BEING GATHERED.';
export const EXPORT_HOURLY = 'THREE TRIES IN AN HOUR: TRY AGAIN LATER.';
export const EXPORT_FULL = 'BUSY: THE SERVER IS FULL OF DOWNLOADS RIGHT NOW. TRY AGAIN IN A FEW MINUTES.';
export const EXPORT_FAILED = "YOUR THINGS COULDN'T BE GATHERED JUST NOW: TRY AGAIN LATER.";
export const EXPORT_STOPPED = 'STOPPED BEFORE YOUR THINGS WERE GATHERED. PRESS AGAIN TO MAKE THEM.';
export const EXPORT_TOO_LONG = 'IT TOOK TOO LONG: PRESS AGAIN TO TRY ONCE MORE.';

export function onceADay(now: number, last: number): string {
  const hours = Math.max(1, Math.ceil((last + EXPORT_DAY_MS - now) / 3_600_000));
  return `ONCE A DAY: YOU CAN MAKE YOUR FILE AGAIN IN ABOUT ${hours} ${hours === 1 ? 'HOUR' : 'HOURS'}.`;
}

export type ExportView =
  | { state: 'working'; words: string; percent: number | null }
  | { state: 'ready' }
  | { state: 'handed' }
  | { state: 'failed'; words: string };

/** A finished export as a download: its bytes stream once; the desk deletes it however the transfer ends. */
export type ExportDownload = { body: ReadableStream<Uint8Array>; length: number; extension: 'zip'; type: 'application/zip' };

type Job = {
  id: string;
  userId: string;
  state: 'working' | 'ready' | 'handed' | 'failed';
  words: string;
  percent: number | null;
  file: string | null;
  size: number;
  finishedAt: number | null;
  seenAt: number;
  controller: AbortController;
  /** While its file streams: stops it at the transfer deadline. */
  stopStream: (() => void) | null;
};

export type ExportDeskOptions = {
  dir: string;
  /** Other folders counted in the shared 20 GB (the downloads' tmp folder). */
  alsoCount?: readonly string[];
  gather: (member: ExportMember, token: string | null) => Promise<ExportGathered>;
  storage: { base: string; fetch: ExportFetch };
  now?: () => number;
  log?: (line: string) => void;
  /** For a check: free bytes on the folder's drive, and smaller limits. */
  freeBytes?: (dir: string) => number;
  zipMax?: number;
  uploadMax?: number;
  minFree?: number;
  capBytes?: number;
  buildMs?: number;
  transferMs?: number;
  keepMs?: number;
  orphanMs?: number;
  /** For a check: no timers of its own (it calls `stopOrphans` and the deadlines by hand). */
  noTimer?: boolean;
};

/** The drive's free bytes for this process, as `statfs` says. A folder that can't be asked counts as full. */
export function driveFreeBytes(dir: string): number {
  try {
    const drive = statfsSync(/* turbopackIgnore: true */ dir);
    return Number(drive.bavail) * Number(drive.bsize);
  } catch {
    return 0;
  }
}

function flatBytes(dir: string): number {
  let total = 0;
  try {
    for (const name of readdirSync(/* turbopackIgnore: true */ dir)) {
      try {
        const info = statSync(join(/* turbopackIgnore: true */ dir, name));
        if (info.isFile()) total += info.size;
        else if (info.isDirectory()) total += flatBytes(join(/* turbopackIgnore: true */ dir, name));
      } catch {
        // Gone while counting.
      }
    }
  } catch {
    return 0;
  }
  return total;
}

const EXPORT_NAME = /^[A-Za-z0-9_-]{32}\.(part|zip)$/;

/**
 * Start-up (instrumentation.ts) and every sweep: deletes export files older than `keepMs`, unless `keep` names their job.
 * Only names the desk itself writes are touched.
 */
export function sweepExportFolder(dir: string, now: number = Date.now(), keepMs: number = EXPORT_KEEP_MS, keep: (id: string) => boolean = () => false): number {
  let removed = 0;
  let names: string[] = [];
  try {
    names = readdirSync(/* turbopackIgnore: true */ dir);
  } catch {
    return 0;
  }
  for (const name of names) {
    if (!EXPORT_NAME.test(name) || keep(name.split('.')[0])) continue;
    try {
      const file = join(/* turbopackIgnore: true */ dir, name);
      if (now - statSync(file).mtimeMs > keepMs) {
        rmSync(file, { force: true });
        removed += 1;
      }
    } catch {
      // In use or gone: the next sweep tries again.
    }
  }
  return removed;
}

export function exportFileName(now: number): string {
  return `debaser-export-${new Date(now).toISOString().slice(0, 10)}.zip`;
}

function readme(now: number, leftOut: readonly ExportLeftOut[], failed: ExportGathered['failed'], capped: readonly string[], browser: boolean): string {
  const lines = [
    'DEBASER: YOUR THINGS',
    `MADE ${new Date(now).toISOString().slice(0, 16).replace('T', ' ')} (UTC).`,
    '',
    'OPEN-ME.html LISTS EVERYTHING IN ONE PAGE: OPEN IT IN ANY BROWSER, OFFLINE.',
    'data/my-things.json HOLDS EVERYTHING YOU MADE HERE AND WHAT THE SITE KEEPS ABOUT YOU, AS PLAIN DATA.',
    'THE FOLDERS HOLD THE ORIGINAL FILES YOU UPLOADED.',
    '',
    'LEFT OUT, AND WHY:',
    ...LEFT_OUT.map((line) => `- ${line}`),
    browser
      ? `- ${BROWSER_ONLY.map((each) => each.title).join(' AND ')}: ONLY THIS BROWSER'S COPY IS IN THE FILE; OTHER BROWSERS' COPIES ARE NOT.`
      : `- ${BROWSER_ONLY.map((each) => each.title).join(' AND ')}: KEPT ONLY IN YOUR BROWSER, AND NOT SENT THIS TIME.`,
  ];
  if (failed.length > 0) lines.push('', 'COULD NOT BE READ THIS TIME (PRESS AGAIN ANOTHER DAY):', ...failed.map((each) => `- ${each.message}`));
  if (capped.length > 0) lines.push('', 'TOO MANY TO HOLD, SO ONLY THE FIRST 200000 ARE IN THE FILE:', ...capped.map((part) => `- ${part}`));
  if (leftOut.length > 0) lines.push('', 'FILES NOT IN THE ZIP:', ...leftOut.map((each) => `- ${each.part} ${each.id}: ${each.why}`));
  return `${lines.join('\r\n')}\r\n`;
}

class ShortOfRoom extends Error {}

export function makeExportDesk(options: ExportDeskOptions) {
  const { dir } = options;
  const now = options.now ?? Date.now;
  const log = options.log ?? ((line: string) => console.error(`[export] ${line}`));
  const freeBytes = options.freeBytes ?? driveFreeBytes;
  const zipMax = options.zipMax ?? ZIP_MAX_BYTES;
  const uploadMax = options.uploadMax ?? EXPORT_UPLOAD_MAX;
  const minFree = options.minFree ?? EXPORT_MIN_FREE;
  const capBytes = options.capBytes ?? EXPORT_FOLDER_CAP;
  const buildMs = options.buildMs ?? EXPORT_BUILD_MS;
  const transferMs = options.transferMs ?? EXPORT_TRANSFER_MS;
  const keepMs = options.keepMs ?? EXPORT_KEEP_MS;
  const orphanMs = options.orphanMs ?? EXPORT_ORPHAN_MS;

  const jobs = new Map<string, Job>();
  /** The member's sign-in, for the build's reads only: deleted in `finally` when the build ends. */
  const tokens = new Map<string, string | null>();
  /** What the pressing browser sent of its own (reading pace, DOWNLOADS list): the member's own, for their file only. */
  const browserCopies = new Map<string, unknown>();
  /** When each account last read its file to the end (the once-a-day rule). */
  const delivered = new Map<string, number>();
  /** When each account started its builds in the last hour. */
  const starts = new Map<string, number[]>();
  let orphanTimer: ReturnType<typeof setInterval> | null = null;

  const filesOf = (id: string) => [`${id}.part`, `${id}.zip`].map((name) => join(/* turbopackIgnore: true */ dir, name));
  const removeFilesOf = (id: string) => {
    for (const file of filesOf(id)) rmSync(file, { force: true });
  };

  function sweep(): void {
    const at = now();
    for (const [id, job] of jobs) {
      if (job.state === 'working' || job.stopStream !== null) continue;
      if (job.finishedAt !== null && at - job.finishedAt > keepMs) {
        jobs.delete(id);
        removeFilesOf(id);
      }
    }
    // A job this desk still holds is the loop above's to end (its files go with it): the folder sweep takes only leftovers.
    sweepExportFolder(dir, at, keepMs, (id) => jobs.has(id));
    for (const [userId, time] of delivered) if (at - time >= EXPORT_DAY_MS) delivered.delete(userId);
    for (const [userId, times] of starts) {
      const recent = times.filter((time) => at - time < 3_600_000);
      if (recent.length === 0) starts.delete(userId);
      else starts.set(userId, recent);
    }
  }

  function stopOrphans(): boolean {
    let stopped = false;
    let working = 0;
    for (const job of jobs.values()) {
      if (job.state !== 'working') continue;
      if (now() - job.seenAt > orphanMs && !job.controller.signal.aborted) {
        job.controller.abort('nobody watching');
        log('export stopped: no page asked for it');
        stopped = true;
      } else working += 1;
    }
    if (working === 0 && orphanTimer !== null) {
      clearInterval(orphanTimer);
      orphanTimer = null;
    }
    return stopped;
  }

  function roomProblem(): string | null {
    const free = freeBytes(dir);
    // Under 10 GB now, or a full-size zip would take it there.
    if (free < minFree || free - zipMax < minFree) return SHORT_OF_ROOM;
    let held = flatBytes(dir);
    for (const other of options.alsoCount ?? []) held += flatBytes(other);
    if (held >= capBytes) return EXPORT_FULL;
    return null;
  }

  async function build(job: Job, member: ExportMember): Promise<void> {
    const part = filesOf(job.id)[0];
    const signal = job.controller.signal;
    let zip: ZipStream | null = null;
    const deadline = options.noTimer === true ? null : setTimeout(() => job.controller.abort('deadline'), buildMs);
    deadline?.unref?.();
    try {
      job.words = 'GATHERING YOUR THINGS';
      const gathered = await options.gather(member, tokens.get(job.id) ?? null);
      // Read once: the token is not needed again.
      tokens.delete(job.id);
      signal.throwIfAborted();
      const { files, leftOut } = exportFiles(gathered, options.storage.base);
      zip = await openZipStream(part, zipMax);
      for (const [index, file] of files.entries()) {
        signal.throwIfAborted();
        job.words = `ZIPPING ${index + 1} OF ${files.length} ${files.length === 1 ? 'UPLOAD' : 'UPLOADS'}`;
        job.percent = Math.floor((index / Math.max(1, files.length)) * 100);
        // The push-2 add 3, again before every upload: what the zip may still grow by must leave 10 GB free.
        if (freeBytes(dir) - Math.max(0, zipMax - zip.written()) < minFree) throw new ShortOfRoom();
        let answer: Response;
        try {
          answer = await options.storage.fetch(file.url, signal);
        } catch {
          signal.throwIfAborted();
          leftOut.push({ part: file.part, id: file.id, why: "IT COULDN'T BE FETCHED JUST NOW." });
          continue;
        }
        const length = Number(answer.headers.get('content-length') ?? '0');
        if (!answer.ok || answer.body === null || length > uploadMax) {
          await answer.body?.cancel().catch(() => undefined);
          leftOut.push({ part: file.part, id: file.id, why: answer.ok ? 'TOO BIG FOR THE FILE.' : "IT COULDN'T BE FETCHED JUST NOW." });
          continue;
        }
        try {
          await zip.addStream(file.name, Readable.fromWeb(answer.body as unknown as NodeWebStream<Uint8Array>), uploadMax, signal);
        } catch (failure) {
          signal.throwIfAborted();
          leftOut.push({ part: file.part, id: file.id, why: failure instanceof ZipEntryTooBig ? 'TOO BIG FOR THE FILE.' : "IT COULDN'T BE FETCHED JUST NOW." });
        }
      }
      job.words = 'WRITING THE ZIP';
      const browser = browserCopies.get(job.id);
      await zip.addText('data/my-things.json', JSON.stringify({ made: new Date(now()).toISOString(), ...gathered, ...(browser === undefined ? {} : { browser }), leftOutFiles: leftOut }, null, 1));
      await zip.addText('OPEN-ME.html', exportPage({ gathered, made: now(), files: files.filter((f) => !leftOut.some((l) => l.part === f.part && l.id === f.id)), leftOut, browser }));
      await zip.addText('README.txt', readme(now(), leftOut, gathered.failed, gathered.capped, browser !== undefined));
      signal.throwIfAborted();
      const size = await zip.close();
      zip = null;
      const done = filesOf(job.id)[1];
      renameSync(part, done);
      if (!jobs.has(job.id)) {
        rmSync(done, { force: true });
        return;
      }
      job.file = done;
      job.size = size;
      job.state = 'ready';
      job.words = 'READY';
      job.percent = 100;
    } catch (failure) {
      await zip?.abandon();
      removeFilesOf(job.id);
      job.state = 'failed';
      const reason = String(signal.reason ?? '');
      job.words = failure instanceof ShortOfRoom ? SHORT_OF_ROOM : signal.aborted ? (reason === 'deadline' ? EXPORT_TOO_LONG : EXPORT_STOPPED) : EXPORT_FAILED;
      // A fixed word only: the failure's own text may carry an address.
      log(`export failed: ${failure instanceof ShortOfRoom ? 'short of room' : signal.aborted ? reason || 'stopped' : 'build error'}`);
    } finally {
      if (deadline !== null) clearTimeout(deadline);
      tokens.delete(job.id);
      browserCopies.delete(job.id);
      job.finishedAt = now();
    }
  }

  mkdirSync(/* turbopackIgnore: true */ dir, { recursive: true });
  sweep();

  return {
    /** Starts this member's export: its number, or the words why not. `token` is their sign-in (null on the mock). */
    start(userId: string, token: string | null, browser?: unknown): { id: string } | { refused: string } {
      sweep();
      const at = now();
      const last = delivered.get(userId);
      if (last !== undefined && at - last < EXPORT_DAY_MS) return { refused: onceADay(at, last) };
      let building = 0;
      for (const job of jobs.values()) {
        if (job.userId === userId && (job.state === 'working' || job.state === 'ready' || job.stopStream !== null)) return { refused: EXPORT_YOURS_BUSY };
        if (job.state === 'working') building += 1;
      }
      if ((starts.get(userId) ?? []).length >= EXPORT_BUILDS_PER_HOUR) return { refused: EXPORT_HOURLY };
      if (building > 0) return { refused: EXPORT_BUSY };
      const room = roomProblem();
      if (room !== null) return { refused: room };
      const id = randomBytes(24).toString('base64url');
      const job: Job = { id, userId, state: 'working', words: 'STARTING', percent: null, file: null, size: 0, finishedAt: null, seenAt: at, controller: new AbortController(), stopStream: null };
      jobs.set(id, job);
      tokens.set(id, token);
      if (browser !== undefined) browserCopies.set(id, browser);
      starts.set(userId, [...(starts.get(userId) ?? []), at]);
      if (orphanTimer === null && options.noTimer !== true) {
        orphanTimer = setInterval(stopOrphans, 5_000);
        orphanTimer.unref?.();
      }
      void build(job, { id: userId, anonymous: false });
      return { id };
    },
    stop(userId: string, id: string): boolean {
      const job = jobs.get(id);
      if (job === undefined || job.userId !== userId || job.state !== 'working') return false;
      job.controller.abort('stopped');
      return true;
    },
    stopOrphans,
    view(userId: string, id: string): ExportView | null {
      sweep();
      const job = jobs.get(id);
      if (job === undefined || job.userId !== userId) return null;
      job.seenAt = now();
      if (job.state === 'working') return { state: 'working', words: job.words, percent: job.percent };
      if (job.state === 'failed') return { state: 'failed', words: job.words };
      if (job.state === 'handed') return { state: 'handed' };
      return { state: 'ready' };
    },
    /**
     * The finished zip as a download, once, for the account that made it. However its transfer ends the file is deleted;
     * only the last byte read counts the day (option A). `transferMs` after this, a transfer still going is stopped.
     */
    open(userId: string, id: string): ExportDownload | null {
      const job = jobs.get(id);
      if (job === undefined || job.userId !== userId || job.state !== 'ready' || job.file === null) return null;
      const file = job.file;
      job.state = 'handed';
      job.file = null;
      job.finishedAt = now();
      const handle = createReadStream(/* turbopackIgnore: true */ file);
      const pieces = handle[Symbol.asyncIterator]();
      let ended = false;
      let timer: ReturnType<typeof setTimeout> | null = null;
      const end = (full: boolean) => {
        if (ended) return;
        ended = true;
        if (timer !== null) clearTimeout(timer);
        handle.destroy();
        rmSync(file, { force: true });
        job.stopStream = null;
        job.finishedAt = now();
        if (full) delivered.set(userId, now());
      };
      let stream: ReadableStreamDefaultController<Uint8Array> | null = null;
      const body = new ReadableStream<Uint8Array>(
        {
          start(controller) {
            stream = controller;
          },
          async pull(controller) {
            try {
              const next = await pieces.next();
              if (ended) return;
              if (next.done) {
                // The last byte has been read: now, and only now, the day is counted.
                end(true);
                controller.close();
              } else controller.enqueue(new Uint8Array(next.value as Buffer));
            } catch (failure) {
              end(false);
              controller.error(failure);
            }
          },
          cancel() {
            end(false);
          },
        },
        { highWaterMark: 0 },
      );
      job.stopStream = () => {
        if (ended) return;
        end(false);
        stream?.error(new Error('transfer deadline'));
      };
      if (options.noTimer !== true) {
        timer = setTimeout(() => job.stopStream?.(), transferMs);
        timer.unref?.();
      }
      return { body, length: job.size, extension: 'zip', type: 'application/zip' };
    },
    /** For a check: the transfer deadline, now. */
    endTransfers(): number {
      let stopped = 0;
      for (const job of jobs.values()) {
        if (job.stopStream !== null) {
          job.stopStream();
          stopped += 1;
        }
      }
      return stopped;
    },
    sweep,
    /** For a check: what the desk holds (never the tokens themselves). */
    counts() {
      let working = 0;
      for (const job of jobs.values()) if (job.state === 'working') working += 1;
      return { jobs: jobs.size, working, tokens: tokens.size, delivered: delivered.size };
    },
    /** For a check: the jobs as JSON would show them. */
    snapshot(): string {
      return JSON.stringify([...jobs.values()].map(({ controller: _c, stopStream: _s, ...rest }) => rest));
    },
  };
}

export type ExportDesk = ReturnType<typeof makeExportDesk>;
