"use strict";
/**
 * PORTABLE: GOVERNOR (CYCLICAL OMEGA, SPEC-starfield-3, D9 (b)): the frame governor that climbs back up.
 *
 * Today's AUTO (sim.ts `AUTO`, `watchFrame`) steps DETAIL down when a median frame time over its first five seconds is over 8 ms
 * and never climbs back. This is the same watch as a pure, portable piece that also climbs: fed each frame's cost and the time,
 * it keeps a rung (0 is the best picture, higher is cheaper) and says when the rung changes.
 *
 * No DOM, no engine imports, no clock of its own (the caller gives `nowMs`), and `Governor` is plain data (numbers and one
 * array of numbers), so it survives a structured clone (a worker's postMessage). Nothing here allocates per `feed`.
 *
 * The rules, in the words of the brief:
 *   - Windows run back to back, `window` ms each. A window closes on the first frame past its end; that frame belongs to the
 *     next window. A window of fewer than `least` frames decides nothing (and does not count as calm).
 *   - Median over `budgetMs` (the middle sample, as sim.ts takes it): step DOWN one rung, never two at once. One spike (a GC
 *     pause, a tab switch) cannot move a median, so it cannot step down.
 *   - Median at most CALM (0.6) of the budget, for `quietMs` of consecutive windows: climb one rung, and the quiet starts over.
 *     Between 0.6 and 1.0 of the budget is a dead band: no change, and the quiet starts over. That is what stops flapping.
 *   - A climb that fails (down again within two windows of it) multiplies `quietMs` by `backoff`, up to QUIET_CAP times the
 *     first quietMs.
 *   - A gap over JUMP_MS between two feeds (a hidden tab, a suspended laptop) restarts the window instead of counting as a slow
 *     frame, and the quiet starts over.
 *
 * Wiring (CYCLICAL, not done here): `const g = newGovernor({ rungs: 3, budgetMs: 8, window: 5000, least: 5, quietMs: 60000,
 * backoff: 2 })`; each frame `const r = feed(g, frameMs, performance.now()); if (r !== null) setDetail(r)`; `rungOf(g)` reads
 * the rung; `reset(g)` when the grid changes or the sky starts again.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULTS = exports.SAMPLES = exports.QUIET_CAP = exports.CALM = exports.JUMP_MS = void 0;
exports.newGovernor = newGovernor;
exports.rungOf = rungOf;
exports.reset = reset;
exports.feed = feed;
/** A gap this long between two frames is a hidden tab or a sleep, not a slow frame. */
exports.JUMP_MS = 2000;
/** A median at most this share of the budget counts as calm (climbing needs calm; the band up to 1.0 is dead). */
exports.CALM = 0.6;
/** `quietMs` never backs off past this many times its first value. */
exports.QUIET_CAP = 16;
/** Most frames one window keeps (the latest, round and round): the median is over these. */
exports.SAMPLES = 1024;
/** Today's AUTO: three rungs (HIGH, MEDIUM, LOW), 8 ms, a 5 s window, 5 frames at least, a minute of quiet. */
exports.DEFAULTS = { rungs: 3, budgetMs: 8, window: 5000, least: 5, quietMs: 60000, backoff: 2 };
function newGovernor(opts) {
    const o = { ...exports.DEFAULTS, ...opts };
    return {
        rungs: Math.max(1, Math.floor(o.rungs)),
        budgetMs: o.budgetMs,
        window: o.window,
        least: o.least,
        quietMs: o.quietMs,
        quietMs0: o.quietMs,
        backoff: o.backoff,
        ...(o.calm === undefined ? {} : { calm: [...o.calm] }),
        rung: 0,
        from: -1,
        n: 0,
        buf: new Array(exports.SAMPLES).fill(0),
        calmFrom: -1,
        climbedAt: -1,
        last: -1,
    };
}
function rungOf(g) {
    return g.rung;
}
/** Back to the best rung, the first quiet and an empty watch (the caller's grid changed, or the sky started again). */
function reset(g) {
    g.rung = 0;
    g.quietMs = g.quietMs0;
    g.from = -1;
    g.n = 0;
    g.calmFrom = -1;
    g.climbedAt = -1;
    g.last = -1;
}
/** The middle sample of the first `m` of `a` (the upper middle for an even count, as sim.ts). Sorts them in place. */
function median(a, m) {
    for (let i = 1; i < m; i += 1) {
        const x = a[i];
        let j = i - 1;
        while (j >= 0 && a[j] > x) {
            a[j + 1] = a[j];
            j -= 1;
        }
        a[j + 1] = x;
    }
    return a[m >> 1];
}
/** The closing window's verdict: the new rung, or null. */
function decide(g, nowMs) {
    const m = Math.min(g.n, exports.SAMPLES);
    if (m < g.least) {
        g.calmFrom = -1;
        return null;
    }
    const med = median(g.buf, m);
    if (med > g.budgetMs) {
        g.calmFrom = -1;
        if (g.rung >= g.rungs - 1)
            return null;
        if (g.climbedAt >= 0 && nowMs - g.climbedAt <= 2 * g.window)
            g.quietMs = Math.min(g.quietMs0 * exports.QUIET_CAP, g.quietMs * g.backoff);
        g.climbedAt = -1;
        g.rung += 1;
        return g.rung;
    }
    if (med <= g.budgetMs * (g.calm?.[Math.max(0, g.rung - 1)] ?? exports.CALM)) {
        if (g.calmFrom < 0)
            g.calmFrom = g.from;
        if (g.rung > 0 && nowMs - g.calmFrom >= g.quietMs) {
            g.rung -= 1;
            g.calmFrom = -1;
            g.climbedAt = nowMs;
            return g.rung;
        }
        return null;
    }
    g.calmFrom = -1;
    return null;
}
/**
 * One frame: its cost in ms and the time (ms, any steady clock). Returns the new rung when it changes, else null.
 * A frame that is not a number of at least 0 is ignored.
 */
function feed(g, frameMs, nowMs) {
    if (!(frameMs >= 0) || !(nowMs >= 0))
        return null;
    const gap = nowMs - g.last;
    g.last = nowMs;
    if (g.from < 0 || gap > exports.JUMP_MS || gap < 0 || frameMs > exports.JUMP_MS) {
        g.from = nowMs;
        g.n = 0;
        g.calmFrom = -1;
        return null;
    }
    let moved = null;
    if (nowMs - g.from >= g.window) {
        moved = decide(g, nowMs);
        g.from = nowMs;
        g.n = 0;
    }
    g.buf[g.n % exports.SAMPLES] = frameMs;
    g.n += 1;
    return moved;
}
