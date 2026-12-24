"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.blockStarter = void 0;
exports.makeBlockHelper = makeBlockHelper;
exports.registerBlockThread = registerBlockThread;
exports.startBlockHelper = startBlockHelper;
const rails_1 = require("./rails");
const block_life_1 = require("./block-life");
/** The helper's side: one question, one answer. The last cycle's block is kept. */
function makeBlockHelper() {
    let kept = null;
    return ({ id, u, n, spread, f, share }) => {
        try {
            const key = `${u} ${n} ${spread}`;
            if (kept === null || kept.key !== key) {
                kept = null;
                const from = performance.now();
                const life = (0, block_life_1.makeLife)((0, rails_1.makeCycle)(u, n, { detail: 'high', spread }));
                kept = { key, life, madeMs: performance.now() - from };
            }
            const from = performance.now();
            const places = (0, block_life_1.placesAt)(kept.life, f, share);
            const { x, y, z, reach, holes } = places;
            return { reply: { type: 'places', id, u, n, f, share, places, spacing: kept.life.spacing, madeMs: kept.madeMs, placedMs: performance.now() - from }, transfer: [x, y, z, reach, holes].map((each) => each.buffer) };
        }
        catch (failure) {
            return { reply: { type: 'failed', id, message: failure instanceof Error ? failure.message : String(failure) }, transfer: [] };
        }
    };
}
let start = null;
function registerBlockThread(make) {
    start = make;
}
/** Whether there is a way to start one yet (`block-boot.ts` may still be loading). */
const blockStarter = () => start !== null;
exports.blockStarter = blockStarter;
/** A helper started; null where there can be none. `heard`: its answers. */
function startBlockHelper(heard) {
    if (start === null)
        return null;
    let worker;
    try {
        worker = start();
    }
    catch {
        return null;
    }
    let id = 0;
    let out = false;
    let over = false;
    worker.onmessage = (event) => {
        if (event.data.id !== id)
            return;
        out = false;
        heard(event.data);
    };
    worker.onerror = (event) => {
        // (Heard here and not passed on: the sky goes on without its block.)
        event.preventDefault?.();
        out = false;
        heard({ type: 'failed', id, message: event.message || 'its file did not load' });
    };
    return {
        ask: (asked) => {
            id += 1;
            out = true;
            worker.postMessage({ ...asked, id });
        },
        busy: () => out,
        ended: () => over,
        end: () => {
            over = true;
            worker.onmessage = null;
            worker.onerror = (event) => event.preventDefault?.();
            worker.terminate();
        },
    };
}
