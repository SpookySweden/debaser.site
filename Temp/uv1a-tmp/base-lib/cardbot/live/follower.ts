/**
 * Follows Hearthstone's Power.log as the game writes it (SPEC-cardbot.md, push 2; checks A1 and A2).
 *
 * The picked folder holds one folder per launch of the game (`Hearthstone_2026_12_06_09_12_50`), each with its own
 * Power.log; the newest is the one being written. Each tick:
 * - lists the picked folder and takes the newest launch folder (an older layout with Power.log straight in the picked
 *   folder works too). A new launch folder starts the reading again from its first byte;
 * - takes a FRESH snapshot of Power.log (`getFile()`) and reads it from the saved byte offset to its end at once, in
 *   pieces of `chunk` bytes. Chrome refuses a read from a snapshot the game has written to since it was taken, so a
 *   failed read is tried again on a new snapshot after about 100, 300 and 900 ms; a tick that still fails is normal and
 *   says nothing: the next tick goes on from the same offset, so nothing is lost, only late (A2);
 * - starts again from the first byte when the file is shorter than the offset or its first bytes changed (the game
 *   cut it and began a new one).
 * Woken late (a covered or minimised window), it reads everything since the offset in one go (A1). Lines go to
 * `onLine` as they are found and are not kept here; only the piece being read and a half line are ever held.
 *
 * The folder types are the parts of the browser's file handles it uses, so the checks can hand it a folder of their
 * own in Node.
 */
import { LineSplitter } from './lines';

export type FileLike = { size: number; slice(start: number, end: number): { arrayBuffer(): Promise<ArrayBuffer> } };
export type FileHandleLike = { kind: 'file'; name: string; getFile(): Promise<FileLike> };
export type FolderLike = {
  kind: 'directory';
  name: string;
  values(): AsyncIterable<FileHandleLike | FolderLike>;
  getDirectoryHandle(name: string): Promise<FolderLike>;
  getFileHandle(name: string): Promise<FileHandleLike>;
};

export const LOG_NAME = 'Power.log';
/** One launch of the game: `Hearthstone_` and its start, year to second. */
export const LAUNCH_FOLDER = /^Hearthstone_(\d{4})_(\d{2})_(\d{2})_(\d{2})_(\d{2})_(\d{2})$/;
/** How much of the file is read and decoded at a time: all the follower ever holds, with one half line. */
export const CHUNK = 512 * 1024;
/** Waits before each new try of a refused read (A2). */
export const RETRY_WAITS = [100, 300, 900];
/** The first bytes of the file, kept to tell a file the game started again from the one being followed. */
const HEAD = 64;

export type ReadState =
  /** No launch folder and no Power.log in the picked folder. */
  | { kind: 'empty' }
  /** The newest launch folder has no Power.log: the setup's log.config isn't in place for that launch. */
  | { kind: 'no-log'; folder: string }
  | { kind: 'reading'; folder: string; size: number }
  /** The picked folder can't be listed: `denied`, the browser wants a press again; `gone`, it isn't there any more. */
  | { kind: 'unreadable'; reason: 'denied' | 'gone' };

export type Tick = {
  state: ReadState;
  /** Bytes read this tick. */
  read: number;
  /** Reads refused this tick (each tried again), and whether the tick gave up for now after the last wait. */
  refused: number;
  gaveUp: boolean;
  /** The reading began again from the first byte this tick (a new launch folder, or the file cut and restarted). */
  restarted: boolean;
};

export type FollowerOptions = {
  /** Told before the first line of a new reading: whatever was half-read belongs to a file that is gone. */
  onRestart?: () => void;
  chunk?: number;
  wait?: (ms: number) => Promise<void>;
  retryWaits?: number[];
};

const sleep = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

function errorName(error: unknown): string {
  return typeof error === 'object' && error !== null && 'name' in error ? String((error as { name: unknown }).name) : '';
}

function sameBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

export class LogFollower {
  /** The launch folder being read (`''`: Power.log straight in the picked folder), and how far into its Power.log. */
  folder: string | null = null;
  offset = 0;
  /** The newest launch folder's name, whatever is being read. */
  newest: string | null = null;
  /** The longest string held at once over the whole run (Add 1: never more than a piece and a half line). */
  largestKept = 0;
  private head: Uint8Array | null = null;
  private splitter: LineSplitter;
  private readonly chunk: number;
  private readonly wait: (ms: number) => Promise<void>;
  private readonly retryWaits: number[];

  constructor(
    private readonly root: FolderLike,
    private readonly onLine: (line: string) => void,
    private readonly options: FollowerOptions = {},
  ) {
    this.splitter = new LineSplitter(onLine);
    this.chunk = options.chunk ?? CHUNK;
    this.wait = options.wait ?? sleep;
    this.retryWaits = options.retryWaits ?? RETRY_WAITS;
  }

  private restart(folder: string | null): void {
    this.largestKept = Math.max(this.largestKept, this.splitter.largestKept);
    this.folder = folder;
    this.offset = 0;
    this.head = null;
    this.splitter = new LineSplitter(this.onLine);
    this.options.onRestart?.();
  }

  /** The newest launch folder in the picked folder, or null; throws what the browser throws when it can't list it. */
  private async newestLaunch(): Promise<string | null> {
    let newest: string | null = null;
    for await (const entry of this.root.values()) {
      if (entry.kind === 'directory' && LAUNCH_FOLDER.test(entry.name) && (newest === null || entry.name > newest)) newest = entry.name;
    }
    return newest;
  }

  private async logIn(folder: string): Promise<FileHandleLike | null> {
    try {
      const dir = folder === '' ? this.root : await this.root.getDirectoryHandle(folder);
      return await dir.getFileHandle(LOG_NAME);
    } catch (error) {
      if (errorName(error) === 'NotFoundError' || errorName(error) === 'TypeMismatchError') return null;
      throw error;
    }
  }

  async tick(): Promise<Tick> {
    const result: Tick = { state: { kind: 'empty' }, read: 0, refused: 0, gaveUp: false, restarted: false };
    let newest: string | null;
    let handle: FileHandleLike | null;
    try {
      newest = await this.newestLaunch();
      this.newest = newest;
      const folder = newest ?? '';
      if (folder !== this.folder) {
        this.restart(folder);
        result.restarted = true;
      }
      handle = await this.logIn(folder);
    } catch (error) {
      result.state = { kind: 'unreadable', reason: errorName(error) === 'NotAllowedError' || errorName(error) === 'SecurityError' ? 'denied' : 'gone' };
      return result;
    }
    if (handle === null) {
      result.state = newest === null ? { kind: 'empty' } : { kind: 'no-log', folder: newest };
      return result;
    }

    for (let attempt = 0; ; attempt++) {
      try {
        const size = await this.readToEnd(handle, result);
        result.state = { kind: 'reading', folder: this.folder ?? '', size };
        break;
      } catch (error) {
        result.refused += 1;
        if (errorName(error) === 'NotAllowedError' || errorName(error) === 'SecurityError') {
          result.state = { kind: 'unreadable', reason: 'denied' };
          return result;
        }
        if (attempt >= this.retryWaits.length) {
          result.gaveUp = true;
          result.state = { kind: 'reading', folder: this.folder ?? '', size: this.offset };
          break;
        }
        await this.wait(this.retryWaits[attempt]);
      }
    }
    this.largestKept = Math.max(this.largestKept, this.splitter.largestKept);
    return result;
  }

  /** One fresh snapshot, read from the offset to its end. Returns the snapshot's size. */
  private async readToEnd(handle: FileHandleLike, result: Tick): Promise<number> {
    const file = await handle.getFile();
    if (file.size < this.offset) {
      this.restart(this.folder);
      result.restarted = true;
    } else if (this.offset > 0 && this.head !== null) {
      const now = new Uint8Array(await file.slice(0, this.head.length).arrayBuffer());
      if (!sameBytes(now, this.head)) {
        this.restart(this.folder);
        result.restarted = true;
      }
    }
    while (this.offset < file.size) {
      const end = Math.min(file.size, this.offset + this.chunk);
      const bytes = new Uint8Array(await file.slice(this.offset, end).arrayBuffer());
      if (this.offset === 0) this.head = bytes.slice(0, HEAD);
      this.splitter.push(bytes);
      result.read += bytes.length;
      this.offset = end;
    }
    return file.size;
  }
}
