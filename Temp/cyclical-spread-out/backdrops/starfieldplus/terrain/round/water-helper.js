"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WaterThread = exports.groundOf = exports.WaterHand = void 0;
/**
 * WATER IN A THREAD OF ITS OWN (docs/lanes/hand-on-the-land/BRIEF.md, Bounds): what a wall holds back (`lakes.ts`, tableOf: a quarter of a second) and the water that runs about a small rock or into a pit (`pool.ts`: some two milliseconds a tick). The same
 * files make it as on the page, out of the same squares and the same strokes, so it is the same water. The page hands over grown squares when they are asked for, says every stroke, and gets back a table, and the pool's cells as the card takes them.
 *
 * It is started when somebody has raised, dug or taken back something, and not before (`WaterThread.on`). If it fails the page goes on by itself. The line that starts the thread is in `land-boot.ts`.
 */
const finer_1 = require("./finer");
const hand_1 = require("./hand");
const lakes_1 = require("./lakes");
const pool_1 = require("./pool");
const squares_1 = require("./squares");
/** The finest level that is grown; finer ones are made here (`finer.ts`). */
const GROWN = 8;
/** Finer squares kept, and pictures of the pool a second. */
const FINER = 160, SHOWN = 1 / 20;
/** The helper's own side, without its thread. */
class WaterHand {
    constructor(say) {
        this.say = say;
        this.at = [0, 0, 1];
        this.high = 0;
        this.river = null;
        this.hand = null;
        this.grown = new Map();
        this.finer = new Map();
        this.lacks = new Set();
        this.left = 0;
        this.raw = (l, f, i, j) => {
            const name = (0, squares_1.nameOf)(l, f, i, j);
            if (l <= GROWN) {
                const s = this.grown.get(name) ?? null;
                if (s === null)
                    this.lack([name]);
                return s;
            }
            const had = this.finer.get(name);
            if (had !== undefined) {
                this.finer.delete(name);
                this.finer.set(name, had);
                return had;
            }
            const p = this.raw(l - 1, f, i >> 2, j >> 2);
            if (p === null)
                return null;
            const s = (0, finer_1.finerOf)(p, i, j);
            this.finer.set(name, s);
            if (this.finer.size > FINER)
                this.finer.delete(this.finer.keys().next().value);
            return s;
        };
    }
    lack(names) { const more = names.filter((n) => !this.lacks.has(n)); if (more.length === 0)
        return; for (const n of more)
        this.lacks.add(n); this.say({ lacks: more }, []); }
    begin() {
        const h = new hand_1.Hand(this.at, this.high);
        this.hand = h;
        h.lakes = new lakes_1.Lakes(h);
        if (this.river !== null)
            h.pool = new pool_1.Pool(this.river, (0, exports.groundOf)(h, this.raw));
        return h;
    }
    take(m) {
        if (m.start !== undefined) {
            this.at = m.start.at;
            this.high = m.start.high;
            this.river = m.start.river;
            this.hand = null;
        }
        if (m.give !== undefined) {
            const { l, f, i, j } = m.give, n = (0, squares_1.nameOf)(l, f, i, j);
            this.grown.set(n, m.give);
            this.lacks.delete(n);
        }
        if (m.strokes !== undefined) {
            const S = m.strokes, had = this.hand?.strokes ?? null, same = had !== null && had.length <= S.length && had.every((s, k) => alike(s, S[k])), h = same ? this.hand : this.begin();
            for (const s of S.slice(h.strokes.length))
                h.dig(s);
            if (S.length === 0)
                h.lakes?.came(NOTHING, 0);
        }
        const h = this.hand;
        if (h === null)
            return;
        const lakes = h.lakes, was = lakes.table;
        if (this.lacks.size === 0)
            lakes.work(this.raw, (names) => this.lack(names));
        if (lakes.table !== null && lakes.table !== was) {
            const T = lakes.table;
            this.say({ table: { ...T, maps: T.maps.map((a) => a.slice()), brooks: T.brooks.slice() } }, []);
        }
        if (m.go !== undefined && h.pool !== null) {
            h.pool.go(m.go);
            this.left += m.go;
            if (this.left >= SHOWN) {
                this.left = 0;
                const s = h.pool.shown() ?? { tiles: [], many: h.pool.told.tiles, wet: h.pool.told.wet, volume: h.pool.told.volume, whole: false }; /* (an answer in any case: the page waits for it) */
                this.say({ pool: s }, s.tiles.map((t) => t.row.buffer));
            }
        }
    }
}
exports.WaterHand = WaterHand;
const alike = (a, b) => a.x === b.x && a.y === b.y && a.r === b.r && a.deep === b.deep && a.rock === b.rock && a.at === b.at, NOTHING = { x: 0, y: 0, r: 1, deep: 0, rock: true };
/** How the pool is told of the ground: only out of the finest squares, or its cells wouldn't be the same for everybody. */
const groundOf = (h, raw) => (x, y) => { const g = h.heightAt(x, y, raw); return g === null || !g.fine ? null : { now: g.z, was: g.was }; };
exports.groundOf = groundOf;
/** What the page sees of a pool that runs elsewhere: its cells, finished. */
class PoolSeen extends pool_1.Pool {
    take(s) { this.see(s); }
    dug() { }
    rock() { return true; }
    go() { }
}
/** Squares handed over in a picture, at the most (a copy each). */
const GIFTS = 3;
/** The page's side. */
class WaterThread {
    constructor(hand, river, start) {
        this.hand = hand;
        this.river = river;
        this.start = start;
        this.thread = null;
        this.said = '';
        this.wants = new Set();
        this.given = new Set();
        this.out = 0;
        this.seen = null;
        this.failed = false;
    }
    /** From now on this hand's water is made there. */
    on() { if (this.river !== null)
        this.hand.pool = this.seen = new PoolSeen(this.river, () => null); this.hand.water = this; return this; }
    end() { if (this.thread !== null) {
        this.thread.onmessage = null;
        this.thread.terminate();
    } this.thread = null; }
    fail(raw) { this.end(); this.failed = true; const { hand } = this; hand.water = null; if (this.river !== null)
        hand.pool = new pool_1.Pool(this.river, (0, exports.groundOf)(hand, raw)); hand.lakes?.again(); hand.poolAgain(); }
    hear(m) { if (m.lacks !== undefined)
        for (const n of m.lacks) {
            this.wants.add(n);
            this.given.delete(n);
        } if (m.table !== undefined && m.table.n === this.hand.standing.length)
        this.hand.lakes?.took(m.table); if (m.pool !== undefined) {
        this.out = 0;
        this.seen?.take(m.pool);
    } }
    /** Once a picture. */
    go(dt, raw, ask) {
        if (this.failed)
            return;
        const S = this.hand.standing;
        if (this.thread === null) {
            if (S.length === 0)
                return;
            const t = this.start();
            t.onmessage = (e) => this.hear(e.data);
            t.onerror = (e) => { e.preventDefault?.(); this.fail(raw); };
            this.thread = t;
            t.postMessage({ start: { at: this.hand.at, high: this.hand.high, river: this.river } });
        }
        const said = `${S.length} ${S.map((s) => `${s.x},${s.y},${s.deep}`).join()}`;
        if (said !== this.said) {
            this.said = said;
            this.thread.postMessage({ strokes: [...S] });
        }
        if (this.wants.size > 0) {
            let gifts = GIFTS;
            const lack = [];
            for (const n of this.wants) {
                const [l, f, i, j] = n.split('/').map(Number), s = gifts > 0 ? raw(l, f, i, j) : null;
                if (s !== null) {
                    gifts -= 1;
                    this.wants.delete(n);
                    this.thread.postMessage({ give: s });
                }
                else if (gifts > 0 && lack.length < 24)
                    lack.push(n);
            }
            if (lack.length > 0)
                ask(lack);
        }
        // (Never more than a fifth of a second ahead of it: a thread that lags isn't buried.)
        if (this.seen !== null && this.out < 0.2) {
            this.out += dt;
            this.thread.postMessage({ go: dt });
        }
    }
}
exports.WaterThread = WaterThread;
