/**
 * THE NEAR WAYS (a bench, off): what lies between a galaxy's suns and a world's air, each stretch with a look of its own and a cause for each light.
 *
 * 1. ONE LIGHT AHEAD (`glareAt`): a sun far off is a point. The light it throws into an eye falls as the square of how far it is, and an eye closes as it is dazzled, so the veil round the
 *    point grows as the fourth root of the light that comes: a little with every roll, all the way in, and more round a great sun than round a small red one. Never one size for twenty rolls.
 * 2. THE BAND ALL ROUND (`bandStep`, `bandInto`): the galaxy one is in, seen from the inside: every line of sight's own suns added up, dimmed by the dust before them. What one leaves stays as a sky.
 * 3. THE DUST OF THE WORLDS' PLANE (`dustInto`): the grains comets and belts leave, thickest toward the sun, swept thin along each world's path, heaped where a belt grinds. Lit by the sun alone;
 *    fine grains throw it on forward, so it glows most round the sun when one is out past it. From outside a tilted disc with the worlds' paths in it; in its plane a band round the whole sky.
 *
 * Pure but for the tables it keeps: no clock, no chance. Everything is summed on the corners of 4 x 4 tiles and laid in dots on empty sky alone (`layFaint`).
 */
import type { SkyField } from './starsky';
import type { Camera, StarSystem } from './universe';

/** One switch; and each part's own, for looking at it alone. */
export const NEAR_WAYS = { on: false as boolean, light: true, band: true, dust: true, way: true };

/* ------------------------------------------------------------------ 1. one light ahead */

/** The veil's radius on a picture `WIDE` cells wide, for our sun at the earth's distance. */
const VEIL = 80;
const WIDE = 600;
/** How many cells of veil a sun of `light` Suns has at `au` earth-distances, on a picture `w` wide. */
export const glareAt = (light: number, au: number, w: number): number => VEIL * (w / WIDE) * Math.min(3, (light / Math.max(1e-6, au * au)) ** 0.25);

/* ------------------------------------------------------------------ the sheet the faint lights are summed on */

export type Faint = { across: number; down: number; r: Float32Array; g: Float32Array; b: Float32Array; any: boolean };
export function faintSheet(kept: Faint | null, w: number, h: number): Faint {
  const [across, down] = [Math.ceil(w / 4) + 1, Math.ceil(h / 4) + 1];
  const size = across * down;
  const sheet = kept !== null && kept.across === across && kept.down === down ? kept : { across, down, r: new Float32Array(size), g: new Float32Array(size), b: new Float32Array(size), any: false };
  if (sheet.any) for (const part of [sheet.r, sheet.g, sheet.b]) part.fill(0);
  sheet.any = false;
  return sheet;
}
const BAYER = Float32Array.from([0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], (n) => (n + 0.5) / 16);
/** The steps of light it is drawn in (of 255): few, so it is dots between two inks, as every glow here is. */
const STEP = 11;
/** Darker than this (of 255) a cell is a thin cloud's, and light behind it comes through. */
const THIN = 30;
/** The sheet laid on every cell that is still empty, and through what is thin and dark (never on a world: `kept`). */
export function layFaint(pixels: Uint32Array, w: number, h: number, sheet: Faint, share: number, kept: (x: number, y: number) => boolean): void {
  if (!sheet.any || share <= 0) return;
  const { across, r, g, b } = sheet;
  for (let ty = 0; ty * 4 < h; ty += 1) {
    const yEnd = Math.min(h, ty * 4 + 4);
    for (let tx = 0; tx * 4 < w; tx += 1) {
      const [p, q] = [ty * across + tx, (ty + 1) * across + tx];
      const [lp, lp1, lq, lq1] = [Math.max(r[p], g[p], b[p]), Math.max(r[p + 1], g[p + 1], b[p + 1]), Math.max(r[q], g[q], b[q]), Math.max(r[q + 1], g[q + 1], b[q + 1])];
      const most = Math.max(lp, lp1, lq, lq1) * share;
      if (most < STEP / 32) continue;
      const sum = (lp + lp1 + lq + lq1) * 0.25 || 1;
      const [hr, hg, hb] = [(r[p] + r[p + 1] + r[q] + r[q + 1]) / 4 / sum, (g[p] + g[p + 1] + g[q] + g[q + 1]) / 4 / sum, (b[p] + b[p + 1] + b[q] + b[q + 1]) / 4 / sum];
      const xEnd = Math.min(w, tx * 4 + 4);
      for (let y = ty * 4; y < yEnd; y += 1) {
        const v = ((y & 3) + 0.5) / 4;
        const left = (lp + (lq - lp) * v) * share;
        const slope = ((lp1 + (lq1 - lp1) * v) * share - left) / 4;
        for (let x = tx * 4; x < xEnd; x += 1) {
          const i = y * w + x;
          const was = pixels[i];
          const thick = was === 0 ? 0 : Math.max(was & 255, (was >>> 8) & 255, (was >>> 16) & 255) / THIN;
          if (thick >= 1 || (was !== 0 && kept(x, y))) continue;
          const level = (left + slope * ((x & 3) + 0.5)) / STEP;
          const whole = level | 0;
          const on = (level - whole > BAYER[((y & 3) << 2) + (x & 3)] ? whole + 1 : whole) * STEP;
          if (on === 0) continue;
          const through = on * (was === 0 ? 1 : 0.75 * (1 - thick));
          pixels[i] = (0xff000000 | (Math.min(255, ((was >>> 16) & 255) + hb * through) << 16) | (Math.min(255, ((was >>> 8) & 255) + hg * through) << 8) | Math.min(255, (was & 255) + hr * through)) >>> 0;
        }
      }
    }
  }
}

/* ------------------------------------------------------------------ 2. the band all round */

const SIDE = 40;
const WAYS = 6 * SIDE * SIDE;
/** The line of sight: so many steps, each so much longer than the last, out to 2.4 radii; how much the dust on it hides; how the sum becomes light. */
const LINE = { steps: 20, first: 0.012, growth: 1.245, hides: 13, gain: 1.5, bend: 2.6, most: 50 };
/** So many lines of sight a picture while it is being made. */
const A_PICTURE = 240;
export type Band = { old: Float32Array; young: Float32Array; field: SkyField | null; x: number; y: number; z: number; at: number; /** The light of its brightest seventieth: what an eye that has grown used to this sky calls bright (0: not made yet). */ eye: number };
export const newBand = (): Band => ({ old: new Float32Array(WAYS), young: new Float32Array(WAYS), field: null, x: Infinity, y: 0, z: 0, at: WAYS, eye: 0 });
function wayOf(n: number, out: Float64Array): void {
  const face = Math.floor(n / (SIDE * SIDE));
  const u = (((n % SIDE) + 0.5) / SIDE) * 2 - 1;
  const v = (((Math.floor(n / SIDE) % SIDE) + 0.5) / SIDE) * 2 - 1;
  const [x, y, z] = face === 0 ? [1, v, u] : face === 1 ? [-1, v, u] : face === 2 ? [u, 1, v] : face === 3 ? [u, -1, v] : face === 4 ? [u, v, 1] : [u, v, -1];
  const l = Math.hypot(x, y, z);
  [out[0], out[1], out[2]] = [x / l, y / l, z / l];
}
const read = { stars: 0, young: 0, gas: 0 };
const line = new Float64Array(3);
/** Some more of the table, for a camera at (x, y, z) of the galaxy; begun again when it has gone a fiftieth of the radius. `all`: the whole of it now. */
export function bandStep(band: Band, field: SkyField, radius: number, x: number, y: number, z: number, all: boolean): void {
  if (band.field !== field || Math.hypot(x - band.x, y - band.y, z - band.z) > radius * 0.02) Object.assign(band, { field, x, y, z, at: 0 });
  for (let end = all ? WAYS : Math.min(WAYS, band.at + A_PICTURE); band.at < end; band.at += 1) {
    wayOf(band.at, line);
    let [t, step, clear, old, young] = [0, LINE.first, 1, 0, 0];
    for (let k = 0; k < LINE.steps && clear > 0.02; k += 1) {
      const d = (t + step / 2) * radius;
      const at = field.at(band.x + line[0] * d, band.y + line[1] * d, band.z + line[2] * d, read, 'sky');
      const light = at.stars * step * clear;
      old += light;
      young += (light * at.young + (at.gas ?? 0) * at.young * step * clear * 0.5);
      clear *= Math.exp(-LINE.hides * (at.gas ?? 0) * step);
      t += step;
      step *= LINE.growth;
    }
    band.old[band.at] = old;
    band.young[band.at] = Math.min(1, young / Math.max(1e-9, old) / 0.4);
    if (band.at === WAYS - 1) band.eye = Float32Array.from(band.old).sort()[Math.floor(WAYS * 0.985)];
  }
}
/** The table's place for a way: four cells of its face and their shares, read together. */
function bandRead(band: Band, x: number, y: number, z: number, out: { light: number; young: number }): void {
  const [ax, ay, az] = [Math.abs(x), Math.abs(y), Math.abs(z)];
  let [face, u, v] = [0, 0, 0];
  if (ax >= ay && ax >= az) [face, u, v] = [x > 0 ? 0 : 1, z / ax, y / ax];
  else if (ay >= az) [face, u, v] = [y > 0 ? 2 : 3, x / ay, z / ay];
  else [face, u, v] = [z > 0 ? 4 : 5, x / az, y / az];
  const fu = Math.max(0, Math.min(SIDE - 1.001, ((u + 1) / 2) * SIDE - 0.5));
  const fv = Math.max(0, Math.min(SIDE - 1.001, ((v + 1) / 2) * SIDE - 0.5));
  const [iu, iv] = [fu | 0, fv | 0];
  const [du, dv] = [fu - iu, fv - iv];
  const n = (face * SIDE + iv) * SIDE + iu;
  const mixed = (a: Float32Array): number => (a[n] * (1 - du) + a[n + 1] * du) * (1 - dv) + (a[n + SIDE] * (1 - du) + a[n + SIDE + 1] * du) * dv;
  out.light = mixed(band.old);
  out.young = mixed(band.young);
}
const seen = { light: 0, young: 0 };
/** The band added to the sheet; `old` and `young`: the inks of its cool suns and its hot ones. */
export function bandInto(sheet: Faint, band: Band, camera: Camera, w: number, h: number, share: number, old: number, young: number): void {
  if (share <= 0 || band.field === null || band.eye <= 0) return;
  sheet.any = true;
  for (let ty = 0, n = 0; ty < sheet.down; ty += 1) {
    const up = (h / 2 - ty * 4) / camera.focal;
    for (let tx = 0; tx < sheet.across; tx += 1, n += 1) {
      const right = (tx * 4 - w / 2) / camera.focal;
      const l = 1 / Math.sqrt(1 + up * up + right * right);
      bandRead(band, (camera.fx + camera.rx * right + camera.ux * up) * l, (camera.fy + camera.ry * right + camera.uy * up) * l, (camera.fz + camera.rz * right + camera.uz * up) * l, seen);
      const lit = (LINE.most * share * (1 - Math.exp(-(((seen.light / band.eye) * LINE.gain) ** LINE.bend) * 0.45))) / 255;
      const y = seen.young;
      sheet.r[n] += lit * ((old & 255) * (1 - y) + (young & 255) * y);
      sheet.g[n] += lit * (((old >>> 8) & 255) * (1 - y) + ((young >>> 8) & 255) * y);
      sheet.b[n] += lit * (((old >>> 16) & 255) * (1 - y) + ((young >>> 16) & 255) * y);
    }
  }
}

/* ------------------------------------------------------------------ 3. the dust of the worlds' plane */

const RUNGS = 512;
export type Dust = { system: StarSystem | null; gear: number; far: number; thin: Float32Array; nx: number; ny: number; nz: number };
export const newDust = (): Dust => ({ system: null, gear: 0, far: 0, thin: new Float32Array(RUNGS + 2), nx: 0, ny: 1, nz: 0 });
/** How thick the dust lies at each distance from its sun (`gear`: how much wider than their rails its worlds' paths are drawn). */
function dustOf(dust: Dust, system: StarSystem, gear: number): void {
  if (dust.system === system && Math.abs(dust.gear / gear - 1) < 1e-3) return;
  Object.assign(dust, { system, gear });
  const { planets } = system;
  const p = planets[0];
  const [nx, ny, nz] = [p.py * p.qz - p.pz * p.qy, p.pz * p.qx - p.px * p.qz, p.px * p.qy - p.py * p.qx];
  const l = Math.hypot(nx, ny, nz) || 1;
  [dust.nx, dust.ny, dust.nz] = [nx / l, ny / l, nz / l];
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
    let much = (r / planets[0].a) ** -1.3;
    for (const one of planets) {
      // (A world sweeps a lane some widths of its own pull across: a great one a wide one.)
      const lane = one.a * (0.035 + 0.13 * one.radius);
      much *= 1 - (0.55 + 0.4 * Math.min(1, one.radius * 1.5)) * Math.exp(-(((r - one.a) / lane) ** 2));
    }
    much *= 1 + 2.2 * Math.exp(-(((r - belt) / Math.max(0.2, wide * 0.24)) ** 2));
    dust.thin[n] = much * Math.max(0, Math.min(1, (edge * 1.12 - r) / (edge * 0.22)));
  }
}
/** How high it lies, as a share of how far out; how strongly its grains throw light on forward. */
const HIGH = 0.055;
const ON = 0.62;
/** Past the plane, this many places on each side, in heights. */
const ACROSS = [-1.9, -1.1, -0.45, 0, 0.45, 1.1, 1.9];
const ROUND = 14;
/**
 * The dust added to the sheet. (sx, sy, sz): its sun from the camera, in the camera's own numbers. `much`: how much there is (a young system's, 1; an old one's, a tenth). `ink`: its sun's.
 */
export function dustInto(sheet: Faint, dust: Dust, system: StarSystem, gear: number, camera: Camera, w: number, h: number, sx: number, sy: number, sz: number, much: number, ink: number): void {
  if (much <= 0 || system.planets.length === 0) return;
  dustOf(dust, system, gear);
  const { far, thin, nx, ny, nz } = dust;
  const away2 = sx * sx + sy * sy + sz * sz;
  if (Math.sqrt(away2) > far * 60) return;
  sheet.any = true;
  const first = system.planets[0].a * gear;
  // (An eye grows used to the light where it is: far out from the sun the thin light there is as plain as the thick light near it.)
  const eye = (Math.max(first, Math.min(far, Math.sqrt(away2))) / first) ** 1.7;
  const high = -(sx * nx + sy * ny + sz * nz); // (the camera over the plane)
  const [ir, ig, ib] = [ink & 255, (ink >>> 8) & 255, (ink >>> 16) & 255];
  /** The light one place sends this way: how thick, how near its sun, how forward. (dx.. the line of sight, t how far along it.) */
  const place = (dx: number, dy: number, dz: number, t: number): number => {
    const [px, py, pz] = [dx * t - sx, dy * t - sy, dz * t - sz];
    const r = Math.sqrt(px * px + py * py + pz * pz);
    if (r >= far) return 0;
    const up = (px * nx + py * ny + pz * nz) / (r * HIGH + 1e-9);
    const over = up * up;
    if (over > 9) return 0;
    const at = (r / far) * RUNGS;
    const n = at | 0;
    const thick = thin[n] + (thin[n + 1] - thin[n]) * (at - n);
    const turn = -(px * dx + py * dy + pz * dz) / (r + 1e-9);
    const q = 1 + ON * ON - 2 * ON * turn;
    return (thick * Math.exp(-over) * (0.35 + (1 - ON * ON) / (q * Math.sqrt(q)))) / (r * r + 1e-9);
  };
  for (let ty = 0, n = 0; ty < sheet.down; ty += 1) {
    const upward = (h / 2 - ty * 4) / camera.focal;
    for (let tx = 0; tx < sheet.across; tx += 1, n += 1) {
      const right = (tx * 4 - w / 2) / camera.focal;
      const l = 1 / Math.sqrt(1 + upward * upward + right * right);
      const [dx, dy, dz] = [(camera.fx + camera.rx * right + camera.ux * upward) * l, (camera.fy + camera.ry * right + camera.uy * upward) * l, (camera.fz + camera.rz * right + camera.uz * upward) * l];
      const near = dx * sx + dy * sy + dz * sz;
      const b2 = Math.max(1e-6, away2 - near * near);
      // (Never by the sun's rim closer than its own radius: what is there is the sun.)
      if (b2 > far * far || (near < 0 && away2 > far * far)) continue;
      const tilt = dx * nx + dy * ny + dz * nz;
      const cross = Math.abs(tilt) < 1e-6 ? Infinity : -high / tilt;
      const reach = Math.abs(tilt) < 1e-6 ? Infinity : (Math.hypot(dx * cross - sx, dy * cross - sy, dz * cross - sz) * HIGH) / Math.abs(tilt);
      let light = 0;
      if (cross > 0 && reach < 0.3 * cross) {
        // Through the sheet: a few places about where it is crossed.
        for (let k = 0; k < ACROSS.length; k += 1) { const t = cross + ACROSS[k] * reach; if (t > 0) light += place(dx, dy, dz, t) * (k === 0 || k === ACROSS.length - 1 ? 0.8 : 0.65) * reach; }
      } else {
        // Along it: evenly by the angle seen from the sun, where its light is evenly strewn.
        const b = Math.sqrt(b2 + (system.radius * 1.5) ** 2);
        // (Only where the sheet lies: spread over the whole line fourteen places missed it, and drew round rings about the sun.)
        const deep = (2.7 * HIGH * Math.min(far, Math.max(first, Math.sqrt(away2), b))) / Math.max(1e-6, Math.abs(tilt));
        const out = Math.sqrt(Math.max(0, far * far - b2));
        const [t0, t1] = [Math.max(0, near - out, cross === Infinity ? 0 : cross - deep), Math.min(near + out, cross === Infinity ? Infinity : cross + deep)];
        if (t1 <= t0) continue;
        const from = Math.atan((t0 - near) / b), to = Math.atan((t1 - near) / b);
        const step = (to - from) / ROUND;
        for (let k = 0; k < ROUND; k += 1) {
          const a = from + (k + 0.5) * step;
          const c = Math.cos(a);
          const t = near + b * Math.tan(a);
          light += (place(dx, dy, dz, t) * step * b) / (c * c);
        }
      }
      if (light <= 0) continue;
      // (An eye tells shares of light, not amounts: ten times as much is a step more.)
      const lit = (much * 24 * Math.log(1 + light * first * 26 * eye)) / 255;
      sheet.r[n] += lit * ir;
      sheet.g[n] += lit * ig;
      sheet.b[n] += lit * ib;
    }
  }
}
