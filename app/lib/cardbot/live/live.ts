'use client';

/**
 * LIVE on the page (SPEC-cardbot.md, push 2): finds this account's kept logs folder, starts the reader on its own thread
 * while the CARDBOT window is open (whichever tab is showing), and hands the window what the reader says. The presses
 * (CONNECT LOGS FOLDER, RECONNECT, FORGET) live here, on the page, because only a press may ask the browser for leave.
 */
import { useEffect, useSyncExternalStore } from 'react';
import type { MatchView } from '../hearthstone/events';
import type { LiveStatus } from './connection';
import { foldersCanBePicked, forgetFolder, keepFolder, keptFolder, mayRead, pickFolder, type LogsFolder } from './folder';
import { heldFinished } from './keeper';
import type { FinishedMatch, FromReader, ToReader } from './reader';
import { startReaderWorker } from './workers';

export type LiveView = {
  status: LiveStatus;
  /** Lines read and refused reads tried again since the reader started (shown small, and read by the drive). */
  lines: number;
  refused: number;
  /** The newest match in the log (push 3). */
  match: MatchView | null;
  /**
   * Push 4: the matches this reader has seen finish, oldest first (the newest FINISHED_HELD), for the page to keep. A match
   * named again (a new reader reads the whole log) replaces its earlier entry; the repository keeps each one once.
   */
  finished: FinishedMatch[];
};

const FIRST: LiveView = { status: { kind: 'looking' }, lines: 0, refused: 0, match: null, finished: [] };
let view = FIRST;
const listeners = new Set<() => void>();
const set = (next: Partial<LiveView>): void => {
  view = { ...view, ...next };
  for (const listener of listeners) listener();
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

let key: string | null = null;
let folder: LogsFolder | null = null;
let worker: Worker | null = null;

function stopReading(): void {
  worker?.terminate();
  worker = null;
}

function follow(picked: LogsFolder): void {
  stopReading();
  folder = picked;
  worker = startReaderWorker();
  if (worker === null) {
    set({ status: { kind: 'no-reader', picked: picked.name } });
    return;
  }
  // `finished` is kept across readers on purpose: a match the page hasn't kept yet isn't dropped by a reconnect.
  set({ status: { kind: 'starting', picked: picked.name }, lines: 0, refused: 0, match: null });
  worker.onmessage = (event: MessageEvent<FromReader>) =>
    set({
      status: event.data.status,
      lines: event.data.lines,
      refused: event.data.refused,
      match: event.data.match,
      finished: heldFinished(view.finished, event.data.finished ?? []),
    });
  worker.onerror = () => set({ status: { kind: 'no-reader', picked: picked.name } });
  worker.postMessage({ type: 'follow', folder: picked, picked: picked.name } as unknown as ToReader);
}

async function begin(nextKey: string): Promise<void> {
  key = nextKey;
  folder = null;
  stopReading();
  if (!foldersCanBePicked()) {
    set({ status: { kind: 'unsupported' } });
    return;
  }
  set({ status: { kind: 'looking' } });
  const kept = await keptFolder(nextKey);
  if (key !== nextKey) return;
  if (kept === null) {
    set({ status: { kind: 'none' } });
    return;
  }
  folder = kept;
  if (await mayRead(kept, false)) {
    if (key === nextKey) follow(kept);
  } else if (key === nextKey) {
    set({ status: { kind: 'ask', picked: kept.name } });
  }
}

/** CONNECT LOGS FOLDER: the picker, then the folder kept for this account and read at once. */
export async function connectLogsFolder(): Promise<void> {
  if (key === null) return;
  const picked = await pickFolder();
  if (picked === null || key === null) return;
  await keepFolder(key, picked);
  follow(picked);
}

/** RECONNECT: the browser asked for a press before reading the kept folder again. */
export async function reconnectLogsFolder(): Promise<void> {
  // The folder in hand, not read from storage first: the browser's leave must be asked while the press is fresh.
  const kept = folder ?? (key === null ? null : await keptFolder(key));
  if (kept === null) {
    set({ status: { kind: 'none' } });
    return;
  }
  if (await mayRead(kept, true)) follow(kept);
  else set({ status: { kind: 'ask', picked: kept.name } });
}

/** FORGET FOLDER: stops reading and lets go of the folder for this account in this browser. */
export async function forgetLogsFolder(): Promise<void> {
  stopReading();
  folder = null;
  if (key !== null) await forgetFolder(key);
  set({ status: { kind: 'none' }, lines: 0, refused: 0, match: null });
}

/**
 * Reads the logs while the window that calls it is open. `accountKey` is null while the sign-in is still being found (then
 * nothing starts), else `folderKey(...)`.
 */
export function useLiveReader(accountKey: string | null): LiveView {
  useEffect(() => {
    if (accountKey === null) return;
    void begin(accountKey);
    return () => {
      key = null;
      folder = null;
      stopReading();
      set(FIRST);
    };
  }, [accountKey]);
  return useSyncExternalStore(subscribe, () => view, () => FIRST);
}
