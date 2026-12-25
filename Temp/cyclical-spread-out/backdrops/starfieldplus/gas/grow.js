"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TIMES = exports.beltsOf = exports.GROWN = void 0;
exports.growSteps = growSteps;
/**
 * INTO A GAS WORLD: its air, grown. A thin layer of moving air on a turning ball: one number (how it whirls, the ground's turning counted in, `q`) is carried along by the
 * wind it makes itself, and white ice and brown dust are carried with it. How many belts is not chosen but reckoned: whirls grow till the turning stops them (`beltsOf`, the
 * Rhines scale). The belts are laid at that width, half as strong as they'll be, in a storm of small whirls; the whirls feed them, roll up along their edges, and eat each other.
 * (Belts out of nothing but whirls take fifty times as long and come out the same width.) Once a world, on a helper thread (`helper.ts`). Only + - * / and sqrt, and our own sines
 * (`cyclical/hearth-sums.ts`): the same world in every browser. Facts and sources: `docs/lanes/gas-world/FACTS.md`.
 */
const hearth_sums_1 = require("../../cyclical/hearth-sums");
exports.GROWN = { w: 1024, h: 512 };
/**
 * How many belts and zones from pole to pole. A jet is as wide as `pi * sqrt(U / beta)`; with `beta` as the turning and the wind (`U`) as this ball's own, that is a share of the
 * ball that falls with the root of the turning. Jupiter's 1 gives 15; a slow ball 3, as Uranus.
 */
const beltsOf = (turn) => Math.max(3, Math.min(23, 2 * Math.round((15 * Math.sqrt(Math.max(0, turn)) - 1) / 2) + 1));
exports.beltsOf = beltsOf;
const PI = 3.141592653589793;
function dice(seed) {
    let x = (Math.imul(seed ^ 0x5bd1e995, 0x9e3779b1) ^ 0x2545f491) >>> 0;
    return () => {
        x = (x + 0x6d2b79f5) >>> 0;
        let t = Math.imul(x ^ (x >>> 15), 1 | x);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
/** One size of the grid: its latitudes, its Fourier turns, and the pressure's sums. */
class Ball {
    constructor(w, h, hold) {
        this.w = w;
        this.h = h;
        this.hold = hold;
        this.dl = (2 * PI) / w;
        this.dp = PI / h;
        this.cos = new Float64Array(h);
        this.sin = new Float64Array(h);
        this.edge = new Float64Array(h + 1);
        for (let j = 0; j < h; j += 1) {
            const lat = PI / 2 - (j + 0.5) * this.dp;
            this.cos[j] = (0, hearth_sums_1.cosOf)(lat);
            this.sin[j] = (0, hearth_sums_1.sinOf)(lat);
            this.edge[j] = j === 0 ? 0 : (0, hearth_sums_1.cosOf)(PI / 2 - j * this.dp);
        }
        this.tc = new Float64Array(w / 2);
        this.ts = new Float64Array(w / 2);
        for (let n = 0; n < w / 2; n += 1)
            [this.tc[n], this.ts[n]] = [(0, hearth_sums_1.cosOf)((2 * PI * n) / w), (0, hearth_sums_1.sinOf)((2 * PI * n) / w)];
        this.flip = new Uint16Array(w);
        for (let n = 0, bits = (w === 256 ? 8 : w === 512 ? 9 : 10); n < w; n += 1) {
            let r = 0;
            for (let b = 0; b < bits; b += 1)
                if (n & (1 << b))
                    r |= 1 << (bits - 1 - b);
            this.flip[n] = r;
        }
        this.re = new Float64Array(w * h);
        this.im = new Float64Array(w * h);
        this.up = new Float64Array(h);
    }
    turnRow(at, back) {
        const { w, re, im, tc, ts, flip } = this;
        for (let n = 0; n < w; n += 1) {
            const r = flip[n];
            if (r > n) {
                const a = re[at + n], b = im[at + n];
                re[at + n] = re[at + r];
                im[at + n] = im[at + r];
                re[at + r] = a;
                im[at + r] = b;
            }
        }
        for (let size = 2; size <= w; size *= 2) {
            const half = size / 2, hop = w / size;
            for (let s = 0; s < w; s += size) {
                for (let n = 0, t = 0; n < half; n += 1, t += hop) {
                    const a = at + s + n, b = a + half;
                    const c = tc[t], d = back ? ts[t] : -ts[t];
                    const xr = re[b] * c - im[b] * d, xi = re[b] * d + im[b] * c;
                    re[b] = re[a] - xr;
                    im[b] = im[a] - xi;
                    re[a] += xr;
                    im[a] += xi;
                }
            }
        }
    }
    /** The stream `psi` whose whirl (less the hold of the layer under it) is `zeta`. */
    stream(zeta, psi) {
        const { w, h, re, im, up, edge, cos, dp, dl, hold } = this;
        // (Two rows go through at once, one as the real part and one as the other.)
        for (let j = 0; j < h; j += 2) {
            const at = j * w;
            for (let i = 0; i < w; i += 1) {
                re[at + i] = zeta[at + i];
                im[at + i] = zeta[at + w + i];
            }
            this.turnRow(at, false);
            for (let m = 0; m <= w / 2; m += 1) {
                const n = (w - m) % w;
                const a = re[at + m], b = im[at + m], c = re[at + n], d = im[at + n];
                re[at + m] = (a + c) / 2;
                im[at + m] = (b - d) / 2;
                re[at + w + m] = (b + d) / 2;
                im[at + w + m] = (c - a) / 2;
            }
        }
        for (let m = 0; m <= w / 2; m += 1) {
            const wave = (2 - 2 * (0, hearth_sums_1.cosOf)(m * dl)) / (dl * dl);
            let last = 0, lr = 0, li = 0;
            for (let j = 0; j < h; j += 1) {
                const g = 1 / (cos[j] * dp * dp);
                const a = edge[j] * g, c = j === h - 1 ? 0 : edge[j + 1] * g;
                const b = -a - c - wave / (cos[j] * cos[j]) - hold - 1e-9;
                const k = 1 / (b - a * last);
                const at = j * w + m;
                lr = (re[at] - a * lr) * k;
                li = (im[at] - a * li) * k;
                re[at] = lr;
                im[at] = li;
                last = c * k;
                up[j] = last;
            }
            for (let j = h - 2; j >= 0; j -= 1) {
                const at = j * w + m;
                re[at] -= up[j] * re[at + w];
                im[at] -= up[j] * im[at + w];
            }
        }
        for (let j = 0; j < h; j += 2) {
            const at = j * w;
            for (let m = 0; m <= w / 2; m += 1) {
                const n = (w - m) % w;
                const a = re[at + m], b = im[at + m], c = re[at + w + m], d = im[at + w + m];
                re[at + m] = a - d;
                im[at + m] = b + c;
                if (n !== m) {
                    re[at + n] = a + d;
                    im[at + n] = c - b;
                }
            }
            this.turnRow(at, true);
            for (let i = 0; i < w; i += 1) {
                psi[at + i] = re[at + i] / w;
                psi[at + w + i] = im[at + i] / w;
            }
        }
    }
    /** The wind of `psi`, in squares a unit of time: `u` east, `v` south. */
    wind(psi, u, v) {
        const { w, h, dl, dp, cos } = this;
        for (let j = 0; j < h; j += 1) {
            const up = j === 0 ? 0 : -w, down = j === h - 1 ? 0 : w;
            const a = 1 / ((j === 0 || j === h - 1 ? 1 : 2) * dp * cos[j] * dl), b = 1 / (2 * dl * cos[j] * dp);
            for (let i = 0, at = j * w; i < w; i += 1, at += 1) {
                u[at] = (psi[at + down] - psi[at + up]) * a;
                v[at] = -(psi[j * w + ((i + 1) & (w - 1))] - psi[j * w + ((i - 1) & (w - 1))]) * b;
            }
        }
    }
}
/** Everything in `fields` carried `dt` along the wind (looked up where it came from, by the four nearest each way: it keeps fine threads). */
function carry(w, h, u, v, dt, fields, out) {
    const mask = w - 1, half = w >> 1;
    const rows = new Int32Array(4), turns = new Int32Array(4);
    for (let j = 0; j < h; j += 1) {
        for (let i = 0; i < w; i += 1) {
            const at = j * w + i;
            // (Half way back first: the wind there.)
            let x = i - u[at] * dt * 0.5, y = j - v[at] * dt * 0.5;
            if (y < 0)
                y = 0;
            else if (y > h - 1.001)
                y = h - 1.001;
            let xi = Math.floor(x), yi = Math.floor(y);
            let fx = x - xi, fy = y - yi;
            const a = yi * w + (xi & mask), b = yi * w + ((xi + 1) & mask);
            const uu = (u[a] * (1 - fx) + u[b] * fx) * (1 - fy) + (u[a + w] * (1 - fx) + u[b + w] * fx) * fy;
            const vv = (v[a] * (1 - fx) + v[b] * fx) * (1 - fy) + (v[a + w] * (1 - fx) + v[b + w] * fx) * fy;
            x = i - uu * dt;
            y = j - vv * dt;
            if (y < -0.5)
                y = -0.5;
            else if (y > h - 0.5)
                y = h - 0.5;
            xi = Math.floor(x);
            yi = Math.floor(y);
            fx = x - xi;
            fy = y - yi;
            const x0 = -0.5 * fx * (1 - fx) * (1 - fx), x3 = -0.5 * fx * fx * (1 - fx), x1 = 1 + fx * fx * (1.5 * fx - 2.5), x2 = 1 - x0 - x1 - x3;
            const y0 = -0.5 * fy * (1 - fy) * (1 - fy), y3 = -0.5 * fy * fy * (1 - fy), y1 = 1 + fy * fy * (1.5 * fy - 2.5), y2 = 1 - y0 - y1 - y3;
            for (let n = 0; n < 4; n += 1) {
                let r = yi - 1 + n, t = 0;
                // (Over a pole: down the other side.)
                if (r < 0) {
                    r = -1 - r;
                    t = half;
                }
                else if (r >= h) {
                    r = 2 * h - 1 - r;
                    t = half;
                }
                rows[n] = r * w;
                turns[n] = t;
            }
            for (let f = 0; f < fields.length; f += 1) {
                const from = fields[f];
                let sum = 0;
                for (let n = 0; n < 4; n += 1) {
                    const r = rows[n], q = xi + turns[n];
                    sum += (from[r + ((q - 1) & mask)] * x0 + from[r + (q & mask)] * x1 + from[r + ((q + 1) & mask)] * x2 + from[r + ((q + 2) & mask)] * x3) * (n === 0 ? y0 : n === 1 ? y1 : n === 2 ? y2 : y3);
                }
                out[f][at] = sum;
            }
        }
    }
}
/** Twice as fine. */
function finer(from, w, h) {
    const out = new Float32Array(w * h * 4);
    for (let j = 0; j < h * 2; j += 1) {
        const y = Math.max(0, Math.min(h - 1.001, (j - 0.5) / 2)), yi = Math.floor(y), fy = y - yi;
        for (let i = 0; i < w * 2; i += 1) {
            const x = (i - 0.5) / 2, xi = Math.floor(x), fx = x - xi;
            const a = yi * w + (xi & (w - 1)), b = yi * w + ((xi + 1) & (w - 1));
            out[j * w * 2 + i] = (from[a] * (1 - fx) + from[b] * fx) * (1 - fy) + (from[a + w] * (1 - fx) + from[b + w] * fx) * fy;
        }
    }
    return out;
}
/** How long it is grown, in the time a jet takes to go one radius: coarse, then finer, then only what is carried, finest. */
exports.TIMES = { first: 7, then: 3, last: 0.7, whirls: 0.8, hold: 1.2, rub: 0.6, drag: 0.05, great: 6, told: null };
/** A world's air, grown in steps (some 20 ms each); what comes out is the whole of it. */
function* growSteps({ seed, turn }) {
    const random = dice(seed);
    const belts = (0, exports.beltsOf)(turn);
    // (The wind at its fastest is 1, the ball's radius 1: then the turning that makes belts this wide is `belts` squared.)
    const beta = belts * belts;
    const hold = (belts * exports.TIMES.hold) ** 2;
    let [w, h] = [256, 128];
    let ball = new Ball(w, h, hold);
    const size = () => new Float32Array(w * h);
    // Each belt's own pace and dust; the middle one is the equator's jet, forward on a fast ball, backward on a slow one.
    const pace = new Float64Array(belts + 2), dust = new Float64Array(belts + 2), high = new Float64Array(belts + 2);
    const middle = (belts - 1) / 2, forward = belts > 6 ? 1 : -1;
    for (let n = 0; n < belts + 2; n += 1) {
        const out = Math.abs(n - middle);
        pace[n] = (out % 2 === 0 ? forward : -forward) * (out === 0 ? 1.1 : 0.55 + 0.45 * random()) * (belts > 6 ? 1 : 0.8);
        dust[n] = random();
        high[n] = random();
    }
    // No two are as wide: where the ball's pole-to-pole way is cut (`widths`, summed to 0 to 1), and each place's own count of belts from the pole.
    const cuts = new Float64Array(belts + 1);
    for (let n = 0; n < belts; n += 1)
        cuts[n + 1] = cuts[n] + (n === middle ? 1.25 : 0.4 + 1.2 * random());
    for (let n = 1; n <= belts; n += 1)
        cuts[n] /= cuts[belts];
    const count = (share) => {
        let n = 0;
        while (n < belts - 1 && share > cuts[n + 1])
            n += 1;
        return n + (share - cuts[n]) / (cuts[n + 1] - cuts[n]);
    };
    const jet = (y) => {
        const n = Math.floor(y), f = y - n - 0.5;
        // (A jet is a rounded crest; belt and zone lie between two.)
        return n < 0 || n >= belts ? 0 : pace[n] * (0, hearth_sums_1.cosOf)(f * PI);
    };
    // The belts' own whirl at each latitude, and which way it goes.
    const lay = (grid) => {
        const out = new Float64Array(grid.h);
        for (let j = 0; j < grid.h; j += 1) {
            const at = (k) => jet(count((j + 0.5 + k) / grid.h)) * (j + 0.5 + k <= 0 || j + 0.5 + k >= grid.h ? 0 : (0, hearth_sums_1.cosOf)(PI / 2 - (j + 0.5 + k) * grid.dp));
            out[j] = (at(0.5) - at(-0.5)) / (grid.dp * grid.cos[j]);
        }
        return out;
    };
    let laid = lay(ball);
    // The stream of the laid belts, so that what is held back by the layer under them is counted.
    let q = size();
    const whirl = size();
    for (let n = 0, most = Math.round(26 * belts); n < most; n += 1) {
        // Small whirls of either sign; and in the belts' own quiet lanes a few great ones that turn the way the lane does.
        const y = 2 * random() - 1, lon = random() * 2 * PI, great = false;
        const wide = (great ? 0.34 + 0.4 * random() * random() : 0.14 + 0.22 * random()) * (PI / belts) * 0.6;
        const row = Math.max(0, Math.min(h - 1, Math.floor(((1 - y) / 2) * h)));
        // (Only where the lane turns against the ball's own turning does a great one last.)
        const lane = laid[row] * ball.sin[row] < -0.25 * belts && ball.cos[row] > 0.45 ? 1 : 0;
        const strong = great ? (Math.sign(laid[row]) * belts * lane * exports.TIMES.great) / Math.max(0.01, exports.TIMES.whirls) : (random() < 0.5 ? -1 : 1) * belts * (1 + 1.6 * random());
        const cx = ball.cos[row] * (0, hearth_sums_1.cosOf)(lon), cy = ball.cos[row] * (0, hearth_sums_1.sinOf)(lon), cz = ball.sin[row];
        const reach = Math.ceil((wide * 3) / ball.dp);
        for (let j = Math.max(0, row - reach); j <= Math.min(h - 1, row + reach); j += 1) {
            for (let i = 0; i < w; i += 1) {
                const l = (i + 0.5) * ball.dl;
                // (Only near it in longitude; the sums are few.)
                const near = Math.abs(((l - lon + 3 * PI) % (2 * PI)) - PI) * ball.cos[j];
                if (near > wide * 3)
                    continue;
                const dx = ball.cos[j] * (0, hearth_sums_1.cosOf)(l) - cx, dy = ball.cos[j] * (0, hearth_sums_1.sinOf)(l) - cy, dz = ball.sin[j] - cz;
                const d = (dx * dx + dy * dy + dz * dz) / (wide * wide);
                if (d < 6)
                    whirl[j * w + i] += (exports.TIMES.whirls * strong) / (1 + d * d * 1.5);
            }
        }
        if (n % 60 === 59)
            yield;
    }
    let psi = size(), u = size(), v = size();
    const base = size();
    for (let j = 0; j < h; j += 1)
        for (let i = 0; i < w; i += 1)
            base[j * w + i] = laid[j];
    const still = new Ball(w, h, 0);
    still.stream(base, psi);
    // (The belts go deep, some 3,000 km on Jupiter: what lies under the thin layer runs the same way and holds them. Without it they fell to pieces in a day.)
    let deep = psi.slice();
    for (let j = 0; j < h; j += 1)
        for (let i = 0; i < w; i += 1) {
            const at = j * w + i;
            q[at] = laid[j] + beta * ball.sin[j] + whirl[at];
        }
    // What the wind carries: white ice (high in the zones, whose air rises), brown dust.
    const rises = (y) => {
        const n = Math.floor(y - 0.5), f = y - 0.5 - n;
        // (Between jet n and n + 1: which way it whirls against the ball's own turning says belt or zone.)
        const a = n < 0 ? 0 : pace[n], b = n + 1 >= belts ? 0 : pace[n + 1];
        const north = y < belts / 2 ? 1 : -1;
        const way = (a - b) * north; // over 0: the air there turns against the ball's turning: a zone, whose air rises.
        return (0, hearth_sums_1.tanhOf)(way * 1.6) * (0, hearth_sums_1.tanhOf)(2.2 * (0, hearth_sums_1.sinOf)(PI * Math.max(0.0001, Math.min(1, f))));
    };
    const icy = (y) => 0.5 + 0.42 * rises(y) * (0.7 + 0.5 * high[Math.max(0, Math.min(belts, Math.floor(y + 0.5)))]);
    const dusty = (y) => {
        const n = Math.max(0, Math.min(belts, Math.floor(y))), f = y - n;
        const s = f * f * (3 - 2 * f);
        return 0.12 + 0.76 * (dust[n] * (1 - s) + dust[n + 1] * s);
    };
    let ice = size(), dirt = size();
    const lie = (grid) => { const a = new Float64Array(grid.h), b = new Float64Array(grid.h); for (let j = 0; j < grid.h; j += 1) {
        const y = count((j + 0.5) / grid.h);
        a[j] = icy(y);
        b[j] = dusty(y);
    } return [a, b]; };
    let [iceAt, dirtAt] = lie(ball);
    for (let j = 0; j < h; j += 1)
        for (let i = 0; i < w; i += 1) {
            ice[j * w + i] = iceAt[j];
            dirt[j * w + i] = dirtAt[j];
        }
    let spare = [size(), size(), size()];
    const zeta = { is: size() };
    const winds = () => {
        const z = zeta.is;
        for (let j = 0; j < h; j += 1) {
            const own = beta * ball.sin[j];
            for (let i = 0, at = j * w; i < w; i += 1, at += 1)
                z[at] = q[at] - own - hold * deep[at];
        }
        ball.stream(z, psi);
        ball.wind(psi, u, v);
    };
    const step = (dt, back) => {
        winds();
        exports.TIMES.told?.(w, u, v, w, ball);
        carry(w, h, u, v, dt, [q, ice, dirt], spare);
        const old = [q, ice, dirt];
        [q, ice, dirt] = spare;
        spare = old;
        // Slowly each belt's own ice and dust come up again; strong whirls against the turning lift ice, and hold their dust.
        for (let j = 0; j < h; j += 1) {
            const north = ball.sin[j] < 0 ? 1 : -1;
            // (The belts are held to their pace as a whole; one whirl in them only wears away slowly.)
            let mean = 0;
            for (let i = 0, at = j * w; i < w; i += 1, at += 1)
                mean += q[at];
            mean /= w;
            const pull = (laid[j] + beta * ball.sin[j] - mean) * dt * exports.TIMES.rub;
            for (let i = 0, at = j * w; i < w; i += 1, at += 1) {
                ice[at] += (iceAt[j] - ice[at]) * back;
                dirt[at] += (dirtAt[j] - dirt[at]) * back;
                q[at] += pull + (mean - q[at]) * dt * exports.TIMES.drag;
                // (An oval keeps what it was born with: brown dust held in it for good, or bright new ice.)
                const own = ((q[at] - mean) / belts) * north;
                if (own > 0.9) {
                    const k = back * 14 * Math.min(1, own - 0.9);
                    if (dirt[at] > 0.55) {
                        ice[at] += (0.5 - ice[at]) * k;
                        dirt[at] += (1.05 - dirt[at]) * k;
                    }
                    else {
                        ice[at] += (0.98 - ice[at]) * k;
                        dirt[at] += (0 - dirt[at]) * k;
                    }
                }
            }
        }
    };
    // Whirls that turn against the ball's turning last where their lane turns the same way: a string of them in the widest such lane, near enough to eat each other (the great storm
    // is what is left), and a few lone ones elsewhere.
    const storms = () => {
        const lanes = [];
        for (let n = 0; n < belts - 1; n += 1) {
            const from = (cuts[n] + cuts[n + 1]) / 2, to = (cuts[n + 1] + cuts[n + 2]) / 2, at = (from + to) / 2;
            const row = Math.floor(at * h);
            if (Math.abs(ball.sin[row]) > 0.12 && ball.cos[row] > 0.6 && laid[row] * ball.sin[row] < 0)
                lanes.push({ at, wide: (to - from) * PI });
        }
        lanes.sort((a, b) => b.wide - a.wide || a.at - b.at);
        lanes.forEach((lane, order) => {
            const row = Math.floor(lane.at * h), way = Math.sign(laid[row]);
            const many = order === 0 ? 3 : order === 1 ? 2 : 2 + Math.floor(random() * 5);
            let lon = random() * 2 * PI;
            for (let n = 0; n < many; n += 1) {
                const wide = Math.min(0.2, lane.wide) * (order === 0 ? 0.5 : 0.2 + 0.16 * random());
                const cx = ball.cos[row] * (0, hearth_sums_1.cosOf)(lon), cy = ball.cos[row] * (0, hearth_sums_1.sinOf)(lon), cz = ball.sin[row];
                for (let j = 0; j < h; j += 1) {
                    if (Math.abs(j - row) * ball.dp > wide * 3)
                        continue;
                    for (let i = 0; i < w; i += 1) {
                        const l = (i + 0.5) * ball.dl;
                        const dx = ball.cos[j] * (0, hearth_sums_1.cosOf)(l) - cx, dy = ball.cos[j] * (0, hearth_sums_1.sinOf)(l) - cy, dz = ball.sin[j] - cz;
                        // (Longer than it is high, as a lane lets it be.)
                        const d = ((dx * dx + dy * dy) / 2.2 + dz * dz) / (wide * wide);
                        if (d < 9) {
                            const k = 1 / (1 + d * d * d);
                            q[j * w + i] += way * belts * exports.TIMES.great * k;
                            dirt[j * w + i] += (order % 2 === 0 ? 0.97 - dirt[j * w + i] : -dirt[j * w + i] * 0.8) * k;
                        }
                    }
                }
                lon += (order === 0 ? (wide * 4.2) / ball.cos[row] : 0.4 + 1.1 * random());
            }
        });
    };
    let dt = 0.05;
    for (let n = Math.round(exports.TIMES.first / dt), storm = Math.round((exports.TIMES.first * 0.42) / dt); n > 0; n -= 1) {
        if (n === storm) {
            yield;
            storms();
        }
        step(dt, dt * 0.22);
        if (n % 3 === 0)
            yield;
    }
    [q, ice, dirt, psi, deep] = [finer(q, w, h), finer(ice, w, h), finer(dirt, w, h), finer(psi, w, h), finer(deep, w, h)];
    [w, h] = [w * 2, h * 2];
    ball = new Ball(w, h, hold);
    laid = lay(ball);
    [iceAt, dirtAt] = lie(ball);
    [u, v, zeta.is] = [size(), size(), size()];
    spare = [size(), size(), size()];
    yield;
    dt = 0.03;
    for (let n = Math.round(exports.TIMES.then / dt); n > 0; n -= 1) {
        step(dt, dt * 0.22);
        yield;
    }
    winds();
    // Finest: the wind stands, and only draws out what it carries.
    const [fu, fv] = [finer(u, w, h), finer(v, w, h)];
    let [a, b] = [finer(ice, w, h), finer(dirt, w, h)];
    // (How much each place's whirl is its own, over its belt's: a storm's mark.)
    for (let j = 0; j < h; j += 1) {
        let mean = 0;
        for (let i = 0, at = j * w; i < w; i += 1, at += 1)
            mean += q[at];
        mean /= w;
        const north = (ball.sin[j] < 0 ? 1 : -1) / belts;
        for (let i = 0, at = j * w; i < w; i += 1, at += 1)
            zeta.is[at] = (q[at] - mean) * north;
    }
    const own = finer(zeta.is, w, h);
    [w, h] = [w * 2, h * 2];
    for (let n = 0; n < fu.length; n += 1) {
        fu[n] *= 2;
        fv[n] *= 2;
    }
    const full = new Ball(w, h, 0);
    let [a2, b2] = [size(), size()];
    yield;
    dt = 0.022;
    // And fine threads, new ones all the time: the wind winds them up in its storms and draws them out along its jets.
    let threads = size(), threads2 = size();
    const steps = Math.round(exports.TIMES.last / dt);
    for (let n = steps; n > 0; n -= 1) {
        if (n > 1) {
            for (let k = 0; k < 5200; k += 1) {
                const y = 2 * random() - 1, j = Math.floor(((1 - y) / 2) * h), i = Math.floor(random() * w), much = (random() - 0.5) * 1.5, wide = 1 + Math.floor(random() * 3), long = Math.min(24, Math.round(wide / full.cos[j]));
                for (let q = Math.max(0, j - wide); q <= Math.min(h - 1, j + wide); q += 1)
                    for (let p = i - long; p <= i + long; p += 1) {
                        const f = 1 - ((p - i) * (p - i)) / ((long + 0.5) * (long + 0.5)) - ((q - j) * (q - j)) / ((wide + 0.5) * (wide + 0.5));
                        if (f > 0)
                            threads[q * w + (p & (w - 1))] += f * much;
                    }
            }
        }
        carry(w, h, fu, fv, dt, [a, b, threads], [a2, b2, threads2]);
        [a, a2, b, b2, threads, threads2] = [a2, a, b2, b, threads2, threads];
        for (let k = 0; k < threads.length; k += 1)
            threads[k] *= 0.95;
        yield;
    }
    const cells = new Uint8Array(w * h * 4);
    const put = (x) => (x <= 0 ? 0 : x >= 1 ? 255 : Math.floor(x * 255 + 0.5));
    for (let j = 0; j < h; j += 1) {
        for (let i = 0; i < w; i += 1) {
            const at = j * w + i;
            cells[at * 4] = put(a[at]);
            cells[at * 4 + 1] = put(b[at]);
            cells[at * 4 + 2] = put(0.5 + own[at] * 0.1);
            cells[at * 4 + 3] = put(0.5 + threads[at] * 0.3);
        }
    }
    return { w, h, cells, belts };
}
