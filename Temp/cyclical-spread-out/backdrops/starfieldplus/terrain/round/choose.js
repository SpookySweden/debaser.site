"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Choice = exports.SPEND = void 0;
/**
 * CHOOSING THE LAND (docs/lanes/choose-land/BRIEF.md): for every picture, which pieces of land are drawn, what is made ready for the card, and what is given up for it. The rules are the ground lane's; this is the page's own thread
 * kept under two milliseconds: choosing and making ready take turns, a picture each; what is made comes from helpers (`land-helper.ts`); and what will be wanted is asked for before it is.
 *
 * WHO WALKS sees new land ahead (the ring just outside the distance at which a piece is wanted). WHO TURNS sees new land at one edge: there it is asked for as far past the edge as one turns while it is made, and room for it is
 * made by giving up what one turns away from.
 */
const squares_1 = require("./squares");
/** The choice looks this much wider than the picture (radians): it stays good while one turns by less. */
const WIDER = 0.06;
/** All of a picture's choosing and making ready, ms: while nothing is late, while land one sees is, and before anything has been shown. One piece at least gets done. */
exports.SPEND = { calm: 1.7, late: 3.2, fresh: 7 };
/** Skins laid on the card in a picture where helpers make them, at the most (1 ms of the card each); and the same before anything has been shown. */
const SKINS = 3, SKINS_FRESH = 8;
const CORNERS_A_PICTURE = 32;
/** The coarsest level whose meadows can be calm: 6 m a sample (calm-words.ts leaves those over 20 m as they are). */
const CALM_FROM = 7;
/** Asked of the helpers at once: squares (what waits too long is made for nothing), and rows of corners. */
const SQUARES_ASKED = 10, ROWS_ASKED = 220;
/** Who walks: the ring up to so many times the distance at which a piece is wanted. */
const AHEAD = 1.15;
/** Giving up (`leave`): how much more an angle counts on the side one turns away from; how much less gladly a piece goes whose finer ones are wanted; and by how much what goes must be worth less than an unseen piece that comes. */
const AWAY = 3, FAR_OFF = 3, STAND_IN = 0.5, CLEARLY = 0.03;
/** Turning: from so many radians a second on; a turn is remembered so many seconds; land past the edge one turns to is asked for so many seconds of turning ahead, and no farther than so many radians. */
const TURNS = 0.12, REMEMBERED = 0.25, LEAD = 0.5, FARTHEST = 0.7;
class Choice {
    constructor(R) {
        this.R = R;
        /** What was chosen, wider than the picture; `round.shown` is what of it lies in the picture. */
        this.chosen = [];
        this.rows = [];
        this.soon = [];
        this.under = [];
        this.edges = new Float64Array(12);
        this.asked = new Set();
        /** All that a choice is made by, as it was in the picture before: the eye's at, ahead, right; the sun; the picture's size, how tall the land is drawn, and the knobs. */
        this.was = new Float64Array(19);
        /** The eye the choice was made for, and its picture's size. */
        this.from = new Float64Array(12);
        this.at = -9;
        this.tries = 0;
        this.calm = 0;
        /** Something was laid down or is still out. (Land past the edge that there is no room for is neither.) */
        this.busy = true;
        /** Something one sees was laid down in the picture before: who walks or falls chooses anew at once, so that it is drawn a picture sooner. (Who turns has more use for what is past the edge.) */
        this.came = false;
        this.slotAt = 0;
        /** How fast one turns to the right (radians a second, the left below nought), and for how long that is still remembered. */
        this.turn = 0;
        this.turned = 0;
        this.told = { chosen: 0, kept: 0, still: 0 };
        /** (A check puts its own clock here.) */
        this.clock = () => performance.now();
        this.ready = (n) => n.slot >= 0 && this.skinOf(n) !== null;
        /** How far past each edge land is asked for (`How.past`): more on the side one turns to. */
        this.past = [0, 0, 0, 0];
        /** The skin that will be missed the least (null: all are wanted now), and how gladly it is given up. */
        this.least = null;
        this.leastBy = -1e9;
        this.spot = [0, 0, 0];
        // Where nothing was shown a picture ago, neither a piece nor what it lies on, nobody sees it come: it is whole at once.
        this.how = { rows: this.rows, wider: 0, past: squares_1.PASTS, soon: null, ahead: AHEAD, under: null, unseen: (n) => { let q = n; while (q !== null && q.shown < R.frame - 1)
                q = q.parent; if (q !== null)
                return false; n.risen = 1; return true; } };
    }
    /** The card was lost: nothing of what was chosen is good any more. */
    lost() { this.at = -9; this.busy = true; this.least = null; this.calm = 0; this.slotAt = 0; this.chosen.length = 0; }
    /** Something the eye and the sun don't tell has changed (the ground was dug): the next picture chooses anew. */
    wake() { this.at = -9; this.busy = true; this.calm = 0; }
    /** A node's own skin, and the one of the square above it (level 0 lies on itself). No name is looked up twice. */
    skinOf(n) { const s = n.skin; if (s !== null && !s.gone)
        return s; return (n.skin = this.R.skins.get(n.square) ?? null); }
    skinOver(n) { if (n.l === 0)
        return this.skinOf(n); const s = n.over; if (s !== null && !s.gone)
        return s; if (n.overName === '')
        n.overName = (0, squares_1.nameOf)(n.l - 1, n.f, n.si >> 2, n.sj >> 2); return (n.over = this.R.skins.get(n.overName) ?? null); }
    touch(n) { const f = this.R.frame; for (let q = n; q !== null && q.seen !== f; q = q.parent) {
        q.seen = f;
        const s = this.skinOf(q);
        if (s !== null)
            s.seen = f;
    } }
    /** One picture's work before it is drawn (`round.prepare`). `most`: skins; more than the knob's, and it is a still, which waits for all it needs. */
    prepare(gl, eye, dt, most) {
        const { R } = this, began = this.clock(), whole = most > R.knobs.skins, still = this.moved(eye, dt);
        R.frame += 1;
        R.told.made = R.told.corners = 0;
        if (still && !whole && !R.fresh && this.calm > 8 && !this.busy) {
            this.told.still += 1;
            for (let k = 0; k < R.drawn.length; k += 1)
                this.touch(R.drawn[k].node);
            this.seen(eye);
            return;
        }
        const step = R.step, faint = R.faint;
        let kept = !whole && !R.fresh && !(this.came && this.turn === 0) && R.frame - this.at === 1 && this.good(eye);
        this.came = false;
        if (kept) {
            this.told.kept += 1;
            this.sight(eye);
            while (this.over(eye) && R.faint < squares_1.FAINT[1])
                R.faint = Math.min(squares_1.FAINT[1], R.faint + 0.01);
            if (this.over(eye))
                kept = false;
        }
        if (!kept) {
            this.told.chosen += 1;
            this.choose(eye, whole ? 0 : WIDER);
            this.at = R.frame;
        }
        else
            this.at = -9;
        for (let k = 0; k < R.drawn.length; k += 1)
            this.touch(R.drawn[k].node);
        let late = 0;
        for (let k = 0; k < R.missing.length; k += 1)
            if (R.missing[k].far < 1e9)
                late += 1;
        R.told.waiting = late;
        const spend = whole ? 1e9 : R.fresh ? exports.SPEND.fresh : late > 0 ? exports.SPEND.late : exports.SPEND.calm;
        if (kept || whole || R.fresh || R.helped === null || late > 0)
            this.fetch(gl, eye, most, whole, began + spend);
        this.seen(eye);
        const rising = this.rise(eye, dt);
        if (R.fresh && late === 0 && R.drawn.length > 0)
            R.fresh = false;
        this.calm = still && rising === 0 && step === R.step && faint === R.faint && late === 0 && !this.busy ? this.calm + 1 : 0;
    }
    /** Has nothing moved, neither eye nor sun? And how fast does one turn? */
    moved(eye, dt) {
        const w = this.was, { sun } = this.R.look, a = eye.ahead;
        let still = true;
        const side = a[0] * w[6] + a[1] * w[7] + a[2] * w[8], fast = side / Math.max(0.004, dt);
        if (this.R.frame > 0 && Math.abs(fast) > TURNS && Math.abs(side) < 0.5) {
            this.turn += (Math.max(-3, Math.min(3, fast)) - this.turn) * (this.turned > 0 && fast * this.turn > 0 ? 0.4 : 1);
            this.turned = REMEMBERED;
        }
        else {
            this.turned = Math.max(0, this.turned - dt);
            if (this.turned === 0)
                this.turn = 0;
        }
        for (let k = 0; k < 3; k += 1) {
            if (w[k] !== eye.at[k] || w[k + 3] !== a[k] || w[k + 6] !== eye.right[k] || w[k + 9] !== sun[k])
                still = false;
            w[k] = eye.at[k];
            w[k + 3] = a[k];
            w[k + 6] = eye.right[k];
            w[k + 9] = sun[k];
        }
        const { knobs } = this.R, same = (k, v) => { if (w[k] !== v)
            still = false; w[k] = v; };
        same(12, eye.w);
        same(13, eye.h);
        same(14, eye.cell);
        same(15, eye.tall);
        same(16, knobs.deepest);
        same(17, knobs.faces);
        same(18, knobs.stepCells);
        return still;
    }
    /** Is the choice of a picture ago still good for this eye? How far it has turned, its middle or its right side, whichever more; and how far it has gone, against how near the nearest land is. */
    good(eye) {
        const f = this.from, a = eye.ahead, r = eye.right, p = eye.at;
        if (f[9] !== eye.w || f[10] !== eye.h || f[11] !== eye.cell)
            return false;
        const t = Math.max(Math.hypot(a[0] - f[0], a[1] - f[1], a[2] - f[2]), Math.hypot(r[0] - f[3], r[1] - f[4], r[2] - f[5])), m = Math.hypot(p[0] - f[6], p[1] - f[7], p[2] - f[8]), near = this.R.drawn.length > 0 ? this.R.drawn[0].far : 0;
        return t + (m / Math.max(1, near)) * 0.5 < WIDER * 0.9;
    }
    /** THE BUDGET IS NEVER PASSED: where there is too much land in sight, first flat nodes may do with fewer corners, then all steps grow a little wider; and both go back when they may, as far as still fits, tried now and then: else a full picture would swing to and fro with the eye still. */
    choose(eye, wider) {
        const { R, how } = this, helped = R.helped !== null, look = () => { (0, squares_1.pick)(R.roots, eye, R.step, R.knobs.deepest, this.ready, R.drawn, R.missing, R.held, how); (0, squares_1.unhidden)(R.drawn, eye, this.chosen); this.sight(eye); };
        how.wider = wider;
        how.past = wider > 0 ? this.pasts() : squares_1.PASTS;
        how.soon = wider > 0 && helped ? this.soon : null;
        how.under = wider > 0 && helped ? this.under : null;
        this.soon.length = this.under.length = 0;
        this.tries += 1;
        look();
        if (this.over(eye))
            for (let t = 0; t < 40; t += 1) {
                while (this.over(eye) && R.faint < squares_1.FAINT[1])
                    R.faint = Math.min(squares_1.FAINT[1], R.faint + 0.01);
                if (!this.over(eye))
                    break;
                R.step *= 1.03;
                look();
            }
        else if (R.step > R.knobs.stepCells) {
            if (this.tries % (wider > 0 ? 3 : 6) === 0) {
                const was = R.step;
                R.step = Math.max(R.knobs.stepCells, was * 0.93);
                look();
                if (this.over(eye)) {
                    R.step = was;
                    look();
                }
            }
        }
        else if (R.faint > squares_1.FAINT[0]) {
            const was = R.faint;
            R.faint = Math.max(squares_1.FAINT[0], was - 0.004);
            if (this.over(eye))
                R.faint = was;
        }
        const f = this.from;
        for (let k = 0; k < 3; k += 1) {
            f[k] = eye.ahead[k];
            f[k + 3] = eye.right[k];
            f[k + 6] = eye.at[k];
        }
        f[9] = eye.w;
        f[10] = eye.h;
        f[11] = eye.cell;
    }
    /** What of the choice lies in this very picture. */
    sight(eye) { const { shown } = this.R, C = this.chosen; shown.length = 0; (0, squares_1.edgesOf)(eye, 0, this.edges); for (let k = 0; k < C.length; k += 1)
        if ((0, squares_1.within)(C[k].node, eye, this.edges))
            shown.push(C[k]); }
    over(eye) { const { shown, faint, knobs } = this.R; let s = 0; for (let k = 0; k < shown.length; k += 1)
        s += squares_1.MESHES[(0, squares_1.meshFor)(shown[k], eye, faint)].faces; return s > knobs.faces; }
    /** What lies in the picture is seen now. */
    seen(eye) { const { R } = this, D = R.drawn; (0, squares_1.edgesOf)(eye, 0, this.edges); for (let k = 0; k < D.length; k += 1)
        if ((0, squares_1.within)(D[k].node, eye, this.edges))
            D[k].node.shown = R.frame; }
    /** A piece rises out of what it lies on. One that should have given way to its kids long ago is behind: it rises the faster, up to six times, the farther behind it is. Beside the picture nobody sees it: whole at once. */
    rise(eye, dt) {
        const { R } = this, D = R.drawn;
        let rising = 0;
        for (let k = 0; k < D.length; k += 1) {
            const p = D[k], n = p.node;
            if (p.part >= 0 || n.risen >= 1)
                continue;
            if (n.shown !== R.frame) {
                n.risen = 1;
                continue;
            }
            rising += 1;
            if (!R.held.has(n))
                n.risen = Math.min(1, n.risen + (dt / R.knobs.ease) * Math.min(6, Math.max(1, ((0, squares_1.splitAt)(n.wide, eye.cell, R.step) / Math.max(1e-3, p.far) / 1.8) ** 2)));
        }
        return rising;
    }
    pasts() { const p = this.past, more = Math.min(FARTHEST, Math.abs(this.turn) * LEAD); p[0] = p[1] = p[2] = p[3] = squares_1.PASTS[0] - WIDER; if (this.R.helped === null)
        return p; if (this.turn > 0)
        p[0] = Math.max(p[0], more);
    else if (this.turn < 0)
        p[1] = Math.max(p[1], more); return p; }
    /** Where a node's corners go: a free row, or that of one not seen for a second and a half which has no kids there. */
    slotFor() {
        const { slots, frame } = this.R, N = slots.length;
        for (let k = 0; k < 64; k += 1) {
            const i = (this.slotAt + k) % N;
            if (slots[i] === null) {
                this.slotAt = i + 1;
                return i;
            }
        }
        let old = frame - 2, best = -1;
        for (let k = 0; k < N; k += 1) {
            const i = (this.slotAt + k) % N, n = slots[i];
            if (n === null) {
                this.slotAt = i + 1;
                return i;
            }
            if (n.seen < old) {
                const K = n.kids;
                if (K !== null && (K[0].slot >= 0 || K[1].slot >= 0 || K[2].slot >= 0 || K[3].slot >= 0))
                    continue;
                old = n.seen;
                best = i;
                if (old < frame - 90)
                    break;
            }
        }
        if (best >= 0) {
            const n = slots[best];
            n.slot = -1;
            n.risen = 0;
            this.slotAt = best + 1;
        }
        return best;
    }
    /** WHERE A SKIN GOES: a free layer, or that of the one that will be missed the least. For a piece one sees (`seen`) something always goes; for one past the edge or ahead only what is worth clearly less than it: else they would push one another out for ever, and the card would never rest. */
    layerFor(eye, n, seen) {
        const { R } = this, free = R.free.pop();
        if (free !== undefined)
            return free;
        if (this.least === null || this.least.gone || this.least.seen >= R.frame - 1 || this.least.kids > 0)
            this.find(eye);
        const s = this.least;
        if (s === null || !(seen || this.worth(eye, n)))
            return -1;
        this.least = null;
        this.gone(s);
        return s.layer;
    }
    find(eye) { const { R } = this; this.least = null; this.leastBy = -1e9; for (const s of R.skins.values()) {
        if (s.seen >= R.frame - 1 || s.kids > 0)
            continue;
        const w = this.leave(s.mid, s.high, s.wide, eye);
        if (w > this.leastBy) {
            this.leastBy = w;
            this.least = s;
        }
    } }
    /** Is there room for a piece that nobody sees yet? Where there is none it isn't asked for either. */
    worth(eye, n) {
        if (this.R.free.length > 0)
            return true;
        if (this.least === null)
            this.find(eye);
        if (this.least === null)
            return false;
        const w = 2 / 4 ** n.l;
        return this.leastBy > this.leave((0, squares_1.facePoint)(n.f, -1 + (n.si + 0.5) * w, -1 + (n.sj + 0.5) * w, this.spot), (n.low + n.high) / 2, w * squares_1.RADIUS, eye) + CLEARLY;
    }
    /** How gladly the skin of a square is given up: how far past the edge it lies (radians), farther counting on the side one turns away from; how far out of the distance at which it is wanted; and one whose finer ones are wanted goes last, for it is all that would stand there. */
    leave(mid, high, wide, eye) {
        const { R } = this, e = eye.at, g = squares_1.RADIUS + high * eye.tall, x = mid[0] * g - e[0], y = mid[1] * g - e[1], z = mid[2] * g - e[2], len = Math.sqrt(x * x + y * y + z * z) + 1e-3, a = eye.ahead, q = eye.right, want = wide / squares_1.STEPS / (R.step * eye.cell), far = Math.max(0, len - wide * 0.7);
        const angle = Math.max(0, Math.acos(Math.min(1, Math.max(-1, (x * a[0] + y * a[1] + z * a[2]) / len))) - Math.asin(Math.min(1, (wide * 0.7) / len)) - Math.atan((eye.w / 2) * eye.cell)), side = (x * q[0] + y * q[1] + z * q[2]) * this.turn;
        return angle * (side < 0 ? AWAY : 1) + FAR_OFF * Math.max(0, far / want - 1) - (far < want / 4 ? STAND_IN : 0);
    }
    gone(s) { s.gone = true; if (s.up !== null)
        s.up.kids -= 1; this.R.skins.delete(s.name); if (s.map >= 0)
        this.R.freeMaps.push(s.map); }
    /** Is there room for one more map's sheet? If not, the one longest unseen that nothing lies on gives its place. */
    roomForMap() {
        const { R } = this;
        if (R.freeMaps.length > 0)
            return true;
        let old = null;
        for (const s of R.skins.values())
            if (s.map >= 0 && s.kids === 0 && s.seen < R.frame - 1 && (old === null || s.seen < old.seen))
                old = s;
        if (old === null)
            return false;
        if (old === this.least)
            this.least = null;
        this.gone(old);
        R.free.push(old.layer);
        return true;
    }
    /** A skin has been made (`round.bake`), or the same again under another sun. */
    made(name, layer, S, map = -1) {
        const { R } = this, { sun } = R.look, had = R.skins.get(name);
        if (had !== undefined) {
            had.sun = [sun[0], sun[1], sun[2]];
            had.seen = R.frame;
            had.calm = R.calm;
            return;
        }
        const up = S.l === 0 ? null : (R.skins.get((0, squares_1.nameOf)(S.l - 1, S.f, S.i >> 2, S.j >> 2)) ?? null), side = 2 / 4 ** S.l;
        if (up !== null)
            up.kids += 1;
        R.skins.set(name, { map, calm: R.calm, layer, seen: R.frame, sun: [sun[0], sun[1], sun[2]], name, mid: (0, squares_1.facePoint)(S.f, -1 + (S.i + 0.5) * side, -1 + (S.j + 0.5) * side, [0, 0, 0]), high: S.h[(squares_1.SIDE >> 1) * squares_1.SIDE + (squares_1.SIDE >> 1)], wide: side * squares_1.RADIUS, up, kids: 0, gone: false });
    }
    /** A node's corners onto the card. `r`: finished ones; null: worked out here. */
    lay(gl, n, seen, r, S, A) {
        const { R } = this;
        n.seen = R.frame;
        const slot = this.slotFor();
        if (slot < 0)
            return false;
        let row = R.row;
        if (r !== null) {
            row = r.row;
            R.base[slot] = r.base;
            n.low = r.low;
            n.high = r.high;
            n.off = r.off;
        }
        else
            R.base[slot] = (0, squares_1.cornersOf)(n, S, A, R.row);
        R.slots[slot] = n;
        n.slot = slot;
        R.hand?.madeNode(n);
        n.risen = n.parent === null || R.fresh || !seen ? 1 : 0; /* (past the edge nobody sees it come) */
        R.told.corners += 1;
        R.sendCorners(gl, slot, row);
        return true;
    }
    /** What is missing is made ready, as much of it as a picture may; the rest is asked for. */
    fetch(gl, eye, most, whole, till) {
        const { R } = this, H = R.helped, M = R.missing;
        if (H === null) {
            this.make(gl, eye, most, whole);
            return;
        }
        H.begin();
        this.asked.clear();
        this.least = null;
        this.busy = this.came = false;
        let skins = whole ? 1e9 : R.fresh ? SKINS_FRESH : SKINS, did = 0, squares = whole ? 200 : SQUARES_ASKED * (R.fresh ? 2 : 1), rows = ROWS_ASKED;
        const full = () => did > 0 && this.clock() > till;
        // One piece: what has come of it goes onto the card, what hasn't is asked for. `seen`: one sees it come.
        const one = (n, seen, first) => {
            const up = n.parent;
            if (first && up !== null)
                this.touch(up);
            if (n.slot < 0) {
                const r = H.row(n.ask === '' ? (n.ask = `C${n.name}`) : n.ask);
                if (r === null) {
                    if (rows > 0 && H.wish(n.ask))
                        rows -= 1;
                }
                else if (!full() && (up === null || up.slot >= 0) && this.lay(gl, n, seen, r, null, null)) {
                    H.laid(n.ask);
                    if (seen && first)
                        this.came = true;
                }
            }
            if (this.skinOf(n) === null) {
                const S = H.finished(n.square);
                if (S === null) {
                    if (squares > 0 && !this.asked.has(n.square)) {
                        this.asked.add(n.square);
                        if (((seen && first) || this.worth(eye, n)) && H.wish(n.square))
                            squares -= 1;
                    }
                }
                else if (skins > 0 && !full() && (n.l === 0 || this.skinOver(n) !== null) && R.bakes(S) && (S.paper === undefined || this.roomForMap())) {
                    const layer = this.layerFor(eye, n, seen && first);
                    if (layer >= 0) {
                        if (seen && first)
                            this.came = true;
                        R.bake(gl, S, n.square, layer, false);
                        H.laid(n.square);
                        skins -= 1;
                        did += 1;
                        this.busy = true;
                    }
                }
            }
        };
        for (let k = 0; k < M.length; k += 1)
            one(M[k].node, M[k].far < 1e9, true);
        for (let k = 0; k < this.under.length; k += 1)
            one(this.under[k].node, this.under[k].far < 1e9, false);
        if (R.told.waiting === 0)
            skins = this.calmed(gl, H, skins, full);
        if (skins > 0 && R.told.waiting === 0 && !full())
            this.sunGone(gl, H);
        // The ring ahead: whoever turns, only when nothing else waits.
        if (this.turn === 0 || M.length === 0)
            for (let k = 0; k < this.soon.length; k += 1)
                one(this.soon[k], true, false);
        if (H.told.out > 0)
            this.busy = true;
        H.send();
    }
    /** The same without helpers: the page makes it all itself, as its source hands it the squares, so many a picture as before there were any. */
    make(gl, eye, most, whole) {
        const { R } = this, more = R.fresh ? 3 : 1;
        this.busy = R.missing.length > 0;
        let skins = most * more, corners = whole ? R.slots.length : CORNERS_A_PICTURE * more;
        const ask = []; // (Nothing is shown yet: a card given back may fill faster.)
        const get = (l, f, i, j) => { const s = R.squareOf(l, f, i, j); if (s === null)
            ask.push((0, squares_1.nameOf)(l, f, i, j)); return s; };
        for (let k = 0; k < R.missing.length; k += 1) {
            const { node: n, far } = R.missing[k], up = n.parent;
            const S = get(n.l, n.f, n.si, n.sj);
            if (S === null)
                continue;
            if (up !== null)
                this.touch(up);
            if (this.skinOf(n) === null && skins > 0) {
                if (n.l > 0 && this.skinOver(n) === null)
                    continue;
                if (!R.bakes(S) || (S.paper !== undefined && !this.roomForMap()))
                    continue;
                const layer = this.layerFor(eye, n, far < 1e9);
                if (layer < 0)
                    continue;
                R.bake(gl, S, n.square, layer, false);
                skins -= 1;
            }
            if (n.slot < 0 && corners > 0) {
                const A = up === null ? null : get(up.l, up.f, up.si, up.sj);
                if ((up !== null && A === null) || !this.lay(gl, n, far < 1e9, null, S, A))
                    continue;
                corners -= 1;
            }
        }
        if (R.told.waiting === 0)
            skins = this.calmed(gl, null, skins, () => false);
        if (skins > 0 && R.told.waiting === 0)
            this.sunGone(gl, null);
        if (ask.length > 0)
            R.source.ask(ask);
    }
    /** The eye has gone up or down: skins as calm as it wants them, those in sight and what they lie on. How many more skins this picture may make. */
    calmed(gl, H, skins, full) {
        const { R } = this, near = R.calm === 0 || R.calm === 1 ? 1e-6 : 0.12;
        for (let k = 0; k < R.drawn.length; k += 1)
            for (let up = 0; up < 2; up += 1) {
                const n = R.drawn[k].node;
                if (n.l - up < CALM_FROM)
                    break;
                const s = up === 0 ? this.skinOf(n) : this.skinOver(n);
                if (s === null || Math.abs(s.calm - R.calm) < near)
                    continue;
                this.busy = true;
                if (skins <= 0 || full())
                    return skins;
                const S = H === null ? R.squareOf(n.l - up, n.f, n.si >> (2 * up), n.sj >> (2 * up)) : H.finished(s.name);
                if (S === null) {
                    H?.wish(s.name);
                    continue;
                }
                R.bake(gl, S, s.name, s.layer, R.hand === null);
                H?.laid(s.name);
                skins -= 1;
            }
        return skins;
    }
    /** The sun has gone on: the oldest shadows first, with what is left. */
    sunGone(gl, H) {
        const { R } = this, { sun } = R.look;
        let old = null, off = 0.99995;
        for (let k = 0; k < R.drawn.length; k += 1) {
            const s = this.skinOf(R.drawn[k].node);
            if (s !== null) {
                const d = (0, squares_1.dot)(s.sun, sun);
                if (d < off) {
                    off = d;
                    old = R.drawn[k].node;
                }
            }
        }
        if (old === null)
            return;
        const S = H === null ? R.squareOf(old.l, old.f, old.si, old.sj) : H.finished(old.square);
        if (S === null) {
            H?.wish(old.square);
            return;
        }
        R.bake(gl, S, old.square, this.skinOf(old).layer, R.hand === null);
        H?.laid(old.square);
    }
}
exports.Choice = Choice;
