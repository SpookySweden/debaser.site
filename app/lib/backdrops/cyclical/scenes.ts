import type { Look } from '../starfieldplus/edits';
import type { BodyInit } from './nbody';

/** An added body as a scene keeps it: `nbody.ts`'s, with how it is drawn (its tone and heat). */
/** `held` and `moonOf` (MOON HOLD, `scene-live.ts`): the system a taken body is of, and a held moon's planet's place in the list; `part` (BODY EDITOR B6): which body of it. BODY EDITOR B10: `rail`, the orbit it is still on beside one set loose (its ten numbers, then the time on it and what it and the one it goes round weighed), and `round`, that one's place in the list; `look`, how it was set to look. */
export type SavedBody = BodyInit & { tone?: number; heat?: number; held?: number; moonOf?: number; part?: number; rail?: number[]; round?: number; look?: Look };
/** How many numbers a `rail` is. */
export const RAIL_NUMBERS = 13;

/**
 * PORTABLE: SCENES (SPEC-starfield-3, "Saving", push 7). A sandbox setup (knob values, the clock, the bodies the visitor added,
 * which galaxy) saved in THIS browser and loaded later. Pure: no DOM, no engine, no Math.random, no clock read (`savedAt` and
 * `now` come in as arguments), inputs never mutated. Only the IndexedDB backend touches the browser, and only when asked.
 *
 * Where scenes live: IndexedDB, in CYCLICAL's own database `debaser-cyclical-scenes` (NOT `debaser-starfieldplus`, STARFIELDPLUS's
 * atlas, and NOT `debaser-cyclical`: `omega-atlas.ts` opens that one at version 1 with its own table only, so a second table
 * could never be added there without raising the version and breaking the atlas's open). Never the 4096-byte account row: an
 * account copy would be a database change. `fitsRow` says whether a scene would fit the row anyway, for that future copy.
 *
 * The text form (`encodeScene` / `decodeScene`) is JSON with a tag (`k`) and a version (`v`), so a text from another
 * background or another version is refused. Numbers round-trip exactly (JSON prints the shortest text that reads back to the
 * same double); `-0` is carried as `{"$n":"-0"}`; NaN and Infinity are refused (they have no text form).
 */

export type Scene = {
  v: 1;
  name: string;
  savedAt: number;
  knobs: Record<string, unknown>;
  /** `t`: the moment; `rate`: the speed against LIVE (0 paused); `pace`: world seconds a real second, on a pace clock only. */
  clock: { t: number; rate: number; pace?: number };
  bodies: SavedBody[];
  galaxy: number | null;
  /** The rest of what the sky holds (`scene-live.ts`'s `SceneSky`, which checks it): plain data, kept as it is; null for none. */
  sky: unknown;
};

/** The tag in a scene's text: another background's saved text carries another tag and is refused. */
export const SCENE_TAG = 'cyclical-scene';
export const SCENE_VERSION = 1;
/** The most bodies one scene keeps: as many as a galaxy may hold (`MOST_FREE_EVER`, powers.ts). */
export const MAX_BODIES = 2000;
/** The most knob keys one scene keeps, and how deep a knob value may nest. */
export const MAX_KNOBS = 200;
export const MAX_DEPTH = 6;
/** The IndexedDB cap on one scene's text, in characters (about 1 MB: 2,000 bodies are some 450,000): bigger is refused by save and by decode. */
export const MAX_TEXT = 1_000_000;
/** The most scenes the store holds; saving a new name beyond it is refused (replacing one is not). */
export const MAX_SCENES = 50;
/** The most the account's row is let grow to. The same number as `ROW_ROOM` in `../store.ts` (the check holds them equal). */
export const SCENE_ROW_ROOM = 3400;
export const NAME_MAX = 24;
/** Allowed in a name, after upper-casing: letters A-Z, digits, space, hyphen, underscore, dot. */
export const NAME_CHARS = 'A-Z 0-9 space - _ .';
export const DEFAULT_DB = 'debaser-cyclical-scenes';
export const DEFAULT_STORE = 'scenes';

const MINUS_ZERO = '-0';

/** A name as it is kept and shown: upper-cased, only the allowed characters, spaces trimmed and joined, at most 24. null if nothing is left. */
export function cleanName(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const s = raw
    .toUpperCase()
    .replace(/[^A-Z0-9 _.-]/g, '')
    .replace(/ +/g, ' ')
    .trim()
    .slice(0, NAME_MAX)
    .trim();
  return s === '' ? null : s;
}

const isNum = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);
const isPlain = (o: unknown): o is Record<string, unknown> => typeof o === 'object' && o !== null && !Array.isArray(o);

/** A deep copy of a JSON-plain value (finite numbers, strings, booleans, null, arrays, plain objects), or undefined if it is not one. */
function copyValue(x: unknown, depth: number): unknown {
  if (x === null || typeof x === 'string' || typeof x === 'boolean') return x;
  if (typeof x === 'number') return Number.isFinite(x) ? x : undefined;
  if (depth >= MAX_DEPTH) return undefined;
  if (Array.isArray(x)) {
    const out: unknown[] = [];
    for (let i = 0; i < x.length; i += 1) {
      const c = copyValue(x[i], depth + 1);
      if (c === undefined) return undefined;
      out.push(c);
    }
    return out;
  }
  if (isPlain(x)) {
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(x)) {
      if (key === '__proto__') continue;
      const c = copyValue(x[key], depth + 1);
      if (c === undefined) return undefined;
      out[key] = c;
    }
    return out;
  }
  return undefined;
}

const BODY_REQUIRED = ['x', 'y', 'z', 'm'] as const;
const BODY_OPTIONAL = ['kind', 'vx', 'vy', 'vz', 'r', 'tag', 'tone', 'heat', 'held', 'moonOf', 'part', 'round'] as const;

function copyBody(b: unknown): SavedBody | null {
  if (!isPlain(b)) return null;
  const out: Record<string, number> = {};
  for (const key of BODY_REQUIRED) {
    const v = b[key];
    if (!isNum(v)) return null;
    out[key] = v;
  }
  for (const key of BODY_OPTIONAL) {
    const v = b[key];
    if (v === undefined) continue;
    if (!isNum(v)) return null;
    out[key] = v;
  }
  const body = out as unknown as SavedBody;
  if (b.rail !== undefined) {
    if (!Array.isArray(b.rail) || b.rail.length !== RAIL_NUMBERS || !b.rail.every(isNum)) return null;
    body.rail = [...b.rail];
  }
  if (b.look !== undefined) {
    const look = copyValue(b.look, 0);
    if (!isPlain(look)) return null;
    body.look = look as Look;
  }
  return body;
}

/** The scene, checked and copied (fresh objects, only known fields, name cleaned), or null if any part is wrong. Never throws. */
export function cleanScene(s: unknown): Scene | null {
  try {
    if (!isPlain(s) || s.v !== SCENE_VERSION) return null;
    const name = cleanName(s.name);
    if (name === null || !isNum(s.savedAt)) return null;
    if (!isPlain(s.knobs) || Object.keys(s.knobs).length > MAX_KNOBS) return null;
    const knobs = copyValue(s.knobs, 0);
    if (!isPlain(knobs)) return null;
    if (!isPlain(s.clock) || !isNum(s.clock.t) || !isNum(s.clock.rate)) return null;
    if (!Array.isArray(s.bodies) || s.bodies.length > MAX_BODIES) return null;
    const bodies: SavedBody[] = [];
    for (let i = 0; i < s.bodies.length; i += 1) {
      const b = copyBody(s.bodies[i]);
      if (b === null) return null;
      bodies.push(b);
    }
    if (s.galaxy !== null && !isNum(s.galaxy)) return null;
    const sky = s.sky === undefined ? null : copyValue(s.sky, 0);
    if (sky === undefined) return null;
    const pace: { pace?: number } = isNum(s.clock.pace) && s.clock.pace > 0 ? { pace: s.clock.pace as number } : {}; // (Said in full: the checks' own compiles are less strict, and took it for unknown.)
    return { v: 1, name, savedAt: s.savedAt, knobs, clock: { t: s.clock.t, rate: s.clock.rate, ...pace }, bodies, galaxy: s.galaxy, sky };
  } catch {
    return null;
  }
}

/** The scene as text. A scene that is not valid (NaN, a missing part) gives '', which `decodeScene` refuses; `save` checks first. */
export function encodeScene(s: Scene): string {
  const c = cleanScene(s);
  if (c === null) return '';
  const body = c;
  return JSON.stringify(
    { k: SCENE_TAG, v: SCENE_VERSION, name: body.name, savedAt: body.savedAt, knobs: body.knobs, clock: body.clock, bodies: body.bodies, galaxy: body.galaxy, sky: body.sky },
    (_key, value: unknown) => (typeof value === 'number' && Object.is(value, -0) ? { $n: MINUS_ZERO } : value),
  );
}

/** Text from `encodeScene` back to a scene; anything else (junk, truncated, wrong tag or version, too big) gives null. Never throws. */
export function decodeScene(text: unknown): Scene | null {
  try {
    if (typeof text !== 'string' || text.length > MAX_TEXT) return null;
    const raw: unknown = JSON.parse(text, (_key, value: unknown) =>
      isPlain(value) && Object.keys(value).length === 1 && value.$n === MINUS_ZERO ? -0 : value,
    );
    if (!isPlain(raw) || raw.k !== SCENE_TAG) return null;
    return cleanScene(raw);
  } catch {
    return null;
  }
}

/** How long the scene's text is, in characters: measured as `store.ts` measures a row (`JSON.stringify(row).length`). */
export function sceneBytes(s: Scene): number {
  return encodeScene(s).length;
}

/** Whether the scene's text fits the account's row (3400), for a future account copy only. IndexedDB takes up to MAX_TEXT. */
export function fitsRow(s: Scene): boolean {
  return sceneBytes(s) <= SCENE_ROW_ROOM;
}

/** A scene's name and time, for a list. */
export type SceneInfo = { name: string; savedAt: number };

/** A tiny key-value store of text. Every method resolves; none rejects. */
export type SceneBackend = {
  get(key: string): Promise<string | undefined>;
  /** false if refused. */
  put(key: string, value: string): Promise<boolean>;
  delete(key: string): Promise<void>;
  keys(): Promise<string[]>;
};

export type SceneStore = {
  /** Newest first (ties by name); a kept text that no longer decodes is left out. */
  list(): Promise<SceneInfo[]>;
  /** The scene is checked, its name cleaned, and it replaces a scene of that name. false if refused (bad scene, too big, store full, no backend). */
  save(scene: Scene): Promise<boolean>;
  load(name: string): Promise<Scene | null>;
  remove(name: string): Promise<boolean>;
};

export function newSceneStore(backend: SceneBackend): SceneStore {
  return {
    async list() {
      try {
        const out: SceneInfo[] = [];
        for (const key of await backend.keys()) {
          const text = await backend.get(key);
          const s = decodeScene(text);
          if (s !== null && s.name === key) out.push({ name: s.name, savedAt: s.savedAt });
        }
        return out.sort((a, b) => b.savedAt - a.savedAt || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
      } catch {
        return [];
      }
    },
    async save(scene) {
      try {
        const clean = cleanScene(scene);
        if (clean === null) return false;
        const text = encodeScene(clean);
        if (text.length > MAX_TEXT) return false;
        const keys = await backend.keys();
        if (!keys.includes(clean.name) && keys.length >= MAX_SCENES) return false;
        return await backend.put(clean.name, text);
      } catch {
        return false;
      }
    },
    async load(name) {
      try {
        const key = cleanName(name);
        if (key === null) return null;
        const s = decodeScene(await backend.get(key));
        return s !== null && s.name === key ? s : null;
      } catch {
        return null;
      }
    },
    async remove(name) {
      try {
        const key = cleanName(name);
        if (key === null) return false;
        if ((await backend.get(key)) === undefined) return false;
        await backend.delete(key);
        return true;
      } catch {
        return false;
      }
    },
  };
}

/** A store in memory, for the checks. */
export function memoryBackend(): SceneBackend {
  const m = new Map<string, string>();
  return {
    get: async (key) => m.get(key),
    put: async (key, value) => {
      m.set(key, value);
      return true;
    },
    delete: async (key) => {
      m.delete(key);
    },
    keys: async () => [...m.keys()],
  };
}

/**
 * The store over IndexedDB, opened on the first use. With no IndexedDB (the server, Node) every call resolves to nothing:
 * empty lists and refused saves. A failed open is remembered as "none" and not retried.
 */
export function idbBackend(dbName: string = DEFAULT_DB, store: string = DEFAULT_STORE): SceneBackend {
  let opened: Promise<IDBDatabase | null> | null = null;
  const open = (): Promise<IDBDatabase | null> => {
    if (opened === null) {
      opened = new Promise<IDBDatabase | null>((resolve) => {
        try {
          if (typeof indexedDB === 'undefined' || indexedDB === null) {
            resolve(null);
            return;
          }
          const request = indexedDB.open(dbName, 1);
          request.onupgradeneeded = () => {
            if (!request.result.objectStoreNames.contains(store)) request.result.createObjectStore(store);
          };
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => resolve(null);
          request.onblocked = () => resolve(null);
        } catch {
          resolve(null);
        }
      });
    }
    return opened;
  };
  /** Runs one request in its own transaction; resolves `fallback` on any failure. */
  const run = <T>(write: boolean, fallback: T, make: (table: IDBObjectStore) => IDBRequest, read: (result: unknown) => T): Promise<T> =>
    open().then(
      (db) =>
        new Promise<T>((resolve) => {
          if (db === null) {
            resolve(fallback);
            return;
          }
          try {
            const tx = db.transaction(store, write ? 'readwrite' : 'readonly');
            const request = make(tx.objectStore(store));
            let value = fallback;
            request.onsuccess = () => {
              value = read(request.result);
              if (!write) resolve(value);
            };
            request.onerror = () => resolve(fallback);
            if (write) {
              tx.oncomplete = () => resolve(value);
              tx.onerror = () => resolve(fallback);
              tx.onabort = () => resolve(fallback);
            }
          } catch {
            resolve(fallback);
          }
        }),
    );
  return {
    get: (key) => run<string | undefined>(false, undefined, (t) => t.get(key), (r) => (typeof r === 'string' ? r : undefined)),
    put: (key, value) => run<boolean>(true, false, (t) => t.put(value, key), () => true),
    delete: (key) => run<void>(true, undefined, (t) => t.delete(key), () => undefined),
    keys: () => run<string[]>(false, [], (t) => t.getAllKeys(), (r) => (Array.isArray(r) ? r.filter((k): k is string => typeof k === 'string') : [])),
  };
}
