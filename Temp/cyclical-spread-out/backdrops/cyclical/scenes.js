"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_STORE = exports.DEFAULT_DB = exports.NAME_CHARS = exports.NAME_MAX = exports.SCENE_ROW_ROOM = exports.MAX_SCENES = exports.MAX_TEXT = exports.MAX_DEPTH = exports.MAX_KNOBS = exports.MAX_BODIES = exports.SCENE_VERSION = exports.SCENE_TAG = void 0;
exports.cleanName = cleanName;
exports.cleanScene = cleanScene;
exports.encodeScene = encodeScene;
exports.decodeScene = decodeScene;
exports.sceneBytes = sceneBytes;
exports.fitsRow = fitsRow;
exports.newSceneStore = newSceneStore;
exports.memoryBackend = memoryBackend;
exports.idbBackend = idbBackend;
/** The tag in a scene's text: another background's saved text carries another tag and is refused. */
exports.SCENE_TAG = 'cyclical-scene';
exports.SCENE_VERSION = 1;
/** The most bodies one scene keeps: as many as a galaxy may hold (`MOST_FREE_EVER`, powers.ts). */
exports.MAX_BODIES = 2000;
/** The most knob keys one scene keeps, and how deep a knob value may nest. */
exports.MAX_KNOBS = 200;
exports.MAX_DEPTH = 6;
/** The IndexedDB cap on one scene's text, in characters (about 1 MB: 2,000 bodies are some 450,000): bigger is refused by save and by decode. */
exports.MAX_TEXT = 1000000;
/** The most scenes the store holds; saving a new name beyond it is refused (replacing one is not). */
exports.MAX_SCENES = 50;
/** The most the account's row is let grow to. The same number as `ROW_ROOM` in `../store.ts` (the check holds them equal). */
exports.SCENE_ROW_ROOM = 3400;
exports.NAME_MAX = 24;
/** Allowed in a name, after upper-casing: letters A-Z, digits, space, hyphen, underscore, dot. */
exports.NAME_CHARS = 'A-Z 0-9 space - _ .';
exports.DEFAULT_DB = 'debaser-cyclical-scenes';
exports.DEFAULT_STORE = 'scenes';
const MINUS_ZERO = '-0';
/** A name as it is kept and shown: upper-cased, only the allowed characters, spaces trimmed and joined, at most 24. null if nothing is left. */
function cleanName(raw) {
    if (typeof raw !== 'string')
        return null;
    const s = raw
        .toUpperCase()
        .replace(/[^A-Z0-9 _.-]/g, '')
        .replace(/ +/g, ' ')
        .trim()
        .slice(0, exports.NAME_MAX)
        .trim();
    return s === '' ? null : s;
}
const isNum = (n) => typeof n === 'number' && Number.isFinite(n);
const isPlain = (o) => typeof o === 'object' && o !== null && !Array.isArray(o);
/** A deep copy of a JSON-plain value (finite numbers, strings, booleans, null, arrays, plain objects), or undefined if it is not one. */
function copyValue(x, depth) {
    if (x === null || typeof x === 'string' || typeof x === 'boolean')
        return x;
    if (typeof x === 'number')
        return Number.isFinite(x) ? x : undefined;
    if (depth >= exports.MAX_DEPTH)
        return undefined;
    if (Array.isArray(x)) {
        const out = [];
        for (let i = 0; i < x.length; i += 1) {
            const c = copyValue(x[i], depth + 1);
            if (c === undefined)
                return undefined;
            out.push(c);
        }
        return out;
    }
    if (isPlain(x)) {
        const out = {};
        for (const key of Object.keys(x)) {
            if (key === '__proto__')
                continue;
            const c = copyValue(x[key], depth + 1);
            if (c === undefined)
                return undefined;
            out[key] = c;
        }
        return out;
    }
    return undefined;
}
const BODY_REQUIRED = ['x', 'y', 'z', 'm'];
const BODY_OPTIONAL = ['kind', 'vx', 'vy', 'vz', 'r', 'tag', 'tone', 'heat', 'held', 'moonOf', 'part'];
function copyBody(b) {
    if (!isPlain(b))
        return null;
    const out = {};
    for (const key of BODY_REQUIRED) {
        const v = b[key];
        if (!isNum(v))
            return null;
        out[key] = v;
    }
    for (const key of BODY_OPTIONAL) {
        const v = b[key];
        if (v === undefined)
            continue;
        if (!isNum(v))
            return null;
        out[key] = v;
    }
    return out;
}
/** The scene, checked and copied (fresh objects, only known fields, name cleaned), or null if any part is wrong. Never throws. */
function cleanScene(s) {
    try {
        if (!isPlain(s) || s.v !== exports.SCENE_VERSION)
            return null;
        const name = cleanName(s.name);
        if (name === null || !isNum(s.savedAt))
            return null;
        if (!isPlain(s.knobs) || Object.keys(s.knobs).length > exports.MAX_KNOBS)
            return null;
        const knobs = copyValue(s.knobs, 0);
        if (!isPlain(knobs))
            return null;
        if (!isPlain(s.clock) || !isNum(s.clock.t) || !isNum(s.clock.rate))
            return null;
        if (!Array.isArray(s.bodies) || s.bodies.length > exports.MAX_BODIES)
            return null;
        const bodies = [];
        for (let i = 0; i < s.bodies.length; i += 1) {
            const b = copyBody(s.bodies[i]);
            if (b === null)
                return null;
            bodies.push(b);
        }
        if (s.galaxy !== null && !isNum(s.galaxy))
            return null;
        const sky = s.sky === undefined ? null : copyValue(s.sky, 0);
        if (sky === undefined)
            return null;
        const pace = isNum(s.clock.pace) && s.clock.pace > 0 ? { pace: s.clock.pace } : {}; // (Said in full: the checks' own compiles are less strict, and took it for unknown.)
        return { v: 1, name, savedAt: s.savedAt, knobs, clock: { t: s.clock.t, rate: s.clock.rate, ...pace }, bodies, galaxy: s.galaxy, sky };
    }
    catch {
        return null;
    }
}
/** The scene as text. A scene that is not valid (NaN, a missing part) gives '', which `decodeScene` refuses; `save` checks first. */
function encodeScene(s) {
    const c = cleanScene(s);
    if (c === null)
        return '';
    const body = c;
    return JSON.stringify({ k: exports.SCENE_TAG, v: exports.SCENE_VERSION, name: body.name, savedAt: body.savedAt, knobs: body.knobs, clock: body.clock, bodies: body.bodies, galaxy: body.galaxy, sky: body.sky }, (_key, value) => (typeof value === 'number' && Object.is(value, -0) ? { $n: MINUS_ZERO } : value));
}
/** Text from `encodeScene` back to a scene; anything else (junk, truncated, wrong tag or version, too big) gives null. Never throws. */
function decodeScene(text) {
    try {
        if (typeof text !== 'string' || text.length > exports.MAX_TEXT)
            return null;
        const raw = JSON.parse(text, (_key, value) => isPlain(value) && Object.keys(value).length === 1 && value.$n === MINUS_ZERO ? -0 : value);
        if (!isPlain(raw) || raw.k !== exports.SCENE_TAG)
            return null;
        return cleanScene(raw);
    }
    catch {
        return null;
    }
}
/** How long the scene's text is, in characters: measured as `store.ts` measures a row (`JSON.stringify(row).length`). */
function sceneBytes(s) {
    return encodeScene(s).length;
}
/** Whether the scene's text fits the account's row (3400), for a future account copy only. IndexedDB takes up to MAX_TEXT. */
function fitsRow(s) {
    return sceneBytes(s) <= exports.SCENE_ROW_ROOM;
}
function newSceneStore(backend) {
    return {
        async list() {
            try {
                const out = [];
                for (const key of await backend.keys()) {
                    const text = await backend.get(key);
                    const s = decodeScene(text);
                    if (s !== null && s.name === key)
                        out.push({ name: s.name, savedAt: s.savedAt });
                }
                return out.sort((a, b) => b.savedAt - a.savedAt || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
            }
            catch {
                return [];
            }
        },
        async save(scene) {
            try {
                const clean = cleanScene(scene);
                if (clean === null)
                    return false;
                const text = encodeScene(clean);
                if (text.length > exports.MAX_TEXT)
                    return false;
                const keys = await backend.keys();
                if (!keys.includes(clean.name) && keys.length >= exports.MAX_SCENES)
                    return false;
                return await backend.put(clean.name, text);
            }
            catch {
                return false;
            }
        },
        async load(name) {
            try {
                const key = cleanName(name);
                if (key === null)
                    return null;
                const s = decodeScene(await backend.get(key));
                return s !== null && s.name === key ? s : null;
            }
            catch {
                return null;
            }
        },
        async remove(name) {
            try {
                const key = cleanName(name);
                if (key === null)
                    return false;
                if ((await backend.get(key)) === undefined)
                    return false;
                await backend.delete(key);
                return true;
            }
            catch {
                return false;
            }
        },
    };
}
/** A store in memory, for the checks. */
function memoryBackend() {
    const m = new Map();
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
function idbBackend(dbName = exports.DEFAULT_DB, store = exports.DEFAULT_STORE) {
    let opened = null;
    const open = () => {
        if (opened === null) {
            opened = new Promise((resolve) => {
                try {
                    if (typeof indexedDB === 'undefined' || indexedDB === null) {
                        resolve(null);
                        return;
                    }
                    const request = indexedDB.open(dbName, 1);
                    request.onupgradeneeded = () => {
                        if (!request.result.objectStoreNames.contains(store))
                            request.result.createObjectStore(store);
                    };
                    request.onsuccess = () => resolve(request.result);
                    request.onerror = () => resolve(null);
                    request.onblocked = () => resolve(null);
                }
                catch {
                    resolve(null);
                }
            });
        }
        return opened;
    };
    /** Runs one request in its own transaction; resolves `fallback` on any failure. */
    const run = (write, fallback, make, read) => open().then((db) => new Promise((resolve) => {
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
                if (!write)
                    resolve(value);
            };
            request.onerror = () => resolve(fallback);
            if (write) {
                tx.oncomplete = () => resolve(value);
                tx.onerror = () => resolve(fallback);
                tx.onabort = () => resolve(fallback);
            }
        }
        catch {
            resolve(fallback);
        }
    }));
    return {
        get: (key) => run(false, undefined, (t) => t.get(key), (r) => (typeof r === 'string' ? r : undefined)),
        put: (key, value) => run(true, false, (t) => t.put(value, key), () => true),
        delete: (key) => run(true, undefined, (t) => t.delete(key), () => undefined),
        keys: () => run(false, [], (t) => t.getAllKeys(), (r) => (Array.isArray(r) ? r.filter((k) => typeof k === 'string') : [])),
    };
}
