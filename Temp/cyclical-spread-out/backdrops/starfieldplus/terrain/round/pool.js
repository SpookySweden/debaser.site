"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Pool = exports.POOL_FACE = exports.POOLED = exports.CELLS = void 0;
/**
 * WATER INTO A PIT BESIDE THE RIVER (docs/lanes/dig/BRIEF.md, 5). A pit is wet where its ground lies under the river's level and a way under that level leads to the river; it fills by what can run through the narrowest place on that way, so one sees it
 * rise, and never through a bank that stands.
 *
 * None of that is a rule here: it is what running water does. The ground about the pit is cut into cells of 25 cm, in tiles of 8 m that are made only where the river is, or where water has come to their edge. Where the river runs its level is kept as it is;
 * between two cells water goes by how far its level falls from one to the other, over the higher of the two grounds, held back by the ground's roughness and by itself, so that it comes to rest (the shallow water sums with the convective part left out, after Bates, Horritt and Fewtrell 2010). The clock
 * goes in fixed steps, so it is the same water for everybody who has the strokes and their times.
 */
exports.CELLS = 32;
const CELL = 0.25, B = exports.CELLS + 2, TICK = 1 / 30, MOST = 96, WIDE = exports.CELLS * CELL, INDEX = 128, G = 9.81, ROUGH = 0.04, DRAG = 1.5;
/** So far from a rock's foot the river is running water; beyond, its own face stands as it did. */
const FREE = 28;
/** For the card: a tile's cells (x: the water's face, y: whether there is any, or a bank beside it that hides its edge; z: how deep, under nought: the river's own place; w: how fast, as a fall), and which tile lies where. */
exports.POOLED = `uniform highp sampler2DArray uPool; uniform highp isampler2D uPoolAt; uniform int uPools;
bool notRiver(vec2 p) { if (uPools == 0) return false; vec2 t = floor(p / ${WIDE.toFixed(1)}); ivec2 i = ivec2(t) + ${INDEX / 2}; if (min(i.x, i.y) < 0 || max(i.x, i.y) >= ${INDEX}) return false; int l = texelFetch(uPoolAt, i, 0).r; if (l == 0) return false; return texelFetch(uPool, ivec3(ivec2((p - t * ${WIDE.toFixed(1)}) / ${CELL}) + 1, l - 1), 0).z >= 0.0; }
`;
/** A tile's face: a square a cell, its corners between the cells that have water. Put after `from` and `place` (`near-words.ts`). */
exports.POOL_FACE = `uniform highp sampler2DArray uPool; uniform vec3 uPoolTile; out vec3 vR; out vec4 vX;
void main() { gl_Position = vec4(0, 0, -9, 1); vR = vec3(0); vX = vec4(0); int c = gl_VertexID / 6, k = gl_VertexID % 6; ivec2 i = ivec2(c % ${exports.CELLS}, c / ${exports.CELLS}), o = ivec2(k == 1 || k == 3 || k == 4 ? 1 : 0, k == 2 || k == 4 || k == 5 ? 1 : 0); int l = int(uPoolTile.z); vec4 me = texelFetch(uPool, ivec3(i + 1, l), 0); if (me.y < 0.5 || me.z < 0.0) return;
  float z = 0.0, n = 0.0, w = 0.0, deep = 0.0; for (int b = 0; b < 2; b += 1) for (int a = 0; a < 2; a += 1) { vec4 q = texelFetch(uPool, ivec3(i + o + ivec2(a, b), l), 0); if (q.y > 0.5) { z += q.x; w += q.w; deep += max(q.z, 0.0); n += 1.0; } }
  vec2 p = uPoolTile.xy + vec2(i + o) * ${CELL}; vec3 r = from(vec3(p, z / n)); vR = r; vX = vec4(p, w / n, deep / n); gl_Position = place(r); }`;
const NO = new Float32Array(0);
class Pool {
    /** `ground`: how high the land lies now, and as it was before anybody dug; null: that isn't known finely enough yet. */
    constructor(river, ground) {
        this.river = river;
        this.ground = ground;
        this.told = { tiles: 0, wet: 0, volume: 0, ran: 0, came: 0, ticks: 0, ms: 0 };
        this.tiles = new Map();
        this.all = [];
        this.wanted = new Set();
        this.left = 0;
        this.quiet = 0;
        this.counts = 0;
        /** Nothing moves: no water has gone anywhere for two seconds. */
        this.still = true;
        this.card = null;
        this.row = new Float32Array(B * B * 4);
        /**
         * ROCK IN THE RIVER. About it the river is let go: its cells are water like any other, fed at the upper end by as much as the river brings, and running out into the river's own face at the lower one. So it parts round the rock, or stands up behind it
         * till it finds the lowest way over the meadow, and what lies below falls dry until it does.
         */
        this.rocks = [];
        this.inlets = [];
        this.dry = false;
        /** Water that runs by a rock never lies still. When as much has gone out as came in for a while it is left as it stands; its waves are the card's. */
        this.was = 0;
        this.since = 0;
        /** (Tiles that were made elsewhere: `see`.) */
        this.rows = new Map();
        this.newly = true;
    }
    rock(x, y, r, comes, lift) {
        const F = new Float32Array(this.river.body);
        let level = 0, by = (r + 6) ** 2;
        for (let k = 0; k < F.length; k += 10) {
            const d = (F[k] - x) ** 2 + (F[k + 1] - y) ** 2;
            if (d < by) {
                by = d;
                level = F[k + 2];
            }
        }
        if (by >= (r + 6) ** 2)
            return false;
        const w = { x, y, r, level, comes, lift };
        this.rocks.push(w);
        for (const t of this.all) {
            for (let q = 0; q < B * B; q += 1) {
                const up = lift((t.a * exports.CELLS + (q % B) - 0.5) * CELL, (t.b * exports.CELLS + Math.floor(q / B) - 0.5) * CELL);
                if (up > 0) {
                    t.z[q] += up;
                    t.h[q] = Math.max(0, t.h[q] - up);
                    t.dug[q] = 1;
                }
            }
            this.letGo(t, w);
        }
        const m = r + FREE + 4;
        for (let b = Math.floor((y - m) / WIDE); b <= Math.floor((y + m) / WIDE); b += 1)
            for (let a = Math.floor((x - m) / WIDE); a <= Math.floor((x + m) / WIDE); a += 1)
                if (Math.hypot((a + 0.5) * WIDE - x, (b + 0.5) * WIDE - y) < m + WIDE && !this.tiles.has(this.key(a, b)))
                    this.wanted.add(this.key(a, b));
        this.still = false;
        this.quiet = 0;
        return true;
    }
    /** All of it begins again: a rock was taken back. (Whoever dug says so once more.) */
    again() { this.tiles.clear(); this.all.length = 0; this.wanted.clear(); this.rocks = []; this.inlets = []; this.still = true; this.told.tiles = this.told.wet = this.told.volume = this.told.ran = this.told.came = 0; this.dry = this.newly = true; }
    letGo(t, w) { for (let q = 0; q < B * B; q += 1) {
        const c = q % B, r = Math.floor(q / B), l = t.level[q];
        if (l < -1e8)
            continue;
        const d = Math.hypot((t.a * exports.CELLS + c - 0.5) * CELL - w.x, (t.b * exports.CELLS + r - 0.5) * CELL - w.y) - w.r;
        if (d > FREE) {
            if (l > w.level && t.dug[q] === 0)
                t.dug[q] = 2;
            continue;
        }
        t.level[q] = -1e9;
        t.dug[q] = 1;
        if (d > FREE - 3 && l > w.level && t.h[q] > 0.05 && c > 0 && r > 0 && c <= exports.CELLS && r <= exports.CELLS)
            this.inlets.push([t, q]);
    } }
    key(a, b) { return (a + 4096) * 8192 + b + 4096; }
    lost() { this.card = null; for (const t of this.all)
        t.sent = false; }
    /** The river's level in a tile's cells, out of its face: every corner of it lies on it. */
    levels(a, b, out) {
        const F = new Float32Array(this.river.body), x0 = a * WIDE - CELL, y0 = b * WIDE - CELL, x1 = x0 + B * CELL, y1 = y0 + B * CELL;
        out.fill(-1e9);
        let some = false;
        for (const [first, steps, lx, ly, , hx, hy] of this.river.parts) {
            if (lx > x1 + 3 || hx < x0 - 3 || ly > y1 + 3 || hy < y0 - 3)
                continue;
            for (let q = 0; q < steps; q += 1)
                for (let m = 0; m < 6; m += 1)
                    for (const tri of [[0, 1, 7], [1, 8, 7]]) {
                        const P = tri.map((v) => (first + q * 7 + m + v) * 10), X = P.map((p) => F[p]), Y = P.map((p) => F[p + 1]), Z = P.map((p) => F[p + 2]), ax = Math.min(...X), bx = Math.max(...X), ay = Math.min(...Y), by = Math.max(...Y);
                        if (ax > x1 || bx < x0 || ay > y1 || by < y0)
                            continue;
                        const d = (X[1] - X[0]) * (Y[2] - Y[0]) - (X[2] - X[0]) * (Y[1] - Y[0]);
                        if (Math.abs(d) < 1e-9)
                            continue;
                        for (let r = Math.max(0, Math.floor((ay - y0) / CELL - 0.5)); r <= Math.min(B - 1, Math.ceil((by - y0) / CELL - 0.5)); r += 1)
                            for (let c = Math.max(0, Math.floor((ax - x0) / CELL - 0.5)); c <= Math.min(B - 1, Math.ceil((bx - x0) / CELL - 0.5)); c += 1) {
                                const x = x0 + (c + 0.5) * CELL, y = y0 + (r + 0.5) * CELL, u = ((x - X[0]) * (Y[2] - Y[0]) - (X[2] - X[0]) * (y - Y[0])) / d, v = ((X[1] - X[0]) * (y - Y[0]) - (x - X[0]) * (Y[1] - Y[0])) / d;
                                if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6)
                                    continue;
                                const z = Z[0] + (Z[1] - Z[0]) * u + (Z[2] - Z[0]) * v;
                                if (z > out[r * B + c]) {
                                    out[r * B + c] = z;
                                    some = true;
                                }
                            }
                    }
        }
        return some;
    }
    /** A tile made; false: its land isn't known yet. `only`: not unless the river runs in it. */
    make(a, b, only) {
        const k = this.key(a, b);
        if (this.tiles.has(k) || this.all.length >= MOST)
            return true;
        const level = new Float32Array(B * B), river = this.levels(a, b, level);
        if (only && !river)
            return true;
        const z = new Float32Array(B * B), h = new Float32Array(B * B), dug = new Uint8Array(B * B);
        for (let r = 0; r < B; r += 1)
            for (let c = 0; c < B; c += 1) {
                const q = r * B + c, g = this.ground((a * exports.CELLS + c - 0.5) * CELL, (b * exports.CELLS + r - 0.5) * CELL);
                if (g === null)
                    return false;
                z[q] = g.now;
                if (Math.abs(g.now - g.was) > 1e-3)
                    dug[q] = 1;
                if (g.was >= level[q])
                    level[q] = -1e9; /* (its face goes on under its banks: that is no river) */
                else
                    h[q] = Math.max(0, level[q] - g.now);
            }
        const at = (x, y) => this.tiles.get(this.key(x, y)) ?? null, t = { a, b, key: k, layer: this.all.length, z, h, level, dug, qx: new Float32Array(B * B), qy: new Float32Array(B * B), west: at(a - 1, b), east: at(a + 1, b), south: at(a, b - 1), north: at(a, b + 1), sent: false };
        if (t.west)
            t.west.east = t;
        if (t.east)
            t.east.west = t;
        if (t.south)
            t.south.north = t;
        if (t.north)
            t.north.south = t;
        this.tiles.set(k, t);
        this.all.push(t);
        this.told.tiles = this.all.length;
        for (const w of this.rocks)
            this.letGo(t, w);
        return true;
    }
    /** A stroke, in its turn: the ground there goes down (or up); where the river is near, water may come. */
    dug(s) {
        for (let b = Math.floor((s.y - s.r - CELL) / WIDE); b <= Math.floor((s.y + s.r + CELL) / WIDE); b += 1)
            for (let a = Math.floor((s.x - s.r - CELL) / WIDE); a <= Math.floor((s.x + s.r + CELL) / WIDE); a += 1) {
                const t = this.tiles.get(this.key(a, b));
                if (t === undefined) {
                    this.wanted.add(this.key(a, b));
                    continue;
                }
                for (let r = 0; r < B; r += 1)
                    for (let c = 0; c < B; c += 1) {
                        const x = (a * exports.CELLS + c - 0.5) * CELL - s.x, y = (b * exports.CELLS + r - 0.5) * CELL - s.y, u = 1 - (x * x + y * y) / (s.r * s.r);
                        if (u > 0) {
                            t.z[r * B + c] -= s.deep * u * u;
                            if (Math.abs(s.deep) * u * u > 1e-3)
                                t.dug[r * B + c] = 1;
                        }
                    }
                t.sent = false;
            }
        this.still = false;
        this.quiet = 0;
    }
    /** Every tile's rim from its neighbours; where there is none, a wall. Water at such a wall asks for the land behind it. */
    rims() {
        for (const t of this.all)
            for (let k = 1; k <= exports.CELLS; k += 1) {
                const side = (n, me, their, inner, a, b) => { if (n === null) {
                    if (t.h[inner] > 0.02 && t.level[inner] < -1e8 && this.all.length < MOST)
                        this.wanted.add(-this.key(a, b));
                    t.h[me] = 0;
                }
                else {
                    t.z[me] = n.z[their];
                    t.h[me] = n.h[their];
                } };
                side(t.west, k * B, k * B + exports.CELLS, k * B + 1, t.a - 1, t.b);
                side(t.east, k * B + exports.CELLS + 1, k * B + 1, k * B + exports.CELLS, t.a + 1, t.b);
                side(t.south, k, exports.CELLS * B + k, B + k, t.a, t.b - 1);
                side(t.north, (exports.CELLS + 1) * B + k, B + k, exports.CELLS * B + k, t.a, t.b + 1);
            }
    }
    /** What runs from cell `a` to cell `b` after one more tick. */
    runs(t, a, b, q) {
        const { z, h, level, dug } = t;
        if ((dug[a] === 2 && dug[b] !== 2) || (dug[b] === 2 && dug[a] !== 2))
            return 0; /* (above the inlet the river goes on by itself) */
        if (level[a] > -1e8 ? level[b] > -1e8 || dug[b] === 0 : level[b] > -1e8 && dug[a] === 0)
            return 0; /* (The river runs its own way; and where nobody dug it stands beside its hollows as it always did.) */
        const ea = z[a] + h[a], eb = z[b] + h[b], deep = Math.max(ea, eb) - Math.max(z[a], z[b]);
        if (deep < 0.002 || (h[a] <= 0 && h[b] <= 0))
            return 0;
        let v = (q - (G * deep * TICK * (eb - ea)) / CELL) / (1 + TICK * (DRAG + (G * ROUGH * ROUGH * Math.abs(q)) / (deep * deep * Math.cbrt(deep))));
        const most = Math.min(deep * 3, ((v > 0 ? h[a] : h[b]) * CELL) / (4 * TICK));
        if (v > most)
            v = most;
        else if (v < -most)
            v = -most;
        return v;
    }
    tick() {
        this.rims();
        let most = 0, ran = 0;
        for (const t of this.all) {
            const { qx, qy } = t;
            for (let r = 1; r <= exports.CELLS + 1; r += 1)
                for (let c = 1; c <= exports.CELLS + 1; c += 1) {
                    const q = r * B + c;
                    const { h } = t;
                    if (r <= exports.CELLS) {
                        qx[q] = (h[q] <= 0 && h[q - 1] <= 0) || (c === 1 && t.west === null) || (c > exports.CELLS && t.east === null) ? 0 : this.runs(t, q - 1, q, qx[q]);
                        most = Math.max(most, Math.abs(qx[q]));
                    }
                    if (c <= exports.CELLS) {
                        qy[q] = (h[q] <= 0 && h[q - B] <= 0) || (r === 1 && t.south === null) || (r > exports.CELLS && t.north === null) ? 0 : this.runs(t, q - B, q, qy[q]);
                    }
                }
        }
        let moved = 0;
        for (const t of this.all) {
            const { qx, qy, h, z, level } = t;
            for (let r = 1; r <= exports.CELLS; r += 1)
                for (let c = 1; c <= exports.CELLS; c += 1) {
                    const q = r * B + c, d = ((qx[q] - qx[q + 1] + qy[q] - qy[q + B]) * TICK) / CELL;
                    if (level[q] > -1e8) {
                        ran -= d * CELL * CELL;
                        h[q] = Math.max(0, level[q] - z[q]);
                        continue;
                    }
                    if (d === 0)
                        continue;
                    h[q] = Math.max(0, h[q] + d);
                    moved = Math.max(moved, Math.abs(d));
                    t.sent = false;
                }
        }
        if (this.inlets.length > 0 && this.wanted.size === 0) {
            const w = this.rocks[this.rocks.length - 1], more = (w.comes * TICK) / (this.inlets.length * CELL * CELL);
            for (const [t, q] of this.inlets) {
                t.h[q] += more;
                t.sent = false;
            }
            this.told.came += w.comes * TICK;
            this.steady();
        }
        this.told.ran += ran;
        this.told.ticks += 1;
        if (moved < 2e-5)
            this.quiet += 1;
        else
            this.quiet = 0;
    }
    steady() { this.since += TICK; if (this.since < 4)
        return; this.since = 0; let v = 0; for (const t of this.all)
        for (let r = 1; r <= exports.CELLS; r += 1)
            for (let c = 1; c <= exports.CELLS; c += 1)
                if (t.level[r * B + c] < -1e8)
                    v += t.h[r * B + c]; v *= CELL * CELL; if (Math.abs(v - this.was) < this.rocks[this.rocks.length - 1].comes * 4 * 0.02)
        this.quiet = 99; this.was = v; }
    /** A moment goes by. */
    go(dt) {
        if (this.still)
            return;
        const t0 = performance.now();
        let made = 0;
        for (const k of this.wanted) {
            const K = Math.abs(k);
            if (made >= 2)
                break;
            made += 1;
            if (this.make(Math.floor(K / 8192) - 4096, (K % 8192) - 4096, k > 0)) {
                this.wanted.delete(k);
                this.quiet = 0;
            }
            else
                break;
        }
        this.left = Math.min(0.2, this.left + dt);
        while (this.left >= TICK) {
            this.left -= TICK;
            this.tick();
        }
        if (this.quiet > 60 && this.wanted.size === 0)
            this.still = true;
        this.counts += 1;
        if (this.counts % 15 !== 0 && !this.still) {
            this.told.ms = performance.now() - t0;
            return;
        }
        let wet = 0, volume = 0;
        for (const t of this.all)
            for (let r = 1; r <= exports.CELLS; r += 1)
                for (let c = 1; c <= exports.CELLS; c += 1) {
                    const q = r * B + c;
                    if (t.level[q] < -1e8 && t.h[q] > 0.005) {
                        wet += 1;
                        volume += t.h[q] * CELL * CELL;
                    }
                }
        this.told.wet = wet;
        this.told.volume = volume;
        this.told.ms = performance.now() - t0;
    }
    /** How high the water stands at a place, and whether it is the river's own; null: there is none. */
    at(x, y) { const a = Math.floor(x / WIDE), b = Math.floor(y / WIDE), t = this.tiles.get(this.key(a, b)); if (t === undefined)
        return null; const q = (Math.floor(y / CELL) - b * exports.CELLS + 1) * B + Math.floor(x / CELL) - a * exports.CELLS + 1; return t.h[q] > 0.005 ? { level: t.z[q] + t.h[q], deep: t.h[q], river: t.level[q] > -1e8 } : null; }
    /** A tile's cells as the card takes them. */
    fill(t, R) {
        const seen = this.rows.get(t);
        if (seen !== undefined) {
            R.set(seen);
            return;
        }
        const { z, h, level, qx, qy } = t;
        for (let r = 0; r < B; r += 1)
            for (let k = 0; k < B; k += 1) {
                const q = r * B + k, o = q * 4, river = level[q] > -1e8;
                let on = h[q] > 0.004 ? 1 : 0, face = z[q] + h[q], n = 0, sum = 0;
                // (A bank beside water: the face goes on under it, so that the land itself draws the water's edge.)
                if (on === 0)
                    for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]]) {
                        if (r + b < 0 || r + b >= B || k + a < 0 || k + a >= B)
                            continue;
                        const w = q + b * B + a;
                        if (h[w] > 0.004 && z[w] + h[w] <= z[q] + 0.004) {
                            sum += z[w] + h[w];
                            n += 1;
                        }
                    }
                if (n > 0) {
                    on = 1;
                    face = sum / n;
                }
                const v = h[q] > 0.02 && r > 0 && r < B - 1 && k > 0 && k < B - 1 ? Math.hypot(qx[q] + qx[q + 1], qy[q] + qy[q + B]) / (2 * h[q]) : 0;
                R[o] = face;
                R[o + 1] = on;
                R[o + 2] = river ? -1 : h[q];
                R[o + 3] = Math.min(0.15, v * v * 0.05);
            }
    }
    /** What has changed since this was last asked, for whoever draws it in another thread; null: nothing. */
    shown() { const T = this.all.filter((t) => !t.sent), whole = this.newly; if (T.length === 0 && !whole)
        return null; this.newly = false; this.rims(); return { tiles: T.map((t) => { t.sent = true; const row = new Float32Array(B * B * 4); this.fill(t, row); return { a: t.a, b: t.b, layer: t.layer, row }; }), many: this.all.length, wet: this.told.wet, volume: this.told.volume, whole }; }
    see(s) {
        if (s.whole) {
            this.tiles.clear();
            this.all.length = 0;
            this.rows.clear();
            this.dry = true;
        }
        for (const { a, b, layer, row } of s.tiles) {
            const k = this.key(a, b);
            let t = this.tiles.get(k);
            if (t === undefined) {
                t = { a, b, key: k, layer, z: NO, h: NO, level: NO, dug: new Uint8Array(0), qx: NO, qy: NO, west: null, east: null, south: null, north: null, sent: false };
                this.tiles.set(k, t);
                this.all.push(t);
            }
            this.rows.set(t, row);
            t.sent = false;
        }
        this.told.tiles = this.all.length;
        this.told.wet = s.wet;
        this.told.volume = s.volume;
    }
    /** What changed to the card. */
    send(gl) {
        if (this.card === null || this.card.gl !== gl) {
            const make = (target) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(target, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]])
                gl.texParameteri(target, k, v); return t; };
            const cells = make(gl.TEXTURE_2D_ARRAY);
            gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA32F, B, B, MOST);
            const index = make(gl.TEXTURE_2D);
            gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R8I, INDEX, INDEX);
            gl.bindTexture(gl.TEXTURE_2D, null);
            this.card = { gl, cells, index, none: gl.createVertexArray() };
            for (const t of this.all)
                t.sent = false;
        }
        const c = this.card, R = this.row;
        let some = false;
        gl.activeTexture(gl.TEXTURE7);
        gl.bindTexture(gl.TEXTURE_2D_ARRAY, c.cells);
        if (this.rows.size === 0 && this.all.some((t) => !t.sent))
            this.rims();
        for (const t of this.all) {
            if (t.sent)
                continue;
            t.sent = true;
            some = true;
            this.fill(t, R);
            gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, t.layer, B, B, 1, gl.RGBA, gl.FLOAT, R);
        }
        if (some || this.dry) {
            this.dry = false;
            const I = new Int8Array(INDEX * INDEX);
            for (const t of this.all) {
                const a = t.a + INDEX / 2, b = t.b + INDEX / 2;
                if (a >= 0 && b >= 0 && a < INDEX && b < INDEX)
                    I[b * INDEX + a] = t.layer + 1;
            }
            gl.bindTexture(gl.TEXTURE_2D, c.index);
            gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
            gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, INDEX, INDEX, gl.RED_INTEGER, gl.BYTE, I);
            gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
            gl.bindTexture(gl.TEXTURE_2D, null);
        }
        return c;
    }
    /** Before the river's face is drawn, its program in use: where somebody dug, the river's own flat face doesn't count; water is only where it has run. */
    tell(gl, at) { gl.uniform1i(at.uPools, this.all.length); gl.uniform1i(at.uPool, 7); gl.uniform1i(at.uPoolAt, 14); if (this.all.length === 0)
        return; const c = this.send(gl); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D_ARRAY, c.cells); gl.activeTexture(gl.TEXTURE14); gl.bindTexture(gl.TEXTURE_2D, c.index); }
    /** ...and the pools' faces after it, their own program in use. How many faces. */
    draw(gl, at) {
        if (this.told.wet === 0 || this.card === null)
            return 0;
        let n = 0;
        gl.activeTexture(gl.TEXTURE7);
        gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.card.cells);
        gl.uniform1i(at.uPool, 7);
        gl.bindVertexArray(this.card.none);
        for (const t of this.all) {
            gl.uniform3f(at.uPoolTile, t.a * WIDE, t.b * WIDE, t.layer);
            gl.drawArrays(gl.TRIANGLES, 0, exports.CELLS * exports.CELLS * 6);
            n += exports.CELLS * exports.CELLS * 2;
        }
        return n;
    }
}
exports.Pool = Pool;
