"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Near = exports.NEAR_BUDGET = void 0;
/**
 * ROUND GROUND: what stands and lies on the land close by. It is given rows of numbers, a square at a time (the valley's own lists, `Temp/valley/page/lists.cjs`: eight to a stone, a tuft, a branch, a leaf), and draws of them what
 * can be told from where one stands: each comes in by its own number, small, at its own moment, so nothing appears at once. The valley's rungs say how much; here one number, `fine`, goes evenly between them, and it gives way
 * whenever the faces of a picture would pass their budget.
 */
const call_up_1 = require("./call-up");
const near_words_1 = require("./near-words");
const programs_1 = require("./programs");
const shade_1 = require("./shade");
const squares_1 = require("./squares");
/** The valley's third rung, the middle one, at `fine` 1 (`Temp/valley/page/page.cjs`, RUNGS); its first is near 2, its last near 0.4. */
const RUNG = { ball: 9, stones: 260000, full: 9, last: 150, blades: 0.62, leaf: 6 };
exports.NEAR_BUDGET = { faces: 1600000, shade: 500000 };
const WIDE = 18, DEEP = 170;
/** The land lies this much deeper in the sun's square than it does. */
const AWAY = 0.09;
const NAMES = { stone: 'stones', pebble: 'pebbles', blade: 'blades', wood: 'wood', leaf: 'leaves' };
/** How many of a tuft's blades are drawn, by how near its square is. */
const bladesOf = (band, fine) => Math.min(1, (band === 0 ? 1 : band === 1 ? 0.62 : 0.4) * RUNG.blades * Math.min(1.6, fine));
const LARGER = (a, b) => b.blades - a.blades;
class Near {
    constructor(things) {
        this.things = things;
        this.told = { faces: 0, shade: 0, draws: 0, fine: 1, drewShade: false, near: false, by: {} };
        /** How much is told: 1 the valley's middle rung. */
        this.most = 1;
        this.budget = { ...exports.NEAR_BUDGET };
        /** What is drawn at all, and whether it throws shadows (to measure one by one). */
        this.shows = { stone: true, tuft: true, wood: true, leaf: true };
        this.shadows = true;
        /** PEBBLES FROM TWICE THE SIZE ON: the ground's own skin tells gravel, the smallest are hardly seen over it. A share of how much is told, for their drawing and their list alike, so they still grow in softly; whole stones and the sun's square keep theirs. */
        this.pebbles = 0.5;
        /** ...and how much of that just now (it comes back a hundredth a picture; a bench may set it outright). */
        this.fine = 0.8;
        this.card = null;
        /** Where the land's heights come from, for its shade; and what draws the land into a square of the sun's (`round.ts` hands both over). */
        this.land = null;
        /** The land's own shade, which the drawer keeps for all of its land (`round.ts` hands it over); null: one of our own. */
        this.far = null;
        this.cast = null;
        /** All that takes the sun and the sky from a place (`shade.ts`). */
        this.shade = null;
        /** The sun, and the square of its that is being drawn: its middle and three ways, in the place's own frame. */
        this.sun = { middle: [0, 0, 0], su: [1, 0, 0], sv: [0, 1, 0], to: [0, 0, 1], one: 0 };
        /** Who digs (`hand.ts`): its strokes lower what lies there on the card, until the tiles have taken them. */
        this.hand = null;
        this.rung = { full: 0, last: 0, leaf: 0, ball: RUNG.ball };
        this.sight = { ex: 0, ey: 0, ez: 0, px: 1, fine: 1, pebbles: 1, planes: new Float64Array(12), sun: { middle: this.sun.middle, su: this.sun.su, sv: this.sun.sv, to: this.sun.to, wide: WIDE, deep: DEEP } };
        this.into = (v) => [(0, squares_1.dot)(v, this.F[0]), (0, squares_1.dot)(v, this.F[1]), (0, squares_1.dot)(v, this.F[2])];
        this.outOf = (v) => [0, 1, 2].map((c) => v[0] * this.F[0][c] + v[1] * this.F[1][c] + v[2] * this.F[2][c]);
        this.asked = new Map();
        this.askedOf = null;
        this.waited = 0;
        /** One has been near enough for any of it. (Until then the water has no face of its own, though all may lie ready.) */
        this.here = false;
        this.warmed = 0;
        /** How many faces this picture's near things are, as they were picked. */
        this.costs = 0;
        this.lots = { all: [], n: 0 };
        this.shadeLots = { all: [], n: 0 };
        this.great = [];
        /** Seconds, for what moves (water; blades and leaves by `wind`, 0 to 1). */
        this.time = 0;
        this.wind = 0;
        this.eyeHere = [0, 0, 0];
        this.fromEye = () => [0, 1, 2].map((c) => (0, squares_1.dot)([this.sun.su, this.sun.sv, this.sun.to][c], this.sun.middle) - (0, squares_1.dot)([this.sun.su, this.sun.sv, this.sun.to][c], this.eyeHere));
        /** What the lit ground and the leaves about a place throw back, where no sky reaches: the meadow's own ink in the light there is. */
        this.thrown = [0, 0, 0];
        const q = things.at, l = Math.hypot(q[0], q[2]), e = [q[2] / l, 0, -q[0] / l];
        this.parts = things.parts.map((p) => ({ ...p }));
        this.call = new call_up_1.CallUp(things.cut ?? (0, call_up_1.cutTiles)(things), this.parts);
        this.F = [e, [q[1] * e[2], q[2] * e[0] - q[0] * e[2], -q[1] * e[0]], q];
    }
    lost() { this.card = null; this.askedOf = null; this.asked.clear(); this.here = false; this.waited = 0; this.call.lost(); this.shade?.lost(); }
    /** Asks the card for the programs still missing, so many of them, and looks at none: a card makes them by itself, and whoever asks how they came out waits. */
    ask(gl, most) {
        if (this.askedOf !== gl) {
            this.askedOf = gl;
            this.asked.clear();
        }
        let n = 0;
        for (const [name, [v, f]] of Object.entries(near_words_1.NEAR_PROGRAMS)) {
            if (this.asked.has(name))
                continue;
            if (n >= most)
                return;
            n += 1;
            this.asked.set(name, (0, programs_1.linked)(gl, v, f));
        }
    }
    /** ALL MADE READY while one is still far off, a little each picture: one program asked for, then (where the card can say so without being waited for, when it says all are done) the rows and shapes handed over. */
    early(gl) {
        if (this.card !== null || gl.isContextLost())
            return;
        const all = Object.keys(near_words_1.NEAR_PROGRAMS).length;
        if (this.askedOf !== gl || this.asked.size < all) {
            this.ask(gl, 1);
            return;
        }
        if (gl.getExtension('KHR_parallel_shader_compile') === null && (this.waited += 1) < 60)
            return;
        if (this.begun(gl))
            this.start(gl);
    }
    /** All asked for, and done, as far as the card can say (`programs.ts`). False: there is nothing near to draw yet, and nobody waits for it. */
    begun(gl) {
        if (this.card !== null && this.card.gl === gl)
            return true;
        this.ask(gl, 99);
        const can = gl.getExtension('KHR_parallel_shader_compile');
        if (can === null)
            return true;
        for (const p of this.asked.values())
            if (gl.getProgramParameter(p, can.COMPLETION_STATUS_KHR) !== true)
                return false;
        return true;
    }
    start(gl) {
        if (this.card !== null && this.card.gl === gl)
            return this.card;
        this.ask(gl, 99);
        const P = {};
        for (const [name, p] of this.asked)
            P[name] = (0, programs_1.told)(gl, p, `near ${name}`);
        const buffer = (target, data) => { const b = gl.createBuffer(); gl.bindBuffer(target, b); gl.bufferData(target, data, gl.STATIC_DRAW); return b; }, vao = (f) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); f(); gl.bindVertexArray(null); return v; };
        const list = this.call.begin(gl), each = () => { gl.bindBuffer(gl.ARRAY_BUFFER, list); gl.enableVertexAttribArray(1); gl.vertexAttribIPointer(1, 1, gl.UNSIGNED_INT, 0, 0); gl.vertexAttribDivisor(1, 1); };
        const stones = vao(() => { buffer(gl.ARRAY_BUFFER, near_words_1.BALL.corners); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 12, 0); each(); buffer(gl.ELEMENT_ARRAY_BUFFER, near_words_1.BALL.index); }), blades = vao(() => { each(); buffer(gl.ELEMENT_ARRAY_BUFFER, near_words_1.BLADES.index); }), plain = vao(each), leaves = vao(() => { each(); buffer(gl.ELEMENT_ARRAY_BUFFER, near_words_1.LEAF); });
        let faces = null;
        const face = vao(() => { if (this.things.water === undefined)
            return; faces = buffer(gl.ARRAY_BUFFER, this.things.water.body); for (const [k, n, from] of [[0, 4, 0], [1, 4, 16], [2, 2, 32]]) {
            gl.enableVertexAttribArray(k);
            gl.vertexAttribPointer(k, n, gl.FLOAT, false, 40, from);
        } const { parts } = this.things.water, I = new Uint32Array(parts.reduce((n, p) => n + p[1] * 36, 0)); let i = 0; for (const [first, steps] of parts)
            for (let q = 0; q < steps; q += 1)
                for (let m = 0; m < 6; m += 1) {
                    const a = first + q * 7 + m;
                    for (const v of [a, a + 1, a + 7, a + 1, a + 8, a + 7])
                        I[i++] = v;
                } buffer(gl.ELEMENT_ARRAY_BUFFER, I); });
        return (this.card = { gl, P, stones, blades, plain, leaves, face, faces });
    }
    /** THE LIST WARMED UP while one is still far off: a browser makes fast code of what it has run some dozens of times, and the first lists took ten times as long. A few parts a picture, as if one stood there; nothing of it is drawn. */
    warm() {
        if (this.warmed >= 80 || this.parts.length === 0)
            return;
        if (this.warmed === 79 && this.land !== null) {
            if (this.shaded(this.land).early())
                this.warmed = 80;
            return;
        }
        this.warmed += 1;
        const s = this.sight, g = this.rung, out = this.shadeLots, at = [0, 0, this.parts[0].hi + 1.7], light = this.warmed % 8 === 0;
        s.ex = s.ey = 0;
        s.ez = at[2];
        s.px = 400;
        s.fine = s.pebbles = 1;
        s.planes.fill(0);
        g.full = RUNG.full;
        g.last = RUNG.last;
        g.leaf = RUNG.leaf;
        s.sun.middle = at;
        this.pick(at, true, s.px, 1, out);
        const n = Math.min(out.n, 60), step = Math.floor(out.n / Math.max(1, n));
        for (let k = 0; k < n; k += 1) {
            const l = out.all[k], q = k * step;
            out.all[k] = out.all[q];
            out.all[q] = l;
        }
        this.call.list(s, g, out.all, n, light);
        out.n = 0;
    }
    /** Is a box, told from the eye, wholly beside the picture? */
    beside(x0, y0, z0, x1, y1, z1) { const P = this.sight.planes; for (let k = 0; k < 12; k += 3)
        if ((P[k] > 0 ? x1 : x0) * P[k] + (P[k + 1] > 0 ? y1 : y0) * P[k + 1] + (P[k + 2] > 0 ? z1 : z0) * P[k + 2] < 0)
            return true; return false; }
    /** The picture's four sides as planes through the eye, so many cells wider than it is. */
    sides(eye, R, D, A, more) { const hw = (eye.w / 2 + more) * eye.cell, hh = (eye.h / 2 + more) * eye.cell, P = this.sight.planes; for (let k = 0; k < 3; k += 1) {
        P[k] = A[k] * hw + R[k];
        P[3 + k] = A[k] * hw - R[k];
        P[6 + k] = A[k] * hh + D[k];
        P[9 + k] = A[k] * hh - D[k];
    } }
    /** What of all there is can be told from there, and how many faces it is. */
    pick(at, whole, px, fine, out) {
        var _a, _b;
        out.n = 0;
        const last = RUNG.last * Math.min(1.35, 0.5 + 0.5 * fine), full = RUNG.full * fine, leaf = RUNG.leaf / (fine * fine), swap = Math.sqrt((0.15 * 0.15 * px * px * 1.3 * 16) / leaf), { great, parts } = this;
        let faces = 0, greats = 0;
        for (let k = 0; k < parts.length; k += 1) {
            const p = parts[k];
            if (!this.shows[p.what])
                continue;
            const x0 = p.x - at[0], y0 = p.y - at[1], z0 = p.lo - at[2], x1 = x0 + p.size, y1 = y0 + p.size, z1 = p.hi - at[2], x = Math.max(x0, 0, -x1), y = Math.max(y0, 0, -y1), z = Math.max(z0, 0, -z1), far = Math.max(0.3, Math.sqrt(x * x + y * y + z * z));
            if (p.what === 'stone') {
                if (p.most * px * fine < 0.62 * far)
                    continue;
            }
            else if (p.what === 'tuft') {
                if (far > last || full * 1.6 * 2 ** (p.rank + 1) < far)
                    continue;
            }
            else if (p.thin === 1 ? Math.hypot(Math.max(Math.abs(x0), Math.abs(x1)), Math.max(Math.abs(y0), Math.abs(y1))) < swap : Math.hypot(x, y) > swap)
                continue;
            if (!whole && this.beside(x0 - 1, y0 - 1, z0 - 1, x1 + 1, y1 + 1, z1 + 1))
                continue;
            const lot = ((_a = out.all)[_b = out.n] ?? (_a[_b] = { part: p, at: 0, far: 0, n: 0, mesh: 0, thin: false, blades: 1, band: 0 }));
            lot.part = p;
            lot.at = k;
            lot.far = far;
            lot.n = p.n;
            lot.mesh = 0;
            lot.thin = false;
            lot.blades = 1;
            lot.band = 0;
            if (p.what === 'stone') {
                const cells = (p.most * px) / far;
                if (cells >= RUNG.ball) {
                    lot.mesh = cells < 22 ? 1 : cells < 70 ? 2 : 3;
                    lot.blades = cells;
                    great[greats] = lot;
                    greats += 1;
                }
                if ((p.most * 0.4 * px) / (far + p.size * 1.42) < RUNG.ball) {
                    lot.thin = true;
                    faces += 2 * p.n;
                }
            }
            else if (p.what === 'tuft') {
                lot.band = far < 9 ? 0 : far < 24 ? 1 : 2;
                lot.blades = bladesOf(lot.band, fine);
                lot.thin = far > 3 * fine;
                faces += Math.max(3, Math.round(13 * lot.blades)) * (lot.thin ? 1 : 3) * p.n;
            }
            else if (p.what === 'wood') {
                const least = (0.16 * far) / px / 2;
                let w = 0;
                while (w < 5 && call_up_1.TWIGS[w] > least)
                    w += 1;
                lot.n = w >= 5 ? p.n : p.thick[w];
                faces += 2 * lot.n;
            }
            else {
                const u = Math.min(1, (0.15 * 0.15 * px * px) / (far * far) / leaf);
                lot.n = Math.min(p.n, Math.ceil(p.n * Math.min(1, u * 1.3 * (p.thin === 1 ? 16 : 1)) + 1));
                lot.mesh = far < 13 ? 3 : 1;
                faces += 2 * lot.mesh * lot.n;
            }
            if (lot.n > 0)
                out.n += 1;
        }
        // (The stones share so many faces: the largest in the picture take theirs first, the rest get a coarser ball.)
        great.length = greats;
        great.sort(LARGER);
        let left = RUNG.stones * fine;
        for (let k = 0; k < greats; k += 1) {
            const l = great[k];
            while (l.mesh > 1 && l.n * near_words_1.BALL.faces[l.mesh - 1] > left * 0.6)
                l.mesh -= 1;
            if (l.n * 20 > left) {
                l.mesh = 0;
                if (!l.thin) {
                    l.thin = true;
                    faces += 2 * l.n;
                }
                continue;
            }
            const f = l.n * near_words_1.BALL.faces[l.mesh - 1];
            left -= f;
            faces += f;
        }
        return faces;
    }
    use(gl, name, eye, look, light, way = null, size = 1, even = 0) {
        const o = this.card.P[name], { at } = o, E = this.eyeHere, px = 1 / eye.cell, S = this.sun, A = 2 / Math.log2(2e8 / 0.04), lens = [2 / (eye.w * eye.cell), 2 / (eye.h * eye.cell), A, -1 - A * Math.log2(0.04)];
        gl.useProgram(o.p);
        const f3 = (n, v) => { if (at[n])
            gl.uniform3f(at[n], v[0], v[1], v[2]); };
        f3('uTile', [-E[0], -E[1], -E[2]]);
        f3('uRight', this.into(eye.right));
        f3('uDown', this.into(eye.down));
        f3('uAhead', this.into(eye.ahead));
        f3('uSun', S.to);
        f3('uSU', S.su);
        f3('uSV', S.sv);
        gl.uniform4f(at.uLens, lens[0], lens[1], lens[2], lens[3]);
        gl.uniform4f(at.uS, ...(this.fromEye()), S.one);
        gl.uniform2f(at.uPx, px, size / 2);
        gl.uniform1f(at.uDeep, way?.deep ?? 1);
        gl.uniform1f(at.uEven, even);
        gl.uniform1f(at.uLight, light);
        gl.uniform1f(at.uTell, even > 0 ? 1e9 : Math.min(1.5, this.fine) * (name === 'pebble' ? this.pebbles : 1));
        gl.uniform1f(at.uSoft, name === 'pebble' ? this.pebbles : 1);
        gl.uniform1f(at.uHigh, E[2]);
        gl.uniform4fv(at.uAirClean, look.air.uAirClean);
        gl.uniform4fv(at.uAirLow, look.air.uAirLow);
        gl.uniform2fv(at.uAirBend, look.air.uAirBend);
        if (light === 0) {
            f3('uSunInk', look.sunInk);
            f3('uSkyInk', look.skyInk);
            f3('uThere', look.there);
            f3('uRound', look.round);
            gl.uniform3fv(at.uInk, look.matters);
            if (this.shade !== null)
                this.shade.tell(gl, at, false, this.back(look));
            else {
                (0, shade_1.places)(gl, at);
                gl.uniform4f(at.uShadeOn, 0, 0, 0, 0);
                gl.uniform1f(at.uOpens, 1);
            }
        }
        gl.uniform2f(at.uFull, RUNG.full * this.fine, RUNG.last * Math.min(1.35, 0.5 + 0.5 * this.fine));
        gl.uniform1f(at.uLeaf, RUNG.leaf / (this.fine * this.fine));
        gl.uniform1f(at.uWind, this.wind);
        gl.uniform1f(at.uTime, this.time);
        if (at.uStrokes) {
            if (this.hand === null)
                gl.uniform1i(at.uStrokes, 0);
            else
                this.hand.tell(gl, at, null);
        }
        if (at.uFall && this.hand?.fell)
            this.hand.fell.tell(gl, at);
        return o;
    }
    /** Where the water has a face of its own: for the land's program, which then paints none there. */
    face(eye) { const w = this.things.water; if (w === undefined || this.card === null || !this.here)
        return null; const r = squares_1.RADIUS + w.level; return [this.things.at[0] * r - eye.at[0], this.things.at[1] * r - eye.at[1], this.things.at[2] * r - eye.at[2], w.reach]; }
    wets(eye) { const f = this.face(eye); return f !== null && Math.hypot(f[0], f[1], f[2]) < f[3] + 500; }
    /** The river's program for a river that a rock holds back, made when it is first needed. */
    held(gl, name = 'held') { const c = this.card; if (c.P[name] !== undefined)
        return; const p = gl.createProgram(), [v, f] = name === 'held' ? (0, near_words_1.drained)() : (0, near_words_1.drowned)()[name]; for (const [kind, text] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
        const s = gl.createShader(kind);
        gl.shaderSource(s, text);
        gl.compileShader(s);
        gl.attachShader(p, s);
    } gl.linkProgram(p); if (gl.getProgramParameter(p, gl.LINK_STATUS) !== true && !gl.isContextLost())
        throw new Error(`${name}: ${gl.getProgramInfoLog(p)} ${(gl.getAttachedShaders(p) ?? []).map((s) => gl.getShaderInfoLog(s)).join(' ')}`); const at = {}; for (let k = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0; k < n; k += 1) {
        const u = gl.getActiveUniform(p, k);
        if (u !== null)
            at[u.name.replace('[0]', '')] = gl.getUniformLocation(p, u.name);
    } c.P[name] = { p, at }; }
    /** ...drawn over the picture so far, `under` (its cells, its depth). */
    water(gl, eye, look, under) {
        const c = this.card, w = this.things.water;
        if (c === null || w === undefined || c.faces === null)
            return;
        const lakes = this.hand?.lakes ?? null;
        if (lakes !== null)
            this.held(gl);
        const o = this.use(gl, lakes === null ? 'water' : 'held', eye, look, 0);
        lakes?.tell(gl, o.at, null, 4);
        const E = this.eyeHere;
        under.forEach((t, k) => { gl.activeTexture(gl.TEXTURE5 + k); gl.bindTexture(gl.TEXTURE_2D, t); });
        gl.uniform1i(o.at.uUnder, 5);
        gl.uniform1i(o.at.uDepth, 6);
        gl.uniform2f(o.at.uSize, eye.w, eye.h);
        gl.enable(gl.DEPTH_TEST);
        gl.depthFunc(gl.LEQUAL);
        gl.disable(gl.BLEND);
        gl.disable(gl.CULL_FACE);
        gl.bindVertexArray(c.face);
        gl.activeTexture(gl.TEXTURE14);
        gl.bindTexture(gl.TEXTURE_2D, null);
        const pool = this.hand?.pool ?? null;
        if (pool === null) {
            gl.uniform1i(o.at.uPools, 0);
            gl.uniform1i(o.at.uPool, 7);
            gl.uniform1i(o.at.uPoolAt, 14);
        }
        else
            pool.tell(gl, o.at);
        // (One call for all that lie one after another and are in sight, a few out of sight between them going along.)
        const run = (from, to) => { const n = (to - from) * 12; if (n <= 0)
            return; gl.drawElements(gl.TRIANGLES, n * 3, gl.UNSIGNED_INT, from * 144); this.told.faces += n; this.told.draws += 1; this.told.by.water = (this.told.by.water ?? 0) + n; };
        let from = 0, to = 0, k = 0;
        for (const [, steps, lx, ly, lz, hx, hy, hz] of w.parts) {
            const at = k;
            k += steps;
            const x = Math.max(lx - E[0], 0, E[0] - hx), y = Math.max(ly - E[1], 0, E[1] - hy);
            if (Math.hypot(x, y, Math.max(0, E[2] - w.level - 30)) > 500 || this.beside(lx - 3 - E[0], ly - 3 - E[1], lz - 1 - E[2], hx + 3 - E[0], hy + 3 - E[1], hz + 1 - E[2]))
                continue;
            if (at - to > 40) {
                run(from, to);
                from = at;
            }
            to = k;
        }
        run(from, to);
        if (pool !== null && pool.told.wet > 0) {
            const w2 = this.use(gl, 'pool', eye, look, 0);
            gl.uniform1i(w2.at.uUnder, 5);
            gl.uniform1i(w2.at.uDepth, 6);
            gl.uniform2f(w2.at.uSize, eye.w, eye.h);
            this.told.by.pool = pool.draw(gl, w2.at);
        }
        gl.bindVertexArray(null);
        under.forEach((_, k) => { gl.activeTexture(gl.TEXTURE5 + k); gl.bindTexture(gl.TEXTURE_2D, null); });
        this.shade?.clear(gl);
    }
    /** A list (the one last made, else a part of the sun's own), one call for each kind and shape. `way`: into that square of the sun's, so many samples wide; `even`: the middle one, where nothing asks how far the eye is. */
    go(gl, eye, look, way = null, list = this.call, size = 1, even = 0) {
        const c = this.card, light = way === null ? 0 : 1, { start, many } = list, told = this.told, swap = Math.sqrt((0.15 * 0.15 * 1.3 * 16) / this.rung.leaf) / eye.cell;
        let now = '', o = null;
        this.call.send(gl, way === null);
        for (let g = 0; g < call_up_1.SLOTS; g += 1) {
            const n = many[g];
            if (n === 0)
                continue;
            const what = g < call_up_1.PEBBLES ? 'stone' : g < call_up_1.TUFTS ? 'pebble' : g < call_up_1.WOOD ? 'blade' : g < call_up_1.LEAVES ? 'wood' : 'leaf';
            if (o === null || what !== now) {
                const plain = light ? `${what}S` : what, L = this.hand?.lakes ?? null, late = L !== null && (what === 'leaf' || what === 'wood') && L.drowns();
                if (late)
                    this.held(gl, `${plain}D`);
                o = this.use(gl, late ? `${plain}D` : plain, eye, look, light, way, size, even);
                if (late)
                    L.tell(gl, o.at, null, 4, true); /* (trees that have stood in water for a season: lake-words.ts) */
                gl.uniform1i(o.at.uRows, 5);
                gl.bindVertexArray(what === 'stone' ? c.stones : what === 'blade' ? c.blades : what === 'leaf' ? c.leaves : c.plain);
                gl.bindBuffer(gl.ARRAY_BUFFER, list.buffer);
                now = what;
            }
            gl.vertexAttribIPointer(1, 1, gl.UNSIGNED_INT, 0, start[g] * 4);
            let faces = 2;
            if (what === 'stone') {
                const m = 2 - (g - call_up_1.BALLS);
                faces = near_words_1.BALL.faces[m];
                gl.uniform2f(o.at.uSpan, light ? 0 : RUNG.ball, 1e9);
                gl.drawElementsInstanced(gl.TRIANGLES, faces * 3, gl.UNSIGNED_SHORT, near_words_1.BALL.from[m] * 2, n);
            }
            else if (what === 'pebble') {
                gl.uniform2f(o.at.uSpan, 0, light || g > call_up_1.PEBBLES ? 1e9 : RUNG.ball);
                gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
            }
            else if (what === 'blade') {
                const thin = ((g - call_up_1.TUFTS) & 1) === 1, blades = light ? Math.min(0.4, bladesOf((g - call_up_1.TUFTS) >> 1, Math.min(1, this.fine))) : bladesOf((g - call_up_1.TUFTS) >> 1, this.fine), many_ = Math.max(3, Math.round(13 * blades));
                faces = many_ * (thin ? 1 : 3);
                gl.uniform1f(o.at.uBlades, blades);
                gl.drawElementsInstanced(gl.TRIANGLES, faces * 3, gl.UNSIGNED_SHORT, (thin ? near_words_1.BLADES.thin : 0) * 2, n);
            }
            else if (what === 'wood') {
                gl.uniform2f(o.at.uSwap, even > 0 ? 0 : swap, g - call_up_1.WOOD);
                gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
            }
            else {
                const leaves = g - call_up_1.LEAVES < 2 ? 3 : 1;
                faces = 2 * leaves;
                gl.uniform2f(o.at.uSwap, even > 0 ? 0 : swap, (g - call_up_1.LEAVES) & 1);
                gl.uniform1i(o.at.uSingle, leaves);
                gl.drawElementsInstanced(gl.TRIANGLES, 6 * leaves, gl.UNSIGNED_SHORT, 0, n);
            }
            const name = NAMES[what];
            told.draws += 1;
            if (light)
                told.shade += faces * n;
            else {
                told.faces += faces * n;
                told.by[name] = (told.by[name] ?? 0) + faces * n;
            }
        }
        gl.bindVertexArray(null);
        gl.activeTexture(gl.TEXTURE5);
        gl.bindTexture(gl.TEXTURE_2D, null);
    }
    /**
     * WHAT THROWS A SHADOW into the sun's square, as parts: all there are that can be told from here, wherever they stand, for with a low sun what stands far off throws its shadow to one's feet; the tiles say which of them touch the square
     * (`call-up.ts`). Only squares without a stone over 0.15 m stay out: their shadows would be as many things again. It is never asked where one looks.
     */
    throwers(E, px) {
        const out = this.shadeLots;
        this.pick(E, true, px, Math.min(1, this.fine), out);
        let n = 0;
        for (let k = 0; k < out.n; k += 1) {
            const l = out.all[k], what = l.part.what;
            if (what === 'stone' && l.part.most <= 0.15)
                continue;
            if (what === 'tuft') {
                l.thin = true;
                l.blades = Math.min(l.blades, 0.4);
            }
            else if (what === 'leaf')
                l.mesh = 1;
            else if (what === 'stone')
                l.mesh = Math.min(l.mesh, 2);
            out.all[k] = out.all[n];
            out.all[n] = l;
            n += 1;
        }
        out.n = n;
        return out;
    }
    shaded(land) { return (this.shade ?? (this.shade = new shade_1.Shade(this.things, this.parts, this.call, (l, f, i, j) => land.get(l, f, i, j), (names) => land.ask(names), this.far))); }
    aim(way) { const S = this.sun; S.middle = way.middle; S.su = way.su; S.sv = way.sv; S.to = way.to; S.one = 1 / way.wide; }
    /** Before the land is drawn: what is in sight, and what is due of its shade. False: too far off for any of it. */
    prepare(gl, eye, look) {
        this.told.faces = this.told.shade = this.told.draws = 0;
        this.told.by = {};
        this.told.drewShade = this.told.near = false;
        this.lots.n = 0;
        const q = this.things.at, re = Math.sqrt((0, squares_1.dot)(eye.at, eye.at)), d = (0, squares_1.dot)(eye.at, q), E = [(0, squares_1.dot)(eye.at, this.F[0]), (0, squares_1.dot)(eye.at, this.F[1]), 0];
        if (d <= 0 || Math.hypot(E[0], E[1]) > 30000 || re - squares_1.RADIUS > 9000) {
            this.warm();
            this.early(gl);
            return false;
        }
        // (The frame is level where one landed; the ball bends away under it, which the card takes off again thing by thing.)
        E[2] = re - squares_1.RADIUS;
        this.eyeHere = E;
        this.hand?.ages();
        if (!this.begun(gl))
            return false;
        this.start(gl);
        this.here = this.told.near = true;
        const px = 1 / eye.cell, R = this.into(eye.right), D = this.into(eye.down), A = this.into(eye.ahead), s = this.sight, g = this.rung;
        s.ex = E[0];
        s.ey = E[1];
        s.ez = E[2];
        s.px = px;
        // THE BUDGET: fewer things, all alike, while there are too many; and back again slowly.
        const was = Math.min(this.most, this.fine), costs = (fine) => { s.fine = fine; s.pebbles = this.pebbles; g.full = RUNG.full * fine; g.last = RUNG.last * Math.min(1.35, 0.5 + 0.5 * fine); g.leaf = RUNG.leaf / (fine * fine); this.sides(eye, R, D, A, (0, call_up_1.margin)(g.leaf)); return (this.costs = this.pick(E, false, px, fine, this.lots)); };
        this.fine = Math.min(this.most, was * 1.01);
        if (costs(this.fine) > this.budget.faces) {
            this.fine = was;
            for (let t = 0; t < 60 && costs(this.fine) > this.budget.faces; t += 1)
                this.fine *= 0.97;
        }
        this.told.fine = this.fine;
        const S = this.sun, to = this.into(look.sun), hl = Math.hypot(to[0], to[1]) || 1e-6;
        S.to = to;
        S.su = [-to[1] / hl, to[0] / hl, 0];
        S.sv = [(-to[0] * to[2]) / hl, (-to[1] * to[2]) / hl, hl];
        const floor = Math.max(this.parts[0]?.lo ?? 0, this.things.water?.level !== undefined ? Math.min(E[2] - 1, this.things.water.level) : E[2] - 40);
        S.one = 0;
        if (!this.shadows || this.land === null) {
            if (this.shade !== null)
                this.shade.on = false;
            return true;
        }
        const shade = this.shaded(this.land);
        shade.on = true;
        const px_ = px;
        if (this.hand !== null) {
            for (const [x, y, r, what] of this.hand.moved)
                shade.change(x, y, r, what);
            this.hand.moved.length = 0;
        } // (What is dug, and what falls, has its shadow in the same picture.)
        shade.prepare(gl, eye, E, A, floor, to, look.sun, (way) => { this.aim(way); const near = this.throwers(E, px_); s.sun.middle = way.middle; s.sun.su = way.su; s.sun.sv = way.sv; s.sun.to = way.to; s.sun.wide = way.wide; s.sun.deep = way.deep; return this.call.list(s, g, near.all, near.n, true); }, (list, way, size, middle) => { const was = this.told.shade; this.aim(way); this.go(gl, eye, look, way, list, size, middle ? shade_1.FEW : 0); return this.told.shade - was; }, this.cast);
        S.to = to;
        S.su = [-to[1] / hl, to[0] / hl, 0];
        S.sv = [(-to[0] * to[2]) / hl, (-to[1] * to[2]) / hl, hl];
        S.one = 0;
        this.told.drewShade = shade.told.near || shade.told.middle;
        return true;
    }
    back(look) { return (0, shade_1.thrownBack)(look, this.sun.to[2], this.thrown); }
    /** For the land's program: a square of the sun's, from a place told from the eye in the ball's ways. */
    square(gl, at, way) { const d = [0, 1, 2].map((k) => way.middle[k] - this.eyeHere[k]), put = (n, v, s, more) => { const o = this.outOf(v); gl.uniform4f(at[n], o[0] * s, o[1] * s, o[2] * s, more - (0, squares_1.dot)(v, d) * s); }; put('uSqU', way.su, 1 / way.wide, 0); put('uSqV', way.sv, 1 / way.wide, 0); put('uSqW', way.to, -1 / way.deep, AWAY / way.deep); }
    /** After the land, into the same picture and depth. */
    draw(gl, eye, look) {
        if (this.card === null || this.lots.n === 0)
            return;
        this.call.list(this.sight, this.rung, this.lots.all, this.lots.n, false);
        gl.enable(gl.DEPTH_TEST);
        gl.depthFunc(gl.LEQUAL);
        gl.disable(gl.BLEND);
        gl.disable(gl.CULL_FACE);
        this.go(gl, eye, look);
        this.shade?.clear(gl);
    }
    /** Somebody dug, heaped or felled (`call-up.ts`, change). It is right in the very next picture, its shadow too. */
    change(x, y, r, f) { const n = this.call.change(x, y, r, f); if (n > 0)
        this.shade?.change(x, y, r); return n; }
}
exports.Near = Near;
