import type { Home } from './home-arrival';
import { open } from './omega-atlas';

/**
 * HOME ARRIVAL's store (LIFE-LAYER.md §15.2, card 1b): the home picked (HOME's system and planet, the layout version it was
 * picked in), its name and its colour, kept in THIS browser only. Nobody else sees them and nothing leaves the machine
 * (Q13, Luke 2026-12-12: "only you see the name until the shared store"; the coordinator, the same day: "home-store stays
 * mock + browser storage only ... Keep the store's interface so a Supabase version can slot in later").
 *
 * Two versions behind one shape: `mockHomeStore` (memory, for the checks) and `browserHomeStore` (OMEGA's own IndexedDB,
 * `debaser-cyclical`, beside the atlas, under the key `home-pick`: the database stays at version 1, so an open tab on older
 * code never meets a version it cannot open). A shared store (the HOMES table, with Luke's OK, after the SHARED SPINE card)
 * is a third version of this same shape.
 */
export type HomeStore = {
  /** The kept home, or null. */
  load(): Promise<Home | null>;
  /** Keeps `home` in place of the one before. */
  save(home: Home): Promise<void>;
  /** Forgets it. */
  clear(): Promise<void>;
};

/** The key the browser's version keeps the pick under, in OMEGA's database's one table. */
export const HOME_KEY = 'home-pick';

/** A kept value as a home, or null when it is not one (an old or broken entry is read as none, never guessed at). */
export function asHome(raw: unknown): Home | null {
  if (raw === null || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const whole = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0;
  if (!whole(r.system) || !whole(r.planet) || !whole(r.layout) || !whole(r.colour) || typeof r.name !== 'string') return null;
  return { system: r.system, planet: r.planet, layout: r.layout, name: r.name, colour: r.colour };
}

/** In memory: the checks' store, and the page's where there is no IndexedDB. */
export function mockHomeStore(start: Home | null = null): HomeStore {
  let kept: Home | null = start === null ? null : { ...start };
  return {
    load: async () => (kept === null ? null : { ...kept }),
    save: async (home) => {
      kept = { ...home };
    },
    clear: async () => {
      kept = null;
    },
  };
}

/** In this browser's OMEGA database. A failure to open reads as nothing kept and saves nothing. */
export function browserHomeStore(): HomeStore {
  return {
    load: () =>
      new Promise((done) => {
        open((table, close) => {
          if (table === null) return done(null);
          const get = table.get(HOME_KEY);
          get.onsuccess = () => {
            done(asHome(get.result));
            close();
          };
          get.onerror = () => {
            done(null);
            close();
          };
        }, false);
      }),
    save: (home) =>
      new Promise((done) => {
        open((table, close) => {
          if (table === null) return done();
          table.transaction.oncomplete = () => {
            close();
            done();
          };
          table.transaction.onerror = () => {
            close();
            done();
          };
          table.put({ ...home }, HOME_KEY);
        }, true);
      }),
    clear: () =>
      new Promise((done) => {
        open((table, close) => {
          if (table === null) return done();
          table.transaction.oncomplete = () => {
            close();
            done();
          };
          table.transaction.onerror = () => {
            close();
            done();
          };
          table.delete(HOME_KEY);
        }, true);
      }),
  };
}

/** The page's store: the browser's where there is IndexedDB, else memory. Swappable for the checks and a later shared store. */
export const HOME_STORE: { of: () => HomeStore } = {
  of: () => (typeof indexedDB === 'undefined' ? mockHomeStore() : browserHomeStore()),
};
