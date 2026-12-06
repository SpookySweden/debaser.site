'use client';

/**
 * CARDBOT's picked logs folder (SPEC-cardbot.md, push 2; B1): kept where the browser keeps such things, in an IndexedDB
 * store of its own keyed by account, the way `app/lib/seeing/extension-store.ts` keeps the extension's folder. It is not
 * in KEPT, so a sign-out doesn't drop it and signing back in finds it again; another account in the same browser has its
 * own key and sees none. Read only: CARDBOT never writes into the folder.
 *
 * The browser decides when a press is needed again: `queryPermission` says so without asking, and only a press calls
 * `requestPermission`. Nothing here leaves the browser.
 */

export type LogsFolder = FileSystemDirectoryHandle & {
  queryPermission?: (how: { mode: 'read' }) => Promise<PermissionState>;
  requestPermission?: (how: { mode: 'read' }) => Promise<PermissionState>;
};

const DB = 'debaser-cardbot';
const STORE = 'logs-folder';

function shelf<T>(mode: IDBTransactionMode, act: (store: IDBObjectStore) => IDBRequest<T>): Promise<T | null> {
  return new Promise((done) => {
    const request = typeof indexedDB === 'undefined' ? null : indexedDB.open(DB, 1);
    if (request === null) return done(null);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onerror = request.onblocked = () => done(null);
    request.onsuccess = () => {
      const transaction = request.result.transaction(STORE, mode);
      const asked = act(transaction.objectStore(STORE));
      transaction.oncomplete = () => {
        request.result.close();
        done(asked.result ?? null);
      };
      transaction.onerror = transaction.onabort = () => {
        request.result.close();
        done(null);
      };
    };
  });
}

/** The key a folder is kept under: the account's id, or one shared key for signed-out use of this browser. */
export const folderKey = (accountId: string | null): string => (accountId === null ? 'signed-out' : `account:${accountId}`);

export const foldersCanBePicked = (): boolean => typeof window !== 'undefined' && 'showDirectoryPicker' in window;

export const keptFolder = (key: string): Promise<LogsFolder | null> => shelf('readonly', (store) => store.get(key) as IDBRequest<LogsFolder>);

export async function keepFolder(key: string, folder: LogsFolder): Promise<void> {
  await shelf('readwrite', (store) => store.put(folder, key));
}

export async function forgetFolder(key: string): Promise<void> {
  await shelf('readwrite', (store) => store.delete(key));
}

/** The folder picker, read only. Null when closed without a pick. */
export async function pickFolder(): Promise<LogsFolder | null> {
  const pick = (window as typeof window & { showDirectoryPicker?: (how: { id: string; mode: 'read' }) => Promise<LogsFolder> }).showDirectoryPicker;
  if (pick === undefined) return null;
  try {
    return await pick.call(window, { id: 'debaser-cardbot-logs', mode: 'read' });
  } catch {
    return null;
  }
}

/** Whether the folder may be read now. `press`: this comes from a press, so the browser may ask. */
export async function mayRead(folder: LogsFolder, press: boolean): Promise<boolean> {
  let permission = await folder.queryPermission?.({ mode: 'read' }).catch(() => null);
  // A browser without the call reads a folder it handed over as long as the page lives.
  if (permission === undefined) return true;
  if (permission !== 'granted' && press) permission = await folder.requestPermission?.({ mode: 'read' }).catch(() => null);
  return permission === 'granted';
}
