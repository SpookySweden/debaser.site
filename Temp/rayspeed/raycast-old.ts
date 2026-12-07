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
 *     makes IN the plane (atan2, unwrapped so it never jumps: a point behind a downward camera is no special case). A sample
 *     row's ray is that same angle, atan(v k / |A|). The y-buffer is the farthest angle reached so far: a row is filled the
 *     first time the walk passes it, so what a nearer hill hides is never met.
 *   - A row is filled by meeting its ray with the straight piece between the two march points that straddle it (exact for
 *     that piece, so no stair steps and nothing to rotate or round), then taking the ground point, height and distance there.
 *   - The step is one sample's footprint at the point's distance (fp = k * pitch * distance, radians) over the circle's radius:
 *     small near the camera, large far away, and fp (handed to heightAt) is continuous, never rounded to a level. The walk
 *     lands exactly on the sphere's horizon, then goes on past it as far as the tallest ground (`most`) can show over it.
 *   - Rows no ground reaches are misses: the nearest point of the unit sphere to the ray and how high the ray passes it,
 *     as globe.ts's camRay gives them.
 * With every height 0 it gives camRay's answers (hit flag, point within a fraction of a footprint, t, gap).
 *
 * KNOWN LIMITS: the lifted point leaves its column's plane by h * (the plane's distance from the planet's middle): a few
 * thousandths of a footprint on a high camera, nothing on a low one, and it is ignored. A column whose plane skims the
 * limb of the unit sphere (distance from the middle past 1) sees no ground, even where a hill would stand over the limb.
 * Ground lower than 0 is walked and met; `most` bounds only how far past the horizon the walk looks (heights above 0).
 */

/** The march step, in sample footprints. */
export const RAY_STEP = 1;
/** The tallest ground (radii) the walk looks for past the horizon, by default (planet.ts RELIEF is 0.0012 a height unit). */
export const RAY_MOST = 0.01;
/** The least footprint handed to heightAt (radians): keeps a camera on the ground from walking in steps of nothing. */
const FP_MIN = 1e-7;
/** The most steps one side of one column takes (a guard: the footprint's growth ends the walk long before). */
const MAX_STEPS = 4000;
/** How far (radians of view angle) a side's start may lie past the screen before the side is skipped. */
const SKIP_MARGIN = 0.3;
const TWO_PI = Math.PI * 2;
/** Just inside a quarter turn (the skyline's angle is clamped to it before its tangent). */
const HALF_PI = Math.PI / 2 - 1e-6;

/** What the rays met, one entry per sample, row-major (cols x rows grid, the sample (c, r) at r * cols + c). */
export interface RayGrid {
  cols: number;
  rows: number;
  /** 1 when the ray meets the ground, else 0. */
  hit: Uint8Array;
  /** The ground point met (unit); for a miss the nearest point of the unit sphere to the ray. */
  gx: Float32Array;
  gy: Float32Array;
  gz: Float32Array;
  /** The distance along the ray (for a miss: to the nearest point, 0 when that is behind the camera). */
  t: Float32Array;
  /** For a miss: the least height of the ray above the ground (camRay's RAY[7]); 0 for a hit. */
  gap: Float32Array;
  /** The ground's height there, radii (0 for a miss). */
  lift: Float32Array;
  /**
   * Per column: the screen coordinate (as `vs`, over the half-height) of the topmost ground the walk reached, the column's
   * skyline, whether or not a row lies there (so a ridge's line is placed finer than the rows); Infinity when no ground
   * was walked on screen. A row is met exactly when it lies at or below it (and above where the ground starts).
   */
  top: Float64Array;
  /** How many times the last call asked heightAt (the cost of the frame). */
  calls: number;
}

export function makeRayGrid(): RayGrid {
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

function growGrid(g: RayGrid, n: number, cols: number): void {
  if (g.top.length < cols) g.top = new Float64Array(cols);
  if (g.hit.length >= n) return;
  g.hit = new Uint8Array(n);
  g.gx = new Float32Array(n);
  g.gy = new Float32Array(n);
  g.gz = new Float32Array(n);
  g.t = new Float32Array(n);
  g.gap = new Float32Array(n);
  g.lift = new Float32Array(n);
}

/** The ground's height in radii at the unit point (x, y, z), seen with footprint fp (radians). */
export type HeightAt = (x: number, y: number, z: number, fp: number) => number;

// Scratch: the screen angle of each row, and the column's circle (centre, then radius * i, radius * j) and the point asked.
let psiR = new Float64Array(0);
const GEO = new Float64Array(9);
const Q = new Float64Array(3);

/** The circle's point at angle theta, into Q. */
function circlePoint(theta: number): void {
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  Q[0] = GEO[0] + c * GEO[3] + s * GEO[6];
  Q[1] = GEO[1] + c * GEO[4] + s * GEO[7];
  Q[2] = GEO[2] + c * GEO[5] + s * GEO[8];
}

/** An angle brought into (-PI, PI]. */
function wrap(a: number): number {
  return a - TWO_PI * Math.round(a / TWO_PI);
}

/**
 * Meets the camera's rays with the ground. `cam`: camRay's 12 numbers (position, the u axis (right), the v axis (down),
 * forward; the planet at the origin, radius 1; the three axes orthonormal). `k`: tan of the half-height field. `us`, `vs`:
 * the grid's screen coordinates, each over the half-height (`vs` ascending, down the screen). `heightAt(x, y, z, fp)`: the
 * ground's height in radii at a unit point. `most`: the tallest ground, for how far past the horizon to look. `step`: the
 * march's footprint in sample footprints (TERRAIN: 2 in globe.ts, for the frame's budget): the walk's steps and the
 * footprint handed to heightAt grow together, so the heights read are as smooth as the walk is coarse (nothing finer than a
 * step to flicker as the camera moves).
 * Inputs are never written.
 */
export function raycastGrid(
  cam: ArrayLike<number>,
  k: number,
  us: ArrayLike<number>,
  vs: ArrayLike<number>,
  heightAt: HeightAt,
  out: RayGrid,
  most: number = RAY_MOST,
  step: number = RAY_STEP,
): void {
  const cols = us.length;
  const rows = vs.length;
  const n = cols * rows;
  growGrid(out, n, cols);
  out.cols = cols;
  out.rows = rows;
  out.calls = 0;
  out.hit.fill(0, 0, n);
  if (n === 0) return;
  if (psiR.length < rows) psiR = new Float64Array(rows);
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
  const kp = k * pitch * (step > 0 ? step : RAY_STEP);
  const camLen2 = cx * cx + cy * cy + cz * cz;
  const most0 = most > 0 ? most : 0;
  const shell = 1 + most0;
  let calls = 0;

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
    for (let r = 0; r < rows; r++) psiR[r] = Math.atan2(vs[r] * k, alen);
    // The skyline: the least view angle the ground reached on either side (Infinity until a side walks on screen).
    let topPsi = Infinity;

    if (s * s < 1 - 1e-9) {
      const rho = Math.sqrt(1 - s * s);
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
      GEO[0] = s * nx;
      GEO[1] = s * ny;
      GEO[2] = s * nz;
      GEO[3] = rho * ix;
      GEO[4] = rho * iy;
      GEO[5] = rho * iz;
      GEO[6] = rho * jx;
      GEO[7] = rho * jy;
      GEO[8] = rho * jz;
      // The horizon of the sphere, then as far past it as the tallest ground shows over the sight line grazing it.
      const thT = Math.acos(Math.min(1, rho / m));
      const rhoE = Math.sqrt(Math.max(shell * shell - s * s, rho * rho));
      const tauEnd = Math.min(Math.PI, thT + Math.acos(Math.min(1, rho / rhoE)));
      const psiMin = psiR[0];
      const psiMax = psiR[rows - 1];

      for (let side = 0; side < 2; side++) {
        const sg = side === 0 ? 1 : -1;
        // Which way along the screen is far: the base circle's angle from its nearest point to its horizon.
        circlePoint(0);
        let rax = Q[0] - cx;
        let ray = Q[1] - cy;
        let raz = Q[2] - cz;
        const psiB0 = Math.atan2(rax * dx + ray * dy + raz * dz, rax * eax + ray * eay + raz * eaz);
        circlePoint(sg * thT);
        rax = Q[0] - cx;
        ray = Q[1] - cy;
        raz = Q[2] - cz;
        const psiBT = Math.atan2(rax * dx + ray * dy + raz * dz, rax * eax + ray * eay + raz * eaz);
        const far = wrap(psiBT - psiB0) >= 0 ? 1 : -1;
        if (far > 0 ? psiMax < psiB0 - SKIP_MARGIN : psiMin > psiB0 + SKIP_MARGIN) continue;

        // The first march point: the circle's nearest point to the camera.
        let tau = 0;
        circlePoint(0);
        let qx = Q[0];
        let qy = Q[1];
        let qz = Q[2];
        rax = qx - cx;
        ray = qy - cy;
        raz = qz - cz;
        let fp = kp * Math.sqrt(rax * rax + ray * ray + raz * raz);
        if (fp < FP_MIN) fp = FP_MIN;
        let h = heightAt(qx, qy, qz, fp) || 0;
        calls++;
        let pr = 1 + h;
        let pa = (pr * qx - cx) * eax + (pr * qy - cy) * eay + (pr * qz - cz) * eaz;
        let pb = (pr * qx - cx) * dx + (pr * qy - cy) * dy + (pr * qz - cz) * dz;
        let prevTau = 0;
        let prevH = h;
        let prevA = pa;
        let prevB = pb;
        let prevPsi = Math.atan2(pb, pa);
        let yb = prevPsi;
        const psiStart = prevPsi;
        let ri: number;
        if (far > 0) {
          ri = 0;
          while (ri < rows && psiR[ri] < yb) ri++;
        } else {
          ri = rows - 1;
          while (ri >= 0 && psiR[ri] > yb) ri--;
        }
        let guard = 0;
        while (tau < tauEnd && ri >= 0 && ri < rows && guard++ < MAX_STEPS) {
          let nt = tau + fp / rho;
          if (tau < thT && nt > thT) nt = thT;
          if (nt > tauEnd) nt = tauEnd;
          circlePoint(sg * nt);
          qx = Q[0];
          qy = Q[1];
          qz = Q[2];
          rax = qx - cx;
          ray = qy - cy;
          raz = qz - cz;
          fp = kp * Math.sqrt(rax * rax + ray * ray + raz * raz);
          if (fp < FP_MIN) fp = FP_MIN;
          h = heightAt(qx, qy, qz, fp) || 0;
          calls++;
          pr = 1 + h;
          pa = (pr * qx - cx) * eax + (pr * qy - cy) * eay + (pr * qz - cz) * eaz;
          pb = (pr * qx - cx) * dx + (pr * qy - cy) * dy + (pr * qz - cz) * dz;
          const psi = prevPsi + wrap(Math.atan2(pb, pa) - prevPsi);
          if (far > 0 ? psi > yb : psi < yb) {
            const da = pa - prevA;
            const db = pb - prevB;
            while (ri >= 0 && ri < rows && (far > 0 ? psiR[ri] <= psi : psiR[ri] >= psi)) {
              const rb = vs[ri] * k;
              const den = da * rb - db * alen;
              let mu = den !== 0 ? -(prevA * rb - prevB * alen) / den : 0;
              if (!(mu > 0)) mu = 0;
              else if (mu > 1) mu = 1;
              const tr = prevTau + mu * (nt - prevTau);
              const hr = prevH + mu * (h - prevH);
              circlePoint(sg * tr);
              const gxx = Q[0];
              const gyy = Q[1];
              const gzz = Q[2];
              const px = (1 + hr) * gxx - cx;
              const py = (1 + hr) * gyy - cy;
              const pz = (1 + hr) * gzz - cz;
              const idx = ri * cols + c;
              out.hit[idx] = 1;
              out.gx[idx] = gxx;
              out.gy[idx] = gyy;
              out.gz[idx] = gzz;
              out.t[idx] = Math.sqrt(px * px + py * py + pz * pz);
              out.gap[idx] = 0;
              out.lift[idx] = hr;
              ri += far;
            }
            yb = psi;
          }
          prevTau = nt;
          prevH = h;
          prevA = pa;
          prevB = pb;
          prevPsi = psi;
          tau = nt;
        }
        // This side's ground spans from where it started to the farthest angle reached (yb): its top is the lesser.
        const lo = yb < psiStart ? yb : psiStart;
        if (lo < topPsi) topPsi = lo;
      }
    }
    // Back to the screen's v (a ground point is in front of the camera: its angle lies within a quarter turn).
    out.top[c] = topPsi === Infinity ? Infinity : (Math.tan(Math.max(-HALF_PI, Math.min(HALF_PI, topPsi))) * alen) / k;

    // Rows the ground never met: camRay's miss (the nearest point of the unit sphere to the ray, and how high the ray passes it).
    for (let r = 0; r < rows; r++) {
      const idx = r * cols + c;
      if (out.hit[idx] !== 0) continue;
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
      const gxx = mx / ml;
      const gyy = my / ml;
      const gzz = mz / ml;
      let gap = ml - 1;
      if (most0 > 0 && gap < 2 * most0) {
        // A ray skimming the relief passes lower over the ground than over the smooth sphere: by the ground's height there,
        // fading out between `most` and twice it (so the gap never jumps).
        let w = gap <= most0 ? 1 : 2 - gap / most0;
        if (w < 0) w = 0;
        let fpm = kp * t;
        if (fpm < FP_MIN) fpm = FP_MIN;
        const hm = heightAt(gxx, gyy, gzz, fpm) || 0;
        calls++;
        gap = gap - w * hm;
        if (gap < 0) gap = 0;
      }
      out.hit[idx] = 0;
      out.gx[idx] = gxx;
      out.gy[idx] = gyy;
      out.gz[idx] = gzz;
      out.t[idx] = t;
      out.gap[idx] = gap;
      out.lift[idx] = 0;
    }
  }
  out.calls = calls;
}
