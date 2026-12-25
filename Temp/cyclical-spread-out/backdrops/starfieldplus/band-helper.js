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
exports.bandThread = void 0;
exports.askSky = askSky;
exports.endBand = endBand;
/** Where the thread is started from (`band-boot.ts` fills it in; a check puts its own there). */
exports.bandThread = { start: null };
/** Asked for nothing this long after the last answer, it is ended (its memory goes back); it starts again by itself. */
const IDLE_MS = 60000;
let worker = null;
let booting = false;
let failed = false;
let wish = null;
let count = 0;
let idle = null;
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
/** It is no use: whoever waits makes it himself. */
function lost() {
    failed = true;
    stop();
    const waiting = wish;
    wish = null;
    waiting?.then(null);
}
function send() {
    if (wish === null || exports.bandThread.start === null)
        return;
    try {
        if (worker === null) {
            worker = exports.bandThread.start();
            worker.onmessage = (e) => {
                if (wish === null || e.data.id !== wish.id)
                    return;
                if (e.data.sky === null)
                    return lost();
                const { then } = wish;
                wish = null;
                then(e.data.sky);
            };
            worker.onerror = (e) => {
                e.preventDefault?.();
                lost();
            };
        }
        worker.postMessage({ id: wish.id, of: wish.of });
        if (idle !== null)
            clearTimeout(idle);
        idle = setTimeout(() => wish === null && stop(), IDLE_MS);
        idle.unref?.();
    }
    catch {
        lost();
    }
}
/** Asks for a sky; `then` hears of it once (null: make it yourself), or never, if another is asked for meanwhile. False: there is no helper. */
function askSky(of, then) {
    if (failed || (exports.bandThread.start === null && typeof Worker === 'undefined'))
        return false;
    wish = { id: (count += 1), of, then };
    if (exports.bandThread.start !== null)
        send();
    else if (!booting) {
        booting = true;
        void Promise.resolve().then(() => __importStar(require('./band-boot'))).then(send, lost);
    }
    return true;
}
/** Ends the helper (the checks). */
function endBand() {
    stop();
    wish = null;
    failed = false;
}
