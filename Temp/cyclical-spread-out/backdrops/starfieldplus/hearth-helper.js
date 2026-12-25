"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.gasAsked = exports.hearthThread = void 0;
exports.askGas = askGas;
exports.endHearth = endHearth;
/** Where the thread is started from (`hearth-boot.ts` fills it in; a check puts its own there). */
exports.hearthThread = { start: null };
/** Asked for this long after the last answer, it is ended (its memory goes back); it starts again by itself. */
const IDLE_MS = 60000;
/** The most that wait at once: a pointer run over the map asks for many, and the first of them is long forgotten. */
const MOST = 6;
let worker = null;
let fetching = false;
let failed = 0;
let idle = null;
const out = new Map();
function stop() {
    if (worker !== null) {
        worker.onmessage = null;
        worker.onerror = (e) => e.preventDefault?.();
        worker.terminate();
    }
    worker = null;
    if (idle !== null)
        clearTimeout(idle);
    idle = null;
}
function rest() {
    if (idle !== null)
        clearTimeout(idle);
    idle = setTimeout(() => (out.size === 0 ? stop() : rest()), IDLE_MS);
    idle.unref?.();
}
function lost() {
    failed += 1;
    stop();
    out.clear();
}
/** Whether spiral `seed`'s gas is on its way. */
const gasAsked = (seed) => out.has(seed);
exports.gasAsked = gasAsked;
/** Asks for spiral `seed`'s maps; `then` hears of it once. (Twice failed, it is not asked again: the smooth ones stay.) */
function askGas(seed, then) {
    if (failed >= 2 || out.has(seed))
        return;
    if (exports.hearthThread.start === null) {
        if (typeof Worker === 'undefined' || fetching)
            return;
        fetching = true;
        void Promise.resolve().then(() => __importStar(require('./hearth-boot'))).catch(() => void (failed = 2));
        return;
    }
    try {
        if (worker === null) {
            worker = exports.hearthThread.start();
            worker.onmessage = (e) => {
                const heard = out.get(e.data.seed);
                out.delete(e.data.seed);
                rest();
                if (e.data.map === null)
                    return lost();
                heard?.(e.data.map);
            };
            worker.onerror = (e) => {
                e.preventDefault?.();
                lost();
            };
        }
        if (out.size >= MOST)
            out.delete(out.keys().next().value);
        out.set(seed, then);
        worker.postMessage({ seed });
        rest();
    }
    catch {
        lost();
    }
}
/** Ends the helper (the checks). */
function endHearth() {
    stop();
    out.clear();
    failed = 0;
}
