"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.newRewind = newRewind;
exports.rewindTick = rewindTick;
exports.rewindBack = rewindBack;
function newRewind(every = 1, most = 120) {
    return {
        every: Number.isFinite(every) && every > 0 ? every : 1,
        most: Number.isFinite(most) ? Math.max(1, Math.floor(most)) : 120,
        last: Number.NaN,
        snaps: [],
    };
}
function takeSnapshot(sb) {
    return {
        free: sb.free.map((f) => ({ ...f })),
        off: sb.off.slice(),
        vel: sb.vel.slice(),
        how: sb.how.slice(),
        grown: sb.grown.slice(),
        moving: sb.moving.slice(),
        well: sb.well === null ? null : { x: sb.well.x, y: sb.well.y, z: sb.well.z },
        touched: sb.touched,
    };
}
/** Keeps a copy of `sb` if `every` seconds have passed since the last one; returns whether it stored. */
function rewindTick(r, sb, clockS) {
    if (!Number.isFinite(clockS))
        return false;
    if (r.snaps.length > 0) {
        if (Number.isNaN(r.last) || clockS < r.last) {
            r.last = clockS;
            return false;
        }
        if (clockS - r.last < r.every)
            return false;
    }
    if (r.snaps.length >= r.most)
        r.snaps.splice(0, r.snaps.length - r.most + 1);
    r.snaps.push(takeSnapshot(sb));
    r.last = clockS;
    return true;
}
/** Puts `sb` back `seconds` ago (to the whole snapshot); false, nothing changed, when the ring is empty or `seconds` is not a number. */
function rewindBack(r, sb, seconds) {
    const n = r.snaps.length;
    if (n === 0 || Number.isNaN(seconds))
        return false;
    const back = Math.min(n - 1, Math.max(0, Math.round(seconds / r.every)));
    const at = n - 1 - back;
    const s = r.snaps[at];
    r.snaps.length = at + 1; // the newer ones go; this one stays, as the state now is
    sb.free.length = 0;
    for (const f of s.free)
        sb.free.push({ ...f });
    sb.off.set(s.off);
    sb.vel.set(s.vel);
    sb.how.set(s.how);
    sb.grown.set(s.grown);
    sb.moving.length = 0;
    for (const m of s.moving)
        sb.moving.push(m);
    sb.well = s.well === null ? null : { x: s.well.x, y: s.well.y, z: s.well.z };
    sb.touched = s.touched;
    sb.grab = null;
    r.last = Number.NaN;
    return true;
}
