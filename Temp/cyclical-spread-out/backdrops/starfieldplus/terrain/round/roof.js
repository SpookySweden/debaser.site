"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ROOF_WORDS = exports.Roof = void 0;
const N = 1024, STEP = 0.625, HALF = (N * STEP) / 2, SPREAD = 2, STRIP = 64;
/** How much of a square metre one tuft's blades cover, a metre tall (`near-words.ts`: how wide and how many). */
const BLADE = [0, 0, 0, 0, 0, 0.18, 0.154, 0.338, 0.2, 0.156, 0, 0, 0.14];
/** The far-off list of leaves has one in sixteen: a row stands for so many square metres of leaf. */
const LEAFY = 16 * 3 * 0.0033;
class Roof {
    constructor(call, parts, base) {
        this.call = call;
        this.parts = parts;
        this.base = base;
        this.sheet = null;
        this.card = null;
        this.dirty = null;
        this.told = 0;
    }
    lost() { this.card = null; }
    get texture() { return this.card?.t ?? null; }
    change(x, y, r) { const at = (v) => Math.min(N, Math.max(0, Math.floor((v + HALF) / STEP))), more = r + 8, d = this.dirty, n = [at(x - more), at(y - more), at(x + more) + 1, at(y + more) + 1]; this.dirty = d === null ? [n[0], n[1], Math.min(N, n[2]), Math.min(N, n[3])] : [Math.min(d[0], n[0]), Math.min(d[1], n[1]), Math.min(N, Math.max(d[2], n[2])), Math.min(N, Math.max(d[3], n[3]))]; }
    /** The sheet over samples x0 to x1, y0 to y1, out of the rows. */
    tell(x0, y0, x1, y1) {
        const { cut } = this.call, { box, rows, from, part } = cut, more = SPREAD * 2 + 1, ax = x0 - more, ay = y0 - more, w = x1 - x0 + 2 * more, h = y1 - y0 + 2 * more;
        let A = new Float32Array(w * h * 4), B = new Float32Array(w * h * 4);
        const lx = ax * STEP - HALF, ly = ay * STEP - HALF, hx = lx + w * STEP, hy = ly + h * STEP, per = 1 / (STEP * STEP);
        for (let t = 0; t < cut.tiles; t += 1) {
            const p = this.parts[part[t]], leaf = p.what === 'leaf' && p.thin === 1;
            if (!leaf && p.what !== 'tuft')
                continue;
            const o = t * 6;
            if (box[o] > hx || box[o + 3] < lx || box[o + 1] > hy || box[o + 4] < ly)
                continue;
            // (Of tufts the lists hold the fewer the farther off a place lies, a quarter for every doubling: `Part.rank`.)
            const away = Math.hypot(Math.max(p.x, 0, -p.x - p.size), Math.max(p.y, 0, -p.y - p.size)), least = Math.max(0, Math.ceil(Math.log2(Math.max(1, (away - 6) / 30))));
            for (let i = from[t]; i < from[t + 1]; i += 1) {
                const r = i * 8, z = rows[r + 2];
                if (z < -1e8)
                    continue;
                const c = Math.floor((rows[r] - lx) / STEP), q = Math.floor((rows[r + 1] - ly) / STEP);
                if (c < 0 || q < 0 || c >= w || q >= h)
                    continue;
                const k = (q * w + c) * 4;
                if (leaf) {
                    const s = LEAFY * per, e = z - this.base;
                    A[k] += s;
                    A[k + 1] += s * e;
                    A[k + 2] += s * e * e;
                }
                else
                    A[k + 3] += rows[r + 5] * (BLADE[rows[r + 3]] ?? 0) * per * 4 ** least;
            }
        }
        // Spread twice, to the sides and up and down: a place sees the sky past its neighbours too.
        for (let turn = 0; turn < 2; turn += 1)
            for (const [dx, dy] of [[4, 0], [0, w * 4]]) {
                const s = 1 / (2 * SPREAD + 1), d = dx + dy, m = dx > 0 ? w : h, lines = dx > 0 ? h : w, next = dx > 0 ? w * 4 : 4;
                for (let l = 0; l < lines; l += 1)
                    for (let v = 0; v < 4; v += 1) {
                        const b = l * next + v;
                        let sum = 0;
                        for (let k = 0; k < SPREAD; k += 1)
                            sum += A[b + k * d];
                        for (let k = 0; k < m; k += 1) {
                            if (k + SPREAD < m)
                                sum += A[b + (k + SPREAD) * d];
                            if (k > SPREAD)
                                sum -= A[b + (k - SPREAD - 1) * d];
                            B[b + k * d] = sum * s;
                        }
                    }
                const was = A;
                A = B;
                B = was;
            }
        const n = (x1 - x0) * (y1 - y0), out = new Float32Array(n * 4);
        for (let y = y0, k = 0; y < y1; y += 1)
            for (let x = x0; x < x1; x += 1, k += 4) {
                const o = ((y - ay) * w + x - ax) * 4, s = Math.max(0, A[o]);
                if (s > 1e-3) {
                    const e = A[o + 1] / s, d = Math.sqrt(Math.max(0.04, A[o + 2] / s - e * e));
                    out[k] = s;
                    out[k + 1] = s * e;
                    out[k + 2] = s * d;
                }
                out[k + 3] = Math.max(0, A[o + 3]);
            }
        return out;
    }
    /** Told a strip at a time (all of it took a fifth of a second, in one picture): one more of them; true once the sheet is whole. */
    early() { if (this.told >= N)
        return true; this.sheet ?? (this.sheet = new Float32Array(N * N * 4)); const to = Math.min(N, this.told + STRIP); this.sheet.set(this.tell(0, this.told, N, to), this.told * N * 4); this.told = to; return to >= N; }
    prepare(gl) {
        if (this.card !== null && this.card.gl === gl && this.dirty === null)
            return;
        gl.activeTexture(gl.TEXTURE13);
        gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
        while (!this.early())
            ;
        const sheet = this.sheet;
        if (this.dirty !== null && sheet !== null) {
            const [x0, y0, x1, y1] = this.dirty, w = x1 - x0, some = w > 0 && y1 > y0 ? this.tell(x0, y0, x1, y1) : null;
            if (some !== null) {
                for (let y = y0; y < y1; y += 1)
                    sheet.set(some.subarray((y - y0) * w * 4, (y - y0 + 1) * w * 4), (y * N + x0) * 4);
                if (this.card !== null && this.card.gl === gl) {
                    gl.bindTexture(gl.TEXTURE_2D, this.card.t);
                    gl.texSubImage2D(gl.TEXTURE_2D, 0, x0, y0, w, y1 - y0, gl.RGBA, gl.FLOAT, some);
                }
            }
        }
        this.dirty = null;
        if (this.card === null || this.card.gl !== gl) {
            const t = gl.createTexture();
            gl.bindTexture(gl.TEXTURE_2D, t);
            gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, N, N);
            gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, N, N, gl.RGBA, gl.FLOAT, this.sheet);
            for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
                gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
            for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
                gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
            this.card = { gl, t };
        }
        gl.bindTexture(gl.TEXTURE_2D, null);
        gl.activeTexture(gl.TEXTURE0);
    }
}
exports.Roof = Roof;
/** What of the sky a place sees past the leaves over it, and how thick the grass stands there: x, y. `w`: metres in the frame, its height told from the base. */
exports.ROOF_WORDS = `uniform highp sampler2D uRoof;
vec2 roofOver(vec3 w) { vec2 u = w.xy / ${(N * STEP).toFixed(1)} + 0.5, e = abs(u - 0.5); if (max(e.x, e.y) > 0.498) return vec2(1.0, 0.0); vec4 a = texture(uRoof, u); if (a.x < 0.002) return vec2(1.0, a.w); float mid = a.y / a.x, deep = 1.7 * a.z / a.x, over = clamp((mid + deep - w.z) / (2.0 * deep), 0.0, 1.0); return vec2(exp(-0.55 * a.x * over), a.w); }
`;
