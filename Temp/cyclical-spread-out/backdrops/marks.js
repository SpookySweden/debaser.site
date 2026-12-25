"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GO_ACTION = exports.marksNow = exports.JOIN_PX = void 0;
exports.yearsWords = yearsWords;
exports.webWords = webWords;
exports.joinMarks = joinMarks;
exports.fatedWords = fatedWords;
exports.setBackdropMarks = setBackdropMarks;
exports.subscribeToMarks = subscribeToMarks;
exports.spanWords = spanWords;
exports.crashWhen = crashWhen;
const time_scale_1 = require("./shared/time-scale");
const LARGE = [[1e9, 'BILLION'], [1e6, 'MILLION'], [1e3, 'THOUSAND']];
/** A span of years in words: `310 MILLION YEARS`. */
function yearsWords(years) {
    const y = Math.abs(years);
    for (const [size, word] of LARGE)
        if (y >= size)
            return `${Math.round(y / size)} ${word} YEARS`;
    return `${Math.round(y)} YEARS`;
}
/** A web mark's words, `since` real seconds after it came: `IN 1:07 (310 MILLION YEARS)`, then whose hole and what it takes. */
function webWords(w, since, world = w.world !== undefined) {
    // (On your own clock the shared clock's countdown is not yours: the world time alone.)
    const own = w.world === undefined ? yearsWords(w.years) : spanWords(w.world);
    if (world)
        return [w.left > 0 ? `IN ${own}` : `${own} AGO`, `${w.knot} ${w.left > 0 ? 'TAKES' : 'TOOK'} A ${w.kind}`, 'CLICK TO DIVE THERE'];
    const left = w.left - since;
    const s = Math.max(0, Math.floor(Math.abs(left)));
    const clock = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    const span = yearsWords(w.years * (left / (w.left === 0 ? 1 : w.left)));
    return [left > 0 ? `IN ${clock} (${span})` : `${clock} AGO (${span})`, `${w.knot} ${left > 0 ? 'TAKES' : 'TOOK'} A ${w.kind}`, 'CLICK TO DIVE THERE'];
}
/** X4: marks nearer than this many screen pixels to each other join into one `×N` in the far views. */
exports.JOIN_PX = 6;
/**
 * X4, FROM FAR OFF: marks nearer than `JOIN_PX` screen pixels to each other join into one `×` with a count (`×3`), red if any of
 * them is coming. The count is of every record in the systems joined, shown or not. A mark alone stays as it is. Strongest first,
 * so the same marks always join the same way.
 */
function joinMarks(marks, cell) {
    const reach = exports.JOIN_PX / Math.max(1, cell);
    const order = [...marks].sort((p, q) => Number(q.soon) - Number(p.soon) || q.strength - p.strength || (p.key < q.key ? -1 : 1));
    const groups = [];
    for (const m of order) {
        const home = groups.find((g) => Math.hypot(g.head.x - m.x, g.head.y - m.y) < reach);
        if (home === undefined)
            groups.push({ head: m, list: [m] });
        else
            home.list.push(m);
    }
    return groups.map(({ head, list }) => {
        const seen = new Set();
        let count = 0;
        for (const m of list) {
            if (m.sys === undefined || m.all === undefined)
                count += 1;
            else if (!seen.has(m.sys)) {
                seen.add(m.sys);
                count += Math.max(1, m.all);
            }
        }
        if (list.length === 1 && list[0].sys !== undefined)
            count = list[0].all ?? 1;
        return { head, count: Math.max(count, list.length), joined: list.length, soon: list.some((m) => m.soon) };
    });
}
/** A FATED mark's words, `since` real seconds after it came: `FATED · IN 4:12 (252 DAYS)` (the readout's 1 S = 1 DAY), then what it is. */
function fatedWords(f, since) {
    const left = f.left - since;
    const s = Math.max(0, Math.floor(Math.abs(left)));
    const clock = s >= 3600 ? `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    // (Your own clock: the world time until it, which is what your clock will have run when it happens.)
    const own = f.world === undefined ? null : f.world > 0 ? `IN ${spanWords(f.world)}` : `${spanWords(f.world)} AGO`;
    const when = own ?? (left > 0 ? `IN ${clock} (${s} DAYS)` : `${clock} AGO (${s} DAYS)`);
    const how = f.stopped === 0 ? ['YOU STOPPED IT'] : f.stopped === 1 ? ['SPARED, IT WAS ALREADY YOURS'] : [];
    return [`FATED · ${when}`, f.what, ...how];
}
let current = null;
const listeners = new Set();
const marksNow = () => current;
exports.marksNow = marksNow;
const isMode = (v) => v === 'smart' || v === 'all' || v === 'off';
/** What the sky sent, kept (null, or anything that is not marks, clears them). */
function setBackdropMarks(next, cell) {
    const raw = next;
    const ok = raw !== null && typeof raw === 'object' && isMode(raw.mode) && typeof raw.rate === 'number' && Array.isArray(raw.marks);
    const marks = ok ? { mode: raw.mode, rate: raw.rate, marks: raw.marks, storms: Array.isArray(raw.storms) ? raw.storms : undefined, cell, posts: raw.posts === undefined ? current?.posts : raw.posts, at: performance.now(), ...(raw.block === undefined ? {} : { block: raw.block }) } : null;
    if (marks === null && current === null)
        return;
    current = marks;
    for (const listener of listeners)
        listener();
}
function subscribeToMarks(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
}
/** A stretch of the galaxy's time in plain words: `3 MIN 12 S`, `2 H 5 MIN`, `4 D 3 H`, `1.2 YEARS`. */
function spanWords(seconds) {
    const s = Math.abs(seconds);
    if (!Number.isFinite(s))
        return '';
    if (s < 90)
        return `${Math.floor(s)} S`;
    if (s < 5400)
        return `${Math.floor(s / 60)} MIN ${String(Math.floor(s % 60)).padStart(2, '0')} S`;
    if (s < 172800)
        return `${Math.floor(s / 3600)} H ${Math.floor((s % 3600) / 60)} MIN`;
    if (s < 86400 * 90)
        return `${Math.floor(s / 86400)} D ${Math.floor((s % 86400) / 3600)} H`;
    if (s >= 1000 * time_scale_1.YEAR_S)
        return yearsWords(s / time_scale_1.YEAR_S);
    return `${(s / time_scale_1.YEAR_S).toFixed(s < time_scale_1.YEAR_S * 10 ? 2 : 0)} YEARS`;
}
/** When any other crash is, `since` real seconds after it came: `CRASH IN 12 S`, `CRASH 3 H 5 MIN AGO`. */
function crashWhen(m, rate, since) {
    const ago = m.world ?? m.ago + rate * since;
    return m.soon ? `CRASH IN ${m.about === true ? 'ABOUT ' : ''}${spanWords(Math.max(0, -ago))}` : `CRASH ${spanWords(ago)} AGO`;
}
/** The word a mark's click sends the sky, then the mark's key (X3). */
exports.GO_ACTION = 'crashgo:';
