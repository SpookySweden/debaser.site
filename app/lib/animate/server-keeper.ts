/**
 * Keeping the open project on the server (push 5). The browser saves on every change as before (SAVED IN THIS BROWSER); this makes a server version
 * when `serverSaveDue` says so (a minute after the last, once the pen rests 2 s, or after 3 minutes of steady drawing), on KEEP THIS
 * VERSION and Ctrl+S (KEPT), and when the page is hidden (best effort). Each version is built from what the browser has just saved, so the
 * browser copy always lands first. This browser remembers, for each drawing, the server version it last saved or opened: when the server's
 * newest is another one, somebody drew on in another browser, so nothing is sent until the person picks OPEN IT or STAY HERE. A NEARLY FULL or failing server leaves the browser copy and tries again in 10 minutes.
 */
import { formatStamp } from '../forum/format';
import { getEngine } from './engine';
import { paletteKeeper } from './palette-sync';
import { planeFile } from './planes';
import { CopyMemory, serverSaveDue } from './server-copy';
import { SERVER_WORDS, type AnimateServerRepository, type ServerProject, type ServerVersion } from './server-repository';
import { keepAside, keepOrLetGo, projectFileFromServer, saveToServer } from './server-sync';
import { getMeta, readFile, setMeta } from './storage';
import { useStudio } from './store';
import type { Project } from './types';

const RETRY_MS = 10 * 60_000;

/** What this browser knows of a drawing on the server: whose copy, and the versions it saved or opened (two while a save is being finished). */
type Known = { owner: string; versions: string[] };
const knownKey = (localId: string) => `server:${localId}`;

const readersOf = (id: string) => ({
  plane: (key: string) => readFile(id, planeFile(key)),
  asset: (assetId: string) => readFile(id, `assets/${assetId}`),
});

class ServerKeeper {
  private repo: AnimateServerRepository | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private unsubscribe: (() => void) | null = null;
  private changedAt: number | null = null;
  private firstChangeAt: number | null = null;
  private lastServerAt = 0;
  private projectId: string | null = null;
  private busy: Promise<boolean> | null = null;
  private retryAt = 0;
  private known: string[] = [];
  /** What this visit has already read of the open drawing: a minute's save on a long film reads one drawing, not all of them. */
  private memory = new CopyMemory();
  private newer: { project: ServerProject; version: ServerVersion } | null = null;
  private reading: Promise<void> = Promise.resolve();

  /** Who is signed in decides this: a door, null (signed in, but not for this person yet), or 'signedOut'. */
  start(repo: AnimateServerRepository | null, signedIn: boolean): void {
    this.stop();
    if (repo === null) {
      useStudio.setState({ serverState: signedIn ? 'off' : 'signedOut', serverKeptAt: null });
      return;
    }
    this.repo = repo;
    this.projectId = useStudio.getState().project.id;
    this.known = [];
    this.newer = null;
    this.memory = new CopyMemory();
    useStudio.setState({ serverState: 'waiting', serverKeptAt: null });
    this.unsubscribe = useStudio.subscribe((state, previous) => {
      if (state.project === previous.project) return;
      const now = Date.now();
      if (state.project.id !== this.projectId) {
        // Another project opened: its own clock, and its own newest version.
        this.projectId = state.project.id;
        this.changedAt = null;
        this.firstChangeAt = null;
        this.lastServerAt = 0;
        this.known = [];
        this.newer = null;
        this.memory = new CopyMemory();
        useStudio.setState({ serverState: 'waiting', serverKeptAt: null });
        this.reading = this.readNewest();
        return;
      }
      this.changedAt = now;
      this.firstChangeAt ??= now;
    });
    this.timer = setInterval(() => this.tick(), 1000);
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', this.onHidden);
    this.reading = this.readNewest();
    void paletteKeeper.start(repo);
  }

  stop(): void {
    paletteKeeper.stop();
    if (this.timer !== null) clearInterval(this.timer);
    this.timer = null;
    this.unsubscribe?.();
    this.unsubscribe = null;
    if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', this.onHidden);
    this.repo = null;
  }

  get door(): AnimateServerRepository | null {
    return this.repo;
  }

  private onHidden = () => {
    if (document.visibilityState === 'hidden' && this.changedAt !== null && this.changedAt > this.lastServerAt) void this.keep(false);
  };

  /** Remembered in this browser, so the next visit knows them too. A browser that keeps nothing asks again next time. */
  private async remember(localId: string, owner: string, versions: string[]): Promise<void> {
    if (this.projectId === localId) this.known = versions;
    await setMeta(knownKey(localId), { owner, versions } satisfies Known).catch(() => undefined);
  }

  /** The newest server version of the open project, for the status line: this browser's own, or newer work from another one. */
  private async readNewest(): Promise<void> {
    const repo = this.repo;
    const id = this.projectId;
    if (repo === null || id === null) return;
    const known = await getMeta<Known>(knownKey(id)).catch(() => null);
    if (this.repo !== repo || this.projectId !== id) return;
    if (this.known.length === 0 && known !== null && known.owner === repo.owner) this.known = known.versions;
    const found = await repo.projectOf(id);
    if (!found.ok || found.value === null || this.repo !== repo || this.projectId !== id) return;
    const row = found.value;
    const versions = await repo.listVersions(row.id);
    if (!versions.ok || this.repo !== repo || this.projectId !== id) return;
    const head = versions.value.find((v) => v.id === row.headVersion);
    if (head === undefined) return;
    this.lastServerAt = Date.parse(head.createdAt);
    this.newer = this.known.includes(head.id) ? null : { project: row, version: head };
    useStudio.setState({ serverState: this.newer === null ? 'kept' : 'newer', serverKeptAt: this.lastServerAt });
  }

  private tick(): void {
    if (this.repo === null || this.busy !== null || this.newer !== null) return;
    const now = Date.now();
    if (now < this.retryAt) return;
    if (getEngine().live !== null) return; // The pen is down.
    if (serverSaveDue({ changedAt: this.changedAt, firstChangeAt: this.firstChangeAt, lastServerAt: this.lastServerAt, penAt: this.changedAt ?? 0 }, now)) void this.keep(false);
  }

  /** A server version now. `kept`: KEEP THIS VERSION and Ctrl+S; it never falls out. True when it landed. */
  keep(kept: boolean): Promise<boolean> {
    if (this.busy !== null) return this.busy.then(() => this.keep(kept));
    const repo = this.repo;
    if (repo === null) return Promise.resolve(false);
    return this.alone(() => this.run(repo, kept));
  }

  /** One thing with the server at a time. */
  private alone(work: () => Promise<boolean>): Promise<boolean> {
    this.busy = work().finally(() => {
      this.busy = null;
    });
    return this.busy;
  }

  /** OPEN IT: what is here is put beside it on the server first, then the newer work opens in its place, as the same drawing. */
  openNewer(): Promise<boolean> {
    if (this.busy !== null) return this.busy.then(() => this.openNewer());
    const repo = this.repo;
    if (repo === null || this.newer === null) return Promise.resolve(false);
    return this.alone(async () => {
      const engine = getEngine();
      await engine.autosave();
      const { project } = engine;
      const trouble = (why: string) => {
        engine.notify(why, true);
        return false;
      };
      if (engine.needsSaving()) return trouble(SERVER_WORDS.failed);
      engine.notify('FETCHING FROM THE SERVER...');
      // Asked again: it may have moved on since the page said so.
      const now = await this.versionsOf(project.id);
      const head = now?.versions.find((v) => v.id === now.project.headVersion);
      if (now === null || head === undefined) return trouble(SERVER_WORDS.failed);
      const file = await projectFileFromServer(repo, head);
      if (!file.ok) return trouble(file.why);
      const aside = await keepAside(repo, now.project, project, readersOf(project.id), this.known);
      if (!aside.ok) return trouble(aside.why);
      if (engine.project !== project) return trouble('YOU DREW ON MEANWHILE, SO NOTHING WAS OPENED. PRESS IT AGAIN.');
      if (!(await engine.openOver(file.value))) return false;
      this.memory = new CopyMemory();
      await this.remember(project.id, repo.owner, [head.id]);
      this.newer = null;
      this.changedAt = null;
      this.firstChangeAt = null;
      this.lastServerAt = Date.parse(head.createdAt);
      useStudio.setState({ serverState: 'kept', serverKeptAt: this.lastServerAt });
      engine.notify(aside.value ? 'OPENED. WHAT YOU HAD HERE IS KEPT AS AN OLDER VERSION.' : 'OPENED');
      return true;
    });
  }

  /** STAY HERE: the other version is KEPT, so it never falls out, and this browser's work becomes the newest. */
  async stayHere(): Promise<boolean> {
    if (this.busy !== null) await this.busy;
    const repo = this.repo;
    const newer = this.newer;
    if (repo === null || newer === null) return false;
    const kept = await this.alone(async () => {
      const done = await repo.keepVersion(newer.version.id, true);
      if (!done.ok) {
        getEngine().notify(done.why, true);
        return false;
      }
      await this.remember(newer.project.localId, repo.owner, [newer.version.id]);
      this.newer = null;
      return true;
    });
    return kept ? this.keep(false) : false;
  }

  /** KEEP or UNKEEP one version; why not, in words, or null when done. */
  async setKept(version: ServerVersion, kept: boolean): Promise<string | null> {
    const repo = this.repo;
    if (repo === null) return null;
    const done = await keepOrLetGo(repo, version, kept);
    return done.ok ? null : done.why;
  }

  private async run(repo: AnimateServerRepository, kept: boolean): Promise<boolean> {
    const engine = getEngine();
    // Which version this browser knows comes first, or its own last save would look like somebody else's.
    await this.reading;
    if (this.newer !== null) {
      if (kept) engine.notify(SERVER_WORDS.newer, true);
      return false;
    }
    const started = Date.now();
    useStudio.setState({ serverState: 'saving' });
    // The browser copy first: the server version is built from it.
    await engine.autosave();
    if (engine.needsSaving()) {
      useStudio.setState({ serverState: 'failed' });
      this.retryAt = Date.now() + 15_000;
      return false;
    }
    const project: Project = engine.project;
    const known = this.known;
    const saved = await saveToServer(repo, project, readersOf(project.id), {
      kept,
      now: started,
      memory: this.memory,
      knows: (version) => known.includes(version),
      // Both, until it is done: a page closed in between must know its own save next time.
      onPointing: (version) => this.remember(project.id, repo.owner, [...known, version]),
    });
    if (saved.ok) await this.remember(project.id, repo.owner, [saved.value.version.id]);
    if (this.repo !== repo) return false;
    if (!saved.ok && saved.why === SERVER_WORDS.newer) {
      if (this.projectId !== project.id) return false;
      this.known = known;
      this.reading = this.readNewest();
      await this.reading;
      if (useStudio.getState().serverState === 'saving') useStudio.setState({ serverState: 'waiting' });
      return false;
    }
    if (!saved.ok) {
      const full = saved.why === SERVER_WORDS.full;
      // A guest, or signed out or in as someone else in another tab: said on the status line, no notice.
      const signedOut = saved.why === SERVER_WORDS.signedOut;
      useStudio.setState({ serverState: signedOut ? 'signedOut' : full ? 'full' : 'failed' });
      this.retryAt = Date.now() + RETRY_MS;
      if (signedOut) return false;
      engine.notify(full ? SERVER_WORDS.full : SERVER_WORDS.failed, true);
      return false;
    }
    this.retryAt = 0;
    this.lastServerAt = started;
    if (this.changedAt !== null && this.changedAt <= started) {
      this.changedAt = null;
      this.firstChangeAt = null;
    }
    if (project.id === useStudio.getState().project.id) useStudio.setState({ serverState: 'kept', serverKeptAt: started });
    return true;
  }

  /** This project's server versions, newest first, and its row. */
  async versionsOf(localId: string): Promise<{ project: ServerProject; versions: ServerVersion[] } | null> {
    const repo = this.repo;
    if (repo === null) return null;
    const rows = await repo.listProjects();
    if (!rows.ok) return null;
    const row = rows.value.find((p) => p.localId === localId);
    if (row === undefined) return null;
    const versions = await repo.listVersions(row.id);
    return versions.ok ? { project: row, versions: versions.value } : null;
  }

  /**
   * A server version opens as a project of its own; the open one stays as it is. In a browser that hasn't got the project it keeps the
   * project's own id, so its saves go on in the same server project; where the browser has it, it opens as a copy.
   */
  async open(version: ServerVersion, localId: string): Promise<void> {
    const repo = this.repo;
    if (repo === null) return;
    const engine = getEngine();
    engine.notify('FETCHING FROM THE SERVER...');
    const file = await projectFileFromServer(repo, version);
    if (!file.ok) {
      engine.notify(file.why, true);
      return;
    }
    const here = (await engine.listProjects()).some((row) => row.id === localId);
    if (!here) await this.remember(localId, repo.owner, [version.id]);
    await engine.openFile(file.value, here ? undefined : localId);
  }

  /** Every project this person keeps on the server, newest first. */
  async projects(): Promise<ServerProject[] | null> {
    const rows = await this.repo?.listProjects();
    return rows?.ok ? rows.value.filter((row) => row.binnedAt === null) : null;
  }
}

export const serverKeeper = new ServerKeeper();

/**
 * Where the browser's own copy is, in words that can't be taken for the server's ("SAVED HERE" was, on 2026-12-24: he read it as
 * kept on the server while nothing had got there). `serverWords` follows it with the server's half.
 */
export const BROWSER_SAVED = 'SAVED IN THIS BROWSER';

/** The status line's words for the server copy. Empty when server keeping is off for this person. */
export function serverWords(state: string, keptAt: number | null): string {
  if (state === 'signedOut') return SERVER_WORDS.signedOut;
  if (state === 'saving') return 'KEEPING IT ON THE SERVER...';
  if (state === 'newer' && keptAt !== null) return `NEWER ON THE SERVER, ${formatStamp(new Date(keptAt).toISOString())}`;
  if (state === 'full') return 'SERVER NEARLY FULL';
  if (state === 'failed') return 'NOT ON THE SERVER YET';
  if (state === 'kept' && keptAt !== null) return `KEPT ON THE SERVER ${formatStamp(new Date(keptAt).toISOString())}`;
  if (state === 'waiting') return 'NOT ON THE SERVER YET';
  return '';
}

