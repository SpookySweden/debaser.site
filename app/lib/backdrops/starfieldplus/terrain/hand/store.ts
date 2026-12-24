/**
 * THE HAND's store: which strokes a world has had, one shape and two versions. In memory, for the checks (several windows, their news as late as you like); and in
 * this browser (IndexedDB, and a BroadcastChannel so that two windows share). Nothing leaves the machine. A third for everybody comes later, behind the same shape,
 * and waits for Luke's own yes: it would be a table.
 */
import type { Kept } from './past';
import { packStroke, readStroke, sameStroke, type Stroke, type StrokeId } from './stroke';
import { readWell, type Well } from './well';

/** What another window did. */
export type News = { world: string; add?: Stroke; gone?: StrokeId[]; well?: Well };
export type HandStore = {
  /** Who somebody is here: a number, the same in all of this browser's windows. */
  who(): Promise<number>;
  strokesOf(world: string): Promise<Stroke[]>;
  add(world: string, stroke: Stroke): Promise<void>;
  /** These never were. */
  undo(world: string, ids: StrokeId[]): Promise<void>;
  /** Told what other windows do, till the function it gives back is called. */
  watch(hear: (news: News) => void): () => void;
  /** The land as it was last worked out, so that coming back is quick. */
  landOf(world: string): Promise<Kept | null>;
  keepLand(world: string, land: Kept | null): Promise<void>;
  well(): Promise<Well | null>;
  keepWell(well: Well): Promise<void>;
};

/** In memory. Each `open` is a window; `late(news, window)` says how many ms later that window hears it, `wait` is the clock it waits by. */
export function memoryStore(late: (from: number, to: number) => number = () => 0, wait: (f: () => void, ms: number) => void = (f, ms) => void setTimeout(f, ms)): { open: (who?: number) => HandStore; kept: Map<string, number[][]> } {
  const kept = new Map<string, number[][]>();
  const lands = new Map<string, Kept>();
  const wells = new Map<number, Well>();
  const windows: ((news: News) => void)[][] = [];
  const open = (who = 1): HandStore => {
    const me = windows.push([]) - 1;
    const tell = (news: News): void => windows.forEach((list, to) => {
      if (to !== me) wait(() => list.forEach((hear) => hear(news)), late(me, to));
    });
    const of = (world: string): number[][] => kept.get(world) ?? [];
    return {
      who: async () => who,
      strokesOf: async (world) => of(world).map(readStroke).filter((s) => s !== null),
      add: async (world, stroke) => {
        kept.set(world, [...of(world), packStroke(stroke)]);
        tell({ world, add: stroke });
      },
      undo: async (world, ids) => {
        kept.set(world, of(world).filter((raw) => { const s = readStroke(raw); return s !== null && !ids.some((id) => sameStroke(s, id)); }));
        tell({ world, gone: ids });
      },
      watch: (hear) => {
        windows[me].push(hear);
        return () => void windows[me].splice(windows[me].indexOf(hear), 1);
      },
      landOf: async (world) => lands.get(world) ?? null,
      keepLand: async (world, land) => void (land === null ? lands.delete(world) : lands.set(world, land)),
      well: async () => wells.get(who) ?? null,
      keepWell: async (well) => {
        wells.set(who, well);
        tell({ world: '', well });
      },
    };
  };
  return { open, kept };
}

const DB = 'debaser-cyclical-hand';
const TABLES = ['strokes', 'lands', 'small'] as const;
type Table = (typeof TABLES)[number];
const CHANNEL = 'debaser-cyclical-hand';

/** One piece of work in one table; `none` where the browser keeps nothing (a private window, a full disk): the hand works then too, for as long as the page is open. */
function inTable<T>(name: Table, write: boolean, none: T, work: (table: IDBObjectStore, give: (value: T) => void) => void): Promise<T> {
  return new Promise((done) => {
    let value = none;
    try {
      const request = indexedDB.open(DB, 1);
      request.onupgradeneeded = () => TABLES.forEach((t) => request.result.createObjectStore(t));
      request.onerror = () => done(none);
      request.onblocked = () => done(none);
      request.onsuccess = () => {
        const db = request.result;
        const end = (): void => {
          db.close();
          done(value);
        };
        try {
          const all = db.transaction(name, write ? 'readwrite' : 'readonly');
          all.oncomplete = end;
          all.onerror = end;
          all.onabort = end;
          work(all.objectStore(name), (v) => (value = v));
        } catch {
          end();
        }
      };
    } catch {
      done(none);
    }
  });
}
const placeOf = (world: string, [who, n]: StrokeId): string => `${world}|${who}.${n}`;
const allOf = (world: string): IDBKeyRange => IDBKeyRange.bound(`${world}|`, `${world}|\uffff`);

/** In this browser. What comes in by the channel is read as carefully as what was kept: another version of the site may be open in the other window. */
export function browserStore(): HandStore {
  const channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel(CHANNEL);
  // (In Node, for the checks: a channel does not hold the process up.)
  (channel as unknown as { unref?: () => void } | null)?.unref?.();
  return {
    who: () => inTable<number>('small', true, 0, (table, give) => {
      const get = table.get('who');
      get.onsuccess = () => {
        if (Number.isSafeInteger(get.result)) return give(get.result as number);
        const drawn = crypto.getRandomValues(new Uint32Array(1))[0];
        table.put(drawn, 'who');
        give(drawn);
      };
    }),
    strokesOf: (world) => inTable<Stroke[]>('strokes', false, [], (table, give) => {
      const get = table.getAll(allOf(world));
      get.onsuccess = () => give(get.result.map(readStroke).filter((s) => s !== null));
    }),
    add: async (world, stroke) => {
      const raw = packStroke(stroke);
      await inTable('strokes', true, undefined, (table) => void table.put(raw, placeOf(world, [stroke.who, stroke.n])));
      channel?.postMessage({ world, add: raw });
    },
    undo: async (world, ids) => {
      await inTable('strokes', true, undefined, (table) => ids.forEach((id) => table.delete(placeOf(world, id))));
      channel?.postMessage({ world, gone: ids });
    },
    watch: (hear) => {
      const on = (e: MessageEvent): void => {
        const raw = e.data as Record<string, unknown> | null;
        if (raw === null || typeof raw !== 'object' || typeof raw.world !== 'string') return;
        const add = raw.add === undefined ? undefined : readStroke(raw.add);
        const gone = Array.isArray(raw.gone) ? raw.gone.filter((id): id is [number, number] => Array.isArray(id) && id.length === 2 && id.every(Number.isSafeInteger)) : undefined;
        const well = raw.well === undefined ? undefined : readWell(raw.well);
        hear({ world: raw.world, ...(add ? { add } : {}), ...(gone ? { gone } : {}), ...(well ? { well } : {}) });
      };
      channel?.addEventListener('message', on);
      return () => channel?.removeEventListener('message', on);
    },
    landOf: (world) => inTable<Kept | null>('lands', false, null, (table, give) => {
      const get = table.get(world);
      get.onsuccess = () => give((get.result as Kept | undefined) ?? null);
    }),
    keepLand: (world, land) => inTable('lands', true, undefined, (table) => void (land === null ? table.delete(world) : table.put(land, world))),
    well: () => inTable<Well | null>('small', false, null, (table, give) => {
      const get = table.get('well');
      get.onsuccess = () => give(readWell(get.result));
    }),
    keepWell: async (well) => {
      await inTable('small', true, undefined, (table) => void table.put(well, 'well'));
      channel?.postMessage({ world: '', well });
    },
  };
}
/** The page's store: the browser's, or memory where there is none. */
export const HAND_STORE: { of: () => HandStore } = { of: () => (typeof indexedDB === 'undefined' ? memoryStore().open() : browserStore()) };
