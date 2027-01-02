import type { WholeMade } from './whole-body';

/**
 * THE WHOLE, KEPT: what the helper (`whole.worker.ts`) has made ready of a universe is laid by in the browser, so that it is fetched and made once and is there at once the next time. Some 90 MB each, so only the `MOST` last ones stay; where the browser has no
 * room or keeps nothing (a private window), it is made anew each time, as if this file were not there.
 */
/** Another number whenever `matterOf` or `strew` make something else of the same file: else an old one would be shown for good. (`Temp/check-omega-whole.cjs`, claim `keep`, holds it against their code.) */
export const MADE = { as: 1, of: '670be23da5b2 balls,count,dots,gap,grow,home,n,off,pieces,side,step,which' };
const MOST = 2;
const STORE = 'made';
type Kept = { key: string; at: number; made: WholeMade };

const opened = (): Promise<IDBDatabase> =>
  new Promise((done, refused) => {
    const ask = indexedDB.open('omega-whole', 1);
    ask.onupgradeneeded = () => void ask.result.createObjectStore(STORE, { keyPath: 'key' });
    ask.onsuccess = () => done(ask.result);
    ask.onerror = () => refused(ask.error);
    ask.onblocked = () => refused(new Error('another page holds it'));
  });
function answered<T>(ask: IDBRequest<T>): Promise<T> {
  return new Promise((done, refused) => {
    ask.onsuccess = () => done(ask.result);
    ask.onerror = () => refused(ask.error);
  });
}
/** One universe's own name: its file's address says which and of which making, and then how it was made ready. */
export const keyOfMade = (url: string, wants: string): string => `${new URL(url).pathname} ${wants} ${MADE.as}`;

/** What was laid by under this name, if it is there. */
export async function kept(key: string): Promise<WholeMade | null> {
  try {
    const shelf = await opened();
    try {
      const found = (await answered(shelf.transaction(STORE).objectStore(STORE).get(key))) as Kept | undefined;
      return found?.made ?? null;
    } finally {
      shelf.close();
    }
  } catch {
    return null;
  }
}
/** Laid by, and all but the last few let go of. (It is copied the moment this is called: what is handed on afterwards may be given away.) */
export async function keep(key: string, made: WholeMade): Promise<void> {
  try {
    const shelf = await opened();
    try {
      const store = shelf.transaction(STORE, 'readwrite').objectStore(STORE);
      await answered(store.put({ key, at: Date.now(), made } satisfies Kept));
      const names = (await answered(shelf.transaction(STORE).objectStore(STORE).getAllKeys())) as string[];
      if (names.length <= MOST) return;
      // (Each is large: they are looked at one after another, and only for how old they are.)
      const ages: { name: string; at: number }[] = [];
      for (const name of names) ages.push({ name, at: ((await answered(shelf.transaction(STORE).objectStore(STORE).get(name))) as Kept | undefined)?.at ?? 0 });
      ages.sort((a, b) => b.at - a.at);
      for (const { name } of ages.slice(MOST)) await answered(shelf.transaction(STORE, 'readwrite').objectStore(STORE).delete(name));
    } finally {
      shelf.close();
    }
  } catch {
    /* no room, or not allowed: made anew the next time */
  }
}
