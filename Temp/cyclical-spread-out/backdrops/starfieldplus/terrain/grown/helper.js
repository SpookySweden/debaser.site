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
exports.TILES_A_SLICE = exports.SLICE_MS = exports.FIRST_FAN = void 0;
exports.makeLandHelper = makeLandHelper;
/**
 * THE HELPERS' NEW JOB: a helper thread that bakes tiles grows land too, one piece at a time, in short slices. Between two slices it takes whatever messages
 * have come in, so the tiles of a picture are never kept waiting for longer than a slice, and a piece no longer wanted is let go half way: of it there is then
 * nothing (`pieces.ts` keeps a piece only by its last step).
 */
const bake_thread_1 = require("../bake-thread");
const tiles_1 = require("../tiles");
const banks_1 = require("./banks");
const deep_switch_1 = require("./deep-switch");
const ball_1 = require("./ball");
const deltas_make_1 = require("./deltas-make");
const ground_1 = require("./ground");
const ice_1 = require("./ice");
const pieces_1 = require("./pieces");
/** A job of this name is mouth 0, the one under it mouth 1. */
exports.FIRST_FAN = -2;
/** A slice of growing, at the most (milliseconds; a step already begun is ended: up to about a dozen on a laptop). */
exports.SLICE_MS = 5;
/** Where tiles are waiting in a row, so many are baked between two slices. */
exports.TILES_A_SLICE = 3;
/** A copy to be given away whole, its arrays handed over and not copied again: the page is not kept by a piece that comes in. */
function copyOf(of) {
    const buffers = [];
    const made = Object.fromEntries(Object.entries(of).map(([k, v]) => {
        if (!ArrayBuffer.isView(v))
            return [k, v];
        const copy = v.slice();
        buffers.push(copy.buffer);
        return [k, copy];
    }));
    return { made, buffers };
}
/** The helper's message handler, tiles and land. `later` runs a thing after the messages that are waiting; `now` its clock. */
function makeLandHelper(post, later, now = () => performance.now()) {
    const bake = (0, bake_thread_1.makeSafeHelper)();
    let world = null;
    let land = null;
    let jobs = [];
    let doing = null;
    let going = false;
    let tiles = 0;
    // THE RECORD, ALIVE (docs/lanes/record-alive): what is said to it goes to a hand of its own; its files come with the first word, so without the new ground's key nothing of it is fetched or held.
    let record = null;
    const early = [];
    const toRecord = (msg) => {
        if (record !== null) {
            record(msg);
            return;
        }
        if (early.push(msg) > 1)
            return;
        Promise.resolve().then(() => __importStar(require('./record-helper'))).then((its) => {
            const line = new MessageChannel(), waits = [];
            line.port1.onmessage = () => waits.shift()?.();
            record = its.makeRecordHand(post, (run) => { waits.push(run); line.port2.postMessage(null); }, now);
            for (const m of early.splice(0))
                record(m);
        }, () => post({ type: 'record-failed', why: 'its files did not come' }, []));
    };
    const slice = (between = false) => {
        tiles = 0;
        if (!between)
            going = false;
        if (doing === null) {
            const job = jobs.shift();
            if (job === undefined || land === null)
                return;
            const deep = job.name > 0 && (0, ball_1.whereIs)(job.name).l > ball_1.FINEST;
            if (deep && deep_switch_1.DOOR.steps === null) {
                // (Its files first: the job waits, and the tiles go on. If they don't come it fails as an error inside does.)
                const { id } = job;
                const files = (0, deep_switch_1.deepFiles)() ?? Promise.reject(new Error('off'));
                files.then(() => {
                    if (land !== null)
                        jobs.unshift(job);
                    go();
                }, () => post({ type: 'land-failed', id }, []));
                return;
            }
            doing = { ...job, steps: job.name <= exports.FIRST_FAN ? (0, deltas_make_1.fanSteps)(land, exports.FIRST_FAN - job.name) : job.name < 0 ? (0, pieces_1.worldSteps)(land.w) : deep && deep_switch_1.DOOR.steps !== null ? deep_switch_1.DOOR.steps(land, job.name) : (0, pieces_1.pieceSteps)(land, job.name), ms: 0 };
        }
        const from = now();
        const { id, name } = doing;
        try {
            let step = doing.steps.next();
            while (step.done !== true && now() - from < exports.SLICE_MS)
                step = doing.steps.next();
            doing.ms += now() - from;
            if (step.done === true) {
                const { ms } = doing;
                doing = null;
                if (name <= exports.FIRST_FAN) {
                    const fan = step.value;
                    if (fan !== null)
                        land?.w.deltas?.fans.push(fan);
                    const away = fan === null ? null : copyOf(fan);
                    post({ type: 'land-fan', id, k: exports.FIRST_FAN - name, fan: away?.made ?? null, ms }, away?.buffers ?? []);
                }
                else if (name < 0) {
                    const grown = step.value;
                    land.world = grown;
                    tiles_1.landUnder.turn += 1;
                    const away = copyOf(grown);
                    post({ type: 'land-world', id, world: away.made, ms }, away.buffers);
                }
                else {
                    tiles_1.landUnder.turn += 1;
                    const away = copyOf(step.value);
                    post({ type: 'land-piece', id, piece: away.made, ms }, away.buffers);
                }
            }
        }
        catch {
            doing = null;
            post({ type: 'land-failed', id }, []);
        }
        go();
    };
    const go = () => {
        if (going || (doing === null && jobs.length === 0))
            return;
        going = true;
        later(() => slice());
    };
    return (msg) => {
        if (msg.type === 'record-init' || msg.type === 'record-want' || msg.type === 'record-alone')
            toRecord(msg);
        else if (msg.type === 'land-grow') {
            jobs.push({ id: msg.id, name: msg.name });
            go();
        }
        else if (msg.type === 'land-drop') {
            jobs = jobs.filter((j) => j.id !== msg.id);
            if (doing !== null && doing.id === msg.id)
                doing = null;
        }
        else if (msg.type === 'land-have') {
            if (land === null)
                return;
            if (msg.world !== null)
                land.world = msg.world;
            tiles_1.landUnder.turn += 1;
            for (const p of msg.pieces)
                land.kept.set(p.name, p);
            if (msg.deep !== undefined)
                for (const p of msg.deep)
                    (land.deep ?? (land.deep = new Map())).set(p.name, p);
            const { deltas } = land.w;
            if (deltas !== undefined)
                for (const f of msg.fans ?? [])
                    if (!deltas.fans.some((o) => o.k === f.k))
                        deltas.fans.push(f);
        }
        else if (msg.type === 'land-forget')
            for (const n of msg.names) {
                land?.kept.delete(n);
                land?.deep?.delete(n);
            }
        else {
            if (msg.type === 'init' && msg.world !== world) {
                // (Another world: what was being grown was for the one before.)
                world = msg.world;
                const mine = (0, pieces_1.makeLand)(world);
                land = mine;
                // (The tiles this helper bakes read the land it holds.)
                tiles_1.landUnder.read = (0, pieces_1.isGrown)(world) ? (_, x, y, z, wide) => (0, ground_1.groundAt)(mine, x, y, z, wide) : null;
                tiles_1.landUnder.ice = ice_1.GROWN.ice ? { kind: ice_1.iceKind, frozen: ice_1.lakeFrozen } : null;
                tiles_1.landUnder.water = tiles_1.landUnder.read === null ? null : (_, x, y, z, h, fp) => (0, banks_1.banksAt)(mine, x, y, z, h, fp);
                jobs = [];
                doing = null;
            }
            const out = bake(msg);
            if (out !== null)
                post(out.reply, out.transfer);
            // (Many tiles come in at once: land has a slice after every few of them, or a long fall would leave it nothing.)
            if (msg.type === 'job')
                tiles += 1;
            if (tiles >= exports.TILES_A_SLICE && going)
                slice(true);
        }
    };
}
