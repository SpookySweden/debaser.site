/**
 * THE NEAR WAYS, 3: THE DUST OF THE WORLDS' PLANE. The grains comets and belts leave, thickest toward the sun, swept thin along each world's path, heaped where a belt grinds. Lit by the sun alone; fine grains throw it on
 * forward, so it glows most round the sun when one is out past it. From outside a tilted disc with the worlds' lanes in it; in its plane a band round the whole sky, with grain.
 *
 * Pure but for the tables it keeps: no clock, no chance. Its smooth light is summed on the corners of tiles (`Faint`) and laid in dots (`layFaint`): light adds to light, and none falls on a world.
 */
import type { Camera, StarSystem } from './universe';

/** Light summed on the corners of tiles: every fourth cell, or (`tile` 8) every eighth, for what is smooth. */
export type Faint = { tile: number; across: number; down: number; r: Float32Array; g: Float32Array; b: Float32Array; any: boolean };
export function faintSheet(kept: Faint | null, w: number, h: number, tile = 4): Faint {
  // (The coarse one has a corner for every second of the fine one's, and one over.)
  const across = tile === 4 ? Math.ceil(w / 4) + 1 : (Math.ceil(w / 4) >> 1) + 2;
  const down = tile === 4 ? Math.ceil(h / 4) + 1 : (Math.ceil(h / 4) >> 1) + 2;
  const size = across * down;
  const sheet = kept !== null && kept.across === across && kept.down === down ? kept : { tile, across, down, r: new Float32Array(size), g: new Float32Array(size), b: new Float32Array(size), any: false };
  if (sheet.any) { sheet.r.fill(0); sheet.g.fill(0); sheet.b.fill(0); }
  sheet.any = false;
  return sheet;
}
/** The coarse sheet added to the fine one, evenly between its corners. */
export function spreadFaint(from: Faint, into: Faint): void {
  if (!from.any) return;
  into.any = true;
  for (let c = 0; c < 3; c += 1) {
    const a = c === 0 ? from.r : c === 1 ? from.g : from.b;
    const o = c === 0 ? into.r : c === 1 ? into.g : into.b;
    for (let y = 0, n = 0; y < into.down; y += 1) {
      const top = (y >> 1) * from.across, low = top + (y & 1) * from.across;
      for (let x = 0; x < into.across; x += 1, n += 1) {
        const l = x >> 1, r = l + (x & 1);
        o[n] += (a[top + l] + a[top + r] + a[low + l] + a[low + r]) * 0.25;
      }
    }
  }
}
const BAYER = Int32Array.from([0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], (n) => n * 4096 + 2048);
/** The steps of light it is drawn in (of 255): few, so it is dots between two inks, as every glow here is. */
const STEP = 11;
const PART = 65536;
/** The sheet laid as light added to what stands there, the less the brighter that is; never on a world (`kept`: a mark for every cell, or null), nor where something hides it (`hidden`: a sheet, and the mark `by` on it). In whole numbers: it goes over every cell of the picture. */
export function layFaint(pixels: Uint32Array, w: number, h: number, sheet: Faint, share: number, kept: Uint8Array | null, hidden: Int32Array | null = null, by = 0): void {
  if (!sheet.any || share <= 0) return;
  const across = sheet.across, r = sheet.r, g = sheet.g, b = sheet.b;
  const wide = Math.ceil(w / 4), by16 = (share * PART) / STEP;
  for (let ty = 0; ty * 4 < h; ty += 1) {
    const yEnd = Math.min(h, ty * 4 + 4);
    for (let tx = 0; tx < wide; tx += 1) {
      const p = ty * across + tx, q = p + across;
      const lp = Math.max(r[p], g[p], b[p]), lp1 = Math.max(r[p + 1], g[p + 1], b[p + 1]), lq = Math.max(r[q], g[q], b[q]), lq1 = Math.max(r[q + 1], g[q + 1], b[q + 1]);
      const all = lp + lp1 + lq + lq1;
      if (all * share < STEP / 6) continue;
      const hr = ((r[p] + r[p + 1] + r[q] + r[q + 1]) / all) * STEP, hg = ((g[p] + g[p + 1] + g[q] + g[q + 1]) / all) * STEP, hb = ((b[p] + b[p + 1] + b[q] + b[q + 1]) / all) * STEP;
      const xEnd = Math.min(w, tx * 4 + 4), x0 = tx * 4;
      const down = ((lq - lp) * by16) / 4, side = ((lp1 - lp) * by16) / 4, turn = ((lq1 - lq - lp1 + lp) * by16) / 16;
      let last = -1, ink = 0;
      for (let y = ty * 4; y < yEnd; y += 1) {
        const v = (y & 3) + 0.5, slope = (side + turn * v) | 0;
        let level = (lp * by16 + down * v + slope * 0.5) | 0;
        const line4 = (y & 3) << 2, row = y * w;
        for (let x = x0; x < xEnd; x += 1, level += slope) {
          const on = (level + 65535 - BAYER[line4 + (x & 3)]) >> 16;
          if (on <= 0) continue;
          const at = row + x, was = pixels[at];
          if (hidden !== null && (hidden[at] & by) !== 0) continue;
          if ((was & 0xffffff) === 0) {
            // (A gas world's night is black to the last digit, and no sky.)
            if (kept !== null && kept[at] === 1) continue;
            if (on !== last) {
              last = on;
              ink = (0xff000000 | (Math.min(255, hb * on) << 16) | (Math.min(255, hg * on) << 8) | Math.min(255, hr * on)) >>> 0;
            }
            pixels[at] = ink;
            continue;
          }
          if (kept !== null && kept[at] === 1) continue;
          const wr = was & 255, wg = (was >>> 8) & 255, wb = (was >>> 16) & 255;
          const rest = 1 - (wr > wg ? (wr > wb ? wr : wb) : wg > wb ? wg : wb) / 255, through = on * rest * rest;
          pixels[at] = (0xff000000 | (Math.min(255, wb + hb * through) << 16) | (Math.min(255, wg + hg * through) << 8) | Math.min(255, wr + hr * through)) >>> 0;
        }
      }
    }
  }
}

const smooth = (a: number, b: number, x: number): number => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/**
 * The coarse grains, each a dot at its own fixed place: so many, strewn as the dust is thick (so its lanes are bare of them and they crowd toward the sun), so the smooth light under them can be faint and what one goes
 * through is matter. As many are drawn as the disc has room for: all once its reach is `room` cells wide.
 */
const GRAINS = { many: 6000, room: 230, light: 190 };
const RUNGS = 512;
const SOFTER = 5;
export type Dust = { system: StarSystem | null; gear: number; /** How much there is of it, as the table was made. */ much: number; /** How far the eye has opened to it (1: not at all). */ open: number; far: number; thin: Float32Array; /** The same, each softer than the last by twice as much: for a disc so far off that a tile of the sheet is wider than its lanes (or they broke into dashes). */ soft: Float32Array[]; /** The plane it lies in at each rung (its normal): that of the worlds nearest there. */ plane: Float32Array; /** How far those lean from the middle one, at the most. */ lean: number; nx: number; ny: number; nz: number; /** Its grains (`GRAINS`), three places and a light each, in the numbers its table is told in. */ grains: Float32Array };
/** How much dust a system of so many years (in the book's steps of 42 million) has left: most is ground up and gone in its first few hundred million; what its belts still grind stays, a few hundredths. */
export const dustLeft = (steps: number): number => 1 / (1 + Math.max(0, steps) / 3) + 0.012;
export const newDust = (): Dust => ({ system: null, gear: 0, much: 0, open: 1, far: 0, thin: new Float32Array(RUNGS + 2), soft: Array.from({ length: SOFTER }, () => new Float32Array(RUNGS + 2)), plane: new Float32Array((RUNGS + 2) * 3), lean: 0, nx: 0, ny: 1, nz: 0, grains: new Float32Array(GRAINS.many * 4) });
/** How thick the dust lies at each distance from its sun (`gear`: how much wider than their rails its worlds' paths are drawn). */
function dustOf(dust: Dust, system: StarSystem, gear: number, left: number): void {
  if (dust.system === system && Math.abs(dust.gear / gear - 1) < 1e-3 && Math.abs(dust.much / left - 1) < 0.02) return;
  if (dust.system !== system) dust.open = 1;
  Object.assign(dust, { system, gear, much: left });
  const { planets } = system;
  const planes = planets.map(planeOf);
  const sum = [0, 1, 2].map((c) => planes.reduce((q, one) => q + one[c], 0));
  const l = Math.hypot(sum[0], sum[1], sum[2]) || 1;
  [dust.nx, dust.ny, dust.nz] = [sum[0] / l, sum[1] / l, sum[2] / l];
  dust.lean = Math.max(...planes.map(([x, y, z]) => Math.hypot(x - dust.nx, y - dust.ny, z - dust.nz)));
  const last = planets[planets.length - 1];
  const edge = last.a * (1 + last.e) * 1.22;
  dust.far = edge * 1.25 * gear;
  // (The widest gap between two paths is where its belt grinds: `crowd/seed.ts` lays the belt itself there.)
  let [belt, wide] = [edge * 0.94, 0];
  for (let k = 0; k + 1 < planets.length; k += 1) {
    const [lo, hi] = [planets[k].a * (1 + planets[k].e), planets[k + 1].a * (1 - planets[k + 1].e)];
    if (hi - lo > wide) [wide, belt] = [hi - lo, (hi + lo) / 2];
  }
  for (let n = 0; n <= RUNGS + 1; n += 1) {
    const r = Math.max(system.radius * 0.6, (n / RUNGS) * edge * 1.25);
    // (A world pulls the dust about it into its own plane: the sheet is a little warped, and each world lies in it.)
    let out = planets.findIndex((one) => one.a > r);
    if (out < 0) out = planets.length - 1;
    const within = out > 0 && planets[out].a > r ? out - 1 : out;
    const by = within === out ? 0 : smooth(0, 1, Math.log(r / planets[within].a) / Math.log(planets[out].a / planets[within].a));
    for (let c = 0; c < 3; c += 1) dust.plane[n * 3 + c] = planes[within][c] + (planes[out][c] - planes[within][c]) * by;
    // (Close to the sun a grain is gone as smoke: there is a hole in the middle, with the sun alone in it.)
    let much = (r / planets[0].a) ** -0.9 * smooth(0.4, 0.62, r / planets[0].a);
    for (const one of planets) {
      // (A world sweeps a lane some widths of its own pull across, a great one a wide one: nearly bare, with a sharp edge; and what it throws out of it lies heaped along the outer side.)
      const lane = one.a * (0.045 + 0.1 * one.radius);
      const off = (r - one.a) / lane;
      much *= 1 - (0.93 + 0.06 * Math.min(1, one.radius * 1.5)) * (1 - smooth(0.75, 1.25, Math.abs(off)));
      much *= 1 + 0.9 * Math.exp(-(((off - 1.7) / 0.5) ** 2));
    }
    // (What the sun was born with goes in its first few hundred million years; a belt goes on grinding, and what it throws out stays the longer: an old sun has a thin ring left, and hardly more.)
    much *= left + (0.12 * left + 0.16 * Math.sqrt(left)) * 10 * Math.exp(-(((r - belt) / Math.max(0.2, wide * 0.2)) ** 2));
    dust.thin[n] = much * Math.max(0, Math.min(1, (edge * 1.12 - r) / (edge * 0.22)));
  }
  softened(dust);
  strewn(dust);
}
/** A grain's own numbers, the same for everybody: 0 to 1. */
const dealt = (n: number, salt: number): number => {
  let h = Math.imul(n + 1, 0x9e3779b1) ^ Math.imul(salt, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
};
/** Its grains put where its dust is: as many to a ring as there is of it there. */
function strewn(dust: Dust): void {
  const { grains, far, plane } = dust;
  const upTo = new Float32Array(RUNGS + 1);
  for (let n = 0; n < RUNGS; n += 1) upTo[n + 1] = upTo[n] + dust.thin[n];
  const all = upTo[RUNGS] || 1;
  for (let k = 0; k < GRAINS.many; k += 1) {
    const want = dealt(k, 1) * all;
    let lo = 0, hi = RUNGS;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (upTo[mid] <= want) lo = mid; else hi = mid; }
    const r = ((lo + (want - upTo[lo]) / Math.max(1e-12, upTo[lo + 1] - upTo[lo])) / RUNGS) * far;
    // (Two lines across the plane it lies in there.)
    const [nx, ny, nz] = [plane[lo * 3], plane[lo * 3 + 1], plane[lo * 3 + 2]], l = Math.hypot(nz, nx) || 1;
    const [ax, ay, az] = [nz / l, 0, -nx / l], [bx, by, bz] = [ny * az - nz * ay, nz * ax - nx * az, nx * ay - ny * ax];
    const turn = dealt(k, 2) * Math.PI * 2, u = r * Math.cos(turn), v = r * Math.sin(turn);
    const up = r * HIGH * (dealt(k, 3) + dealt(k, 4) + dealt(k, 5) - 1.5) * 1.6;
    grains[k * 4] = ax * u + bx * v + nx * up;
    grains[k * 4 + 1] = ay * u + by * v + ny * up;
    grains[k * 4 + 2] = az * u + bz * v + nz * up;
    grains[k * 4 + 3] = 0.25 + 0.75 * dealt(k, 6) ** 3;
  }
}
/** Its grains laid on what is behind them (never on a world: `kept`, a mark for every cell): lit by their sun, more by the light they throw on forward. (sx, sy, sz): the sun from the camera. */
export function dustGrains(pixels: Uint32Array, w: number, h: number, dust: Dust, camera: Camera, sx: number, sy: number, sz: number, ink: number, share: number, kept: Uint8Array | null): void {
  if (dust.system === null || share <= 0) return;
  const { grains, far } = dust;
  const { fx, fy, fz, rx, ry, rz, ux, uy, uz, focal } = camera;
  const away = Math.hypot(sx, sy, sz), wide = (far * focal) / Math.max(far * 0.5, away);
  // (By how much of it is left too: an old sun has few.)
  const many = GRAINS.many * Math.min(1, (wide / GRAINS.room) ** 2) * Math.min(1, 0.25 + dust.much);
  const ir = ink & 255, ig = (ink >>> 8) & 255, ib = (ink >>> 16) & 255, least = far * 1e-4;
  for (let k = 0, i = 0; k < many; k += 1, i += 4) {
    const gx = grains[i], gy = grains[i + 1], gz = grains[i + 2];
    const x = sx + gx, y = sy + gy, z = sz + gz;
    const depth = x * fx + y * fy + z * fz;
    if (depth < least) continue;
    const by = focal / depth;
    const px = (w / 2 + (x * rx + y * ry + z * rz) * by) | 0;
    if (px <= 0 || px >= w) continue;
    const py = (h / 2 - (x * ux + y * uy + z * uz) * by) | 0;
    if (py <= 0 || py >= h) continue;
    const at = py * w + px, was = pixels[at];
    if (kept !== null && kept[at] === 1) continue;
    const r = Math.sqrt(gx * gx + gy * gy + gz * gz), d = Math.sqrt(x * x + y * y + z * z);
    const on = (gx * x + gy * y + gz * z) / (r * d);
    // (The last few come in one by one, each of them slowly.)
    const light = GRAINS.light * share * grains[i + 3] * Math.min(1, (many - k) * 0.01) * Math.min(1, 0.35 + 0.3 * (far * 0.25) / r) * (0.7 + 0.5 * Math.max(0, on) ** 3);
    const most = Math.max(was & 255, (was >>> 8) & 255, (was >>> 16) & 255), rest = (light * (1 - most / 255)) / 255;
    pixels[at] = (0xff000000 | (Math.min(255, ((was >>> 16) & 255) + ib * rest) << 16) | (Math.min(255, ((was >>> 8) & 255) + ig * rest) << 8) | Math.min(255, (was & 255) + ir * rest)) >>> 0;
  }
}
/** The softer tables: each a mean over so many rungs, twice as many as the last. */
function softened(dust: Dust): void {
  const last = RUNGS + 1;
  for (let k = 0; k < SOFTER; k += 1) {
    const from = k === 0 ? dust.thin : dust.soft[k - 1], to = dust.soft[k], wide = 1 << k;
    for (let n = 0; n <= last; n += 1) to[n] = (from[Math.max(0, n - wide)] + 2 * from[n] + from[Math.min(last, n + wide)]) / 4;
  }
}
/** How high it lies, as a share of how far out; how strongly its grains throw light on forward. */
const HIGH = 0.036;
const ON = 0.7;
/** So many places on a stretch of a line of sight: one for so much of an angle seen from the sun, and `out` for the whole way from it to the disc's edge (or straight out, where that angle is none, a few places stepped over a lane, and it had a seam), `least` for how high the dust lies, `most` where it runs long. (By a set few, the lanes' sharp edges came out inside as a row of scallops: from inside they are read softer too, `within`.) */
const ROUNDS = { angle: 0.08, out: 26, least: 4, most: 30, within: 3 };
/** So many heights over its plane the sheet is done. */
const DEEP = 2.6;
/** A line is a steep one whose slant (squared) is so many times the sheet's own; one lower is read at so many times as many places. */
const STEEP = 16;
const LOW = 2;
/** From so far out (in its own reach) its lanes are read at every fourth cell; nearer, and inside it, all is smooth: every eighth. */
export const FINE = 1.1;
/** So many steps of light are the brightest dust in view; and so many times at the most the eye opens to it. */
const PLAIN = { out: 3.2, within: 2.5 };
const DARK = 60;
/** For a check: what the last picture's dust was worked from. */
export const DUST_TOLD = { open: 1, asked: 0, away: 0, far: 0, first: 0, high: 0, gear: 0, much: 0, sum: 0, fine: false };
/**
 * The dust added to the sheet. (sx, sy, sz): its sun from the camera, in the camera's own numbers. `much`: how much there is (a young system's, 1; an old one's, a third). `ink`: its sun's.
 */
export function dustInto(fine: Faint, coarse: Faint, dust: Dust, system: StarSystem, gear: number, camera: Camera, w: number, h: number, sx: number, sy: number, sz: number, much: number, ink: number): void {
  DUST_TOLD.asked += 1;
  if (much <= 0 || system.planets.length === 0) return;
  dustOf(dust, system, gear, much);
  const { far, nx, ny, nz, plane } = dust;
  const away2 = sx * sx + sy * sy + sz * sz;
  const away = Math.sqrt(away2);
  if (away > far * 60) return;
  const sheet = away > far * FINE ? fine : coarse;
  const { tile, across, down, r: red, g: green, b: blue } = sheet;
  // (Of its tables the one as soft as a tile is wide where a line of sight meets the dust; on a line that comes in low a tile covers so much more of the plane. Going over evenly from each to the next. Chosen for all lines
  // alike, as if one looked straight down, the lanes on the near rim were narrower than a tile: a row of dark beads.)
  const tables = [dust.thin, ...dust.soft], least = ROUNDS.within * (1 - smooth(0.7, 1.4, away / far)), foot = (tile / camera.focal) * (RUNGS / far);
  let finer = 1;
  let thin = tables[0], soft = tables[1], over2 = 0;
  const softness = (t: number, tilt: number): void => {
    const level = Math.min(SOFTER, Math.max(least, Math.log2(Math.max(1, (t * foot) / Math.max(0.04, Math.abs(tilt)))))), low = Math.min(SOFTER - 1, Math.floor(level));
    thin = tables[low];
    soft = tables[low + 1];
    over2 = level - low;
  };
  sheet.any = true;
  const first = system.planets[0].a * gear;
  // (An eye grows used to the light where it is: far out from the sun the thin light there is as plain as the thick light near it.)
  const eye = 26 * dust.open * first * (Math.max(first, Math.min(far, away)) / first) ** 2.4;
  const high = -(sx * nx + sy * ny + sz * nz); // (the camera over the plane)
  const ir = (24 * (ink & 255)) / 255, ig = (24 * ((ink >>> 8) & 255)) / 255, ib = (24 * ((ink >>> 16) & 255)) / 255;
  const far2 = far * far, up1 = 1 / HIGH, rungs = RUNGS / far, on2 = 1 + ON * ON, on1 = 1 - ON * ON, core = (system.radius * 1.5) ** 2, edge2 = (DEEP * HIGH + dust.lean) ** 2, own2 = (DEEP * HIGH * 1.1) ** 2;
  /** The light one place sends this way, `t` along the line (dx, dy, dz): how thick, how near its sun, how forward. */
  const place = (dx: number, dy: number, dz: number, t: number): number => {
    const px = dx * t - sx, py = dy * t - sy, pz = dz * t - sz;
    const r2 = px * px + py * py + pz * pz + 1e-9;
    if (r2 >= far2) return 0;
    const r = Math.sqrt(r2);
    const at = r * rungs;
    const n = at | 0, m = n * 3;
    const up = ((px * plane[m] + py * plane[m + 1] + pz * plane[m + 2]) / r) * up1;
    const over = up * up;
    if (over > 8) return 0;
    const q = on2 + (2 * ON * (px * dx + py * dy + pz * dz)) / r;
    // (Close enough to a bell, and no exponential: (1 - x/8)^8.)
    let bell = 1 - over / 8;
    bell *= bell; bell *= bell; bell *= bell;
    const sharp = thin[n] + (thin[n + 1] - thin[n]) * (at - n), smoothed = soft[n] + (soft[n + 1] - soft[n]) * (at - n);
    return ((sharp + (smoothed - sharp) * over2) * bell * (0.45 + on1 / (q * Math.sqrt(q)))) / r2;
  };
  /** The light of a stretch of the line: evenly by the angle seen from the sun, where its light is evenly strewn. */
  const along = (dx: number, dy: number, dz: number, near: number, b: number, t0: number, t1: number): number => {
    if (t1 <= t0) return 0;
    const from = Math.atan((t0 - near) / b);
    const turned = Math.atan((t1 - near) / b) - from;
    const places = Math.max(ROUNDS.least * finer, Math.min(ROUNDS.most, Math.ceil(turned / ROUNDS.angle + (Math.abs(Math.sqrt((t1 - near) * (t1 - near) + b * b) - Math.sqrt((t0 - near) * (t0 - near) + b * b)) / far) * ROUNDS.out)));
    const step = turned / places;
    // (The tangent of each angle from the last one's: no other function in here.)
    const turn = Math.tan(step);
    let tan = Math.tan(from + step / 2);
    let sum = 0;
    for (let k = 0; k < places; k += 1) {
      sum += place(dx, dy, dz, near + b * tan) * (1 + tan * tan);
      tan = (tan + turn) / (1 - tan * turn);
    }
    return sum * step * b;
  };
  // (Every second corner is worked out, as on a chessboard, and those between are the mean of the ones beside them, more of the two that are more alike: along a lane, not across it.)
  let told = 0, most = 0;
  for (let ty = 0, n = 0; ty < down; ty += 1) {
    const upward = (h / 2 - ty * tile) / camera.focal;
    for (let tx = 0; tx < across; tx += 1, n += 1) {
      if (((tx + ty) & 1) === 1) continue;
      const right = (tx * tile - w / 2) / camera.focal;
      const l = 1 / Math.sqrt(1 + upward * upward + right * right);
      const dx = (camera.fx + camera.rx * right + camera.ux * upward) * l, dy = (camera.fy + camera.ry * right + camera.uy * upward) * l, dz = (camera.fz + camera.rz * right + camera.uz * upward) * l;
      const near = dx * sx + dy * sy + dz * sz;
      const b2 = Math.max(1e-6, away2 - near * near);
      if (b2 > far2 || (near < 0 && away2 > far2)) continue;
      const tilt = dx * nx + dy * ny + dz * nz;
      // Where the line lies in the sheet, solved: its height over the plane is under DEEP heights where (high + t tilt)^2 < edge2 (t^2 - 2 t near + away2). Between the two places, when it goes
      // through steeply; before the first and after the second, when it runs along. (Places strewn over the whole line missed the thin sheet, and drew round rings about the sun.)
      const b = Math.sqrt(b2 + core);
      const out = Math.sqrt(far2 - b2);
      const begin = Math.max(0, near - out), end = near + out;
      if (end <= begin) continue;
      const qa = tilt * tilt - edge2, qb = high * tilt + edge2 * near, qc = high * high - edge2 * away2;
      const root2 = qb * qb - qa * qc;
      let light = 0;
      if (root2 <= 0) {
        // (Wholly within the sheet: in two halves, as one that leaves it for a while is, or there was a step between the two.)
        const half = Math.max(begin, Math.min(end, near));
        finer = 1;
        if (qa < 0) { softness(Math.max(0, near), 1); light = along(dx, dy, dz, near, b, begin, half) + along(dx, dy, dz, near, b, half, end); }
      } else {
        const root = Math.sqrt(root2), steep = tilt * tilt > edge2 * STEEP;
        finer = steep ? 1 : LOW;
        let one = (-qb - root) / qa, two = (-qb + root) / qa;
        if (steep) {
          // (It goes through steeply (a low one, matched so, missed the dust altogether: a row of dark beads along the band): where, by the middle plane first, then by the plane the dust has at that place, and so round again: closely.)
          let last = -1;
          for (let n = 0; n < 3; n += 1) {
            const mid = Math.max(begin, Math.min(end, (one + two) / 2));
            const m = Math.min(RUNGS, (Math.sqrt(away2 - 2 * mid * near + mid * mid) * rungs) | 0) * 3;
            // (The same place as before: the same answer.)
            if (m === last) break;
            last = m;
            const lx = plane[m], ly = plane[m + 1], lz = plane[m + 2];
            const tilt2 = dx * lx + dy * ly + dz * lz, high2 = -(sx * lx + sy * ly + sz * lz);
            const a2 = tilt2 * tilt2 - own2, b3 = high2 * tilt2 + own2 * near, c2 = high2 * high2 - own2 * away2;
            const under = b3 * b3 - a2 * c2;
            if (a2 > 0 && under > 0) {
              const by = Math.sqrt(under);
              one = (-b3 - by) / a2;
              two = (-b3 + by) / a2;
            }
          }
        }
        softness(Math.max(0, qa > 0 ? (one + two) / 2 : near), qa > 0 ? tilt : 1);
        if (qa > 0) light = along(dx, dy, dz, near, b, Math.max(begin, one), Math.min(end, two));
        // (One of the two is on the line's other half, behind the sun's side of it: then there is one stretch only.)
        else light = along(dx, dy, dz, near, b, begin, Math.min(end, two)) + along(dx, dy, dz, near, b, Math.max(begin, one), end);
      }
      if (light <= 0) continue;
      // (An eye tells shares of light, not amounts: ten times as much is a step more.)
      const lit = Math.log(1 + light * eye);
      told += lit;
      if (lit > most) most = lit;
      red[n] += lit * ir;
      green[n] += lit * ig;
      blue[n] += lit * ib;
    }
  }
  for (const one of [red, green, blue]) for (let ty = 0; ty < down; ty += 1) for (let tx = 1 - (ty & 1); tx < across; tx += 2) {
    const n = ty * across + tx, left = tx > 0 ? n - 1 : n + 1, right = tx + 1 < across ? n + 1 : n - 1, up = ty > 0 ? n - across : n + across, low = ty + 1 < down ? n + across : n - across;
    const side = (one[left] - one[right]) ** 2 + 1e-6, tall = (one[up] - one[low]) ** 2 + 1e-6;
    one[n] = ((one[left] + one[right]) * tall + (one[up] + one[low]) * side) / (2 * (side + tall));
  }
  // (In the dark between the lanes the eye opens to what little there is; not farther than an eye can.)
  if (most > 0) dust.open *= Math.exp(Math.max(-0.05, Math.min(0.05, Math.log(Math.max(1, Math.min(DARK, dust.open * (Math.exp(PLAIN.within + (PLAIN.out - PLAIN.within) * smooth(0.6, 1.5, away / far)) - 1) / Math.max(1e-6, Math.exp(most) - 1))) / dust.open))));
  Object.assign(DUST_TOLD, { open: dust.open, away, far, first, high, gear, much, sum: told, fine: sheet === fine });
}

/** The line of sight nearest to one that runs along the plane the dust about a world lies in, a little over it, on the side one is on. One straight down on it: as it is. */
export function levelOf(system: StarSystem, planet: number, [x, y, z]: [number, number, number]): [number, number, number] {
  const p = system.planets[planet];
  if (p === undefined) return [x, y, z];
  const [nx, ny, nz] = planeOf(p);
  const up = x * nx + y * ny + z * nz;
  const flat = Math.sqrt(Math.max(0, 1 - up * up));
  if (flat < 0.03) return [x, y, z];
  const side = (up < 0 ? -1 : 1) * Math.sin(OVER), by = Math.cos(OVER) / flat;
  return [(x - nx * up) * by + nx * side, (y - ny * up) * by + ny * side, (z - nz * up) * by + nz * side];
}
/** The line straight up from the plane a world goes round in. */
function planeOf(p: StarSystem['planets'][number]): [number, number, number] {
  const [x, y, z] = [p.py * p.qz - p.pz * p.qy, p.pz * p.qx - p.px * p.qz, p.px * p.qy - p.py * p.qx];
  const l = Math.hypot(x, y, z) || 1;
  return [x / l, y / l, z / l];
}
const OVER = 0.09;

