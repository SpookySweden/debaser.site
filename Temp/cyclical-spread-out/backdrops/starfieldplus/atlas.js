"use strict";
/**
 * STARFIELDPLUS-2 step 4, DISCOVERY (SPEC-backgrounds.md, Luke 2026-11-30: "lets make it the best it can be"): the atlas, the
 * systems you have been to, kept in THIS browser only (IndexedDB: the engine may run in a worker, which has no localStorage;
 * nothing leaves the machine, no database, no account). The universe is the same on every visit, so system 17 is always the
 * same place: remembering the numbers is enough.
 *
 * The store is swappable (`atlasStore`) so the checks can prove it without a browser; with none (Node) nothing is kept.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.atlasStore = void 0;
const DB = 'debaser-starfieldplus';
const TABLE = 'kept';
const KEY = 'atlas';
function open(then, write) {
    try {
        const request = indexedDB.open(DB, 1);
        request.onupgradeneeded = () => request.result.createObjectStore(TABLE);
        request.onerror = () => then(null, () => { });
        request.onsuccess = () => {
            const db = request.result;
            try {
                then(db.transaction(TABLE, write ? 'readwrite' : 'readonly').objectStore(TABLE), () => db.close());
            }
            catch {
                db.close();
            }
        };
    }
    catch {
        then(null, () => { });
    }
}
const browserStore = {
    load: (done) => open((table, close) => {
        if (table === null)
            return;
        const get = table.get(KEY);
        get.onsuccess = () => {
            // Nothing kept yet (the first visit) is an empty atlas: it has arrived, so finds may be written from now on.
            done(Array.isArray(get.result) ? get.result.filter((n) => typeof n === 'number') : []);
            close();
        };
        get.onerror = close;
    }, false),
    save: (list, over = false) => open((table, close) => {
        if (table === null)
            return;
        table.transaction.oncomplete = close;
        table.transaction.onerror = close;
        if (over) {
            table.put(list, KEY);
            return;
        }
        // Read and written in the one transaction, so another tab's write cannot come between them.
        const get = table.get(KEY);
        get.onsuccess = () => {
            const kept = Array.isArray(get.result) ? get.result.filter((n) => typeof n === 'number') : [];
            table.put([...new Set([...kept, ...list])].sort((a, b) => a - b), KEY);
        };
    }, true),
};
/** Where the atlas is kept: this browser's IndexedDB where there is one, nowhere in Node (the checks swap in their own). */
exports.atlasStore = { current: typeof indexedDB === 'undefined' ? null : browserStore };
