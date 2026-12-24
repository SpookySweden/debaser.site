"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BAKE_HELPERS = void 0;
exports.makeBakeHelper = makeBakeHelper;
exports.makeSafeHelper = makeSafeHelper;
exports.createBakePool = createBakePool;
exports.registerBakeThreads = registerBakeThreads;
exports.endBakeThreads = endBakeThreads;
const rivers_1 = require("./rivers");
const tiles_1 = require("./tiles");
/** The helper threads (never more). */
exports.BAKE_HELPERS = 2;
/** Tiles out with one helper at once (few, so a coarser tile wanted a frame later is not queued behind a long line). */
const PER_HELPER = 8;
/** A pool nobody has used for this long ends its helpers (the terrain was left: nothing calls `bakeSome` any more). */
const IDLE_MS = 2500;
/** A helper that has had a tile out this long without an answer is given up (its tiles go back to the page). */
const SILENT_MS = 8000;
/* ------------------------------------------------------------------ the helper's side */
/** A helper's message handler: what to answer (and which buffers to hand over), or null. */
function makeBakeHelper() {
    let world = null;
    let net = null;
    return (msg) => {
        if (msg.type === 'init') {
            world = msg.world;
            net = msg.net;
            return { reply: { type: 'ready', epoch: msg.epoch }, transfer: [] };
        }
        if (world === null || net === null)
            return null;
        if (msg.type === 'rivers') {
            (0, rivers_1.bakeRiversSome)(net, Infinity);
            // (Copies: the helper keeps its own net to bake the tiles with.)
            const data = { ...net };
            delete data.world;
            delete data.noise;
            const transfer = [];
            for (const [k, v] of Object.entries(data)) {
                if (ArrayBuffer.isView(v)) {
                    const copy = v.slice();
                    data[k] = copy;
                    transfer.push(copy.buffer);
                }
            }
            return { reply: { type: 'net', epoch: msg.epoch, net: data }, transfer };
        }
        if (msg.type === 'netin') {
            Object.assign(net, msg.net);
            return null;
        }
        // (Only the parent's biome slope is read, with its corner and side: a shell of the right place holds it.)
        const parent = msg.level > 0 ? (0, tiles_1.makeTile)(msg.face, msg.level - 1, msg.i >> 1, msg.j >> 1, null, world.eight) : null;
        if (parent !== null)
            parent.biomeSlope = msg.parentSlope;
        const t = (0, tiles_1.makeTile)(msg.face, msg.level, msg.i, msg.j, parent, world.eight);
        (0, tiles_1.bakeTile)(world, t, msg.clock, net);
        const raw = t.raw.length > 0 ? t.raw : null;
        const transfer = [t.height.buffer, t.slope.buffer, t.biome.buffer, t.biomeSlope.buffer];
        if (raw !== null)
            transfer.push(raw.buffer);
        return { reply: { type: 'done', id: msg.id, height: t.height, slope: t.slope, raw, biome: t.biome, biomeSlope: t.biomeSlope }, transfer };
    };
}
/**
 * The helper as the worker entry runs it: any error inside answers 'failed' (the pool then ends every helper and the page bakes
 * alone) instead of reaching the thread's uncaught-error report.
 */
function makeSafeHelper() {
    const handle = makeBakeHelper();
    return (msg) => {
        try {
            return handle(msg);
        }
        catch {
            return { reply: { type: 'failed' }, transfer: [] };
        }
    };
}
function createBakePool(start, options = {}) {
    const helpers = options.helpers ?? exports.BAKE_HELPERS;
    const idleMs = options.idleMs ?? IDLE_MS;
    const silentMs = options.silentMs ?? SILENT_MS;
    const now = options.now ?? (typeof performance !== 'undefined' ? () => performance.now() : Date.now);
    let workers = [];
    let failed = false;
    let epoch = 0;
    let readyCount = 0;
    /** Which helpers hold the baked river net (all at once when it was baked at the start), whether one was asked to bake it, and its answer. */
    let hasNet = [];
    let riversAt = -1;
    let netIn = null;
    let nextId = 0;
    let bound = null;
    const pending = new Map();
    const outNow = new Set();
    let inbox = [];
    /** When each helper last said anything (a silent helper is one that has said nothing for SILENT_MS, not one whose tile is old). */
    let heard = [];
    let timer = null;
    const touch = () => {
        if (timer !== null)
            clearTimeout(timer);
        timer = setTimeout(end, idleMs);
        timer.unref?.();
    };
    function end() {
        if (timer !== null)
            clearTimeout(timer);
        timer = null;
        for (const w of workers) {
            w.onmessage = null;
            // (Only cancelled, never acted on: Chromium still delivers an error a helper raised before this stop, e.g. both 404ing at once after a
            // deploy, and with no handler it would climb to the page, which restarts the sky. A late report must not fail the pool either.)
            w.onerror = (e) => e.preventDefault?.();
            w.onmessageerror = null;
            w.terminate();
        }
        workers = [];
        pending.clear();
        outNow.clear();
        inbox = [];
        heard = [];
        bound = null;
        readyCount = 0;
        hasNet = [];
        riversAt = -1;
        netIn = null;
        epoch += 1;
    }
    /** A helper failed: every helper ends, for good; the tiles out with them are still wanted and the page bakes them. */
    function fail() {
        end();
        failed = true;
    }
    const hear = (w, data) => {
        const at = workers.indexOf(w);
        if (at < 0)
            return;
        heard[at] = now();
        if (data.type === 'failed')
            fail();
        else if (data.type === 'ready') {
            if (data.epoch === epoch)
                readyCount += 1;
        }
        else if (data.type === 'net') {
            if (data.epoch === epoch)
                netIn = data;
        }
        else
            inbox.push(data);
    };
    /** The helpers up (started the first time) and holding this world and its net. */
    function bind(wt) {
        if (failed)
            return false;
        if (workers.length === 0) {
            try {
                for (let n = 0; n < helpers; n += 1) {
                    const w = start();
                    w.onmessage = (e) => hear(w, e.data);
                    // (An error is taken here and not passed on: left alone it climbs to the page's own error report, and the page restarts the sky.)
                    w.onerror = (e) => {
                        e.preventDefault?.();
                        fail();
                    };
                    w.onmessageerror = () => fail();
                    workers.push(w);
                }
            }
            catch {
                fail();
                return false;
            }
            bound = null;
            heard = workers.map(() => now());
        }
        if (bound === null || bound.wt !== wt || bound.world !== wt.world || bound.net !== wt.rivers) {
            epoch += 1;
            readyCount = 0;
            pending.clear();
            outNow.clear();
            inbox = [];
            netIn = null;
            riversAt = -1;
            hasNet = workers.map(() => wt.rivers.baked);
            bound = { wt, world: wt.world, net: wt.rivers };
            try {
                // (The world and its net in one message: where the net's own world is the world, it is, in the helper too.)
                for (const w of workers)
                    w.postMessage({ type: 'init', epoch, world: wt.world, net: wt.rivers });
            }
            catch {
                fail();
                return false;
            }
        }
        touch();
        return true;
    }
    return {
        alive: () => !failed,
        ready(wt) {
            if (!bind(wt) || readyCount !== workers.length)
                return false;
            // The page baked the rivers while the helpers were starting (they were not ready, so it did them itself): the helpers that
            // lack the net are given it now, or no tile would ever be sent to them.
            if (wt.rivers.baked && bound !== null && bound.net === wt.rivers && hasNet.some((h) => !h)) {
                const data = { ...wt.rivers };
                delete data.world;
                delete data.noise;
                try {
                    workers.forEach((w, n) => {
                        if (!hasNet[n])
                            w.postMessage({ type: 'netin', epoch, net: data });
                    });
                }
                catch {
                    fail();
                    return false;
                }
                hasNet = workers.map(() => true);
                netIn = null;
                riversAt = -1;
            }
            return true;
        },
        land(wt) {
            if (netIn !== null && bound !== null && bound.net === wt.rivers) {
                const got = netIn;
                netIn = null;
                try {
                    // (The others are sent a copy first: what the page takes in is its own, not shared.)
                    for (let n = 1; n < workers.length; n += 1)
                        workers[n].postMessage({ type: 'netin', epoch, net: got.net });
                }
                catch {
                    fail();
                    return 0;
                }
                Object.assign(wt.rivers, got.net);
                hasNet = workers.map(() => true);
                touch();
            }
            const got = inbox;
            inbox = [];
            const landed = new Set();
            for (const d of got) {
                const p = pending.get(d.id);
                if (p === undefined)
                    continue;
                pending.delete(d.id);
                outNow.delete(p.t);
                p.t.height = d.height;
                p.t.slope = d.slope;
                if (d.raw !== null)
                    p.t.raw = d.raw;
                p.t.biome = d.biome;
                p.t.biomeSlope = d.biomeSlope;
                p.t.kinds = null;
                p.t.born = p.clock;
                p.t.asked = false;
                landed.add(p.t);
            }
            if (landed.size > 0) {
                let to = 0;
                for (let n = 0; n < wt.wanted.length; n += 1)
                    if (!landed.has(wt.wanted[n]))
                        wt.wanted[to++] = wt.wanted[n];
                wt.wanted.length = to;
                to = 0;
                for (let n = 0; n < wt.stale.length; n += 1)
                    if (!landed.has(wt.stale[n]))
                        wt.stale[to++] = wt.stale[n];
                wt.stale.length = to;
                touch();
            }
            // Silence is judged after the answers are in, and from the last thing each helper said (a long sleep of the page is not a silence).
            const at = now();
            if (riversAt >= 0 && !wt.rivers.baked && at - Math.max(riversAt, heard[0] ?? 0) > silentMs) {
                fail();
                return landed.size;
            }
            for (const p of pending.values()) {
                if (at - Math.max(p.at, heard[p.helper] ?? 0) > silentMs) {
                    fail();
                    return landed.size;
                }
            }
            return landed.size;
        },
        room: () => (failed ? 0 : Math.max(0, hasNet.filter(Boolean).length * PER_HELPER - pending.size)),
        rivers() {
            if (failed || riversAt >= 0 || workers.length === 0)
                return;
            riversAt = now();
            try {
                workers[0].postMessage({ type: 'rivers', epoch });
            }
            catch {
                fail();
            }
        },
        out: (t) => outNow.has(t),
        send(wt, t, clock) {
            const load = workers.map((_, n) => (hasNet[n] ? 0 : Infinity));
            for (const p of pending.values())
                load[p.helper] += 1;
            let helper = 0;
            for (let n = 1; n < load.length; n += 1)
                if (load[n] < load[helper])
                    helper = n;
            const id = (nextId += 1);
            const parentSlope = t.parent === null ? new Float32Array(0) : t.parent.biomeSlope.slice();
            pending.set(id, { t, clock, helper, at: now() });
            outNow.add(t);
            try {
                workers[helper].postMessage({ type: 'job', id, face: t.face, level: t.level, i: t.i, j: t.j, clock, parentSlope }, [parentSlope.buffer]);
            }
            catch {
                fail();
            }
            touch();
        },
        live: () => workers.length,
        end,
    };
}
/* ------------------------------------------------------------------ the seam */
let pool = null;
/**
 * Where the helper's `new Worker(new URL('./bake-thread.worker.ts', import.meta.url))` is registered (as `threads.ts` does for
 * the backgrounds): `registerBakeThreads({ bake: () => new Worker(new URL(...)) })`. Without it, or without `Worker`, the page
 * bakes alone. Call it in the thread that runs the terrain (the page, or the background's own worker).
 */
function registerBakeThreads(list) {
    const make = list.bake;
    if (make === undefined) {
        tiles_1.bakeHand.start = null;
        return;
    }
    pool = createBakePool(make);
    tiles_1.bakeHand.start = () => (typeof Worker === 'undefined' ? null : pool);
    const g = globalThis;
    g.addEventListener?.('pagehide', () => pool?.end());
}
/** Ends the helpers now (a world let go, the terrain left): they start again by themselves the next time a tile is wanted. */
function endBakeThreads() {
    pool?.end();
}
