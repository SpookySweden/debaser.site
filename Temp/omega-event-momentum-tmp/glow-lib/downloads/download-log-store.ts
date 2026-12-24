import { keptSessionAccount, readKept, writeKept } from '../kept/kept';
import { DOWNLOAD_LOG_NAME, DOWNLOAD_LOG_VERSION, addLine, cleanList, removeLine, type DownloadLine } from './download-log';

/**
 * The DOWNLOADS list as this browser keeps it (SPEC-downloads-playlists.md part 4: "in this browser only (idb-keyval,
 * already installed), under the signed-in account's id"). Kept through KEPT (`app/lib/kept/kept.ts`), so it follows
 * KEPT's three rules: another account's list reads as nothing, only the account signed in at that moment writes, and a
 * sign-out forgets it (the coordinator's default for KEPT, 2026-12-01). Signed out there is no list.
 *
 * One small store read by the window and the shelf only, as the window slots are: a line added re-renders those, not the
 * page.
 */

export type DownloadLogSnapshot = { account: string | null; lines: readonly DownloadLine[] };

const EMPTY: DownloadLogSnapshot = { account: null, lines: [] };
let snapshot: DownloadLogSnapshot = EMPTY;
const listeners = new Set<() => void>();
let loading: { account: string; done: Promise<void> } | null = null;

function emit(next: DownloadLogSnapshot): void {
  snapshot = next;
  for (const listener of listeners) listener();
}

export const downloadLogState = (): DownloadLogSnapshot => snapshot;
export const downloadLogServerState = (): DownloadLogSnapshot => EMPTY;

export function subscribeToDownloadLog(listener: () => void): () => void {
  listeners.add(listener);
  void loadDownloadLog(keptSessionAccount());
  return () => {
    listeners.delete(listener);
  };
}

/** Reads that account's list (once), or empties the store for nobody (`null`, `guest`). */
export function loadDownloadLog(account: string | null): Promise<void> {
  if (account === null || account === 'guest') {
    loading = null;
    if (snapshot !== EMPTY) emit(EMPTY);
    return Promise.resolve();
  }
  if (snapshot.account === account) return Promise.resolve();
  if (loading?.account === account) return loading.done;
  const done = (async () => {
    const kept = await readKept<unknown>(account, DOWNLOAD_LOG_NAME, DOWNLOAD_LOG_VERSION);
    if (loading?.account !== account) return;
    loading = null;
    emit({ account, lines: cleanList(kept?.data) });
  })();
  loading = { account, done };
  return done;
}

async function change(edit: (lines: readonly DownloadLine[]) => DownloadLine[]): Promise<void> {
  const account = keptSessionAccount();
  if (account === null || account === 'guest') return;
  await loadDownloadLog(account);
  if (snapshot.account !== account) return;
  const lines = edit(snapshot.lines);
  emit({ account, lines });
  await writeKept(account, DOWNLOAD_LOG_NAME, DOWNLOAD_LOG_VERSION, lines);
}

/** Puts a line on top; `replaces` is the line a FETCH AGAIN came from, which it takes the place of. */
export function logDownload(line: DownloadLine, replaces?: string): Promise<void> {
  return change((lines) => addLine(replaces === undefined ? lines : removeLine(lines, replaces), line));
}

/**
 * Changes one line where it stands (a job moving on, or ending). `keep` writes the list to this browser too: a job's
 * start and end are kept, its every step only shown, so storage isn't written once a second.
 */
export async function updateLine(id: string, edit: (line: DownloadLine) => DownloadLine, keep: boolean): Promise<void> {
  const swap = (lines: readonly DownloadLine[]) => lines.map((line) => (line.id === id ? edit(line) : line));
  if (keep) return change(swap);
  const account = keptSessionAccount();
  if (account === null || account === 'guest' || snapshot.account !== account || !snapshot.lines.some((line) => line.id === id)) return;
  emit({ account, lines: swap(snapshot.lines) });
}

/** Clears one line from the list (never the file on the computer). */
export function forgetDownload(id: string): Promise<void> {
  return change((lines) => removeLine(lines, id));
}

/** Clears the whole list (never a file on the computer). */
export function clearDownloads(): Promise<void> {
  return change(() => []);
}
