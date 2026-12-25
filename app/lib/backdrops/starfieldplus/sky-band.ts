/**
 * THE NEAR WAYS, 2: THE BAND ALL ROUND. The galaxy one is in, seen from the inside, as points and black: the sky of the sun one goes TO, asked for when that sun is chosen (`band-make.ts` says how it is made, `band-helper.ts`
 * where). It comes in evenly, and the next sun's comes over it: there is no moment without one.
 */
import { askSky } from './band-helper';
import { BINS, LINE, OPENS, SIDE, type Sky, lightOfBand, skySteps } from './band-make';
import type { Field } from '../cyclical/field';
import type { Faint } from './system-dust';
import type { Camera } from './universe';

/** How much of the band is there in the picture drawn last: so much less of the galaxy's old body is drawn (the same suns, twice). */
export const bandNow = { share: 0 };
/** It comes in, and goes over into the next sun's, in so many pictures. */
const COMES = 50;
/** How quickly the eye opens to a darker part of the sky (of the way, a picture). */
const OPENING = 0.025;
/** With no helper thread the page makes it itself, so many pieces a picture. */
const PIECES = 24;
export type Band = {
  /** What the sky asked for last is of; and what makes it, where there is no thread. */
  field: Field | null; x: number; y: number; z: number; work: Generator<void, Sky, void> | null;
  /** The sky that is seen, how far it has come in; the next one, made, and how far it has come over it. */
  now: Sky | null; shown: number; wait: Sky | null; over: number;
  /** How far the eye has opened to the part of the sky it looks at (1: to the brightest there is; `OPENS` at the most). */
  open: number;
};
export const newBand = (): Band => ({ field: null, x: Infinity, y: 0, z: 0, work: null, now: null, shown: 0, wait: null, over: 0, open: 1 });
/** Sees to it that the sky of (x, y, z) in a galaxy is on its way: asked for anew once that is a fiftieth of its radius from the last. `all`: the whole of it now. */
export function bandStep(band: Band, field: Field, x: number, y: number, z: number, all: boolean): void {
  if (band.field !== field || Math.hypot(x - band.x, y - band.y, z - band.z) > field.radius * 0.02) {
    Object.assign(band, { field, x, y, z, work: null });
    const mine = (): boolean => band.field === field && band.x === x && band.y === y && band.z === z;
    if (all || !askSky({ kind: field.kind, seed: field.seed, radius: field.radius, stage: field.stage, x, y, z }, (sky) => {
      if (!mine()) return;
      if (sky !== null) band.wait = sky;
      else band.work = skySteps(field, field.radius, x, y, z);
    })) band.work = skySteps(field, field.radius, x, y, z);
  }
  for (let n = 0; (all || n < PIECES) && band.work !== null; n += 1) {
    const step = band.work.next();
    if (step.done === true) [band.wait, band.work] = [step.value, null];
  }
}
/** How far a part of the sky reaches from its middle, at the most (the sine of it). */
const BIN = 0.18;
/** So faint a light under its suns is none (a share of all there is). */
const FAINT = 0.008;
const corner = new Float64Array(3);
/** The band's grains, each its own cell, on empty sky and through thin gas (never on a world: `kept`). */
export function bandGrains(pixels: Uint32Array, w: number, h: number, band: Band, sky: Sky, camera: Camera, share: number, old: number, young: number, kept: Uint8Array | null, hidden: Int32Array | null, mark: number): void {
  if (share <= 0) return;
  const open = band.open;
  const wideEnough = Math.cos(Math.atan(Math.hypot(w, h) / 2 / camera.focal) + 0.16);
  const { fx, fy, fz, rx, ry, rz, ux, uy, uz, focal } = camera;
  const side = w / 2 / focal, tall = h / 2 / focal;
  const or = old & 255, og = (old >>> 8) & 255, ob = (old >>> 16) & 255, yr = young & 255, yg = (young >>> 8) & 255, yb = (young >>> 16) & 255;
  for (let bin = 0; bin < sky.grains.length; bin += 1) {
   const lit = sky.grains[bin];
   if (lit.length === 0) continue;
   binWay(bin, corner);
   const ahead = corner[0] * fx + corner[1] * fy + corner[2] * fz;
   if (ahead < wideEnough) continue;
   // (Wholly past one side of the picture, or past its top or foot.)
   if (Math.abs(corner[0] * rx + corner[1] * ry + corner[2] * rz) - side * ahead > BIN * Math.sqrt(1 + side * side) || Math.abs(corner[0] * ux + corner[1] * uy + corner[2] * uz) - tall * ahead > BIN * Math.sqrt(1 + tall * tall)) continue;
   for (let i = 0; i < lit.length; i += 6) {
    // (They lie by how wide open an eye they need: the rest are not lit yet to this one; and it comes up, not on, as the eye opens.)
    const up = (open - lit[i + 5]) * 6;
    if (up <= 0) break;
    const x = lit[i], y = lit[i + 1], z = lit[i + 2];
    const depth = x * fx + y * fy + z * fz;
    if (depth < 0.2) continue;
    const by = focal / depth;
    const sx = (w / 2 + (x * rx + y * ry + z * rz) * by) | 0, sy = (h / 2 - (x * ux + y * uy + z * uz) * by) | 0;
    if (sx < 0 || sy < 0 || sx >= w || sy >= h) continue;
    const at = sy * w + sx, was = pixels[at];
    if ((was & 0x808080) !== 0 || (kept !== null && kept[at] === 1) || (hidden !== null && (hidden[at] & mark) !== 0)) continue;
    const light = lit[i + 3] * share * (up < 1 ? up : 1), hot = lit[i + 4];
    const r = Math.max(was & 255, light * (or + (yr - or) * hot)), g = Math.max((was >>> 8) & 255, light * (og + (yg - og) * hot)), b = Math.max((was >>> 16) & 255, light * (ob + (yb - ob) * hot));
    pixels[at] = (0xff000000 | (b << 16) | (g << 8) | r) >>> 0;
   }
  }
}
/** The middle of a part of the sky (64 to a face). */
function binWay(bin: number, out: Float64Array): void {
  const face = Math.floor(bin / (BINS * BINS));
  const u = (((bin % BINS) + 0.5) / BINS) * 2 - 1, v = (((Math.floor(bin / BINS) % BINS) + 0.5) / BINS) * 2 - 1;
  const l = 1 / Math.sqrt(1 + u * u + v * v);
  out[0] = (face === 0 ? 1 : face === 1 ? -1 : u) * l;
  out[1] = (face === 2 ? 1 : face === 3 ? -1 : v) * l;
  out[2] = (face === 4 ? 1 : face === 5 ? -1 : face < 2 ? u : v) * l;
}
/** One picture on: the sky seen comes in; and the next one comes over it, evenly, so there is no moment without one. Nothing appears or goes at once. Gives how far it has come in. */
export function bandComes(band: Band, still: boolean): number {
  if (band.wait !== null) {
    band.over = still || band.now === null ? 1 : Math.min(1, band.over + 1 / COMES);
    if (band.over >= 1) Object.assign(band, { now: band.wait, wait: null, over: 0 });
  }
  if (band.now !== null) band.shown = still ? 1 : Math.min(1, band.shown + 1 / COMES);
  return smooth(0, 1, band.shown);
}
/** The skies to be drawn, and how much of each. */
export function skiesOf(band: Band): (readonly [Sky, number])[] {
  const over = band.wait === null ? 0 : smooth(0, 1, band.over);
  return [...(band.now === null ? [] : [[band.now, 1 - over] as const]), ...(over > 0 && band.wait !== null ? [[band.wait, over] as const] : [])];
}
/** The band added to the sheet; `old` and `young`: the inks of its cool suns and its hot ones; `heart`: of its crowded middle. */
export function bandInto(sheet: Faint, band: Band, sky: Sky, camera: Camera, w: number, h: number, share: number, old: number, young: number, heart: number): void {
  if (share <= 0 || sky.eye <= 0) return;
  sheet.any = true;
  let sum = 0, sum2 = 0;
  const { tile, across, down, r, g, b } = sheet;
  const tableOld = sky.old, tableYoung = sky.young, by = (LINE.gain * band.open) / sky.eye, most = (LINE.most * share) / 255;
  const or = old & 255, og = (old >>> 8) & 255, ob = (old >>> 16) & 255, yr = young & 255, yg = (young >>> 8) & 255, yb = (young >>> 16) & 255;
  for (let ty = 0, n = 0; ty < down; ty += 1) {
    const up = (h / 2 - ty * tile) / camera.focal;
    for (let tx = 0; tx < across; tx += 1, n += 1) {
      const right = (tx * tile - w / 2) / camera.focal;
      const x = camera.fx + camera.rx * right + camera.ux * up, y = camera.fy + camera.ry * right + camera.uy * up, z = camera.fz + camera.rz * right + camera.uz * up;
      const ax = Math.abs(x), ay = Math.abs(y), az = Math.abs(z);
      let face = 0, u = 0, v = 0;
      if (ax >= ay && ax >= az) { face = x > 0 ? 0 : 1; u = z / ax; v = y / ax; }
      else if (ay >= az) { face = y > 0 ? 2 : 3; u = x / ay; v = z / ay; }
      else { face = z > 0 ? 4 : 5; u = x / az; v = y / az; }
      const fu = Math.max(0, Math.min(SIDE - 1.001, ((u + 1) / 2) * SIDE - 0.5)), fv = Math.max(0, Math.min(SIDE - 1.001, ((v + 1) / 2) * SIDE - 0.5));
      const iu = fu | 0, iv = fv | 0, du = fu - iu, dv = fv - iv;
      const at = (face * SIDE + iv) * SIDE + iu;
      const light = (tableOld[at] * (1 - du) + tableOld[at + 1] * du) * (1 - dv) + (tableOld[at + SIDE] * (1 - du) + tableOld[at + SIDE + 1] * du) * dv;
      sum += light;
      sum2 += light * light;
      const seen = light * by;
      if (seen < 0.35) continue;
      const hot = (tableYoung[at] * (1 - du) + tableYoung[at + 1] * du) * (1 - dv) + (tableYoung[at + SIDE] * (1 - du) + tableYoung[at + SIDE + 1] * du) * dv;
      // (And where they are so many that no eye tells them apart, in the galaxy's heart, it is one light, and grows with how many: never elsewhere.)
      const crowd = light / sky.eye - 1.1;
      const full = lightOfBand((light * band.open) / sky.eye), lit = Math.max(0, most * full * full - FAINT);
      if (crowd > 0) {
        const one = (LINE.heart * share * (1 - Math.exp(-crowd * 0.55))) / 255;
        r[n] += one * (heart & 255);
        g[n] += one * ((heart >>> 8) & 255);
        b[n] += one * ((heart >>> 16) & 255);
      }
      r[n] += lit * (or + (yr - or) * hot);
      g[n] += lit * (og + (yg - og) * hot);
      b[n] += lit * (ob + (yb - ob) * hot);
    }
  }
  if (sky !== band.now) return;
  // (To what the light it sees comes from, on the whole; not to the one brightest corner.)
  const want = Math.max(1, Math.min(OPENS, (0.55 * sky.eye * sum) / Math.max(1e-9, sum2)));
  band.open += (want - band.open) * OPENING;
}

const smooth = (a: number, b: number, x: number): number => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
