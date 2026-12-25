"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AT = exports.LAYERS = exports.KNOT = void 0;
exports.bedAt = bedAt;
exports.lineAt = lineAt;
exports.dig = dig;
/**
 * ROUND GROUND: a river's bed and banks as the function they are (METRE.md, 4), so that they are as sharp as whoever looks can see: `bedAt` and the finding of the nearest line, as `metre/lines.ts` and `metre/lists.ts` have them
 * (the check holds the two together). They stand here again because those files bring the whole of the land with them, and a page that only draws has no use for it.
 */
/** Numbers to a knot of METRE's lines: x, y, level, half, deep, turn, fall, water, next, up, bank, own. */
exports.KNOT = 12;
exports.LAYERS = ['top', 'soil', 'sand', 'gravel', 'sun', 'wet', 'worn'];
/** What was found: how far aside of the line (metres), half its width, its water's level, how deep, how sharply it turns. */
exports.AT = { aside: 0, half: 0, level: 0, deep: 0, turn: 0 };
const smooth1 = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
function across(e, b) {
    const straight = 1 - 1.25 * e * e, bend = e < 0.62 ? (e + 0.3) * 1.087 : 1 - (e - 0.62) * 0.9;
    return straight + (bend - straight) * smooth1(b * 1.4);
}
/** How high bed or bank stand there. */
function bedAt(c) {
    const b = Math.abs(c.turn), e = ((c.turn < 0 ? -1 : 1) * c.aside) / c.half, sharp = smooth1(b * 1.3);
    if (e > 1) {
        const d = (e - 1) * c.half;
        return c.level - c.deep * across(1, b) + (sharp < 0.3 ? d * 1.1 : Math.max(d * 1.25, (d - 0.42) * 6.5));
    }
    if (e < -1)
        return c.level - c.deep * across(-1, b) + (-1 - e) * c.half * (1.1 + (0.26 - 1.1) * sharp);
    return c.level - c.deep * across(e, b);
}
const SQ = 16, MOST = 6, nets = new WeakMap(), key = (a, b) => (a + 4096) * 16384 + b + 4096;
/** The nearest line within six metres of its bank to (x, y) of METRE's samples, into `AT`; false: none. */
function lineAt(N, x, y) {
    const L = N.knots;
    let net = nets.get(L);
    if (net === undefined) {
        net = new Map();
        const least = Math.min(N.along, N.over) * 0.85;
        for (let k = 0; k * exports.KNOT < L.length; k += 1) {
            const o = k * exports.KNOT;
            if (L[o + 8] < 0)
                continue;
            const q = L[o + 8] * exports.KNOT, r = (Math.max(L[o + 3], L[q + 3]) + MOST) / least;
            for (let b = Math.floor((Math.min(L[o + 1], L[q + 1]) - r) / SQ); b <= Math.floor((Math.max(L[o + 1], L[q + 1]) + r) / SQ); b += 1)
                for (let a = Math.floor((Math.min(L[o], L[q]) - r) / SQ); a <= Math.floor((Math.max(L[o], L[q]) + r) / SQ); a += 1) {
                    const s = net.get(key(a, b));
                    if (s === undefined)
                        net.set(key(a, b), [k]);
                    else
                        s.push(k);
                }
        }
        nets.set(L, net);
    }
    const s = net.get(key(Math.floor(x / SQ), Math.floor(y / SQ)));
    if (s === undefined)
        return false;
    return among(N, L, x, y, s);
}
/** ...the same among those stretches alone. */
function among(N, L, x, y, s) {
    let best = MOST, bk = -1, bt = 0, bn = 0;
    for (const k of s) {
        const o = k * exports.KNOT, q = L[o + 8] * exports.KNOT, ux = N.along * (L[q] - L[o]) + N.skew * (L[q + 1] - L[o + 1]), uy = N.over * (L[q + 1] - L[o + 1]), px = N.along * (x - L[o]) + N.skew * (y - L[o + 1]), py = N.over * (y - L[o + 1]), l = ux * ux + uy * uy;
        const t = l > 1e-9 ? Math.min(1, Math.max(0, (px * ux + py * uy) / l)) : 0, ex = px - ux * t, ey = py - uy * t, d = Math.sqrt(ex * ex + ey * ey), half = L[o + 3] + (L[q + 9] === k ? (L[q + 3] - L[o + 3]) * t : 0);
        if (d - half < best) {
            best = d - half;
            bk = k;
            bt = t;
            bn = ux * ey - uy * ex > 0 ? d : -d;
        }
    }
    if (bk < 0)
        return false;
    const o = bk * exports.KNOT, q = L[o + 8] * exports.KNOT, own = L[q + 9] === bk, mix = (n) => (own ? L[o + n] + (L[q + n] - L[o + n]) * bt : L[o + n]);
    exports.AT.aside = bn;
    exports.AT.half = mix(3);
    exports.AT.deep = mix(4);
    exports.AT.turn = mix(5);
    exports.AT.level = L[o + 2] + (L[q + 2] - L[o + 2]) * bt;
    return true;
}
/**
 * Into `h` the ground as it is seen, and into `cut` how deep a bed or bank goes under the old ground, `up` how high it lies over the water beside it (9: none there). A block of samples at a time:
 * which stretches of line can be the nearest to ANY sample of a block: told from its middle, each stretch's distance less its half width can change by no more than `steep` for a metre's way. What can't win anywhere in the block is left out; the order stays, so the winner is the same one. */
function dig(N, side, edge, h, cut, up) {
    h.set(N.top);
    cut.fill(0);
    up.fill(9);
    const L = N.knots;
    if (L.length === 0)
        return;
    lineAt(N, N.x0, N.y0);
    const net = nets.get(L), B = 8, w = (B - 1) / 2 * N.per, room = Math.hypot(N.along * w + Math.abs(N.skew) * w, N.over * w) + 1e-6, near = [], low = [];
    for (let r0 = 0; r0 < side; r0 += B)
        for (let c0 = 0; c0 < side; c0 += B) {
            const xa = N.x0 + (c0 - edge) * N.per, ya = N.y0 + (r0 - edge) * N.per, xb = xa + 2 * w, yb = ya + 2 * w, x = xa + w, y = ya + w;
            near.length = low.length = 0;
            let least = 1e9;
            for (let b = Math.floor(ya / SQ); b <= Math.floor(yb / SQ); b += 1)
                for (let a = Math.floor(xa / SQ); a <= Math.floor(xb / SQ); a += 1) {
                    const s = net.get(key(a, b));
                    if (s !== undefined)
                        for (const k of s)
                            if (!near.includes(k))
                                near.push(k);
                }
            if (near.length === 0)
                continue;
            near.sort((p, q) => p - q);
            for (const k of near) {
                const o = k * exports.KNOT, q = L[o + 8] * exports.KNOT, ux = N.along * (L[q] - L[o]) + N.skew * (L[q + 1] - L[o + 1]), uy = N.over * (L[q + 1] - L[o + 1]), px = N.along * (x - L[o]) + N.skew * (y - L[o + 1]), py = N.over * (y - L[o + 1]), l = ux * ux + uy * uy, t = l > 1e-9 ? Math.min(1, Math.max(0, (px * ux + py * uy) / l)) : 0, wide = L[q + 9] === k ? L[q + 3] - L[o + 3] : 0, v = Math.hypot(px - ux * t, py - uy * t) - (L[o + 3] + wide * t), steep = (1 + (l > 1e-9 ? Math.abs(wide) / Math.sqrt(l) : 0)) * room * 1.0001 + 1e-6;
                low.push(v - steep);
                if (v + steep < least)
                    least = v + steep;
            }
            let n = 0;
            const most = Math.min(least, MOST);
            for (let k = 0; k < near.length; k += 1)
                if (low[k] <= most)
                    near[n++] = near[k];
            near.length = n;
            if (n === 0)
                continue;
            for (let r = r0; r < Math.min(side, r0 + B); r += 1)
                for (let c = c0; c < Math.min(side, c0 + B); c += 1) {
                    const k = r * side + c, top = N.top[k];
                    if (!among(N, L, N.x0 + (c - edge) * N.per, N.y0 + (r - edge) * N.per, near))
                        continue;
                    const bed = bedAt(exports.AT);
                    if (bed < top) {
                        h[k] = bed;
                        cut[k] = top - bed;
                    }
                    up[k] = h[k] - exports.AT.level;
                }
        }
}
