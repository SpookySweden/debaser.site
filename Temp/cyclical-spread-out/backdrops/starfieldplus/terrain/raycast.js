"use strict";
/**
 * TERRAIN T5: the ground with heights, met by the camera's rays, hills hiding what is behind them. Pure: no DOM, no engine
 * imports, no Math.random, no allocation per frame once the grid has grown (module scratch only).
 *
 * THE METHOD is the published Voxel Space one (columns walked near to far with a y-buffer, a step that grows with the
 * distance, what a nearer hill covers never drawn) on a curved world. Written here from the idea; no code taken from anywhere.
 *   - One sample COLUMN (one screen u) has all its rays in one plane through the camera: the plane of A = forward + u k right
 *     and the camera's down axis (the full camera: tilt and roll included, the column is never taken as a vertical plane).
 *     That plane cuts the unit planet in a circle. The ground is walked along that circle from the point nearest the camera
 *     outward, on each side of it (the side that looks away from the horizon only matters to a camera looking down).
 *   - Each march point is the circle's point lifted by the ground's height, (1 + h) q, seen from the camera at the angle psi it
 *     makes IN the plane. A sample row's ray is that same angle, atan(v k / |A|). The y-buffer is the farthest angle reached
 *     so far: a row is filled the first time the walk passes it, so what a nearer hill hides is never met.
 *   - A row is filled by meeting its ray with the straight piece between the two march points that straddle it (exact for
 *     that piece, so no stair steps and nothing to rotate or round), then taking the ground point, height and distance there.
 *   - The step is one sample's footprint at the point's distance (fp = k * pitch * distance, radians) over the circle's radius:
 *     small near the camera, large far away, and fp (handed to heightAt) is continuous, never rounded to a level. The walk
 *     lands exactly on the sphere's horizon, then goes on past it as far as the tallest ground (`most`) can show over it.
 *   - Rows no ground reaches are misses: the nearest point of the unit sphere to the ray and how high the ray passes it,
 *     as globe.ts's camRay gives them.
 * With every height 0 it gives camRay's answers (hit flag, point within a fraction of a footprint, t, gap).
 *
 * THE SPEED (TERRAIN-API-RAYSPEED; the answers are the earlier version's, to rounding): no atan2 per row or per step. A
 * point's view angle is kept as a KEY with the same order as the angle: the tangent b / a when the point lies within a quarter
 * turn of forward (the only place a row can be), else plus or minus Infinity (beyond the screen on the upper or the lower side;
 * which side is kept by counting the turns the point makes about the camera, a crossing of the backward axis). A row is met
 * when its tangent v k / |A| is passed, no angle between. The circle's points come from a rotation recurrence (the step's
 * cos and sin by a short series, the rotation applied to the last point's pair), re-anchored on the exact cos and sin every
 * RE_ANCHOR steps, so the error never grows; the horizon's cos and sin are rho / m and its complement, no trig. Which way is
 * far comes from one cross product, and the first point (the same for both sides) is asked of heightAt once.
 *
 * KNOWN LIMITS: the lifted point leaves its column's plane by h * (the plane's distance from the planet's middle): a few
 * thousandths of a footprint on a high camera, nothing on a low one, and it is ignored. A column whose plane skims the
 * limb of the unit sphere (distance from the middle past 1) sees no ground, even where a hill would stand over the limb.
 * Ground lower than 0 is walked and met; `most` bounds only how far past the horizon the walk looks (heights above 0).
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.RAY_MOST = exports.RAY_STEP = void 0;
exports.makeRayGrid = makeRayGrid;
exports.raycastGrid = raycastGrid;
/** The march step, in sample footprints. */
exports.RAY_STEP = 1;
/** The tallest ground (radii) the walk looks for past the horizon, by default (planet.ts RELIEF is 0.0012 a height unit). */
exports.RAY_MOST = 0.01;
/** The least footprint handed to heightAt (radians): keeps a camera on the ground from walking in steps of nothing. */
const FP_MIN = 1e-7;
/** The most steps one side of one column takes (a guard: the footprint's growth ends the walk long before). */
const MAX_STEPS = 4000;
/** How far (radians of view angle) a side's start may lie past the screen before the side is skipped. */
const SKIP_MARGIN = 0.3;
/** Just inside a quarter turn (the skyline's angle is clamped to it before its tangent). */
const HALF_PI = Math.PI / 2 - 1e-6;
/** The tangent of that angle: the skyline's key is clamped to plus or minus it. */
const TAN_HALF = Math.tan(HALF_PI);
/** The rotation recurrence takes the exact cos and sin again every this many steps (a power of two minus one, as a mask). */
const RE_ANCHOR = 15;
/** The series for cos and sin of a step is used below this angle (radians): its error there is under 1e-12. */
const SERIES_MAX = 0.25;
function makeRayGrid() {
    return {
        cols: 0,
        rows: 0,
        hit: new Uint8Array(0),
        gx: new Float32Array(0),
        gy: new Float32Array(0),
        gz: new Float32Array(0),
        t: new Float32Array(0),
        gap: new Float32Array(0),
        lift: new Float32Array(0),
        top: new Float64Array(0),
        calls: 0,
    };
}
function growGrid(g, n, cols) {
    if (g.top.length < cols)
        g.top = new Float64Array(cols);
    if (g.hit.length >= n)
        return;
    g.hit = new Uint8Array(n);
    g.gx = new Float32Array(n);
    g.gy = new Float32Array(n);
    g.gz = new Float32Array(n);
    g.t = new Float32Array(n);
    g.gap = new Float32Array(n);
    g.lift = new Float32Array(n);
}
// Scratch: cos and sin of a small angle (see cosSin).
const CS = new Float64Array(2);
/** cos and sin of d into CS: a short series for a small angle (the walk's steps are footprints), the exact ones otherwise. */
function cosSin(d) {
    if (d < SERIES_MAX && d > -SERIES_MAX) {
        const d2 = d * d;
        CS[0] = 1 - d2 * (0.5 - d2 * (1 / 24 - d2 * (1 / 720 - d2 / 40320)));
        CS[1] = d * (1 - d2 * (1 / 6 - d2 * (1 / 120 - d2 * (1 / 5040 - d2 / 362880))));
    }
    else {
        CS[0] = Math.cos(d);
        CS[1] = Math.sin(d);
    }
}
/**
 * Meets the camera's rays with the ground. `cam`: camRay's 12 numbers (position, the u axis (right), the v axis (down),
 * forward; the planet at the origin, radius 1; the three axes orthonormal). `k`: tan of the half-height field. `us`, `vs`:
 * the grid's screen coordinates, each over the half-height (`vs` ascending, down the screen). `heightAt(x, y, z, fp)`: the
 * ground's height in radii at a unit point. `most`: the tallest ground, for how far past the horizon to look. `step`: the
 * march's footprint in sample footprints (TERRAIN: 2 in globe.ts, for the frame's budget): the walk's steps and the
 * footprint handed to heightAt grow together, so the heights read are as smooth as the walk is coarse (nothing finer than a
 * step to flicker as the camera moves).
 * `gaps`: false leaves a miss as hit 0 alone (its point, distance, gap and lift are not worked out, so nothing is read for
 * them and heightAt is asked only by the walk): for a caller that takes nothing from a miss (globe.ts).
 * `walk`: how many footprints a step along the ground is (the heights still read at one). Over 1 the walk is cheaper and
 * coarser along the view only, where ground seen across is squeezed into a fraction of a row a step anyway; its points
 * move with the camera, so a ridge's line slides and never jumps.
 * Inputs are never written.
 */
function raycastGrid(cam, k, us, vs, heightAt, out, most = exports.RAY_MOST, step = exports.RAY_STEP, gaps = true, walk = 1) {
    const cols = us.length;
    const rows = vs.length;
    const n = cols * rows;
    growGrid(out, n, cols);
    out.cols = cols;
    out.rows = rows;
    out.calls = 0;
    out.hit.fill(0, 0, n);
    if (n === 0)
        return;
    const cx = cam[0];
    const cy = cam[1];
    const cz = cam[2];
    const rx = cam[3];
    const ry = cam[4];
    const rz = cam[5];
    const dx = cam[6];
    const dy = cam[7];
    const dz = cam[8];
    const fx = cam[9];
    const fy = cam[10];
    const fz = cam[11];
    const pitchV = rows > 1 ? Math.abs(vs[rows - 1] - vs[0]) / (rows - 1) : 0;
    const pitchU = cols > 1 ? Math.abs(us[cols - 1] - us[0]) / (cols - 1) : 0;
    const pitch = Math.max(pitchU, pitchV, 1e-4);
    const kp = k * pitch * (step > 0 ? step : exports.RAY_STEP);
    const camLen2 = cx * cx + cy * cy + cz * cz;
    const most0 = most > 0 ? most : 0;
    const shell = 1 + most0;
    const hit = out.hit;
    const ogx = out.gx;
    const ogy = out.gy;
    const ogz = out.gz;
    const ot = out.t;
    const ogap = out.gap;
    const olift = out.lift;
    let calls = 0;
    const stride = walk > 0 ? walk : 1;
    for (let c = 0; c < cols; c++) {
        const u = us[c];
        // The column's plane: through the camera, spanned by A = forward + u k right and down.
        const ax = fx + u * k * rx;
        const ay = fy + u * k * ry;
        const az = fz + u * k * rz;
        const alen = Math.sqrt(ax * ax + ay * ay + az * az);
        const eax = ax / alen;
        const eay = ay / alen;
        const eaz = az / alen;
        let nx = eay * dz - eaz * dy;
        let ny = eaz * dx - eax * dz;
        let nz = eax * dy - eay * dx;
        const nl = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);
        nx *= nl;
        ny *= nl;
        nz *= nl;
        const s = nx * cx + ny * cy + nz * cz;
        // The skyline: the least view key the ground reached on either side (unset until a side walks on screen).
        let topKey = 0;
        let topSet = false;
        if (s * s < 1 - 1e-9) {
            const rho = Math.sqrt(1 - s * s);
            const invRho = 1 / rho;
            // The camera in the plane about the circle's middle: m away, direction i; j is the plane's other axis.
            const ccx = cx - s * nx;
            const ccy = cy - s * ny;
            const ccz = cz - s * nz;
            const m = Math.sqrt(camLen2 - s * s);
            const ix = ccx / m;
            const iy = ccy / m;
            const iz = ccz / m;
            const jx = ny * iz - nz * iy;
            const jy = nz * ix - nx * iz;
            const jz = nx * iy - ny * ix;
            const g0 = s * nx;
            const g1 = s * ny;
            const g2 = s * nz;
            const g3 = rho * ix;
            const g4 = rho * iy;
            const g5 = rho * iz;
            const g6 = rho * jx;
            const g7 = rho * jy;
            const g8 = rho * jz;
            // The horizon of the sphere, then as far past it as the tallest ground shows over the sight line grazing it.
            const cosT = Math.min(1, rho / m);
            const thT = Math.acos(cosT);
            const sinT = Math.sqrt(Math.max(0, 1 - cosT * cosT));
            const rhoE = Math.sqrt(Math.max(shell * shell - s * s, rho * rho));
            const tauEnd = Math.min(Math.PI, thT + Math.acos(Math.min(1, rho / rhoE)));
            const kAl = k / alen;
            const psiMin = Math.atan2(vs[0] * k, alen);
            const psiMax = Math.atan2(vs[rows - 1] * k, alen);
            // The nearest point of the circle to the camera, and how it is seen (the same for both sides).
            const q0x = g0 + g3;
            const q0y = g1 + g4;
            const q0z = g2 + g5;
            const r0x = q0x - cx;
            const r0y = q0y - cy;
            const r0z = q0z - cz;
            const a0 = r0x * eax + r0y * eay + r0z * eaz;
            const b0 = r0x * dx + r0y * dy + r0z * dz;
            const psiB0 = Math.atan2(b0, a0);
            let fp0 = kp * Math.sqrt(r0x * r0x + r0y * r0y + r0z * r0z);
            if (fp0 < FP_MIN)
                fp0 = FP_MIN;
            let h0 = 0;
            let h0Known = false;
            for (let side = 0; side < 2; side++) {
                const sg = side === 0 ? 1 : -1;
                const j0 = sg * g6;
                const j1 = sg * g7;
                const j2 = sg * g8;
                // Which way along the screen is far: from the nearest point of the base circle to its horizon (a turn's sign).
                const tx = g0 + cosT * g3 + sinT * j0 - cx;
                const ty = g1 + cosT * g4 + sinT * j1 - cy;
                const tz = g2 + cosT * g5 + sinT * j2 - cz;
                const aT = tx * eax + ty * eay + tz * eaz;
                const bT = tx * dx + ty * dy + tz * dz;
                const far = a0 * bT - b0 * aT >= 0 ? 1 : -1;
                if (far > 0 ? psiMax < psiB0 - SKIP_MARGIN : psiMin > psiB0 + SKIP_MARGIN)
                    continue;
                // The first march point: the circle's nearest point to the camera.
                let tau = 0;
                let cc = 1;
                let sc = 0;
                let qx = q0x;
                let qy = q0y;
                let qz = q0z;
                let fp = fp0;
                if (!h0Known) {
                    h0 = heightAt(qx, qy, qz, fp) || 0;
                    calls++;
                    h0Known = true;
                }
                let h = h0;
                let pr = 1 + h;
                let pa = (pr * qx - cx) * eax + (pr * qy - cy) * eay + (pr * qz - cz) * eaz;
                let pb = (pr * qx - cx) * dx + (pr * qy - cy) * dy + (pr * qz - cz) * dz;
                let prevTau = 0;
                let prevCc = 1;
                let prevSc = 0;
                let prevH = h;
                let prevA = pa;
                let prevB = pb;
                // The turns about the camera (a crossing of the backward axis counts one) and the key of the angle: its tangent
                // within a quarter turn of forward, else Infinity (beyond the screen, upper side) or -Infinity (lower side).
                let wind = 0;
                let key = pa > 0 ? pb / pa : pb >= 0 ? Infinity : -Infinity;
                let yb = key;
                const keyStart = key;
                let ri;
                if (far > 0) {
                    ri = 0;
                    while (ri < rows && vs[ri] * kAl < yb)
                        ri++;
                }
                else {
                    ri = rows - 1;
                    while (ri >= 0 && vs[ri] * kAl > yb)
                        ri--;
                }
                let guard = 0;
                while (tau < tauEnd && ri >= 0 && ri < rows && guard++ < MAX_STEPS) {
                    let nt = tau + fp * stride * invRho;
                    let exact = (guard & RE_ANCHOR) === 0;
                    if (tau < thT && nt > thT) {
                        nt = thT;
                        exact = true;
                    }
                    if (nt > tauEnd) {
                        nt = tauEnd;
                        exact = true;
                    }
                    prevCc = cc;
                    prevSc = sc;
                    if (exact) {
                        cc = Math.cos(nt);
                        sc = Math.sin(nt);
                    }
                    else {
                        cosSin(nt - tau);
                        const cd = CS[0];
                        const sd = CS[1];
                        cc = prevCc * cd - prevSc * sd;
                        sc = prevSc * cd + prevCc * sd;
                    }
                    qx = g0 + cc * g3 + sc * j0;
                    qy = g1 + cc * g4 + sc * j1;
                    qz = g2 + cc * g5 + sc * j2;
                    const rax = qx - cx;
                    const ray = qy - cy;
                    const raz = qz - cz;
                    fp = kp * Math.sqrt(rax * rax + ray * ray + raz * raz);
                    if (fp < FP_MIN)
                        fp = FP_MIN;
                    h = heightAt(qx, qy, qz, fp) || 0;
                    calls++;
                    pr = 1 + h;
                    pa = (pr * qx - cx) * eax + (pr * qy - cy) * eay + (pr * qz - cz) * eaz;
                    pb = (pr * qx - cx) * dx + (pr * qy - cy) * dy + (pr * qz - cz) * dz;
                    // A turn about the camera: the step crosses the backward axis (b changes sign where a < 0).
                    if (prevB >= 0) {
                        if (pb < 0 && prevA * pb - prevB * pa > 0)
                            wind++;
                    }
                    else if (pb >= 0 && prevA * pb - prevB * pa < 0)
                        wind--;
                    key = wind > 0 ? Infinity : wind < 0 ? -Infinity : pa > 0 ? pb / pa : pb >= 0 ? Infinity : -Infinity;
                    if (far > 0 ? key > yb : key < yb) {
                        const da = pa - prevA;
                        const db = pb - prevB;
                        const span = nt - prevTau;
                        while (ri >= 0 && ri < rows && (far > 0 ? vs[ri] * kAl <= key : vs[ri] * kAl >= key)) {
                            const rb = vs[ri] * k;
                            const den = da * rb - db * alen;
                            let mu = den !== 0 ? -(prevA * rb - prevB * alen) / den : 0;
                            if (!(mu > 0))
                                mu = 0;
                            else if (mu > 1)
                                mu = 1;
                            const hr = prevH + mu * (h - prevH);
                            // The circle's point at the row's angle, rotated on from the last march point.
                            cosSin(mu * span);
                            const rc = prevCc * CS[0] - prevSc * CS[1];
                            const rs = prevSc * CS[0] + prevCc * CS[1];
                            const gxx = g0 + rc * g3 + rs * j0;
                            const gyy = g1 + rc * g4 + rs * j1;
                            const gzz = g2 + rc * g5 + rs * j2;
                            const px = (1 + hr) * gxx - cx;
                            const py = (1 + hr) * gyy - cy;
                            const pz = (1 + hr) * gzz - cz;
                            const idx = ri * cols + c;
                            hit[idx] = 1;
                            ogx[idx] = gxx;
                            ogy[idx] = gyy;
                            ogz[idx] = gzz;
                            ot[idx] = Math.sqrt(px * px + py * py + pz * pz);
                            ogap[idx] = 0;
                            olift[idx] = hr;
                            ri += far;
                        }
                        yb = key;
                    }
                    prevTau = nt;
                    prevH = h;
                    prevA = pa;
                    prevB = pb;
                    tau = nt;
                }
                // This side's ground spans from where it started to the farthest angle reached (yb): its top is the lesser.
                const lo = yb < keyStart ? yb : keyStart;
                if (!topSet || lo < topKey) {
                    topKey = lo;
                    topSet = true;
                }
            }
        }
        // Back to the screen's v (a ground point is in front of the camera: its angle lies within a quarter turn).
        out.top[c] = topSet ? (Math.max(-TAN_HALF, Math.min(TAN_HALF, topKey)) * alen) / k : Infinity;
        if (!gaps)
            continue;
        // Rows the ground never met: camRay's miss (the nearest point of the unit sphere to the ray, and how high the ray passes it).
        for (let r = 0; r < rows; r++) {
            const idx = r * cols + c;
            if (hit[idx] !== 0)
                continue;
            const v = vs[r] * k;
            let ddx = ax + v * dx;
            let ddy = ay + v * dy;
            let ddz = az + v * dz;
            const dn = 1 / Math.sqrt(ddx * ddx + ddy * ddy + ddz * ddz);
            ddx *= dn;
            ddy *= dn;
            ddz *= dn;
            const b = cx * ddx + cy * ddy + cz * ddz;
            const t = b < 0 ? -b : 0;
            const mx = cx + t * ddx;
            const my = cy + t * ddy;
            const mz = cz + t * ddz;
            const ml = Math.sqrt(mx * mx + my * my + mz * mz);
            const mi = 1 / ml;
            const gxx = mx * mi;
            const gyy = my * mi;
            const gzz = mz * mi;
            let gap = ml - 1;
            if (most0 > 0 && gap < 2 * most0) {
                // A ray skimming the relief passes lower over the ground than over the smooth sphere: by the ground's height there,
                // fading out between `most` and twice it (so the gap never jumps).
                let w = gap <= most0 ? 1 : 2 - gap / most0;
                if (w < 0)
                    w = 0;
                let fpm = kp * t;
                if (fpm < FP_MIN)
                    fpm = FP_MIN;
                const hm = heightAt(gxx, gyy, gzz, fpm) || 0;
                calls++;
                gap = gap - w * hm;
                if (gap < 0)
                    gap = 0;
            }
            hit[idx] = 0;
            ogx[idx] = gxx;
            ogy[idx] = gyy;
            ogz[idx] = gzz;
            ot[idx] = t;
            ogap[idx] = gap;
            olift[idx] = 0;
        }
    }
    out.calls = calls;
}
