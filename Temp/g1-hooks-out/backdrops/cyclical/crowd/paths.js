"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.farEnd = exports.nearEnd = void 0;
exports.pathState = pathState;
exports.railState = railState;
exports.originsOf = originsOf;
exports.placeRows = placeRows;
exports.fitPath = fitPath;
const powers_1 = require("../../starfieldplus/powers");
/**
 * PORTABLE: CROWD's PATHS (OMEGA-STRUCTURE CROWD.md, C2): where a grain on its set path is at a time, how fast it goes, and
 * the ellipse fitted to a place and a speed. A path is worked out from the clock, never added up, so it is exact, runs
 * backwards, and can be skipped for a frame or a minute. Pure: no clock, no random number, nothing made per call.
 *
 * - The same ellipses as the planets' rails (`universe.ts`'s `placeOnOrbit`), solved quicker: Kepler's equation
 *   E - e sin E = M by Halley's method from a close start, the last correction put on without another sine.
 * - `fitPath` refuses an orbit that is not closed. Anything from a circle (e = 0) to a straight line (e = 1) is an ellipse.
 * - Places and speeds are relative to what the grain goes round, unless a function says otherwise.
 */
const TURN = Math.PI * 2;
/** An orbit wider than this (half its long axis) does not count as closed. */
const WIDEST = 1e6;
/** An angle brought within half a turn either side of nothing. */
const wrap = (x) => x - Math.round(x / TURN) * TURN;
/** What `solve` found: the cosine and sine of the eccentric anomaly. */
const cs = new Float64Array(2);
/** Kepler's equation, `m` within half a turn of nothing: writes cos E and sin E. */
function solve(m, e) {
    let big;
    if (e < 0.4) {
        // Close already (off by about e cubed), so one pass is nearly always enough.
        const sm = Math.sin(m);
        const cm = Math.cos(m);
        if (e === 0) {
            cs[0] = cm;
            cs[1] = sm;
            return;
        }
        big = m + e * sm * (1 + e * cm);
    }
    else
        big = m < 0 ? m - 0.85 * e : m + 0.85 * e;
    let s = 0;
    let c = 1;
    for (let pass = 0; pass < 40; pass += 1) {
        s = Math.sin(big);
        c = Math.cos(big);
        const f = big - e * s - m;
        if (f === 0)
            break;
        const f1 = 1 - e * c;
        const d = f / (f1 - (0.5 * f * e * s) / f1);
        big -= d;
        // What is left after this pass is about d cubed over f1 squared: once small, sine and cosine are turned by d and done.
        if (Math.abs(d) < 1e-4 * f1) {
            const h = 0.5 * d * d;
            const k = (h * d) / 3;
            const turned = s - d * c - h * s + k * c;
            c = c + d * s - h * c - k * s;
            s = turned;
            break;
        }
    }
    cs[0] = c;
    cs[1] = s;
}
/** Place (and, six numbers, speed) on an ellipse, into `out` from `at`. */
function onEllipse(a, e, px, py, pz, qx, qy, qz, m0, n, t, out, at, speed) {
    solve(wrap(m0 + wrap(n * t)), e);
    const c = cs[0];
    const s = cs[1];
    const b = a * Math.sqrt((1 - e) * (1 + e));
    const x = a * (c - e);
    const y = b * s;
    out[at] = px * x + qx * y;
    out[at + 1] = py * x + qy * y;
    out[at + 2] = pz * x + qz * y;
    if (!speed)
        return;
    const rate = n / (1 - e * c);
    const u = -a * s * rate;
    const v = b * c * rate;
    out[at + 3] = px * u + qx * v;
    out[at + 4] = py * u + qy * v;
    out[at + 5] = pz * u + qz * v;
}
/** Grain `i`'s place and speed at time `t` (x, y, z, vx, vy, vz), relative to what it goes round. */
function pathState(g, i, t, out) {
    const k = i * 6;
    const p = g.plane;
    onEllipse(g.a[i], g.e[i], p[k], p[k + 1], p[k + 2], p[k + 3], p[k + 4], p[k + 5], g.m0[i], g.n[i], t, out, 0, true);
    return out;
}
/** The same for a planet's own rail (or a moon's). */
function railState(o, t, out) {
    onEllipse(o.a, o.e, o.px, o.py, o.pz, o.qx, o.qy, o.qz, o.m0, o.n, t, out, 0, true);
    return out;
}
/**
 * Where each thing a system's grains go round is at `t`: its sun (handed in), then each planet, three numbers each (so a
 * grain whose parent is `p` starts from `out[(p + 1) * 3]`). Returns `out`, made longer if it must be.
 */
function originsOf(x, y, z, planets, t, out) {
    const to = out.length < (planets.length + 1) * 3 ? new Float64Array((planets.length + 1) * 3) : out;
    to[0] = x;
    to[1] = y;
    to[2] = z;
    for (let k = 0; k < planets.length; k += 1) {
        const o = planets[k];
        const at = (k + 1) * 3;
        onEllipse(o.a, o.e, o.px, o.py, o.pz, o.qx, o.qy, o.qz, o.m0, o.n, t, to, at, false);
        to[at] += x;
        to[at + 1] += y;
        to[at + 2] += z;
    }
    return to;
}
/**
 * Where the grains named in `rows` (the first `count`) are at `t`, in the universe (`origins`: `originsOf`'s), three numbers
 * each into `out`.
 */
function placeRows(g, rows, count, t, origins, out) {
    const { a, e, plane, m0, n, parent } = g;
    for (let j = 0; j < count; j += 1) {
        const i = rows[j];
        const from = (parent[i] + 1) * 3;
        const k = i * 6;
        const ei = e[i];
        const ai = a[i];
        solve(wrap(m0[i] + wrap(n[i] * t)), ei);
        const x = ai * (cs[0] - ei);
        const y = ai * Math.sqrt((1 - ei) * (1 + ei)) * cs[1];
        out[j * 3] = origins[from] + plane[k] * x + plane[k + 3] * y;
        out[j * 3 + 1] = origins[from + 1] + plane[k + 1] * x + plane[k + 4] * y;
        out[j * 3 + 2] = origins[from + 2] + plane[k + 2] * x + plane[k + 5] * y;
    }
}
/** How near what it goes round a grain's path comes, and how far from it it goes. */
const nearEnd = (g, i) => g.a[i] * (1 - g.e[i]);
exports.nearEnd = nearEnd;
const farEnd = (g, i) => g.a[i] * (1 + g.e[i]);
exports.farEnd = farEnd;
/**
 * The path of something at (x, y, z) going (vx, vy, vz), both relative to a mass `mass` at the middle, at time `t`: written
 * into row `i` (its ellipse only: not its parent, mass or tone). False, nothing written, when the orbit is open (or there
 * is nothing to go round).
 */
function fitPath(g, i, x, y, z, vx, vy, vz, mass, t) {
    const mu = powers_1.G * mass;
    const r = Math.sqrt(x * x + y * y + z * z);
    if (!(mu > 0) || !(r > 0))
        return false;
    const inv = 2 / r - (vx * vx + vy * vy + vz * vz) / mu; // one over a
    if (!(inv > 1 / WIDEST))
        return false;
    const a = 1 / inv;
    const ec = 1 - r * inv; // e cos E
    const es = (x * vx + y * vy + z * vz) / Math.sqrt(mu * a); // e sin E
    const big = Math.atan2(es, ec);
    // The turn's axis (r x v); how stretched, from how little it turns when that is nearly nothing (1 less e keeps its digits).
    let wx = y * vz - z * vy;
    let wy = z * vx - x * vz;
    let wz = x * vy - y * vx;
    const e2 = ec * ec + es * es;
    const e = Math.sqrt(e2 < 0.9 ? e2 : Math.max(0, 1 - (wx * wx + wy * wy + wz * wz) / (mu * a)));
    // Toward the near end.
    const pr = Math.cos(big) / r;
    const pv = -Math.sqrt(a / mu) * Math.sin(big);
    let px = pr * x + pv * vx;
    let py = pr * y + pv * vy;
    let pz = pr * z + pv * vz;
    const pl = Math.sqrt(px * px + py * py + pz * pz);
    if (!(pl > 0))
        return false;
    px /= pl;
    py /= pl;
    pz /= pl;
    // Across, the way it goes: the turn's axis crossed with p. A straight line has no axis, so any will do.
    let qx = wy * pz - wz * py;
    let qy = wz * px - wx * pz;
    let qz = wx * py - wy * px;
    let ql = Math.sqrt(qx * qx + qy * qy + qz * qz);
    if (!(ql > 1e-13 * Math.sqrt(mu * r))) {
        wx = Math.abs(px) < 0.9 ? 1 : 0;
        wy = 1 - wx;
        wz = 0;
        qx = wy * pz - wz * py;
        qy = wz * px - wx * pz;
        qz = wx * py - wy * px;
        ql = Math.sqrt(qx * qx + qy * qy + qz * qz);
    }
    const n = Math.sqrt(mu * inv * inv * inv);
    const k = i * 6;
    g.a[i] = a;
    g.e[i] = e;
    g.plane[k] = px;
    g.plane[k + 1] = py;
    g.plane[k + 2] = pz;
    g.plane[k + 3] = qx / ql;
    g.plane[k + 4] = qy / ql;
    g.plane[k + 5] = qz / ql;
    g.n[i] = n;
    g.m0[i] = wrap(big - es - wrap(n * t));
    return true;
}
