/**
 * TERRAIN's raycast (app/lib/backdrops/starfieldplus/terrain/raycast.ts, TERRAIN-API-RAYCAST for T5, R1206-09), held from
 * worlds this check makes itself (flat, a ridge, a peak, sums of sines). Each claim throws on the first thing wrong, with
 * what it saw. globe.ts's camRay is copied below as the reference for a smooth world.
 *   1 SPHERE     heights 0, cameras at 1.4, 1.1, 1.03, 1.01 and 1.0015, tilted, turned and one rolled: hit equal to camRay on
 *                at least 99.5% of samples, the ground point within SPHERE_FP of a footprint, t and gap as camRay's
 *   2 HIDDEN     a ridge before a plain: no plain sample met is one the ridge hides (checked by a dense exact segment test);
 *                a far peak past the smooth horizon over a near flat shows its top within a sample of its analytic row
 *   3 REFERENCE  sums of sines (peaks to 0.006; 0.0008 for the camera at 1.0015, which stands only 0.0015 up): at least 98%
 *                of samples agree with a slow exact per-ray march (hit, and the point within 2 footprints)
 *   4 NOHOLES    in every column the samples met are one unbroken run (nothing below the drawn ground line is missed)
 *   5 CURVE      on a flat world the horizon row is the analytic dip for the camera's height, within a row
 *   6 STEADY     200 moves of a tenth of a sample: the marching's error against camRay changes by under STEADY_FP of a
 *                footprint between moves (heights 0), and on sines the ground point's second difference stays small on 95%
 *   7 FOOTPRINT  the fp handed to heightAt is k * pitch * the point's distance to the camera exactly, and rises by under
 *                FP_RISE between one call and the next
 *   9 SAMEANSWER the faster march against raycast.ts as it was at cc039e64 (embedded below, the reference): on the sines worlds
 *                of REF_CAMS, hit flags equal on >= 99.9%, ground points within 0.05 footprint, t within 0.1%, skyline within 1e-6
 *   8 SAME       frozen inputs (plain arrays) give the same bits as typed ones and twice running, inputs are unchanged,
 *                Math.random throws inside the module, and a grid grown once reuses its arrays
 * Speed (printed, nothing asserted): old against new on 152 x 86 and 154 x 87 at 1.01, 1.005 and 1.002, with ~0.15 us of busy work a heightAt call; the ratio, machine labelled.
 * RAYCAST_SRC names another raycast.ts to test (the mutate script's plants). The module is transpiled in memory.
 * Run: node Temp/check-terrain-raycast.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const ts = require('typescript');

const REAL = path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'starfieldplus', 'terrain', 'raycast.ts');
const SRC = process.env.RAYCAST_SRC || REAL;
const SPHERE_FP = 0.25; // a flat world's ground point: within this share of a footprint
const STEADY_FP = 0.02; // 99% of samples: the marching's error against camRay changes by less than this share of a footprint per tenth-of-a-sample move
const STEADY_MAX = 0.4; // and no sample's by more than this
const FP_RISE = 1.1; // fp from one heightAt call to the next, at most
const SHARE_HIT = 0.995;
const SHARE_REF = 0.98;

const js = ts.transpileModule(fs.readFileSync(SRC, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
const noRandom = Object.create(Math);
noRandom.random = () => {
  throw new Error('Math.random called');
};
const mod = { exports: {} };
new Function('module', 'exports', 'Math', js)(mod, mod.exports, noRandom);
const R = mod.exports;
const BUSY = { sink: 0 };

/* ------------------------------------------------------------------ the reference: raycast.ts as it stood at cc039e64 (TERRAIN T5c) */
const REF_LINES = [
  "/** The march step, in sample footprints. */",
  "export const RAY_STEP = 1;",
  "/** The tallest ground (radii) the walk looks for past the horizon, by default (planet.ts RELIEF is 0.0012 a height unit). */",
  "export const RAY_MOST = 0.01;",
  "/** The least footprint handed to heightAt (radians): keeps a camera on the ground from walking in steps of nothing. */",
  "const FP_MIN = 1e-7;",
  "/** The most steps one side of one column takes (a guard: the footprint's growth ends the walk long before). */",
  "const MAX_STEPS = 4000;",
  "/** How far (radians of view angle) a side's start may lie past the screen before the side is skipped. */",
  "const SKIP_MARGIN = 0.3;",
  "const TWO_PI = Math.PI * 2;",
  "/** Just inside a quarter turn (the skyline's angle is clamped to it before its tangent). */",
  "const HALF_PI = Math.PI / 2 - 1e-6;",
  "",
  "/** What the rays met, one entry per sample, row-major (cols x rows grid, the sample (c, r) at r * cols + c). */",
  "export interface RayGrid {",
  "  cols: number;",
  "  rows: number;",
  "  /** 1 when the ray meets the ground, else 0. */",
  "  hit: Uint8Array;",
  "  /** The ground point met (unit); for a miss the nearest point of the unit sphere to the ray. */",
  "  gx: Float32Array;",
  "  gy: Float32Array;",
  "  gz: Float32Array;",
  "  /** The distance along the ray (for a miss: to the nearest point, 0 when that is behind the camera). */",
  "  t: Float32Array;",
  "  /** For a miss: the least height of the ray above the ground (camRay's RAY[7]); 0 for a hit. */",
  "  gap: Float32Array;",
  "  /** The ground's height there, radii (0 for a miss). */",
  "  lift: Float32Array;",
  "  /**",
  "   * Per column: the screen coordinate (as `vs`, over the half-height) of the topmost ground the walk reached, the column's",
  "   * skyline, whether or not a row lies there (so a ridge's line is placed finer than the rows); Infinity when no ground",
  "   * was walked on screen. A row is met exactly when it lies at or below it (and above where the ground starts).",
  "   */",
  "  top: Float64Array;",
  "  /** How many times the last call asked heightAt (the cost of the frame). */",
  "  calls: number;",
  "}",
  "",
  "export function makeRayGrid(): RayGrid {",
  "  return {",
  "    cols: 0,",
  "    rows: 0,",
  "    hit: new Uint8Array(0),",
  "    gx: new Float32Array(0),",
  "    gy: new Float32Array(0),",
  "    gz: new Float32Array(0),",
  "    t: new Float32Array(0),",
  "    gap: new Float32Array(0),",
  "    lift: new Float32Array(0),",
  "    top: new Float64Array(0),",
  "    calls: 0,",
  "  };",
  "}",
  "",
  "function growGrid(g: RayGrid, n: number, cols: number): void {",
  "  if (g.top.length < cols) g.top = new Float64Array(cols);",
  "  if (g.hit.length >= n) return;",
  "  g.hit = new Uint8Array(n);",
  "  g.gx = new Float32Array(n);",
  "  g.gy = new Float32Array(n);",
  "  g.gz = new Float32Array(n);",
  "  g.t = new Float32Array(n);",
  "  g.gap = new Float32Array(n);",
  "  g.lift = new Float32Array(n);",
  "}",
  "",
  "/** The ground's height in radii at the unit point (x, y, z), seen with footprint fp (radians). */",
  "export type HeightAt = (x: number, y: number, z: number, fp: number) => number;",
  "",
  "// Scratch: the screen angle of each row, and the column's circle (centre, then radius * i, radius * j) and the point asked.",
  "let psiR = new Float64Array(0);",
  "const GEO = new Float64Array(9);",
  "const Q = new Float64Array(3);",
  "",
  "/** The circle's point at angle theta, into Q. */",
  "function circlePoint(theta: number): void {",
  "  const c = Math.cos(theta);",
  "  const s = Math.sin(theta);",
  "  Q[0] = GEO[0] + c * GEO[3] + s * GEO[6];",
  "  Q[1] = GEO[1] + c * GEO[4] + s * GEO[7];",
  "  Q[2] = GEO[2] + c * GEO[5] + s * GEO[8];",
  "}",
  "",
  "/** An angle brought into (-PI, PI]. */",
  "function wrap(a: number): number {",
  "  return a - TWO_PI * Math.round(a / TWO_PI);",
  "}",
  "",
  "/**",
  " * Meets the camera's rays with the ground. `cam`: camRay's 12 numbers (position, the u axis (right), the v axis (down),",
  " * forward; the planet at the origin, radius 1; the three axes orthonormal). `k`: tan of the half-height field. `us`, `vs`:",
  " * the grid's screen coordinates, each over the half-height (`vs` ascending, down the screen). `heightAt(x, y, z, fp)`: the",
  " * ground's height in radii at a unit point. `most`: the tallest ground, for how far past the horizon to look. `step`: the",
  " * march's footprint in sample footprints (TERRAIN: 2 in globe.ts, for the frame's budget): the walk's steps and the",
  " * footprint handed to heightAt grow together, so the heights read are as smooth as the walk is coarse (nothing finer than a",
  " * step to flicker as the camera moves).",
  " * Inputs are never written.",
  " */",
  "export function raycastGrid(",
  "  cam: ArrayLike<number>,",
  "  k: number,",
  "  us: ArrayLike<number>,",
  "  vs: ArrayLike<number>,",
  "  heightAt: HeightAt,",
  "  out: RayGrid,",
  "  most: number = RAY_MOST,",
  "  step: number = RAY_STEP,",
  "): void {",
  "  const cols = us.length;",
  "  const rows = vs.length;",
  "  const n = cols * rows;",
  "  growGrid(out, n, cols);",
  "  out.cols = cols;",
  "  out.rows = rows;",
  "  out.calls = 0;",
  "  out.hit.fill(0, 0, n);",
  "  if (n === 0) return;",
  "  if (psiR.length < rows) psiR = new Float64Array(rows);",
  "  const cx = cam[0];",
  "  const cy = cam[1];",
  "  const cz = cam[2];",
  "  const rx = cam[3];",
  "  const ry = cam[4];",
  "  const rz = cam[5];",
  "  const dx = cam[6];",
  "  const dy = cam[7];",
  "  const dz = cam[8];",
  "  const fx = cam[9];",
  "  const fy = cam[10];",
  "  const fz = cam[11];",
  "  const pitchV = rows > 1 ? Math.abs(vs[rows - 1] - vs[0]) / (rows - 1) : 0;",
  "  const pitchU = cols > 1 ? Math.abs(us[cols - 1] - us[0]) / (cols - 1) : 0;",
  "  const pitch = Math.max(pitchU, pitchV, 1e-4);",
  "  const kp = k * pitch * (step > 0 ? step : RAY_STEP);",
  "  const camLen2 = cx * cx + cy * cy + cz * cz;",
  "  const most0 = most > 0 ? most : 0;",
  "  const shell = 1 + most0;",
  "  let calls = 0;",
  "",
  "  for (let c = 0; c < cols; c++) {",
  "    const u = us[c];",
  "    // The column's plane: through the camera, spanned by A = forward + u k right and down.",
  "    const ax = fx + u * k * rx;",
  "    const ay = fy + u * k * ry;",
  "    const az = fz + u * k * rz;",
  "    const alen = Math.sqrt(ax * ax + ay * ay + az * az);",
  "    const eax = ax / alen;",
  "    const eay = ay / alen;",
  "    const eaz = az / alen;",
  "    let nx = eay * dz - eaz * dy;",
  "    let ny = eaz * dx - eax * dz;",
  "    let nz = eax * dy - eay * dx;",
  "    const nl = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);",
  "    nx *= nl;",
  "    ny *= nl;",
  "    nz *= nl;",
  "    const s = nx * cx + ny * cy + nz * cz;",
  "    for (let r = 0; r < rows; r++) psiR[r] = Math.atan2(vs[r] * k, alen);",
  "    // The skyline: the least view angle the ground reached on either side (Infinity until a side walks on screen).",
  "    let topPsi = Infinity;",
  "",
  "    if (s * s < 1 - 1e-9) {",
  "      const rho = Math.sqrt(1 - s * s);",
  "      // The camera in the plane about the circle's middle: m away, direction i; j is the plane's other axis.",
  "      const ccx = cx - s * nx;",
  "      const ccy = cy - s * ny;",
  "      const ccz = cz - s * nz;",
  "      const m = Math.sqrt(camLen2 - s * s);",
  "      const ix = ccx / m;",
  "      const iy = ccy / m;",
  "      const iz = ccz / m;",
  "      const jx = ny * iz - nz * iy;",
  "      const jy = nz * ix - nx * iz;",
  "      const jz = nx * iy - ny * ix;",
  "      GEO[0] = s * nx;",
  "      GEO[1] = s * ny;",
  "      GEO[2] = s * nz;",
  "      GEO[3] = rho * ix;",
  "      GEO[4] = rho * iy;",
  "      GEO[5] = rho * iz;",
  "      GEO[6] = rho * jx;",
  "      GEO[7] = rho * jy;",
  "      GEO[8] = rho * jz;",
  "      // The horizon of the sphere, then as far past it as the tallest ground shows over the sight line grazing it.",
  "      const thT = Math.acos(Math.min(1, rho / m));",
  "      const rhoE = Math.sqrt(Math.max(shell * shell - s * s, rho * rho));",
  "      const tauEnd = Math.min(Math.PI, thT + Math.acos(Math.min(1, rho / rhoE)));",
  "      const psiMin = psiR[0];",
  "      const psiMax = psiR[rows - 1];",
  "",
  "      for (let side = 0; side < 2; side++) {",
  "        const sg = side === 0 ? 1 : -1;",
  "        // Which way along the screen is far: the base circle's angle from its nearest point to its horizon.",
  "        circlePoint(0);",
  "        let rax = Q[0] - cx;",
  "        let ray = Q[1] - cy;",
  "        let raz = Q[2] - cz;",
  "        const psiB0 = Math.atan2(rax * dx + ray * dy + raz * dz, rax * eax + ray * eay + raz * eaz);",
  "        circlePoint(sg * thT);",
  "        rax = Q[0] - cx;",
  "        ray = Q[1] - cy;",
  "        raz = Q[2] - cz;",
  "        const psiBT = Math.atan2(rax * dx + ray * dy + raz * dz, rax * eax + ray * eay + raz * eaz);",
  "        const far = wrap(psiBT - psiB0) >= 0 ? 1 : -1;",
  "        if (far > 0 ? psiMax < psiB0 - SKIP_MARGIN : psiMin > psiB0 + SKIP_MARGIN) continue;",
  "",
  "        // The first march point: the circle's nearest point to the camera.",
  "        let tau = 0;",
  "        circlePoint(0);",
  "        let qx = Q[0];",
  "        let qy = Q[1];",
  "        let qz = Q[2];",
  "        rax = qx - cx;",
  "        ray = qy - cy;",
  "        raz = qz - cz;",
  "        let fp = kp * Math.sqrt(rax * rax + ray * ray + raz * raz);",
  "        if (fp < FP_MIN) fp = FP_MIN;",
  "        let h = heightAt(qx, qy, qz, fp) || 0;",
  "        calls++;",
  "        let pr = 1 + h;",
  "        let pa = (pr * qx - cx) * eax + (pr * qy - cy) * eay + (pr * qz - cz) * eaz;",
  "        let pb = (pr * qx - cx) * dx + (pr * qy - cy) * dy + (pr * qz - cz) * dz;",
  "        let prevTau = 0;",
  "        let prevH = h;",
  "        let prevA = pa;",
  "        let prevB = pb;",
  "        let prevPsi = Math.atan2(pb, pa);",
  "        let yb = prevPsi;",
  "        const psiStart = prevPsi;",
  "        let ri: number;",
  "        if (far > 0) {",
  "          ri = 0;",
  "          while (ri < rows && psiR[ri] < yb) ri++;",
  "        } else {",
  "          ri = rows - 1;",
  "          while (ri >= 0 && psiR[ri] > yb) ri--;",
  "        }",
  "        let guard = 0;",
  "        while (tau < tauEnd && ri >= 0 && ri < rows && guard++ < MAX_STEPS) {",
  "          let nt = tau + fp / rho;",
  "          if (tau < thT && nt > thT) nt = thT;",
  "          if (nt > tauEnd) nt = tauEnd;",
  "          circlePoint(sg * nt);",
  "          qx = Q[0];",
  "          qy = Q[1];",
  "          qz = Q[2];",
  "          rax = qx - cx;",
  "          ray = qy - cy;",
  "          raz = qz - cz;",
  "          fp = kp * Math.sqrt(rax * rax + ray * ray + raz * raz);",
  "          if (fp < FP_MIN) fp = FP_MIN;",
  "          h = heightAt(qx, qy, qz, fp) || 0;",
  "          calls++;",
  "          pr = 1 + h;",
  "          pa = (pr * qx - cx) * eax + (pr * qy - cy) * eay + (pr * qz - cz) * eaz;",
  "          pb = (pr * qx - cx) * dx + (pr * qy - cy) * dy + (pr * qz - cz) * dz;",
  "          const psi = prevPsi + wrap(Math.atan2(pb, pa) - prevPsi);",
  "          if (far > 0 ? psi > yb : psi < yb) {",
  "            const da = pa - prevA;",
  "            const db = pb - prevB;",
  "            while (ri >= 0 && ri < rows && (far > 0 ? psiR[ri] <= psi : psiR[ri] >= psi)) {",
  "              const rb = vs[ri] * k;",
  "              const den = da * rb - db * alen;",
  "              let mu = den !== 0 ? -(prevA * rb - prevB * alen) / den : 0;",
  "              if (!(mu > 0)) mu = 0;",
  "              else if (mu > 1) mu = 1;",
  "              const tr = prevTau + mu * (nt - prevTau);",
  "              const hr = prevH + mu * (h - prevH);",
  "              circlePoint(sg * tr);",
  "              const gxx = Q[0];",
  "              const gyy = Q[1];",
  "              const gzz = Q[2];",
  "              const px = (1 + hr) * gxx - cx;",
  "              const py = (1 + hr) * gyy - cy;",
  "              const pz = (1 + hr) * gzz - cz;",
  "              const idx = ri * cols + c;",
  "              out.hit[idx] = 1;",
  "              out.gx[idx] = gxx;",
  "              out.gy[idx] = gyy;",
  "              out.gz[idx] = gzz;",
  "              out.t[idx] = Math.sqrt(px * px + py * py + pz * pz);",
  "              out.gap[idx] = 0;",
  "              out.lift[idx] = hr;",
  "              ri += far;",
  "            }",
  "            yb = psi;",
  "          }",
  "          prevTau = nt;",
  "          prevH = h;",
  "          prevA = pa;",
  "          prevB = pb;",
  "          prevPsi = psi;",
  "          tau = nt;",
  "        }",
  "        // This side's ground spans from where it started to the farthest angle reached (yb): its top is the lesser.",
  "        const lo = yb < psiStart ? yb : psiStart;",
  "        if (lo < topPsi) topPsi = lo;",
  "      }",
  "    }",
  "    // Back to the screen's v (a ground point is in front of the camera: its angle lies within a quarter turn).",
  "    out.top[c] = topPsi === Infinity ? Infinity : (Math.tan(Math.max(-HALF_PI, Math.min(HALF_PI, topPsi))) * alen) / k;",
  "",
  "    // Rows the ground never met: camRay's miss (the nearest point of the unit sphere to the ray, and how high the ray passes it).",
  "    for (let r = 0; r < rows; r++) {",
  "      const idx = r * cols + c;",
  "      if (out.hit[idx] !== 0) continue;",
  "      const v = vs[r] * k;",
  "      let ddx = ax + v * dx;",
  "      let ddy = ay + v * dy;",
  "      let ddz = az + v * dz;",
  "      const dn = 1 / Math.sqrt(ddx * ddx + ddy * ddy + ddz * ddz);",
  "      ddx *= dn;",
  "      ddy *= dn;",
  "      ddz *= dn;",
  "      const b = cx * ddx + cy * ddy + cz * ddz;",
  "      const t = b < 0 ? -b : 0;",
  "      const mx = cx + t * ddx;",
  "      const my = cy + t * ddy;",
  "      const mz = cz + t * ddz;",
  "      const ml = Math.sqrt(mx * mx + my * my + mz * mz);",
  "      const gxx = mx / ml;",
  "      const gyy = my / ml;",
  "      const gzz = mz / ml;",
  "      let gap = ml - 1;",
  "      if (most0 > 0 && gap < 2 * most0) {",
  "        // A ray skimming the relief passes lower over the ground than over the smooth sphere: by the ground's height there,",
  "        // fading out between `most` and twice it (so the gap never jumps).",
  "        let w = gap <= most0 ? 1 : 2 - gap / most0;",
  "        if (w < 0) w = 0;",
  "        let fpm = kp * t;",
  "        if (fpm < FP_MIN) fpm = FP_MIN;",
  "        const hm = heightAt(gxx, gyy, gzz, fpm) || 0;",
  "        calls++;",
  "        gap = gap - w * hm;",
  "        if (gap < 0) gap = 0;",
  "      }",
  "      out.hit[idx] = 0;",
  "      out.gx[idx] = gxx;",
  "      out.gy[idx] = gyy;",
  "      out.gz[idx] = gzz;",
  "      out.t[idx] = t;",
  "      out.gap[idx] = gap;",
  "      out.lift[idx] = 0;",
  "    }",
  "  }",
  "  out.calls = calls;",
  "}",
  "",
];
const refJs = ts.transpileModule(REF_LINES.join('\n'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
const refMod = { exports: {} };
new Function('module', 'exports', refJs)(refMod, refMod.exports);
const OLD = refMod.exports;

/* ------------------------------------------------------------------ cameras and grids */
const norm = (a) => {
  const l = Math.hypot(a[0], a[1], a[2]);
  return [a[0] / l, a[1] / l, a[2] / l];
};
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const comb = (...p) => [0, 1, 2].map((i) => p.reduce((s, [w, v]) => s + w * v[i], 0));

/** camRay's 12 numbers: at height `alt` (radii) over (lat, lon), heading, tilt (0 straight down, 90 along the ground), roll (degrees). */
function camera(alt, lat, lon, heading, tilt, roll = 0) {
  const d = Math.PI / 180;
  const g = [Math.cos(lat * d) * Math.cos(lon * d), Math.sin(lat * d), Math.cos(lat * d) * Math.sin(lon * d)];
  const east = norm(cross([0, 1, 0], g));
  const north = cross(g, east);
  const t = comb([Math.cos(heading * d), north], [Math.sin(heading * d), east]);
  const f = comb([-Math.cos(tilt * d), g], [Math.sin(tilt * d), t]);
  const up = comb([Math.sin(tilt * d), g], [Math.cos(tilt * d), t]);
  let down = up.map((x) => -x);
  let right = cross(down, f);
  if (roll) {
    const c = Math.cos(roll * d);
    const s = Math.sin(roll * d);
    const r2 = comb([c, right], [s, down]);
    down = comb([c, down], [-s, right]);
    right = r2;
  }
  return [...g.map((x) => x * alt), ...right, ...down, ...f];
}
/** A sample grid: u and v over the half-height, the middle at 0 on an odd count. */
function grid(cols, rows) {
  const us = Array.from({ length: cols }, (_, c) => (c - (cols - 1) / 2) / (rows / 2));
  const vs = Array.from({ length: rows }, (_, r) => (r - (rows - 1) / 2) / (rows / 2));
  return { us, vs, pitch: 1 / (rows / 2) };
}
const K = Math.tan(0.9);
const typed = (a) => Float64Array.from(a);

/** globe.ts's camRay (the same formulas), by CE layout. */
function camRay(cam, k, u, v) {
  let dx = cam[9] + (u * cam[3] + v * cam[6]) * k;
  let dy = cam[10] + (u * cam[4] + v * cam[7]) * k;
  let dz = cam[11] + (u * cam[5] + v * cam[8]) * k;
  const n = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz);
  dx *= n;
  dy *= n;
  dz *= n;
  const b = cam[0] * dx + cam[1] * dy + cam[2] * dz;
  const c = cam[0] * cam[0] + cam[1] * cam[1] + cam[2] * cam[2] - 1;
  const disc = b * b - c;
  if (disc >= 0 && -b - Math.sqrt(disc) > 0) {
    const t = -b - Math.sqrt(disc);
    return { hit: true, g: [cam[0] + t * dx, cam[1] + t * dy, cam[2] + t * dz], t, gap: 0 };
  }
  const t = b < 0 ? -b : 0;
  const m = [cam[0] + t * dx, cam[1] + t * dy, cam[2] + t * dz];
  const ml = Math.hypot(...m);
  return { hit: false, g: [m[0] / ml, m[1] / ml, m[2] / ml], t, gap: ml - 1 };
}

const flat = () => 0;
function run(cam, g, heightAt, most, out = R.makeRayGrid()) {
  R.raycastGrid(typed(cam), K, typed(g.us), typed(g.vs), heightAt, out, most);
  return out;
}
const angle = (a, b) => 2 * Math.asin(Math.min(1, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / 2));
const at = (out, c, r) => {
  const i = r * out.cols + c;
  return { hit: out.hit[i] === 1, g: [out.gx[i], out.gy[i], out.gz[i]], t: out.t[i], gap: out.gap[i], lift: out.lift[i] };
};

const results = [];
const claim = (name, fn) => {
  const note = fn();
  results.push(`${name} ok${note ? ` (${note})` : ''}`);
  console.log(results[results.length - 1]);
};

/* ------------------------------------------------------------------ 1 SPHERE */
const CAMS = [
  { name: '1.4 nadir', cam: camera(1.4, 20, 30, 40, 0) },
  { name: '1.4 tilt 50', cam: camera(1.4, -30, 100, 200, 50, 10) },
  { name: '1.1 tilt 70', cam: camera(1.1, 10, 200, 310, 70) },
  { name: '1.03 tilt 80 rolled', cam: camera(1.03, 40, 10, 15, 80, 25) },
  { name: '1.01 tilt 88', cam: camera(1.01, -50, 250, 90, 88) },
  { name: '1.0015 tilt 90', cam: camera(1.0015, 5, 5, 123, 90) },
  { name: '1.0015 tilt 60', cam: camera(1.0015, 35, 77, 300, 60, -15) },
];
claim('1 SPHERE', () => {
  const g = grid(152, 86);
  let worst = 0;
  for (const { name, cam } of CAMS) {
    const out = run(cam, g, flat);
    let same = 0;
    let bad = 0;
    let far = 0;
    let both = 0;
    for (let r = 0; r < 86; r++) {
      for (let c = 0; c < 152; c++) {
        const ref = camRay(cam, K, g.us[c], g.vs[r]);
        const got = at(out, c, r);
        if (ref.hit === got.hit) {
          same++;
          const fp = K * g.pitch * Math.max(ref.t, 1e-9);
          if (ref.hit) {
            both++;
            const e = angle(ref.g, got.g) / fp;
            worst = Math.max(worst, e);
            if (e > SPHERE_FP) far++;
            if (Math.abs(ref.t - got.t) > 0.02 * ref.t + 1e-7) bad++;
            if (got.gap !== 0 || got.lift !== 0) bad++;
          } else {
            if (Math.abs(ref.gap - got.gap) > 1e-6 + 1e-3 * ref.gap) bad++;
            if (angle(ref.g, got.g) > 1e-4) bad++;
          }
        }
      }
    }
    assert.ok(same / (152 * 86) >= SHARE_HIT, `SPHERE ${name}: hit equals camRay on ${(100 * same / (152 * 86)).toFixed(2)}% (want >= 99.5%)`);
    assert.ok(both === 0 || far / both <= 1 - SHARE_HIT, `SPHERE ${name}: ${far} of ${both} ground points further than ${SPHERE_FP} footprint from camRay's`);
    assert.ok(bad <= 0.005 * 152 * 86, `SPHERE ${name}: ${bad} samples with a wrong t, gap, lift or miss point`);
  }
  return `7 cameras, worst ground point ${worst.toFixed(3)} footprints`;
});

/* ------------------------------------------------------------------ the worlds' heights */
const sines = (peak) => (x, y, z) => {
  const s = Math.sin(23 * x + 4 * y) * Math.sin(31 * y + 7 * z) + 0.7 * Math.sin(47 * z + 11 * x) * Math.cos(29 * x - 13 * y) + 0.4 * Math.sin(61 * (x + y + z));
  return peak * (0.5 + 0.5 * Math.max(-1, Math.min(1, s / 1.6)));
};

/** True if the straight way from the camera to the lifted point P is under the ground anywhere short of it (a dense exact test). */
function blocked(cam, P, heightAt, margin) {
  const C = [cam[0], cam[1], cam[2]];
  const L = Math.hypot(P[0] - C[0], P[1] - C[1], P[2] - C[2]);
  const n = Math.max(400, Math.ceil(L / 4e-4));
  for (let i = 1; i < n; i++) {
    const f = (i / n) * 0.999;
    const p = [C[0] + f * (P[0] - C[0]), C[1] + f * (P[1] - C[1]), C[2] + f * (P[2] - C[2])];
    const r = Math.hypot(...p);
    if (r - 1 - heightAt(p[0] / r, p[1] / r, p[2] / r, 1e-4) < -margin) return true;
  }
  return false;
}

/* ------------------------------------------------------------------ 2 HIDDEN */
claim('2 HIDDEN', () => {
  const g = grid(75, 61);
  // A ridge: the band of the world about y = 0.05, 0.004 high, in front of a camera at 1.01 looking along +y.
  const ridge = (x, y) => 0.004 * Math.exp(-(((y - 0.05) / 0.012) ** 2));
  const ridgeAt = (x, y, z) => ridge(x, y);
  const cam = camera(1.01, 0, 0, 0, 90);
  const out = run(cam, g, ridgeAt, 0.005);
  let plain = 0;
  let ridges = 0;
  let behind = 0;
  for (let r = 0; r < 61; r++) {
    for (let c = 0; c < 75; c++) {
      const s = at(out, c, r);
      if (!s.hit) continue;
      if (s.lift > 0.003) ridges++;
      else if (s.lift < 1e-5) {
        plain++;
        const P = s.g.map((x) => x * (1 + s.lift));
        if (s.g[1] > 0.05 + 0.02) behind++;
        assert.ok(!blocked(cam, P, ridgeAt, 1e-4), `HIDDEN: sample (${c}, ${r}) met plain at y ${s.g[1].toFixed(3)} that the ridge hides`);
      }
    }
  }
  assert.ok(ridges > 20 && plain > 200, `HIDDEN: the scene met ${ridges} ridge and ${plain} plain samples (want a ridge to see)`);
  // A far peak past the smooth horizon (0.14 rad at 1.01; the peak is 0.012 high, 0.25 rad out): its top shows over the near flat.
  const peak = (x, y, z) => 0.012 * Math.exp(-(((Math.atan2(y, x) - 0.25) ** 2 + z * z) / 0.03 ** 2));
  const g2 = grid(75, 361);
  const out2 = run(cam, g2, peak, 0.013);
  const c0 = 37;
  let top = -1;
  for (let r = 0; r < 361; r++) if (at(out2, c0, r).hit) { top = r; break; }
  assert.ok(top >= 0, 'HIDDEN: the far peak is not met at all');
  // The analytic row: the highest angle any point of the peak's profile makes (dense scan of the plane u = 0).
  const f = cam.slice(9, 12);
  const D = cam.slice(6, 9);
  let vTop = -Infinity;
  for (let a = 0.05; a < 0.4; a += 2e-5) {
    const q = [Math.cos(a), Math.sin(a), 0];
    const hh = peak(q[0], q[1], q[2]);
    const rel = [(1 + hh) * q[0] - cam[0], (1 + hh) * q[1] - cam[1], (1 + hh) * q[2] - cam[2]];
    const v = dot(rel, D) / dot(rel, f) / K;
    if (dot(rel, f) > 0) vTop = Math.max(vTop, -v);
  }
  // The highest peak ray is the one with the least v; the topmost met row is the first row at or below it.
  const vPeak = -vTop;
  const rowExp = (vPeak - g2.vs[0]) / (g2.vs[1] - g2.vs[0]);
  assert.ok(Math.abs(top - Math.ceil(rowExp - 1e-9)) <= 1, `HIDDEN: the peak's top is met at row ${top}, analytic row ${rowExp.toFixed(2)}`);
  return `${ridges} ridge, ${plain} plain samples met, none hidden; peak top row ${top} (analytic ${rowExp.toFixed(2)})`;
});

/* ------------------------------------------------------------------ 3 REFERENCE and 4 NOHOLES */
/** The slow exact march of one ray against the ground: {hit, g (unit), t}. */
function refRay(cam, k, u, v, heightAt, peak) {
  let dx = cam[9] + (u * cam[3] + v * cam[6]) * k;
  let dy = cam[10] + (u * cam[4] + v * cam[7]) * k;
  let dz = cam[11] + (u * cam[5] + v * cam[8]) * k;
  const n = Math.hypot(dx, dy, dz);
  dx /= n;
  dy /= n;
  dz /= n;
  const shell = 1 + peak + 1e-4;
  const b = cam[0] * dx + cam[1] * dy + cam[2] * dz;
  const c2 = cam[0] ** 2 + cam[1] ** 2 + cam[2] ** 2 - shell * shell;
  const disc = b * b - c2;
  if (disc < 0) return { hit: false };
  let t = c2 > 0 ? -b - Math.sqrt(disc) : 0;
  const tEnd = -b + Math.sqrt(disc);
  if (tEnd < 0) return { hit: false };
  if (t < 0) t = 0;
  const gapAt = (tt) => {
    const p = [cam[0] + tt * dx, cam[1] + tt * dy, cam[2] + tt * dz];
    const r = Math.hypot(...p);
    return r - 1 - heightAt(p[0] / r, p[1] / r, p[2] / r, 1e-4);
  };
  let prev = t;
  let gp = gapAt(t);
  if (gp < 0) return { hit: false, inside: true };
  while (t < tEnd) {
    const step = Math.min(0.02, Math.max(1e-5, 0.5 * gp));
    t += step;
    const gt = gapAt(t);
    if (gt < 0) {
      let lo = prev;
      let hi = t;
      for (let i = 0; i < 40; i++) {
        const mid = 0.5 * (lo + hi);
        if (gapAt(mid) < 0) hi = mid;
        else lo = mid;
      }
      const p = [cam[0] + hi * dx, cam[1] + hi * dy, cam[2] + hi * dz];
      const r = Math.hypot(...p);
      return { hit: true, g: [p[0] / r, p[1] / r, p[2] / r], t: hi };
    }
    prev = t;
    gp = gt;
  }
  return { hit: false };
}
const REF_CAMS = [
  { name: '1.4 tilt 40', cam: camera(1.4, 20, 30, 40, 40), peak: 0.006 },
  { name: '1.1 tilt 70', cam: camera(1.1, 10, 200, 310, 70, 12), peak: 0.006 },
  { name: '1.03 tilt 82', cam: camera(1.03, 40, 10, 15, 82), peak: 0.006 },
  { name: '1.012 tilt 86', cam: camera(1.012, -50, 250, 90, 86), peak: 0.006 },
  { name: '1.0015 tilt 80', cam: camera(1.0015, 5, 5, 123, 80), peak: 0.0008 },
];
claim('3 REFERENCE', () => {
  const g = grid(77, 45);
  const notes = [];
  for (const { name, cam, peak } of REF_CAMS) {
    const h = sines(peak);
    const out = run(cam, g, h, peak + 1e-4);
    let agree = 0;
    let total = 0;
    for (let r = 0; r < 45; r++) {
      for (let c = 0; c < 77; c++) {
        const ref = refRay(cam, K, g.us[c], g.vs[r], h, peak);
        if (ref.inside) continue;
        total++;
        const got = at(out, c, r);
        if (ref.hit !== got.hit) continue;
        if (!ref.hit) {
          agree++;
          continue;
        }
        if (angle(ref.g, got.g) <= 2 * K * g.pitch * ref.t) agree++;
      }
    }
    assert.ok(agree / total >= SHARE_REF, `REFERENCE ${name}: ${agree} of ${total} samples agree with the exact march (${(100 * agree / total).toFixed(1)}%, want >= 98%)`);
    notes.push(`${name} ${(100 * agree / total).toFixed(1)}%`);
  }
  return notes.join(', ');
});
claim('4 NOHOLES', () => {
  const g = grid(101, 61);
  for (const { name, cam, peak } of REF_CAMS) {
    const out = run(cam, g, sines(peak), peak + 1e-4);
    for (let c = 0; c < 101; c++) {
      let first = -1;
      let last = -1;
      let n = 0;
      for (let r = 0; r < 61; r++) {
        if (out.hit[r * 101 + c]) {
          if (first < 0) first = r;
          last = r;
          n++;
        }
      }
      assert.ok(n === 0 || n === last - first + 1, `NOHOLES ${name}: column ${c} met rows ${first}..${last} but only ${n} of them`);
    }
  }
  return `${REF_CAMS.length} cameras, every column one run`;
});
/* ------------------------------------------------------------------ 4b SKYLINE (TERRAIN T5c: globe.ts draws a ridge's line from `top`) */
claim('4b SKYLINE', () => {
  // Each column's skyline: the first row met is the first row at or below it, and it is the same whether the rows are 61
  // or ten times as many over the same height (the walk's steps follow the columns' pitch, so it is finer than the rows).
  const g = grid(101, 61);
  const fine = Array.from({ length: 601 }, (_, r) => g.vs[0] + ((g.vs[60] - g.vs[0]) * r) / 600);
  let worst = 0;
  let lines = 0;
  for (const { name, cam, peak } of REF_CAMS) {
    const a = run(cam, g, sines(peak), peak + 1e-4);
    const topA = Float64Array.from(a.top.subarray(0, 101));
    const hitA = Uint8Array.from(a.hit.subarray(0, 101 * 61));
    const b = run(cam, { us: g.us, vs: fine }, sines(peak), peak + 1e-4);
    for (let c = 0; c < 101; c++) {
      for (const [top, hit, vs] of [[topA[c], hitA, g.vs], [b.top[c], b.hit, fine]]) {
        let first = -1;
        for (let r = 0; r < vs.length; r++) if (hit[r * 101 + c]) { first = r; break; }
        const e = 1e-9 + 1e-9 * Math.abs(top);
        if (first < 0) assert.ok(top === Infinity || top > vs[vs.length - 1] - e, `SKYLINE ${name}: column ${c} meets no row but its skyline ${top} is on the screen`);
        else assert.ok(vs[first] >= top - e && (first === 0 || vs[first - 1] < top + e), `SKYLINE ${name}: column ${c}'s first row met ${first} (${vs[first]}) is not the first at or below its skyline ${top}`);
      }
      if (topA[c] !== Infinity || b.top[c] !== Infinity) {
        const d = Math.abs(topA[c] - b.top[c]);
        worst = Math.max(worst, d);
        if (topA[c] > g.vs[0] && topA[c] < g.vs[60]) lines++;
      }
    }
  }
  assert.ok(worst <= 1e-9, `SKYLINE: the skyline moved ${worst} with ten times the rows`);
  assert.ok(lines >= 100, `SKYLINE: only ${lines} columns with a skyline on the screen`);
  return `${lines} skylines on the screen, the same to ${worst.toExponential(1)} with ten times the rows`;
});

/* ------------------------------------------------------------------ 5 CURVE */
claim('5 CURVE', () => {
  const g = grid(5, 601);
  const row = g.vs[1] - g.vs[0];
  const notes = [];
  for (const alt of [1.0015, 1.01, 1.1, 1.4]) {
    const out = run(camera(alt, 12, 34, 56, 90), g, flat);
    let first = -1;
    for (let r = 0; r < 601; r++) if (out.hit[r * 5 + 2]) { first = r; break; }
    const dip = Math.acos(1 / alt);
    const vh = Math.tan(dip) / K;
    assert.ok(first >= 0 && Math.abs(g.vs[first] - vh) <= 1.01 * row, `CURVE alt ${alt}: horizon at v ${first >= 0 ? g.vs[first].toFixed(4) : 'none'}, analytic ${vh.toFixed(4)} (row ${row.toFixed(4)})`);
    notes.push(`${alt}: ${g.vs[first].toFixed(3)} vs ${vh.toFixed(3)}`);
  }
  return notes.join(', ');
});

/* ------------------------------------------------------------------ 6 STEADY */
claim('6 STEADY', () => {
  const g = grid(61, 36);
  const p = g.pitch;
  const eps = 0.1 * p * K;
  const turned = (cam, a) => {
    const c = Math.cos(a);
    const s = Math.sin(a);
    const D = cam.slice(6, 9);
    const rot = (v) => comb([c, v], [s, cross(D, v)]);
    return [...cam.slice(0, 3), ...rot(cam.slice(3, 6)), ...D, ...rot(cam.slice(9, 12))];
  };
  const base = camera(1.02, 30, 40, 50, 70);
  // (a) flat: the error against camRay, from move to move.
  let prevErr = null;
  let worst = 0;
  const ds = [];
  const h2 = sines(0.004);
  const prevPts = [];
  const bad2 = { n: 0, total: 0 };
  for (let n = 0; n < 200; n++) {
    const cam = turned(base, n * eps);
    const out = run(cam, g, flat);
    const err = new Float64Array(61 * 36 * 3).fill(NaN);
    for (let r = 0; r < 36; r++) {
      for (let c = 0; c < 61; c++) {
        const ref = camRay(cam, K, g.us[c], g.vs[r]);
        const got = at(out, c, r);
        if (!ref.hit || !got.hit) continue;
        const i = (r * 61 + c) * 3;
        for (let q = 0; q < 3; q++) err[i + q] = got.g[q] - ref.g[q];
      }
    }
    if (prevErr) {
      for (let r = 0; r < 36; r++) {
        for (let c = 0; c < 61; c++) {
          const i = (r * 61 + c) * 3;
          if (Number.isNaN(err[i]) || Number.isNaN(prevErr[i])) continue;
          const ref = camRay(cam, K, g.us[c], g.vs[r]);
          const fp = K * p * ref.t;
          const d = Math.hypot(err[i] - prevErr[i], err[i + 1] - prevErr[i + 1], err[i + 2] - prevErr[i + 2]) / fp;
          worst = Math.max(worst, d);
          ds.push(d);
        }
      }
    }
    prevErr = err;
  }
  ds.sort((x, y) => x - y);
  const p99 = ds[Math.floor(0.99 * ds.length)];
  assert.ok(p99 <= STEADY_FP && worst <= STEADY_MAX, `STEADY: with heights 0 a sample's error against camRay jumped by ${p99.toFixed(3)} footprint (99th share), ${worst.toFixed(3)} (worst) in one move (want <= ${STEADY_FP}, ${STEADY_MAX})`);
  // (b) sines: second difference of the ground point along the turn.
  const hist = [];
  for (let n = 0; n < 200; n++) {
    const out = run(turned(base, n * eps), g, h2, 0.005);
    hist.push(out);
    if (hist.length > 3) hist.shift();
    if (hist.length === 3) {
      for (let r = 0; r < 36; r++) {
        for (let c = 0; c < 61; c++) {
          const a = at(hist[0], c, r);
          const b = at(hist[1], c, r);
          const d = at(hist[2], c, r);
          if (!(a.hit && b.hit && d.hit)) continue;
          bad2.total++;
          const sd = Math.hypot(a.g[0] - 2 * b.g[0] + d.g[0], a.g[1] - 2 * b.g[1] + d.g[1], a.g[2] - 2 * b.g[2] + d.g[2]);
          if (sd > 0.1 * K * p * b.t) bad2.n++;
        }
      }
    }
  }
  assert.ok(bad2.n <= 0.05 * bad2.total, `STEADY: on sines ${bad2.n} of ${bad2.total} second differences were over 0.1 footprint (want <= 5%)`);
  return `flat p99 ${p99.toFixed(4)}, worst ${worst.toFixed(3)} footprint a move; sines ${(100 * bad2.n / bad2.total).toFixed(2)}% over 0.1`;
});

/* ------------------------------------------------------------------ 7 FOOTPRINT */
claim('7 FOOTPRINT', () => {
  const g = grid(61, 36);
  const kp = K * g.pitch;
  let calls = 0;
  let maxRise = 1;
  let prevFp = 0;
  let worstRel = 0;
  for (const { cam } of [CAMS[1], CAMS[3], CAMS[5], CAMS[6]]) {
    const h = (x, y, z, fp) => {
      calls++;
      const d = Math.hypot(x - cam[0], y - cam[1], z - cam[2]);
      worstRel = Math.max(worstRel, Math.abs(fp - kp * d) / Math.max(kp * d, 1e-7));
      if (prevFp > 0 && fp > prevFp) maxRise = Math.max(maxRise, fp / prevFp);
      prevFp = fp;
      return 0.001 * Math.sin(40 * x + 30 * y);
    };
    run(cam, g, h, 0); // most 0: no gap calls, only the walk's
    prevFp = 0;
  }
  assert.ok(calls > 1000, `FOOTPRINT: only ${calls} heightAt calls`);
  assert.ok(worstRel <= 1e-3, `FOOTPRINT: fp is off k * pitch * distance by ${worstRel.toExponential(2)} (the walk's own footprint is continuous)`);
  assert.ok(maxRise <= FP_RISE, `FOOTPRINT: fp rose ${maxRise.toFixed(3)} times in one step (want <= ${FP_RISE})`);
  return `${calls} calls, fp exact to ${worstRel.toExponential(1)}, biggest rise ${maxRise.toFixed(3)}x`;
});

/* ------------------------------------------------------------------ 8 SAME */
claim('8 SAME', () => {
  const g = grid(61, 36);
  const cam = camera(1.02, 30, 40, 50, 70, 8);
  const h = sines(0.004);
  const bits = (o) => Buffer.concat([o.hit, o.gx, o.gy, o.gz, o.t, o.gap, o.lift].map((a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength))).toString('base64');
  const a = run(cam, g, h, 0.005);
  const base = bits(a);
  const b = run(cam, g, h, 0.005, a); // reused grid
  assert.equal(bits(b), base, 'SAME: a second run into the same grid differs');
  const fc = Object.freeze(cam.slice());
  const fu = Object.freeze(g.us.slice());
  const fv = Object.freeze(g.vs.slice());
  const o = R.makeRayGrid();
  R.raycastGrid(fc, K, fu, fv, h, o, 0.005);
  assert.equal(bits(o), base, 'SAME: frozen plain-array inputs give other numbers than typed ones');
  assert.deepEqual([...fc], cam, 'SAME: cam changed');
  assert.deepEqual([...fu], g.us, 'SAME: us changed');
  assert.deepEqual([...fv], g.vs, 'SAME: vs changed');
  const ptr = a.hit;
  run(cam, g, h, 0.005, a);
  assert.equal(a.hit, ptr, 'SAME: a grown grid allocated new arrays');
  assert.ok(!/Math\.random/.test(fs.readFileSync(SRC, 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '')), 'SAME: the source calls Math.random');
  return 'frozen = typed = twice; inputs untouched; Math.random throws if called';
});

/* ------------------------------------------------------------------ 9 SAMEANSWER (TERRAIN-API-RAYSPEED: the faster march against the old one) */
claim('9 SAMEANSWER', () => {
  const g = grid(152, 86);
  const notes = [];
  // The REF_CAMS, and cameras looking away from the planet or along its limb (the ground behind or beside them: the walk's
  // view angle crosses the backward axis there, where the turn count keeps the order).
  const AWAY = [
    { name: '1.01 straight up', cam: camera(1.01, 10, 20, 30, 180), peak: 0.006 },
    { name: '1.1 tilt 172', cam: camera(1.1, -20, 120, 30, 172, 20), peak: 0.006 },
    { name: '1.003 tilt 165', cam: camera(1.003, 50, 300, 200, 165), peak: 0.003 },
    { name: '1.02 tilt 120', cam: camera(1.02, 0, 60, 10, 120, -30), peak: 0.006 },
    { name: '1.005 tilt 100', cam: camera(1.005, -35, 10, 250, 100), peak: 0.004 },
  ];
  for (const { name, cam, peak } of [...REF_CAMS, ...AWAY]) {
    const h = sines(peak);
    const a = R.makeRayGrid();
    const b = OLD.makeRayGrid();
    R.raycastGrid(typed(cam), K, typed(g.us), typed(g.vs), h, a, peak + 1e-4);
    OLD.raycastGrid(typed(cam), K, typed(g.us), typed(g.vs), h, b, peak + 1e-4);
    const total = 152 * 86;
    let same = 0;
    let both = 0;
    let farG = 0;
    let badT = 0;
    for (let i = 0; i < total; i++) {
      if (a.hit[i] !== b.hit[i]) continue;
      same++;
      if (!a.hit[i]) continue;
      both++;
      const pa = [a.gx[i], a.gy[i], a.gz[i]];
      const pb = [b.gx[i], b.gy[i], b.gz[i]];
      const fp = K * g.pitch * Math.max(b.t[i], 1e-9);
      if (angle(pa, pb) / fp > 0.05) farG++;
      if (Math.abs(a.t[i] - b.t[i]) > 1e-3 * b.t[i]) badT++;
    }
    let topWorst = 0;
    for (let c = 0; c < 152; c++) {
      const x = a.top[c];
      const y = b.top[c];
      if (x === Infinity || y === Infinity) assert.equal(x, y, `SAMEANSWER ${name}: column ${c}'s skyline ${x} against ${y}`);
      else topWorst = Math.max(topWorst, Math.abs(x - y));
    }
    assert.ok(same / total >= 0.999, `SAMEANSWER ${name}: hit flags equal on ${(100 * same / total).toFixed(3)}% (want >= 99.9%)`);
    assert.ok(both > 0 || a.hit.every((v) => !v), `SAMEANSWER ${name}: no common hits`);
    assert.ok(farG <= 0.001 * Math.max(both, 1), `SAMEANSWER ${name}: ${farG} of ${both} ground points over 0.05 footprint from the old march's`);
    assert.ok(badT <= 0.001 * Math.max(both, 1), `SAMEANSWER ${name}: ${badT} of ${both} distances off by over 0.1%`);
    assert.ok(topWorst <= 1e-6, `SAMEANSWER ${name}: a skyline moved ${topWorst}`);
    notes.push(`${name} ${(100 * same / total).toFixed(3)}% flags, ${both} hits, skyline ${topWorst.toExponential(1)}`);
  }
  return notes.join('; ');
});

/* ------------------------------------------------------------------ speed (printed) */
{
  const lines = [];
  // Fresh copies of both modules, so the claims above (plain arrays, frozen inputs) have not made their call sites slow.
  const fresh = (code) => {
    const m = { exports: {} };
    new Function('module', 'exports', code)(m, m.exports);
    return m.exports;
  };
  const NEWF = fresh(js);
  const OLDF = fresh(refJs);
  const busy = (peak) => {
    const h = sines(peak);
    return (x, y, z, fp) => {
      // ~0.15 us of work a call, standing in for the tiles' cost (the sum is kept so it cannot be dropped)
      let s = x;
      for (let i = 0; i < 40; i++) s = s * 1.0000001 + y * 1e-9 - z * 1e-9 + fp;
      BUSY.sink += s * 1e-300;
      return h(x, y, z, fp);
    };
  };
  const median = (impl, cam, g, h, peak) => {
    const out = impl.makeRayGrid();
    const cs = typed(cam);
    const us = typed(g.us);
    const vs = typed(g.vs);
    const times = [];
    for (let i = 0; i < 40; i++) impl.raycastGrid(cs, K, us, vs, h, out, peak + 1e-4, 3); // warm the JIT first
    for (let i = 0; i < 41; i++) {
      const t0 = process.hrtime.bigint();
      impl.raycastGrid(cs, K, us, vs, h, out, peak + 1e-4, 3);
      times.push(Number(process.hrtime.bigint() - t0) / 1e6);
    }
    times.sort((x, y) => x - y);
    return { ms: times[20], calls: out.calls };
  };
  for (const [cols, rows] of [[152, 86], [154, 87]]) {
    const g = grid(cols, rows);
    for (const [alt, tilt, peak] of [[1.01, 86, 0.006], [1.005, 84, 0.004], [1.002, 80, 0.0016]]) {
      const cam = camera(alt, -50, 250, 90, tilt);
      const h = busy(peak);
      const o = median(OLDF, cam, g, h, peak);
      const nw = median(NEWF, cam, g, h, peak);
      const cheap = (x, y) => peak * (0.5 + 0.5 * x * y);
      const pure = median(OLDF, cam, g, cheap, peak);
      const purN = median(NEWF, cam, g, cheap, peak);
      lines.push(`${cols}x${rows} at ${alt}: old ${o.ms.toFixed(2)} ms (${o.calls} calls) new ${nw.ms.toFixed(2)} ms (${nw.calls} calls) = ${(o.ms / nw.ms).toFixed(2)}x; the march alone (a cheap heightAt) ${pure.ms.toFixed(2)} -> ${purN.ms.toFixed(2)} ms = ${(pure.ms / purN.ms).toFixed(2)}x`);
    }
  }
  console.log(`SPEED (step 3, sines + ~0.15 us busy work a call, ${os.cpus()[0].model.trim()}, ${os.hostname()}, node ${process.version}):\n  ${lines.join('\n  ')}`);
}
console.log(`terrain raycast: ${results.length} claims held`);
