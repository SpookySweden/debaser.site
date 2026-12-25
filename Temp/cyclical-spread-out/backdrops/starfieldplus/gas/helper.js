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
exports.gasThread = void 0;
exports.keep = keep;
exports.skinOf = skinOf;
exports.endGas = endGas;
const skin_1 = require("./skin");
const streets_1 = require("./streets");
/** Where the thread is started from (`boot.ts` fills it in; a check puts its own there). */
exports.gasThread = { start: null };
/** How many worlds are kept (some 14 MB each once one has been down into it). */
const KEEP = 4;
const IDLE_MS = 60000;
let worker = null;
let fetching = false;
let failed = 0;
let idle = null;
let curls = null;
const out = new Map();
const kept = new Map();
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
/** A finished world put by, the one looked at longest ago let go (the checks put theirs in here too). */
function keep(key, skin) {
    kept.set(key, skin);
    while (kept.size > KEEP)
        kept.delete(kept.keys().next().value);
}
/** The world `asked`, if it is here; else it is asked for. */
function skinOf(asked) {
    const has = kept.get(asked.key);
    if (has !== undefined) {
        // (The last looked at is the last to go.)
        kept.delete(asked.key);
        kept.set(asked.key, has);
        return has;
    }
    if (failed >= 2 || out.has(asked.key))
        return null;
    if (exports.gasThread.start === null) {
        if (typeof Worker === 'undefined' || fetching)
            return null;
        fetching = true;
        void Promise.resolve().then(() => __importStar(require('./boot'))).catch(() => void (failed = 2));
        return null;
    }
    try {
        if (worker === null) {
            worker = exports.gasThread.start();
            // (A new thread knows no curls: it makes them again and says them again.)
            worker.onmessage = (e) => {
                const { key, air, whole } = e.data;
                out.delete(key);
                rest();
                curls = e.data.curls ?? curls;
                if (e.data.streets !== undefined)
                    (0, streets_1.putStreets)(e.data.streets);
                if (air === null || whole === null || curls === null)
                    return lost();
                keep(key, (0, skin_1.makeSkin)(air, curls, whole));
            };
            worker.onerror = (e) => {
                e.preventDefault?.();
                lost();
            };
        }
        out.set(asked.key, asked);
        worker.postMessage(asked);
        rest();
    }
    catch {
        lost();
    }
    return null;
}
/** Ends the helper and forgets its worlds (the checks). */
function endGas() {
    stop();
    out.clear();
    kept.clear();
    failed = 0;
}
