"use strict";
/**
 * PORTABLE: CROWD's WAVE (OMEGA-STRUCTURE CROWD.md, C3; Luke 2026-12-11: "a sophisticated smooth and waved lod system as
 * we zoom in and enter systems and galaxies"). Pure: no clock, no browser, no random number (the thresholds are made from
 * numbers the caller's seed gives). It decides how much of a system's crowd is SHOWN, and how strongly:
 *
 * - Each system has a level from 0 to 1. Its target is `(cells - 8) / (90 - 8)` held to 0..1, where `cells` is the system's
 *   reach on screen. The level moves toward it at no more than 1.2 a second up and 2 down, so a belt fills and empties as a
 *   wave and never as a pop.
 * - Each grain has a threshold made once from its seed (four fifths its own random number, one fifth how far out its orbit
 *   is, so a belt fills evenly, inner edge first). It is shown when the level passes the threshold and fades in over the
 *   next tenth (`alphaOf`).
 * - The dots have a room (a number of grains). If the grains shown would pass it, every level is scaled down together by one
 *   factor (`fitScale`). The factor falls at once (the room is never passed) and climbs back at the same 1.2 a second.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.newSystem = exports.newRoom = exports.RANDOM_SHARE = exports.FADE = exports.FALL = exports.RISE = exports.CELLS_FULL = exports.CELLS_FROM = void 0;
exports.targetLevel = targetLevel;
exports.stepLevel = stepLevel;
exports.thresholdOf = thresholdOf;
exports.alphaOf = alphaOf;
exports.sortThresholds = sortThresholds;
exports.shownCount = shownCount;
exports.fillAlpha = fillAlpha;
exports.totalShown = totalShown;
exports.fitScale = fitScale;
exports.stepWave = stepWave;
/** Under this many cells across, a system shows no crowd. */
exports.CELLS_FROM = 8;
/** At this many cells across and more, it shows all of it. */
exports.CELLS_FULL = 90;
/** The most a level climbs, in levels a second. */
exports.RISE = 1.2;
/** The most it falls, in levels a second. */
exports.FALL = 2;
/** A grain fades in over this much level once its threshold is passed. */
exports.FADE = 0.1;
/** How much of a threshold is the grain's own random number (the rest is how far out its orbit is). */
exports.RANDOM_SHARE = 0.8;
const clamp01 = (v) => (v > 1 ? 1 : v > 0 ? v : 0);
/** The level a system is heading for, from how many cells across its reach is on screen. */
function targetLevel(cells) {
    return clamp01((cells - exports.CELLS_FROM) / (exports.CELLS_FULL - exports.CELLS_FROM));
}
/** The level after `dt` seconds toward `target`: up at most RISE a second, down at most FALL. */
function stepLevel(level, target, dt) {
    const d = target - level;
    if (!(dt > 0))
        return level;
    if (d >= 0)
        return d <= exports.RISE * dt ? target : level + exports.RISE * dt;
    return -d <= exports.FALL * dt ? target : level - exports.FALL * dt;
}
/** A grain's threshold, made once: `random` its own random number (0..1), `outness` how far out its orbit is (0..1). */
function thresholdOf(random, outness) {
    return exports.RANDOM_SHARE * clamp01(random) + (1 - exports.RANDOM_SHARE) * clamp01(outness);
}
/** How strongly a grain shows at `level`: 0 until the level passes its threshold, then up to 1 over the next FADE. */
function alphaOf(level, threshold) {
    return clamp01((level - threshold) / exports.FADE);
}
/** A crowd's thresholds in ascending order (made once per crowd; `shownCount` needs it). */
function sortThresholds(thresholds) {
    return Float32Array.from(thresholds).sort();
}
/** How many grains are shown (alpha above 0) at `level`: those with a threshold below it. `sorted` is `sortThresholds`'s. */
function shownCount(sorted, level) {
    let lo = 0;
    let hi = sorted.length;
    while (lo < hi) {
        const mid = (lo + hi) >>> 1;
        if (sorted[mid] < level)
            lo = mid + 1;
        else
            hi = mid;
    }
    return lo;
}
/** Every grain's alpha at `level` into `out` (the thresholds' order); returns how many are shown. */
function fillAlpha(out, thresholds, level) {
    let shown = 0;
    for (let i = 0; i < thresholds.length; i += 1) {
        const a = alphaOf(level, thresholds[i]);
        out[i] = a;
        if (a > 0)
            shown += 1;
    }
    return shown;
}
const newRoom = () => ({ scale: 1 });
exports.newRoom = newRoom;
const newSystem = (sorted) => ({ level: 0, cells: 0, sorted, shownLevel: 0 });
exports.newSystem = newSystem;
/** The grains shown across `systems` at their levels each multiplied by `scale`. */
function totalShown(systems, scale) {
    let total = 0;
    for (const s of systems)
        total += shownCount(s.sorted, s.level * scale);
    return total;
}
/** The largest factor (0..1) that keeps the grains shown at or under `room`: 1 when they already fit. */
function fitScale(systems, room) {
    const most = Math.max(0, room);
    if (totalShown(systems, 1) <= most)
        return 1;
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 40; i += 1) {
        const mid = (lo + hi) / 2;
        if (totalShown(systems, mid) <= most)
            lo = mid;
        else
            hi = mid;
    }
    return lo;
}
/**
 * One frame of the wave: moves every system's level toward its target (by `cells`), fits the dots' room, and writes each
 * system's `shownLevel` (its level times the room's factor). Returns how many grains are shown in all, never more than `room`.
 */
function stepWave(wave, systems, dt, room) {
    for (const s of systems)
        s.level = stepLevel(s.level, targetLevel(s.cells), dt);
    const fit = fitScale(systems, room);
    // Short of room it falls at once; with room to spare it climbs back no faster than a level does.
    wave.scale = Math.min(fit, Math.min(1, wave.scale + exports.RISE * Math.max(0, dt)));
    let shown = 0;
    for (const s of systems) {
        s.shownLevel = s.level * wave.scale;
        shown += shownCount(s.sorted, s.shownLevel);
    }
    return shown;
}
