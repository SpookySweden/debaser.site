"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.keyOfFree = exports.weightNow = exports.nextMode = exports.CRASHES_ACTION = exports.MODES = exports.SCREEN_MOST = exports.ABOUT = exports.PLAIN = exports.STRONG = exports.LOOKED_MOST = exports.HOLD_S = exports.FADE_S = exports.GIVE = exports.HALF_LIFE_S = exports.LOCAL_FULL = exports.CROWD_REACH = exports.CROWD_SUNS = exports.candidateOf = exports.HEART_KEY = exports.systemKey = exports.freeKey = exports.newCrashLog = exports.LOG_MOST = void 0;
exports.weightOf = weightOf;
exports.nearestSystem = nearestSystem;
exports.record = record;
exports.describe = describe;
exports.watchCrashes = watchCrashes;
exports.trimAfter = trimAfter;
exports.crowdOf = crowdOf;
exports.showOf = showOf;
const powers_1 = require("../starfieldplus/powers");
/** The most records kept (the oldest go; the marks themselves are at most a few dozen). */
exports.LOG_MOST = 400;
const newCrashLog = () => ({ records: [], serial: 0, lumps: new Set(), ls: 0, memory: new Map() });
exports.newCrashLog = newCrashLog;
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
/** A free body's key, and a system's, and the heart's. */
const freeKey = (id) => `f${id}`;
exports.freeKey = freeKey;
const systemKey = (k) => `s${k}`;
exports.systemKey = systemKey;
exports.HEART_KEY = 'h';
/** How much of a crash it is: by the LIGHTER body (a lump 0.15, a planet 0.5, a sun or a whole system 0.85), 0.15 more if it was fast, 0.1 more if the heavier is a black hole or the heart. */
function weightOf(light, heavy, fast) {
    const base = light.lump ? 0.15 : light.kind === powers_1.PLANET ? 0.5 : 0.85;
    return Math.min(1, base + (fast ? 0.15 : 0) + (heavy.kind === powers_1.HOLE || heavy.heart === true ? 0.1 : 0));
}
function bodyOf(lumps, systems, w) {
    if (w.heart === true)
        return { key: exports.HEART_KEY, word: 'HEART', kind: powers_1.HOLE, m: w.m };
    if (w.body !== null) {
        const key = (0, exports.freeKey)(w.body.id ?? -1);
        const from = w.body.from;
        const word = w.body.kind === powers_1.HOLE ? 'BLACK HOLE' : w.body.kind === powers_1.SUN ? 'SUN' : lumps.has(key) ? 'LUMP' : from !== undefined && systems[from.k] !== undefined ? `${systems[from.k].name} ${ROMAN[from.p] ?? from.p + 1}` : 'PLANET';
        return { key, word, kind: w.body.kind, m: w.m };
    }
    return { key: (0, exports.systemKey)(w.system), word: systems[w.system]?.name ?? 'SYSTEM', kind: powers_1.SUN, m: w.m };
}
/** The system whose sun is nearest a place (-1: none). */
function nearestSystem(sb, systems, x, y, z) {
    let best = -1;
    let far = Infinity;
    for (let k = 0; k < systems.length; k += 1) {
        const d = (systems[k].x + sb.off[k * 3] - x) ** 2 + (systems[k].y + sb.off[k * 3 + 1] - y) ** 2 + (systems[k].z + sb.off[k * 3 + 2] - z) ** 2;
        if (d < far)
            [best, far] = [k, d];
    }
    return best;
}
/**
 * Writes a crash down. `time`: the galaxy's time now. The sandbox's `onCrash` calls this (`watchCrashes`); a check calls it
 * straight with a hand-made event.
 */
function record(log, sb, systems, time, e) {
    const rec = describe(log.lumps, sb, systems, time, log.ls, (log.serial += 1), e);
    for (const key of rec.made)
        log.lumps.add(key);
    log.records.push(rec);
    if (log.records.length > exports.LOG_MOST)
        log.records.splice(0, log.records.length - exports.LOG_MOST);
    return rec;
}
/** A crash as a record, written down or not: `lumps` are the lumps known so far (a lump's weight is the least), `n` its number. Used by the log and by foresight (a crash that has not happened yet). */
function describe(lumps, sb, systems, time, ls, n, e) {
    const [a, b] = [bodyOf(lumps, systems, e.a), bodyOf(lumps, systems, e.b)];
    // The heavier is a black hole or the heart if either is one (they are what they are), else by mass.
    const holeA = e.a.heart === true || e.a.kind === powers_1.HOLE;
    const holeB = e.b.heart === true || e.b.kind === powers_1.HOLE;
    const aHeavy = holeA !== holeB ? holeA : e.a.m >= e.b.m;
    const [heavy, light, heavyWho, lightWho] = aHeavy ? [a, b, e.a, e.b] : [b, a, e.b, e.a];
    const made = e.lumps.map((f) => (0, exports.freeKey)(f.id ?? -1));
    const rec = {
        n,
        t: time,
        ls,
        x: e.x,
        y: e.y,
        z: e.z,
        heavy,
        light,
        fast: e.fast,
        outcome: e.outcome,
        made,
        system: nearestSystem(sb, systems, e.x, e.y, e.z),
        weight: weightOf({ kind: lightWho.kind, lump: lumps.has(light.key) }, { kind: heavyWho.kind, heart: heavyWho.heart }, e.fast),
    };
    return rec;
}
/** The sandbox tells the log of every crash (one line in `collide`, in the systems' collision and in the heart's swallow). `now`: the galaxy's time. */
function watchCrashes(log, sb, systems, now) {
    sb.onCrash = (e) => void record(log, sb, systems, now(), e);
}
/** A rewind has put the galaxy back: the crashes after that moment (the log's own real seconds, `ls`) did not happen. */
function trimAfter(log, ls) {
    let keep = log.records.length;
    while (keep > 0 && log.records[keep - 1].ls > ls)
        keep -= 1;
    log.records.length = keep;
}
/** The record as the rule judges it. */
const candidateOf = (r) => ({
    key: `c${r.n}`,
    soon: false,
    weight: r.weight,
    x: r.x,
    y: r.y,
    z: r.z,
    system: r.system,
    who: [r.light.key, r.heavy.key],
    made: r.made,
    t: r.t,
    words: [r.light.word, r.heavy.word],
    fast: r.fast,
    outcome: r.outcome,
    n: r.n,
});
exports.candidateOf = candidateOf;
// ---- X7: which marks show ----
/** How many suns round a place make it crowded (over this, 1), and how far round counts. Tuned 2026-12-11 on the home galaxy's 320 systems: at 400 units a system has 0 to 15 neighbours, the middle one 8 (the thinker's 600 over 12 put nearly every system at 1). */
exports.CROWD_SUNS = 14;
exports.CROWD_REACH = 400;
/** The bodies in a system's reach that make its own crowding 1. */
exports.LOCAL_FULL = 40;
/**
 * How crowded a system's place is, 0 to 1: `0.6 x place + 0.4 x local`. `place`: the suns round it (until LIVING SKY's
 * `field.ts` lands, then its `stars`: this is the one function to change); `local`: what is in its own reach (its planets, and
 * the free bodies), over LOCAL_FULL, because a lone system filled with wreckage is crowded too.
 */
function crowdOf(sb, systems, k) {
    const s = systems[k];
    if (s === undefined)
        return 0;
    const [cx, cy, cz] = [s.x + sb.off[k * 3], s.y + sb.off[k * 3 + 1], s.z + sb.off[k * 3 + 2]];
    let near = 0;
    for (let j = 0; j < systems.length; j += 1) {
        if (j === k || sb.how[j] === powers_1.GONE)
            continue;
        const d = Math.hypot(systems[j].x + sb.off[j * 3] - cx, systems[j].y + sb.off[j * 3 + 1] - cy, systems[j].z + sb.off[j * 3 + 2] - cz);
        if (d < exports.CROWD_REACH)
            near += 1;
    }
    let local = s.planets.length;
    for (const f of sb.free)
        if (f.alive && Math.hypot(f.x - cx, f.y - cy, f.z - cz) < s.reach)
            local += 1;
    return Math.min(1, 0.6 * Math.min(1, near / exports.CROWD_SUNS) + 0.4 * Math.min(1, local / exports.LOCAL_FULL));
}
/** A purple mark's weight falls to half over this many seconds of the galaxy's time, so the old small ones give way first where it is busy. */
exports.HALF_LIFE_S = 300;
/** A mark shown stays until its weight is this far under the floor. */
exports.GIVE = 0.1;
/** Marks come and go over this long; the looked-at ones stay this long after he looks away. */
exports.FADE_S = 0.3;
exports.HOLD_S = 1;
/** Of everything the looked-at body brings: the most, and how strong it is drawn (others are 0.7). */
exports.LOOKED_MOST = 24;
exports.STRONG = 0.9;
exports.PLAIN = 0.7;
/** A mark from a partial flight (some bodies left out) is drawn this strong. */
exports.ABOUT = 0.4;
/** On the screen in all, besides the looked-at ones. */
exports.SCREEN_MOST = 12;
exports.MODES = ['smart', 'all', 'off'];
/** The strip's key `[X] CRASHES`: each press goes SMART, ALL, OFF and round. */
exports.CRASHES_ACTION = 'crashes';
const nextMode = (mode) => exports.MODES[(exports.MODES.indexOf(mode) + 1) % exports.MODES.length];
exports.nextMode = nextMode;
/** A mark's weight now: a past one has aged, a coming one has not. */
const weightNow = (c, now) => (c.soon ? c.weight : c.weight * 0.5 ** (Math.max(0, now - c.t) / exports.HALF_LIFE_S));
exports.weightNow = weightNow;
/**
 * Which marks show, and how strongly (X7). SMART: a mark shows if its weight is at least 0.8 x its place's crowding (an empty
 * system shows everything, the core only the great ones); a system keeps `round(8 - 7 x crowding)` of each colour, the heaviest
 * first; what is looked at always shows ALL of its own (its coming crash, every crash it was in, and one step back: the other
 * body's earlier crashes and the one that made it) up to 24, at 0.9. ALL: every mark, at most 12 of each colour. OFF: none.
 * No flicker: a mark shown stays until its weight is 0.1 under the floor, and marks fade in and out over 0.3 s.
 */
function showOf(cands, rule) {
    const mem = rule.memory;
    if (rule.mode === 'off') {
        mem.clear();
        return [];
    }
    const looked = new Set(rule.looked);
    const strong = new Set();
    if (looked.size > 0) {
        const direct = [];
        for (const c of cands)
            if (c.who.some((k) => looked.has(k)) || c.made.some((k) => looked.has(k)))
                direct.push(c);
        const others = new Set();
        for (const c of direct)
            for (const k of c.who)
                if (!looked.has(k))
                    others.add(k);
        const back = cands.filter((c) => !c.soon && !direct.includes(c) && (c.who.some((k) => others.has(k)) || c.made.some((k) => others.has(k))));
        // The coming first (all of them), then the past, the latest first.
        const all = [...direct.filter((c) => c.soon), ...[...direct.filter((c) => !c.soon), ...back].sort((p, q) => q.n - p.n)].slice(0, exports.LOOKED_MOST);
        for (const c of all)
            strong.add(c.key);
    }
    for (const c of cands) {
        const m = mem.get(c.key);
        if (strong.has(c.key))
            mem.set(c.key, { on: true, level: m?.level ?? 0, hold: rule.real + exports.HOLD_S * 1000 });
        else if (m !== undefined && m.hold > rule.real)
            strong.add(c.key);
    }
    const chosen = new Set(strong);
    const rest = cands.filter((c) => !strong.has(c.key));
    const byColour = [rest.filter((c) => c.soon), rest.filter((c) => !c.soon)];
    const onScreen = [0, 0];
    for (const group of byColour) {
        const colour = group.length > 0 && group[0].soon ? 0 : 1;
        const ranked = group
            .map((c) => ({ c, w: (0, exports.weightNow)(c, rule.now), crowd: rule.crowd(c.system) }))
            .filter(({ c, w, crowd }) => {
            if (rule.mode === 'all')
                return true;
            const floor = 0.8 * crowd;
            return mem.get(c.key)?.on === true ? w >= floor - exports.GIVE : w >= floor;
        })
            .sort((p, q) => q.w - p.w || (p.c.soon ? p.c.t - q.c.t : q.c.t - p.c.t));
        const rooms = new Map();
        for (const { c, crowd } of ranked) {
            if (onScreen[colour] >= exports.SCREEN_MOST)
                break;
            const room = rule.mode === 'all' ? Infinity : Math.round(8 - 7 * crowd);
            const used = rooms.get(c.system) ?? 0;
            if (used >= room)
                continue;
            rooms.set(c.system, used + 1);
            onScreen[colour] += 1;
            chosen.add(c.key);
        }
    }
    const out = [];
    const step = rule.dt / exports.FADE_S;
    const live = new Set();
    for (const c of cands) {
        const m = mem.get(c.key) ?? { on: false, level: 0, hold: 0 };
        m.on = chosen.has(c.key);
        m.level = Math.max(0, Math.min(1, m.level + (m.on ? step : -step)));
        if (m.level > 0 || m.on) {
            mem.set(c.key, m);
            live.add(c.key);
        }
        m.last = c;
        if (m.level > 0.01)
            out.push({ ...c, strength: m.level * (c.about === true ? exports.ABOUT : strong.has(c.key) ? exports.STRONG : exports.PLAIN), looked: strong.has(c.key) });
    }
    // What has gone from the list (a coming crash that changed, a crash a rewind took back) fades out over the same 0.3 s.
    for (const [key, m] of [...mem.entries()]) {
        if (live.has(key))
            continue;
        m.on = false;
        m.level -= step;
        if (m.level <= 0 || m.last === undefined)
            mem.delete(key);
        else
            out.push({ ...m.last, strength: m.level * exports.PLAIN, looked: false });
    }
    return out;
}
/** What a free body is known by to a record (`f12`), or null for one with no number yet (a saved scene's). */
const keyOfFree = (f) => (f.id === undefined ? null : (0, exports.freeKey)(f.id));
exports.keyOfFree = keyOfFree;
