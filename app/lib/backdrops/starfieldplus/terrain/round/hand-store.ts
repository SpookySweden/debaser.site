/**
 * WHAT HANDS HAVE DONE, KEPT: which strokes a world has had, so that a lake is there tomorrow. In memory, for checks; and in this browser alone (IndexedDB). Nothing leaves the machine, and there is no table for everybody: that would need its own yes.
 *
 * A stroke is whole numbers (`packed`), and it is ROUNDED TO THEM BEFORE IT IS DONE (`rounded`), so the one that comes back tomorrow is the very same stroke and makes the same land and the same lake to the last bit.
 */
import { landNumber } from '../grown/land-number';
import type { Stroke } from './hand';

/** Centimetres, and milliseconds of the world's clock. x, y, r, deep, rock, when (under nought: not told). */
export type Packed = [number, number, number, number, number, number];
const CM = 100;
export const packed = (s: Stroke): Packed => [Math.round(s.x * CM), Math.round(s.y * CM), Math.round(s.r * CM), Math.round(s.deep * CM), s.rock === true ? 1 : 0, s.at === undefined ? -1 : Math.max(0, Math.round(s.at * 1000))];
export function unpacked(p: unknown): Stroke | null {
  if (!Array.isArray(p) || p.length !== 6 || !p.every((v) => Number.isSafeInteger(v))) return null; const [x, y, r, deep, rock, at] = p as Packed; if (r <= 0) return null;
  return { x: x / CM, y: y / CM, r: r / CM, deep: deep / CM, ...(rock === 1 ? { rock: true as const } : {}), ...(at >= 0 ? { at: at / 1000 } : {}) };
}
export const rounded = (s: Stroke): Stroke => unpacked(packed(s)) as Stroke;
export const sameStroke = (a: Stroke, b: Stroke): boolean => packed(a).join() === packed(b).join();

/** `place`: the world and the frame the strokes are told in. */
export type HandStore = { read(place: string): Promise<Stroke[]>; add(place: string, s: Stroke): Promise<void>; remove(place: string, s: Stroke): Promise<void> };
export function memoryHandStore(): HandStore {
  const all = new Map<string, Packed[]>(), of = (p: string): Packed[] => all.get(p) ?? [];
  return { read: async (p) => of(p).map(unpacked).filter((s) => s !== null), add: async (p, s) => void all.set(p, [...of(p), packed(s)]), remove: async (p, s) => { const L = of(p), k = L.findIndex((o) => o.join() === packed(s).join()); if (k >= 0) all.set(p, L.filter((_, i) => i !== k)); } };
}
const DB = 'debaser-hand-on-the-land', TABLE = 'strokes';
/** Where the browser keeps nothing (a private window, a full disk) the hand works all the same, for as long as the page is open. */
export function browserHandStore(): HandStore {
  const work = <T>(write: boolean, none: T, f: (t: IDBObjectStore, give: (v: T) => void) => void): Promise<T> => new Promise((done) => {
    let out = none; try {
      const ask = indexedDB.open(DB, 1); ask.onupgradeneeded = () => { ask.result.createObjectStore(TABLE); }; ask.onerror = ask.onblocked = () => done(none);
      ask.onsuccess = () => { const db = ask.result, end = (): void => { db.close(); done(out); }; try { const all = db.transaction(TABLE, write ? 'readwrite' : 'readonly'); all.oncomplete = end; all.onerror = all.onabort = end; f(all.objectStore(TABLE), (v) => { out = v; }); } catch { end(); } };
    } catch { done(none); }
  });
  /** (A stroke is so many metres from a place: on another land it would lie elsewhere. So each land has its own; the first keeps the name it had.) */
  const named = (place: string): string => (landNumber() === 1 ? place : `${place}@${landNumber()}`);
  const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
  /** (Read and written in one transaction, so two windows lose nothing of each other's.) */
  const change = (place: string, f: (L: unknown[]) => unknown[]): Promise<void> => work<void>(true, undefined, (t) => { const had = t.get(named(place)); had.onsuccess = () => { t.put(f(list(had.result)), named(place)); }; });
  return {
    read: (place) => work<Stroke[]>(false, [], (t, give) => { const had = t.get(named(place)); had.onsuccess = () => give(list(had.result).map(unpacked).filter((s) => s !== null)); }),
    add: (place, s) => change(place, (L) => [...L, packed(s)]),
    remove: (place, s) => change(place, (L) => { const k = L.findIndex((o) => Array.isArray(o) && o.join() === packed(s).join()); return L.filter((_, i) => i !== k); }),
  };
}
