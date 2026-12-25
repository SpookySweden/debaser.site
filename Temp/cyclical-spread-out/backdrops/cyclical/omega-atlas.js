"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OMEGA_ATLAS = exports.OMEGA_VISITS = void 0;
exports.open = open;
exports.omegaStore = omegaStore;
/**
 * CYCLICAL OMEGA's own atlas (SPEC-starfield-3, push 2a; "How it works", Saving): the systems visited inside a galaxy are kept
 * in THIS browser under CYCLICAL's own database, never STARFIELDPLUS's (`debaser-starfieldplus`), so diving through OMEGA
 * never marks STARFIELDPLUS's own atlas. The same shape as STARFIELDPLUS's store (`AtlasStore`), handed to the galaxy when it
 * is made (STARFIELD's R1: `newStars(w, h, { atlas })`), so its own code keeps its finds here. Each galaxy has its own key:
 * `home` for the HOME galaxy (push 2a's), `g<seed>` for the rest (push 2b). With no IndexedDB (Node) nothing is kept; the
 * checks swap in their own.
 */
const DB = 'debaser-cyclical';
const TABLE = 'atlas';
/** OMEGA's database at version 1, its one table (`atlas`); also HOME ARRIVAL's pick (`home-store.ts`, under its own key). */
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
const numbers = (raw) => (Array.isArray(raw) ? raw.filter((n) => typeof n === 'number') : []);
/** One galaxy's atlas in OMEGA's database, under `key`. */
function omegaStore(key) {
    return {
        load: (done) => open((table, close) => {
            if (table === null)
                return;
            const get = table.get(key);
            get.onsuccess = () => {
                done(numbers(get.result));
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
                table.put(list, key);
                return;
            }
            // Read and written in the one transaction, so another tab's write cannot come between them.
            const get = table.get(key);
            get.onsuccess = () => table.put([...new Set([...numbers(get.result), ...list])].sort((a, b) => a - b), key);
        }, true),
    };
}
/** MAP INTUITIVE N1: the galaxies gone into (their seeds), under `visited` in the same database; none in Node. Swappable for the checks. */
exports.OMEGA_VISITS = {
    of: () => (typeof indexedDB === 'undefined' ? null : omegaStore('visited')),
};
/** The atlas the dive hands the galaxy kept under `key`: in this browser's OMEGA database, none in Node. Swappable for the checks. */
exports.OMEGA_ATLAS = {
    of: (key) => (typeof indexedDB === 'undefined' ? null : omegaStore(key)),
};
