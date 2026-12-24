"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.HOME_STORE = exports.HOME_KEY = void 0;
exports.asHome = asHome;
exports.mockHomeStore = mockHomeStore;
exports.browserHomeStore = browserHomeStore;
const omega_atlas_1 = require("./omega-atlas");
/** The key the browser's version keeps the pick under, in OMEGA's database's one table. */
exports.HOME_KEY = 'home-pick';
/** A kept value as a home, or null when it is not one (an old or broken entry is read as none, never guessed at). */
function asHome(raw) {
    if (raw === null || typeof raw !== 'object')
        return null;
    const r = raw;
    const whole = (v) => typeof v === 'number' && Number.isInteger(v) && v >= 0;
    if (!whole(r.system) || !whole(r.planet) || !whole(r.layout) || !whole(r.colour) || typeof r.name !== 'string')
        return null;
    return { system: r.system, planet: r.planet, layout: r.layout, name: r.name, colour: r.colour };
}
/** In memory: the checks' store, and the page's where there is no IndexedDB. */
function mockHomeStore(start = null) {
    let kept = start === null ? null : { ...start };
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
function browserHomeStore() {
    return {
        load: () => new Promise((done) => {
            (0, omega_atlas_1.open)((table, close) => {
                if (table === null)
                    return done(null);
                const get = table.get(exports.HOME_KEY);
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
        save: (home) => new Promise((done) => {
            (0, omega_atlas_1.open)((table, close) => {
                if (table === null)
                    return done();
                table.transaction.oncomplete = () => {
                    close();
                    done();
                };
                table.transaction.onerror = () => {
                    close();
                    done();
                };
                table.put({ ...home }, exports.HOME_KEY);
            }, true);
        }),
        clear: () => new Promise((done) => {
            (0, omega_atlas_1.open)((table, close) => {
                if (table === null)
                    return done();
                table.transaction.oncomplete = () => {
                    close();
                    done();
                };
                table.transaction.onerror = () => {
                    close();
                    done();
                };
                table.delete(exports.HOME_KEY);
            }, true);
        }),
    };
}
/** The page's store: the browser's where there is IndexedDB, else memory. Swappable for the checks and a later shared store. */
exports.HOME_STORE = {
    of: () => (typeof indexedDB === 'undefined' ? mockHomeStore() : browserHomeStore()),
};
