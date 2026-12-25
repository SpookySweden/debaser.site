"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Lakes = exports.heldAt = exports.isSmall = exports.SEASON = void 0;
exports.walls = walls;
exports.lakeOf = lakeOf;
exports.standsAt = standsAt;
exports.tableOf = tableOf;
const raise_1 = require("./raise");
const lake_words_1 = require("./lake-words");
const lake_1 = require("./lake");
Object.defineProperty(exports, "heldAt", { enumerable: true, get: function () { return lake_1.heldAt; } });
const squares_1 = require("./squares");
/** A season, seconds: so long a tree lives in water, and so long reed takes to come. */
exports.SEASON = 90 * 86400;
/** Metres: a lake less deep than this isn't one. Metres: so far down a river is followed. */
const LEAST = 0.3, FAR = 30000;
/** Rocks that touch one another are one wall. In one order for everybody, whichever way they came. */
function walls(strokes) {
    const R = strokes.filter((s) => s.rock === true).sort((a, b) => (a.at ?? 0) - (b.at ?? 0) || a.x - b.x || a.y - b.y || a.r - b.r || a.deep - b.deep), out = [];
    for (const s of R) {
        const mine = out.filter((w) => w.some((o) => Math.hypot(o.x - s.x, o.y - s.y) < (o.r + s.r) * 0.85)), all = [...mine.flat(), s];
        for (const w of mine)
            out.splice(out.indexOf(w), 1);
        out.push(all);
    }
    for (const w of out)
        w.sort((a, b) => (a.at ?? 0) - (b.at ?? 0) || a.x - b.x || a.y - b.y);
    return out;
}
/** What has come down between two moments. */
function cameIn(comes, gaps, a, b) { let v = comes * (b - a); for (const [p, q, c] of gaps)
    v -= c * Math.max(0, Math.min(b, q) - Math.max(a, p)); return Math.max(0, v); }
/** When so much more has come: what comes only grows, so it is found by halving. */
function fullBy(comes, gaps, at, more) { let a = 0, b = 60; while (cameIn(comes, gaps, at, at + b) < more) {
    a = b;
    b *= 2;
    if (b > 1e12)
        return lake_1.NEVER * 1e6;
} for (let k = 0; k < 60; k += 1) {
    const m = (a + b) / 2;
    if (cameIn(comes, gaps, at, at + m) < more)
        a = m;
    else
        b = m;
} return at + b; }
/** Over the sill it stands as much higher as it must to let through what comes in. */
const headOf = (comes, b, since) => (comes / (1.7 * b.wide)) ** (2 / 3) * Math.min(1, Math.max(0, since) / 600);
/** The times in which a lake lets nothing by. */
function quiet(L) { return L.stages.flatMap((s, k) => { const next = L.stages[k + 1]?.at ?? 1e15, to = Math.min(next, s.full); return s.basin === null || to <= s.at ? [] : [[s.at, to, L.comes]]; }); }
/** The stream from the sill to the river below, its corners rounded off, `POINTS` places at the most. */
function brookOf(way, under) {
    if (way.length < 2)
        return { brook: [], joins: 0 };
    let P = way.map((p) => [...p]);
    const [ex, ey] = P[P.length - 1];
    let joins = 0, by = 1e18, end = under[0];
    for (const c of under) {
        const d = (c.x - ex) ** 2 + (c.y - ey) ** 2;
        if (d < by) {
            by = d;
            joins = c.along;
            end = c;
        }
    }
    P.push([end.x, end.y, P[P.length - 1][2]]);
    for (let t = 0; t < 3; t += 1)
        P = P.map((p, k) => (k === 0 || k === P.length - 1 ? p : [0, 1, 2].map((c) => (P[k - 1][c] + 2 * p[c] + P[k + 1][c]) / 4)));
    const every = Math.max(1, (P.length - 1) / (lake_words_1.POINTS - 1)), out = [];
    let along = 0, q = P[0];
    for (let k = 0; k < Math.min(lake_words_1.POINTS, P.length); k += 1) {
        const p = P[Math.min(P.length - 1, Math.round(k * every))];
        along += Math.hypot(p[0] - q[0], p[1] - q[1]);
        out.push([p[0], p[1], p[2], along]);
        q = p;
    }
    return { brook: out, joins };
}
/** A coarser line of the same river, told by the finer one's metres where the two go side by side, so that a place is as far down the river on either. */
function paced(C, fine) { let k = 0, was = 0, off = 0; return C.map((p) => { let best = -1, by = 260; for (let q = k; q < Math.min(fine.length, k + 400); q += 1) {
    const d = Math.hypot(fine[q].x - p.x, fine[q].y - p.y);
    if (d < by) {
        by = d;
        best = q;
    }
} if (best >= 0 && best < fine.length - 1) {
    k = best;
    was = Math.max(was, fine[best].along);
    off = was - p.along;
    return { ...p, along: was };
} was = Math.max(was, p.along + off); return { ...p, along: was }; }); }
/** A wall less than this across is a rock in the river: running water (`pool.ts`) goes round it, or over the meadow. No map of 6 m places could tell it. */
const BROAD = 45;
const isSmall = (w) => Math.max(Math.max(...w.map((s) => s.x + s.r)) - Math.min(...w.map((s) => s.x - s.r)), Math.max(...w.map((s) => s.y + s.r)) - Math.min(...w.map((s) => s.y - s.r))) < BROAD;
exports.isSmall = isSmall;
/** What one wall holds back. Null: it shuts no river. `G.lacks` says what ground is missing (then nothing it says counts). `within`: the ground as it is with only so many of the wall's rocks. */
function lakeOf(wall, G, within, others = []) {
    const free = (p, more) => wall.every((s) => Math.hypot(p.x - s.x, p.y - s.y) > s.r * 0.86 + more);
    let x = 0, y = 0;
    for (const s of wall) {
        x += s.x / wall.length;
        y += s.y / wall.length;
    }
    const all = (0, lake_1.stretches)(G, 7, x, y, 1500, 2e6);
    let best = null;
    for (const s of all)
        if (!free({ x: s[0], y: s[1] }, -0.35 * wall[0].r) && (best === null || s[5] > best[5] * 1.02))
            best = s;
    if (best === null || G.lacks.size > 0)
        return null;
    const down = (0, lake_1.follow)(all, best, true, 3000, 12), up = (0, lake_1.follow)(all, best, false, 1500, 12), high = (p) => wall.reduce((h, s) => h + (0, raise_1.rockAt)(p.x - s.x, p.y - s.y, s.r, -s.deep, (0, raise_1.seedOf)(s.x, s.y), 0), 0), clear = (C) => { let k = C.length - 1; while (k >= 0 && high(C[k]) < 0.2)
        k -= 1; return k + 2 < C.length ? k + 2 : -1; }; /* (From where no more of it lies in the river's bed.) */
    const a = up[clear(up)], b = clear(down);
    if (a === undefined || b < 0)
        return null;
    const under = down.slice(b).map((p) => ({ ...p, along: p.along - down[b].along }));
    // (Lakes above it: those whose river comes by here.)
    const stages = [], comes = best[5] * lake_1.RUNS, bx = best[0], by_ = best[1], gaps = others.filter((L) => L.land < best[5] * 1.001 && (L.below.get(7) ?? []).some((p) => Math.hypot(p.x - bx, p.y - by_) < 30)).flatMap((L) => quiet(L));
    let last = null;
    for (let k = 0; k < wall.length; k += 1) {
        if (k + 1 < wall.length && (wall[k + 1].at ?? 0) === (wall[k].at ?? 0))
            continue;
        const ground = within(wall.slice(0, k + 1));
        let basin = null;
        for (let m = 0; m < lake_1.MAPS.length; m += 1) {
            basin = (0, lake_1.basinOf)(ground, m, x, y, [a.x, a.y], under, 90);
            if (ground.lacks.size > 0) {
                for (const n of ground.lacks)
                    G.lacks.add(n);
                return null;
            }
            if (basin === null || !basin.open)
                break;
        }
        if (basin !== null && (basin.sill - basin.low < LEAST || basin.open))
            basin = null;
        const at = wall[k].at ?? 0, prev = last, went = prev === null || prev.basin === null || at >= prev.full;
        let had = 0;
        if (prev !== null && prev.basin !== null)
            had = at >= prev.full ? prev.basin.most + prev.basin.area * headOf(comes, prev.basin, at - prev.since) : prev.had + cameIn(comes, gaps, prev.at, at);
        if (basin === null)
            last = { at, basin, had: 0, full: at, shut: at, since: at };
        else {
            const at0 = had >= basin.most, full = at0 ? at : fullBy(comes, gaps, at, basin.most - had);
            last = { at, basin, had: Math.min(had, basin.most), full, shut: went && !(at0 && prev?.basin) ? at : prev.shut, since: at0 && prev !== null && prev.basin !== null && went ? prev.since : full };
        }
        stages.push(last);
    }
    if (stages.every((s) => s.basin === null))
        return null;
    const below = new Map([[7, under]]);
    for (const [l, half, reach] of [[6, 6000, 48], [5, 24000, 190]]) {
        const S = (0, lake_1.stretches)(G, l, x, y, half, best[5] * 0.7);
        let s = null, by = reach * 4;
        for (const o of S) {
            const d = Math.hypot(o[0] - under[0].x, o[1] - under[0].y);
            if (d < by) {
                by = d;
                s = o;
            }
        }
        if (s !== null)
            below.set(l, paced((0, lake_1.follow)(S, s, true, FAR, reach), below.get(l + 1) ?? under));
    }
    const { brook, joins } = brookOf([...stages].reverse().find((s) => s.basin !== null)?.basin?.way ?? [], under);
    G.lacks.clear();
    const box = [1e9, 1e9, -1e9, -1e9], far = (px, py, m) => { box[0] = Math.min(box[0], px - m); box[1] = Math.min(box[1], py - m); box[2] = Math.max(box[2], px + m); box[3] = Math.max(box[3], py + m); };
    for (const s of wall)
        far(s.x, s.y, s.r);
    for (const g of stages)
        if (g.basin !== null)
            for (let k = 0; k < lake_1.CELLS * lake_1.CELLS; k += 1)
                if (g.basin.from[k] < lake_1.NEVER)
                    far(g.basin.x0 + (k % lake_1.CELLS) * g.basin.one, g.basin.y0 + Math.floor(k / lake_1.CELLS) * g.basin.one, g.basin.one * 2);
    for (const p of brook)
        far(p[0], p[1], 20);
    return { rocks: [...wall], comes, land: best[5], gaps, stages, below, brook, joins, box };
}
/** How it stands at a moment. */
function standsAt(L, now) {
    let g = null;
    for (const s of L.stages) {
        if (s.at > now)
            break;
        g = s;
    }
    if (g === null || g.basin === null)
        return { level: -lake_1.NEVER, hollow: 0, inIt: -lake_1.NEVER, holds: 0, full: false, shut: -1, over: -1, basin: null };
    const b = g.basin, full = now >= g.full, holds = full ? b.most : Math.min(b.most, g.had + cameIn(L.comes, L.gaps, g.at, now)), l = (0, lake_1.levelFor)(b, holds), over = now - g.since;
    return full ? { level: b.sill + headOf(L.comes, b, over), hollow: b.hollows.length + 1, inIt: -lake_1.NEVER, holds, full, shut: now - g.shut, over, basin: b } : { ...l, holds, full, shut: now - g.shut, over: -1, basin: b };
}
function tableOf(hand, strokes, raw) {
    const rest = strokes.filter((s) => s.rock !== true).sort((a, b) => a.x - b.x || a.y - b.y || a.r - b.r || a.deep - b.deep), of = (rocks) => { const H = hand.with([...rest, ...rocks]); return (l, f, i, j) => H.square(l, f, i, j, raw); }, every = walls(strokes), all = every.flat(), W = every.filter((w) => !(0, exports.isSmall)(w)), G = new lake_1.Ground(hand.frame, raw), list = [], out = { list, maps: [], at: [], brooks: new Float32Array(lake_words_1.POINTS * lake_words_1.AWAKE * 4), lacks: [], n: strokes.length };
    // (The walls highest up a river first: what they keep back doesn't come to those below. How much land a river has says so.)
    const F = new lake_1.Ground(hand.frame, raw), landOf = new Map(W.map((w) => { let most = 0; for (const o of (0, lake_1.stretches)(F, 7, w[0].x, w[0].y, 1500, 2e6))
        if (w.some((s) => Math.hypot(o[0] - s.x, o[1] - s.y) < s.r))
            most = Math.max(most, o[5]); return [w, most]; }));
    if (F.lacks.size > 0) {
        out.lacks = [...F.lacks];
        return out;
    }
    W.sort((a, b) => landOf.get(a) - landOf.get(b));
    for (const w of W) {
        const others = all.filter((s) => !w.includes(s)), L = lakeOf(w, G, (rocks) => new lake_1.Ground(hand.frame, of([...others, ...rocks])), list);
        if (G.lacks.size > 0) {
            out.lacks = [...G.lacks];
            return out;
        }
        if (L !== null && list.length < lake_words_1.AWAKE)
            list.push(L);
    }
    if (list.length === 0)
        return out;
    const rocks = list[0].rocks, cx = rocks.reduce((s, r) => s + r.x, 0) / rocks.length, cy = rocks.reduce((s, r) => s + r.y, 0) / rocks.length;
    const bx = Math.round(cx / lake_1.MAPS[0].one - lake_1.CELLS / 2) * lake_1.MAPS[0].one, by = Math.round(cy / lake_1.MAPS[0].one - lake_1.CELLS / 2) * lake_1.MAPS[0].one;
    list.forEach((L, id) => L.brook.forEach((p, k) => { const a = L.brook[Math.max(0, k - 1)], z = L.brook[Math.min(L.brook.length - 1, k + 1)]; out.brooks.set([p[0] - bx, p[1] - by, Math.max(0, a[2] - z[2]) / Math.max(1, z[3] - a[3]), p[3]], (id * lake_words_1.POINTS + k) * 4); }));
    lake_1.MAPS.forEach(({ one, level }) => {
        const A = new Float32Array(lake_1.CELLS * lake_1.CELLS * 4), x0 = Math.round(cx / one - lake_1.CELLS / 2) * one, y0 = Math.round(cy / one - lake_1.CELLS / 2) * one;
        out.maps.push(A);
        out.at.push([x0, y0, one]);
        for (let k = 0; k < A.length; k += 4) {
            A[k] = lake_1.NEVER;
            A[k + 2] = -1;
        }
        /** Along a line, every place within so many cells of it. */
        const along = (a, z, wide, f) => { const n = Math.max(1, Math.ceil(Math.hypot(z[0] - a[0], z[1] - a[1]) / one)); for (let t = 0; t < n; t += 1) {
            const c0 = Math.floor((a[0] + ((z[0] - a[0]) * t) / n - x0) / one), r0 = Math.floor((a[1] + ((z[1] - a[1]) * t) / n - y0) / one);
            for (let q = -wide; q <= wide; q += 1)
                for (let p = -wide; p <= wide; p += 1) {
                    const c = c0 + p, r = r0 + q;
                    if (c >= 0 && r >= 0 && c < lake_1.CELLS && r < lake_1.CELLS && p * p + q * q <= wide * wide + 1)
                        f((r * lake_1.CELLS + c) * 4, t / n);
                }
        } };
        list.forEach((L, id) => {
            const g = [...L.stages].reverse().find((s) => s.basin !== null)?.basin ?? null;
            if (g !== null) {
                const w = Math.max(1, Math.round(g.one / one));
                for (let k = 0; k < lake_1.CELLS * lake_1.CELLS; k += 1) {
                    const v = g.from[k];
                    if (v >= lake_1.NEVER)
                        continue;
                    const X = g.x0 + ((k % lake_1.CELLS) + 0.5) * g.one, Y = g.y0 + (Math.floor(k / lake_1.CELLS) + 0.5) * g.one;
                    for (let q = 0; q < w; q += 1)
                        for (let p = 0; p < w; p += 1) {
                            const c = Math.floor((X + (p - (w - 1) / 2) * one - x0) / one), r = Math.floor((Y + (q - (w - 1) / 2) * one - y0) / one);
                            if (c < 0 || r < 0 || c >= lake_1.CELLS || r >= lake_1.CELLS)
                                continue;
                            const o = (r * lake_1.CELLS + c) * 4;
                            if (v < A[o]) {
                                A[o] = v;
                                A[o + 1] = id + lake_words_1.AWAKE * g.hollow[k];
                            }
                        }
                }
            }
            // (The stream over the sill: which stretch of it is nearest, as -2 - its number.)
            const nearest = new Map(), by = (a, z, wide, put) => { const dx = z[0] - a[0], dy = z[1] - a[1], l2 = Math.max(1e-6, dx * dx + dy * dy); along(a, z, wide, (o) => { const c = (o / 4) % lake_1.CELLS, px = x0 + (c + 0.5) * one - a[0], py = y0 + (Math.floor(o / 4 / lake_1.CELLS) + 0.5) * one - a[1], t = Math.min(1, Math.max(0, (px * dx + py * dy) / l2)), d = Math.hypot(px - dx * t, py - dy * t); if (d < (nearest.get(o) ?? 1e9)) {
                nearest.set(o, d);
                put(o, t);
            } }); };
            for (let k = 1; k < L.brook.length; k += 1)
                by(L.brook[k - 1], L.brook[k], one < 10 ? 2 : 1, (o) => { if (A[o + 2] < 0) {
                    A[o + 2] = -1 - k;
                    A[o + 3] = 8 * id;
                } });
            // (The river below, as each of the squares that may be drawn here has it: the finer line first, the coarser one where that has none.)
            for (const l of [level, level - 1]) {
                const C = L.below.get(l);
                if (C === undefined)
                    continue;
                const mine = new Map();
                nearest.clear();
                for (let k = 1; k < C.length; k += 1) {
                    const a = C[k - 1], z = C[k];
                    by([a.x, a.y], [z.x, z.y], Math.max(1, Math.ceil((z.half + (one < 10 ? 14 : one * 0.6)) / one)), (o, t) => mine.set(o, [a.along + (z.along - a.along) * t, z.land]));
                }
                for (const [o, [d, land]] of mine)
                    if (A[o + 2] < 0) {
                        A[o + 2] = d;
                        A[o + 3] = Math.min(1, L.land / land) * 0.999 + 8 * id;
                    }
            }
        });
    });
    return out;
}
class Lakes {
    constructor(hand) {
        this.hand = hand;
        /** The world's clock, seconds. */
        this.now = 0;
        this.list = [];
        this.told = { ms: 0, lakes: 0, lacks: 0 };
        this.stale = true;
        this.version = 0;
        this.card = null;
        this.table = null;
        this.sent = new Set();
        this.near = new WeakMap();
        this.levels = new Float32Array(lake_words_1.AWAKE);
        this.hollows = new Float32Array(lake_words_1.AWAKE * 2);
        this.flows = new Float32Array(lake_words_1.AWAKE * 4);
        /** Boxes of ground the second program is for: x0, y0, x1, y1. */
        this.boxes = [];
        this.rising = null;
        this.left = new Map();
        this.said = '';
        this.inPool = new Set();
        /** Trees die as the water of a season ago rises: each half metre of it their shade is told anew. */
        this.died = '';
        this.lifted = null;
    }
    came(s, n) { void n; if (s.rock !== true && this.list.length === 0)
        return; this.stale = true; if (s.rock === true) {
        this.boxes.push([s.x - s.r, s.y - s.r, s.x + s.r, s.y + s.r]);
        this.version += 1;
    } }
    /** A rock is just rising (null: no more). */
    rises(s) { this.version += 1; this.rising = s === null ? null : [s.x - s.r, s.y - s.r, s.x + s.r, s.y + s.r]; }
    /** A stroke is being taken back, so much of it still stands: the lakes it holds run out with it. */
    ebbs(s, left) { for (const L of this.list)
        if (L.rocks.some((o) => o.x === s.x && o.y === s.y && o.r === s.r && o.deep === s.deep))
            this.left.set(L, left); }
    /** ...and it is gone. */
    went() { this.stale = true; this.version += 1; if (!this.hand.strokes.some((o) => o.rock === true)) {
        this.list = [];
        this.table = null;
        this.boxes = [];
        this.left.clear();
        this.told.lakes = 0;
    } }
    lost() { this.card = null; }
    /** Has water risen or gone since the picture before, or a river come or dried? Then it is shown at once, and not eased in as what only grows clearer is. */
    moves() { const s = this.list.map((L, k) => { const q = this.stands(k); return `${q.level.toFixed(3)} ${q.hollow} ${q.inIt.toFixed(3)} ${this.left.get(L) ?? 1} ${q.shut < 9e4 ? q.shut : 0} ${q.over < 9e4 ? q.over : 0}`; }).join(); if (s === this.said)
        return false; this.said = s; return true; }
    stands(k) { return standsAt(this.list[k], this.now); }
    /** Once a picture: whoever helps is asked for the table of rocks that changed; without a helper the page makes it. `raw`: the land as nobody touched it. */
    work(raw, ask) {
        if (this.list.length > 0)
            this.dies();
        if (this.hand.water !== null || !this.stale)
            return;
        const poolDone = this.small(raw, ask), { hand } = this;
        const t0 = performance.now(), T = tableOf(hand, hand.strokes, raw);
        this.told.ms = performance.now() - t0;
        this.took(T, ask);
        if (!poolDone)
            this.stale = true;
    }
    /** All of it is made anew. */
    again() { this.stale = true; this.inPool.clear(); }
    /** Rocks in the river, near where water runs: `pool.ts` is told each once. */
    small(raw, ask) {
        const { pool, strokes, frame } = this.hand;
        if (pool === null)
            return true;
        for (const s of this.inPool)
            if (!strokes.includes(s)) {
                this.inPool.clear();
                this.hand.poolAgain();
                break;
            }
        for (const w of walls(strokes)) {
            if (!(0, exports.isSmall)(w))
                continue;
            for (const s of w) {
                if (this.inPool.has(s))
                    continue;
                const G = new lake_1.Ground(frame, raw), near = (0, lake_1.stretches)(G, 7, s.x, s.y, 60, 2e6).filter((o) => Math.hypot(o[0] - s.x, o[1] - s.y) < s.r + 30);
                if (G.lacks.size > 0) {
                    ask([...G.lacks]);
                    return false;
                }
                this.inPool.add(s);
                const seed = (0, raise_1.seedOf)(s.x, s.y);
                if (near.length > 0)
                    pool.rock(s.x, s.y, s.r, Math.max(...near.map((o) => o[5])) * lake_1.RUNS, (x, y) => (0, raise_1.rockAt)(x - s.x, y - s.y, s.r, -s.deep, seed, 0));
            }
        }
        return true;
    }
    /** The table has come. One that was made before the last stroke still counts until the next is here. */
    took(T, ask = null) {
        this.told.lacks = T.lacks.length;
        if (T.lacks.length > 0) {
            ask?.(T.lacks);
            return;
        }
        const { hand } = this;
        this.table = T;
        this.list = T.list;
        this.left.clear();
        this.told.lakes = T.list.length;
        if (T.n === hand.strokes.length)
            this.stale = false;
        this.sent.clear();
        this.version += 1;
        this.boxes = hand.strokes.filter((s) => s.rock === true).map((s) => [s.x - s.r, s.y - s.r, s.x + s.r, s.y + s.r]);
        for (const L of T.list) {
            this.boxes.push(L.box);
            for (const C of L.below.values())
                for (let k = 0; k < C.length; k += 24) {
                    const P = C.slice(k, k + 25), x = P.map((p) => p.x), y = P.map((p) => p.y);
                    this.boxes.push([Math.min(...x) - 40, Math.min(...y) - 40, Math.max(...x) + 40, Math.max(...y) + 40]);
                }
        }
    }
    dies() { const s = this.list.map((L) => { const q = standsAt(L, this.now - exports.SEASON); return q.basin === null ? '' : Math.floor(q.level * 2); }).join(); if (s === this.died)
        return; this.died = s; for (const L of this.list) {
        const [a, b, c, d] = L.box;
        this.hand.moved.push([(a + c) / 2, (b + d) / 2, Math.min(300, Math.hypot(c - a, d - b) / 2), 'lies']);
    } }
    /** Has any lake stood for a season? */
    drowns() { return this.list.some((L) => standsAt(L, this.now - exports.SEASON).basin !== null); }
    /** A piece under a lake stands as high as the water may come: by its height it is told whether it lies in the picture. */
    lifts(n) {
        if (this.list.length === 0)
            return;
        const F = this.hand.frame, up = (0, squares_1.dot)(n.mid, F[2]);
        if (up <= 0.5)
            return;
        const x = ((0, squares_1.dot)(n.mid, F[0]) / up) * squares_1.RADIUS, y = ((0, squares_1.dot)(n.mid, F[1]) / up) * squares_1.RADIUS, r = Math.hypot(n.hx, n.hy) * 1.15 + n.wide / 8;
        for (const L of this.list) {
            const b = L.box;
            if (x + r < b[0] || x - r > b[2] || y + r < b[1] || y - r > b[3])
                continue;
            for (const s of L.stages)
                if (s.basin !== null && n.low < s.basin.sill)
                    n.high = Math.max(n.high, s.basin.sill + 1);
        }
    }
    /** ...told to all there are, once a table has come (those made later are told as they are made). */
    lift(roots) { if (this.table === this.lifted)
        return; this.lifted = this.table; const walk = (n) => { this.lifts(n); n.kids?.forEach(walk); }; roots.forEach(walk); }
    /** Is a piece of land one that the second program is for? */
    touches(n) {
        const had = this.near.get(n);
        if (had !== undefined && had >> 1 === this.version)
            return (had & 1) === 1;
        const F = this.hand.frame, up = (0, squares_1.dot)(n.mid, F[2]);
        let on = false;
        if (up > 0.5) {
            const x = ((0, squares_1.dot)(n.mid, F[0]) / up) * squares_1.RADIUS, y = ((0, squares_1.dot)(n.mid, F[1]) / up) * squares_1.RADIUS, r = Math.hypot(n.hx, n.hy) * 1.15 + n.wide / 8;
            for (const b of this.rising === null ? this.boxes : [this.rising, ...this.boxes])
                if (x + r > b[0] && x - r < b[2] && y + r > b[1] && y - r < b[3]) {
                    on = true;
                    break;
                }
        }
        this.near.set(n, this.version * 2 + (on ? 1 : 0));
        return on;
    }
    /** The second program, in use, is told all of it. `eye`: on the ball. `unit`: where the maps go. Null: in the frame itself, for the river's own face. `late`: the levels as they were a season ago, half a metre lower, for what stands in the water. */
    tell(gl, at, eye, unit, late = false) {
        const T = gl.TEXTURE_2D_ARRAY, F = this.hand.frame, ex = eye === null ? 0 : (0, squares_1.dot)(eye, F[0]), ey = eye === null ? 0 : (0, squares_1.dot)(eye, F[1]), w = eye === null ? 1 : this.hand.width;
        gl.activeTexture(gl.TEXTURE0 + unit);
        if (this.card === null || this.card.gl !== gl) {
            const map = gl.createTexture();
            gl.bindTexture(T, map);
            gl.texStorage3D(T, 1, gl.RGBA32F, lake_1.CELLS, lake_1.CELLS, lake_1.MAPS.length + 1);
            for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]])
                gl.texParameteri(T, k, v);
            this.card = { gl, map };
            this.sent.clear();
        }
        gl.bindTexture(T, this.card.map);
        const { table } = this;
        if (table !== null && table.maps.length > 0)
            for (let m = 0; m < lake_1.MAPS.length; m += 1)
                if (!this.sent.has(m)) {
                    if (m === 0)
                        gl.texSubImage3D(T, 0, 0, 0, lake_1.MAPS.length, lake_words_1.POINTS, lake_words_1.AWAKE, 1, gl.RGBA, gl.FLOAT, table.brooks);
                    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
                    gl.texSubImage3D(T, 0, 0, 0, m, lake_1.CELLS, lake_1.CELLS, 1, gl.RGBA, gl.FLOAT, table.maps[m]);
                    this.sent.add(m);
                }
        const P = new Float32Array(lake_1.MAPS.length * 3).fill(1e9);
        (table?.at ?? []).forEach((a, m) => { P[m * 3] = a[0] * w - ex; P[m * 3 + 1] = a[1] * w - ey; P[m * 3 + 2] = a[2] * w; });
        this.levels.fill(-lake_1.NEVER);
        this.flows.fill(-1);
        this.list.forEach((L, k) => { const s = late ? standsAt(L, this.now - exports.SEASON) : this.stands(k), left = this.left.get(L) ?? 1; this.levels[k] = s.basin === null ? -lake_1.NEVER : s.basin.low + (s.level - s.basin.low) * left; this.hollows[k * 2] = s.hollow; this.hollows[k * 2 + 1] = left < 1 && s.basin !== null ? Math.min(s.inIt, this.levels[k]) : s.inIt; this.flows.set([s.shut, s.full ? s.over : -1, L.joins, L.brook.length > 0 ? L.brook[L.brook.length - 1][3] : 0], k * 4); });
        gl.uniform1i(at.uLakes, unit);
        gl.uniform3fv(at.uLakeAt, P);
        if (late)
            for (let k = 0; k < this.list.length; k += 1) {
                this.levels[k] -= 0.5;
                this.hollows[k * 2 + 1] -= 0.5;
            }
        gl.uniform1fv(at.uLevel, this.levels);
        if (at.uSpan)
            gl.uniform1fv(at.uSpan, Float32Array.from({ length: lake_words_1.AWAKE }, (_, k) => { const L = this.list[k], s = L === undefined ? null : this.stands(k); return s === null || s.basin === null ? 0 : Math.sqrt(s.basin.area * (s.full ? 1 : Math.min(1, s.holds / s.basin.most) ** 0.6)); }));
        if (at.uGrownBy)
            gl.uniform1fv(at.uGrownBy, Float32Array.from({ length: lake_words_1.AWAKE }, (_, k) => { const s = this.list[k] === undefined ? null : this.stands(k), t = s === null || !s.full ? 0 : Math.min(1, Math.max(0, s.over / exports.SEASON - 0.3) / 1.2); return t * t * (3 - 2 * t); }));
        gl.uniform4fv(at.uFlow, this.flows);
        gl.uniform2fv(at.uHollow, this.hollows);
        if (at.uBrook)
            gl.uniform1fv(at.uBrook, Float32Array.from({ length: lake_words_1.AWAKE }, (_, k) => (this.list[k] === undefined ? 0 : Math.min(9, 1.9 * Math.sqrt(this.list[k].comes)))));
        if (eye !== null)
            this.hand.tellRocks(gl, at, eye);
    }
}
exports.Lakes = Lakes;
