/**
 * THE NEAR WAYS, 2: THE BAND ALL ROUND. The galaxy one is in, seen from the inside, as points and black: the sky of the sun one goes TO, asked for when that sun is chosen (`band-make.ts` says how it is made, `band-helper.ts`
 * where). It comes in evenly, and the next sun's comes over it: there is no moment without one.
 */
import { askSky } from './band-helper';
import { BINS, LINE, OPENS, SIDE, type Sky, lightOfBand, skySteps } from './band-make';
import type { Field } from '../cyclical/field';
import { type Faint, SAME } from './system-dust';
import { BYTE, HEARTS, type Heart } from './hearth';
import type { Camera } from './universe';

/** How much of the band is there in the picture drawn last: so much less of the galaxy's old body is drawn (the same suns, twice). */
/**
 * EVERY SPECK A SUN (`?suns=1`): which of what is painted on the way in stands back where the galaxy's real suns are. The passing suns do: they are the real ones' own job. The arms' suns and the band's points do not: they are
 * the light of the many too faint to be told apart, which the real ones do not carry, and with them gone the way was all but black from 18,000 light-years in.
 */
export const GIVES_WAY = { armSuns: false as boolean, bandPoints: false as boolean, passing: true as boolean };
export const bandNow = { share: 0, /** ...and how far one is over the seam: from the galaxy's own drawing (0) into its night sky (1). */ seam: 0, /** The sun that is the one light ahead, before any is one's own by nearness; and how much it is that. */ goal: -1, lit: 0, /** How much of what is painted here the galaxy's real suns stand in for (`?suns=1`; else none). */ real: 0, /** THE BAND RISES AS THE SUNS THAT STAY GO (`hearth-live.ts`): how much of their light is still there in this picture (`light-stays.ts` `keeps`); none: none are, and the band is all its own. */ stays: 0 };
/** THE SEAM: so far from the sun one goes to (in the galaxy's radii) its sky begins to come, and so near it is whole: some five rolls, over which the galaxy's own drawing goes. (Till then there were four dark rolls.) */
const SEAM = { from: 0.21, whole: 0.065 };
/** ...how far over it one is, `off` radii from that sun: evenly by the roll. */
export const seamAt = (off: number): number => smooth(0, 1, Math.log(SEAM.from / Math.max(1e-6, off)) / Math.log(SEAM.from / SEAM.whole));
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
  /** ...and is on its way to. */
  want: number;
  /** Its even light and the heart's as summed last, and what from (`lightKept`). */
  last: { skies: readonly (readonly [Sky, number])[]; from: number[]; rgb: Float32Array[]; stood: number } | null;
};
export const newBand = (): Band => ({ field: null, x: Infinity, y: 0, z: 0, work: null, now: null, shown: 0, wait: null, over: 0, open: 1, want: 1, last: null });
/** Sees to it that the sky of (x, y, z) in a galaxy is on its way: asked for anew once that is a fiftieth of its radius from the last. `all`: the whole of it now. */
export function bandStep(band: Band, field: Field, x: number, y: number, z: number, all: boolean, age: number): void {
  if (band.field !== field || Math.hypot(x - band.x, y - band.y, z - band.z) > field.radius * 0.02) {
    Object.assign(band, { field, x, y, z, work: null });
    const mine = (): boolean => band.field === field && band.x === x && band.y === y && band.z === z;
    if (all || !askSky({ kind: field.kind, seed: field.seed, radius: field.radius, stage: field.stage, age, x, y, z, ...(field.form === undefined ? {} : { form: field.form }) }, (sky) => {
      if (!mine()) return;
      if (sky !== null) band.wait = sky;
      else band.work = skySteps(field, field.radius, x, y, z, age);
    })) band.work = skySteps(field, field.radius, x, y, z, age);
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
/**
 * Whether what was worked out for a view (its nine lines, then its focal length) may stand: for as long as that hasn't turned at all; and where it drifts, by 0.4 of a cell a picture at rest, for one picture more (`stood`: how many it
 * has). Never longer: where it only crept, a whole sky stood still and then hopped by a cell, all of it at once.
 */
function standsYet(view: readonly number[], was: Float64Array, kept: { stood: number }): boolean {
  if (view.every((v, n) => v === was[n])) return true;
  if (kept.stood > 0 || view[9] !== was[9] || !view.every((v, n) => Math.abs(v - was[n]) * was[9] < SAME.cells)) return false;
  kept.stood += 1;
  return true;
}
/** Where a sky's grains fall on a picture, for as long as the view doesn't turn (they are infinitely far off: moving changes nothing): by cell, then how bright, how hot, how wide the eye must be open; those an eye sees first in each part before the rest. */
export type Fallen = { w: number; h: number; view: Float64Array; stood: number; many: number; cells: Uint32Array; told: Float32Array };
const FALLEN = new WeakMap<Pick<Sky, 'grains'>, Fallen>();
export function fallenOf(sky: Pick<Sky, 'grains'>, w: number, h: number, camera: Camera): Fallen {
  const { fx, fy, fz, rx, ry, rz, ux, uy, uz, focal } = camera, view = [fx, fy, fz, rx, ry, rz, ux, uy, uz, focal];
  let kept = FALLEN.get(sky);
  if (kept !== undefined && kept.w === w && kept.h === h && standsYet(view, kept.view, kept)) return kept;
  if (kept === undefined) {
    const all = sky.grains.reduce((n, one) => n + one.length / 6, 0);
    FALLEN.set(sky, (kept = { w, h, view: new Float64Array(10), stood: 0, many: 0, cells: new Uint32Array(all), told: new Float32Array(all * 3) }));
  }
  Object.assign(kept, { w, h, stood: 0 });
  kept.view.set(view);
  const { cells, told } = kept, side = w / 2 / focal, tall = h / 2 / focal, wideEnough = Math.cos(Math.atan(Math.hypot(w, h) / 2 / focal) + 0.16);
  let many = 0;
  for (let bin = 0; bin < sky.grains.length; bin += 1) {
    const lit = sky.grains[bin];
    if (lit.length === 0) continue;
    binWay(bin, corner);
    const ahead = corner[0] * fx + corner[1] * fy + corner[2] * fz;
    if (ahead < wideEnough) continue;
    // (Wholly past one side of the picture, or past its top or foot.)
    if (Math.abs(corner[0] * rx + corner[1] * ry + corner[2] * rz) - side * ahead > BIN * Math.sqrt(1 + side * side) || Math.abs(corner[0] * ux + corner[1] * uy + corner[2] * uz) - tall * ahead > BIN * Math.sqrt(1 + tall * tall)) continue;
    for (let i = 0; i < lit.length; i += 6) {
      const x = lit[i], y = lit[i + 1], z = lit[i + 2], depth = x * fx + y * fy + z * fz;
      if (depth < 0.2) continue;
      const by = focal / depth, sx = (w / 2 + (x * rx + y * ry + z * rz) * by) | 0, sy = (h / 2 - (x * ux + y * uy + z * uz) * by) | 0;
      if (sx < 0 || sy < 0 || sx >= w || sy >= h) continue;
      cells[many] = sy * w + sx;
      told[many * 3] = lit[i + 3];
      told[many * 3 + 1] = lit[i + 4];
      told[many * 3 + 2] = lit[i + 5];
      many += 1;
    }
  }
  kept.many = many;
  return kept;
}
/** The band's grains, each its own cell, on empty sky and through thin gas (never on a world: `kept`). */
export function bandGrains(pixels: Uint32Array, w: number, h: number, band: Band, sky: Sky, camera: Camera, share: number, old: number, young: number, kept: Uint8Array | null, hidden: Int32Array | null, mark: number): void {
  if (share <= 0) return;
  const { open } = band, { many, cells, told } = fallenOf(sky, w, h, camera);
  const or = old & 255, og = (old >>> 8) & 255, ob = (old >>> 16) & 255, yr = young & 255, yg = (young >>> 8) & 255, yb = (young >>> 16) & 255;
  for (let k = 0, i = 0; k < many; k += 1, i += 3) {
    // (Not lit yet to an eye no wider open than this; and it comes up, not on, as the eye opens.)
    const up = (open - told[i + 2]) * 6;
    if (up <= 0) continue;
    const at = cells[k], was = pixels[at];
    if ((was & 0x808080) !== 0 || (kept !== null && kept[at] === 1) || (hidden !== null && (hidden[at] & mark) !== 0)) continue;
    const light = told[i] * share * (up < 1 ? up : 1), hot = told[i + 1];
    const r = Math.max(was & 255, light * (or + (yr - or) * hot)), g = Math.max((was >>> 8) & 255, light * (og + (yg - og) * hot)), b = Math.max((was >>> 16) & 255, light * (ob + (yb - ob) * hot));
    pixels[at] = (0xff000000 | (b << 16) | (g << 8) | r) >>> 0;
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
/** The band added to the sheet; `old` and `young`: the inks of its cool suns and its hot ones */
export function bandInto(sheet: Faint, band: Band, sky: Sky, camera: Camera, w: number, h: number, share: number, old: number, young: number): void {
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
      // (Without the eye's opening: that is for the points. Looking away from the heart it brought up what is left of this light over the whole sky, and as it is told by the degree its gaps have no torn edge: grey clouds without a fold.)
      const full = lightOfBand(light / sky.eye), lit = Math.max(0, most * full * full - FAINT);
      r[n] += lit * (or + (yr - or) * hot);
      g[n] += lit * (og + (yg - og) * hot);
      b[n] += lit * (ob + (yb - ob) * hot);
    }
  }
  if (sky !== band.now) return;
  // (To what the light it sees comes from, on the whole; not to the one brightest corner.)
  band.want = Math.max(1, Math.min(OPENS, (0.55 * sky.eye * sum) / Math.max(1e-9, sum2)));
  band.open += (band.want - band.open) * OPENING;
}
/**
 * The sheet as it was summed last, where nothing it comes from has changed: a view at rest summed the same light anew for every picture. `view`: the camera's lines, which may turn by less than a cell (`SAME`); `exact`: what must be the same to the last digit; `near`: what may differ by a four hundredth. (`exact[0]`: the camera's focal length. The
 * eye goes on opening meanwhile, and once that shows it is summed again.) False: `keepLight` once it is summed.
 */
export function lightKept(sheet: Faint, band: Band, view: readonly number[], exact: readonly number[], near: readonly number[]): boolean {
  const { last } = band, skies = skiesOf(band);
  if (last === null || last.rgb[0].length !== sheet.r.length || last.skies.length !== skies.length || last.from.length !== view.length + exact.length + near.length + 1) return false;
  if (!skies.every(([sky, part], n) => sky === last.skies[n][0] && part === last.skies[n][1]) || !exact.every((v, n) => v === last.from[view.length + n]) ) return false;
  // (The view as the points have it: `standsYet`.)
  const still = view.every((v, n) => v === last.from[n]);
  if (!still && (last.stood > 0 || !view.every((v, n) => Math.abs(v - last.from[n]) * exact[0] < SAME.cells))) return false;
  if (![...near, band.open].every((v, n) => Math.abs(v - last.from[view.length + exact.length + n]) < 0.0025)) return false;
  if (!still) last.stood += 1;
  [sheet.r, sheet.g, sheet.b].forEach((one, c) => one.set(last.rgb[c]));
  sheet.any = true;
  band.open += (band.want - band.open) * OPENING;
  return true;
}
export function keepLight(sheet: Faint, band: Band, view: readonly number[], exact: readonly number[], near: readonly number[], open: number): void {
  const { r, g, b } = sheet, kept = band.last?.rgb[0].length === r.length ? band.last.rgb : [new Float32Array(r.length), new Float32Array(r.length), new Float32Array(r.length)];
  [r, g, b].forEach((one, c) => kept[c].set(one));
  band.last = { skies: skiesOf(band), from: [...view, ...exact, ...near, open], rgb: kept, stood: 0 };
}

const smooth = (a: number, b: number, x: number): number => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Which way of the table a direction is, between which four and how far. */
const ofTable = { at: 0, du: 0, dv: 0 };
function tableAt(x: number, y: number, z: number): void {
  const ax = Math.abs(x), ay = Math.abs(y), az = Math.abs(z);
  let face = 0, u = 0, v = 0;
  if (ax >= ay && ax >= az) { face = x > 0 ? 0 : 1; u = z / ax; v = y / ax; }
  else if (ay >= az) { face = y > 0 ? 2 : 3; u = x / ay; v = z / ay; }
  else { face = z > 0 ? 4 : 5; u = x / az; v = y / az; }
  const fu = Math.max(0, Math.min(SIDE - 1.001, ((u + 1) / 2) * SIDE - 0.5)), fv = Math.max(0, Math.min(SIDE - 1.001, ((v + 1) / 2) * SIDE - 0.5));
  ofTable.at = (face * SIDE + (fv | 0)) * SIDE + (fu | 0);
  ofTable.du = fu - (fu | 0);
  ofTable.dv = fv - (fv | 0);
}
/**
 * THE GALAXY'S HEART, the very one it has from outside and on the way in (`hearth.ts`, `heartTable`): how much light a line of sight has by how near it passes the middle. In the same place, for it is worked out from
 * where the camera is; behind the dust this sky has before it. `unit`: the galaxy's one, in the camera's units. `sooner`: how much sooner its light falls off than it does from outside (1: as there): its table is squeezed as an
 * eye does it, so all of it at once was a glow over a third of the sky; its middle stays as bright.
 */
export function heartInto(sheet: Faint, sky: Sky, heart: Heart, camera: Camera, unit: number, w: number, h: number, share: number, sooner = 1): void {
  if (share <= 0) return;
  const { tile, across, down, r, g, b } = sheet, F = heart.flat, a = heart.a, by = (share * 255) / BYTE, steps = HEARTS / Math.sqrt(heart.reach), { veil } = sky;
  const ox = camera.x / unit, oy = (camera.y / unit) * F, oz = camera.z / unit, far2 = ox * ox + oy * oy + oz * oz, reach2 = heart.reach * heart.reach;
  // (One stands in its halo: so much of it comes from every side, and lay as a flat brown mist over the whole sky. What is all round is none of the heart.)
  const all = far2 >= reach2 ? -1 : Math.min(HEARTS - 1, (Math.sqrt(Math.sqrt(far2)) * steps) | 0) * 3, ar = all < 0 ? 0 : a[all], most = Math.max(1, a[0] - ar);
  for (let ty = 0, n = 0; ty < down; ty += 1) {
    const up = (h / 2 - ty * tile) / camera.focal;
    for (let tx = 0; tx < across; tx += 1, n += 1) {
      const right = (tx * tile - w / 2) / camera.focal;
      const x = camera.fx + camera.rx * right + camera.ux * up, y = camera.fy + camera.ry * right + camera.uy * up, z = camera.fz + camera.rz * right + camera.uz * up;
      const yf = y * F, to = ox * x + oy * yf + oz * z;
      const near2 = to < 0 ? Math.max(0, far2 - (to * to) / (x * x + yf * yf + z * z)) : far2;
      if (near2 >= reach2) continue;
      const i = Math.min(HEARTS - 1, (Math.sqrt(Math.sqrt(near2)) * steps) | 0) * 3;
      tableAt(x, y, z);
      const { at, du, dv } = ofTable;
      const through = by * ((veil[at] * (1 - du) + veil[at + 1] * du) * (1 - dv) + (veil[at + SIDE] * (1 - du) + veil[at + SIDE + 1] * du) * dv);
      // (So faint a light is none to an eye: or its last brown lay over half the sky, with an edge.)
      const seen = (a[i] - ar) * through;
      if (seen <= DIM_HEART) continue;
      const of = Math.min(1, (a[i] - ar) / most), red = seen * of ** (sooner - 1) * (1 - DIM_HEART / seen) ** 1.3;
      // (Its own ink, but never greener than gold is: the table's channels stop at the page's brightest one by one, red first, so its middle, dimmed, was olive and then teal. Red-orange where it is faint, then gold, then cream.)
      r[n] += red;
      g[n] += red * Math.min(a[i + 1] / a[i], 0.57 + 0.29 * of);
      b[n] += red * Math.min(a[i + 2] / a[i], 0.25 + 0.42 * of);
      sheet.any = true;
    }
  }
}
const DIM_HEART = 10;
/** ...and its crowd: so many suns for good, thickest at the middle (they carry a heart's light; the glow between them is only what is too small to tell apart). In the galaxy's one, five numbers each: where, how bright, which of its inks. */
const CROWD = 7000;
/** ...and so many more an old galaxy's has, over a wider ball: what there is less of as even light. */
const WIDER = 2500;
/** A sun's own numbers, the same everywhere: 0 to 1. */
export const dealt = (n: number, salt: number): number => {
  let h = Math.imul(n + 1, 0x9e3779b1) ^ Math.imul(salt, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
};
let crowdKept: Float32Array | null = null;
function crowdOfHeart(): Float32Array {
  if (crowdKept !== null) return crowdKept;
  crowdKept = new Float32Array((CROWD + WIDER) * 5);
  for (let n = 0; n < CROWD + WIDER; n += 1) {
    const r = -Math.log(1 - 0.985 * dealt(n, 21)) * (n < CROWD ? 0.075 : 0.13), turn = dealt(n, 22) * Math.PI * 2, u = dealt(n, 23) * 2 - 1, q = Math.sqrt(1 - u * u);
    crowdKept.set([r * q * Math.cos(turn), r * u * 0.62, r * q * Math.sin(turn), 0.3 + 0.7 * dealt(n, 24) ** 3, dealt(n, 25) ** 1.4], n * 5);
  }
  return crowdKept;
}
/** `inks`: from its most to its fewest. `wider`: how many of an old one's are there (0 to 1). */
export function heartSuns(pixels: Uint32Array, w: number, h: number, sky: Sky, camera: Camera, unit: number, share: number, inks: readonly number[], kept: Uint8Array | null, hidden: Int32Array | null, mark: number, wider = 0): void {
  if (share <= 0) return;
  const { fx, fy, fz, focal } = camera, ox = camera.x / unit, oy = camera.y / unit, oz = camera.z / unit;
  // (None of it in the picture: the ball it lies in is wholly to one side.)
  const off = Math.hypot(ox, oy, oz), ahead = -(ox * fx + oy * fy + oz * fz);
  if (ahead < off * Math.cos(Math.min(3, Math.atan(Math.hypot(w, h) / 2 / focal) + Math.asin(Math.min(1, 0.32 / Math.max(1e-6, off)))))) return;
  const { many, cells, told } = crowdFallen(sky, w, h, camera, ox, oy, oz, (CROWD + Math.round(WIDER * wider)) * 5, off);
  for (let k = 0; k < many; k += 1) {
    const light = share * told[k * 2];
    if (light < 0.05) continue;
    const at = cells[k], was = pixels[at];
    if ((kept !== null && kept[at] === 1) || (hidden !== null && (hidden[at] & mark) !== 0)) continue;
    const ink = inks[Math.min(inks.length - 1, (told[k * 2 + 1] * inks.length) | 0)];
    pixels[at] = (0xff000000 | (Math.max((was >>> 16) & 255, Math.min(255, ((ink >>> 16) & 255) * light)) << 16) | (Math.max((was >>> 8) & 255, Math.min(255, ((ink >>> 8) & 255) * light)) << 8) | Math.max(was & 255, Math.min(255, (ink & 255) * light))) >>> 0;
  }
}
/** Where the crowd's suns fall on a picture, how bright, and which ink: kept for each sky while the view doesn't turn and the camera hasn't moved so far that one of them could stand a quarter of a cell elsewhere (they are half a galaxy off: nearly always). */
type CrowdFallen = { w: number; h: number; end: number; view: Float64Array; stood: number; x: number; y: number; z: number; many: number; cells: Uint32Array; told: Float32Array };
const CROWDS = new WeakMap<Sky, CrowdFallen>();
function crowdFallen(sky: Sky, w: number, h: number, camera: Camera, ox: number, oy: number, oz: number, end: number, off: number): CrowdFallen {
  const { fx, fy, fz, rx, ry, rz, ux, uy, uz, focal } = camera, view = [fx, fy, fz, rx, ry, rz, ux, uy, uz, focal];
  let fallen = CROWDS.get(sky);
  if (fallen !== undefined && fallen.w === w && fallen.h === h && fallen.end === end && Math.hypot(ox - fallen.x, oy - fallen.y, oz - fallen.z) * focal < 0.25 * Math.max(0.05, off - 0.55) && standsYet(view, fallen.view, fallen)) return fallen;
  if (fallen === undefined) CROWDS.set(sky, (fallen = { w, h, end, view: new Float64Array(10), stood: 0, x: 0, y: 0, z: 0, many: 0, cells: new Uint32Array(CROWD + WIDER), told: new Float32Array((CROWD + WIDER) * 2) }));
  Object.assign(fallen, { w, h, end, x: ox, y: oy, z: oz, stood: 0 });
  fallen.view.set(view);
  const { veil } = sky, { cells, told } = fallen, suns = crowdOfHeart();
  let many = 0;
  for (let i = 0; i < end; i += 5) {
    const x = suns[i] - ox, y = suns[i + 1] - oy, z = suns[i + 2] - oz, depth = x * fx + y * fy + z * fz;
    if (depth < 0.01) continue;
    const sx = (w / 2 + ((x * rx + y * ry + z * rz) * focal) / depth) | 0, sy = (h / 2 - ((x * ux + y * uy + z * uz) * focal) / depth) | 0;
    if (sx < 0 || sy < 0 || sx >= w || sy >= h) continue;
    tableAt(x, y, z);
    cells[many] = sy * w + sx;
    told[many * 2] = veil[ofTable.at] * suns[i + 3] * 1.15;
    told[many * 2 + 1] = suns[i + 4];
    many += 1;
  }
  fallen.many = many;
  return fallen;
}
/**
 * BESIDE A SUN SEEN AS A DISC what is faint is drowned in its glare: the band, its heart and the dust, from its edge out to some radii (or they stood before its glow, with a ring of their own colour round it).
 */
export function drowned(sheet: Faint, sx: number, sy: number, rad: number): void {
  const reach = rad * 3.2 + 6, { tile, across, down, r, g, b } = sheet;
  if (!sheet.any || !(rad > 1.5)) return;
  for (let ty = Math.max(0, Math.floor((sy - reach) / tile)); ty <= Math.min(down - 1, Math.ceil((sy + reach) / tile)); ty += 1) for (let tx = Math.max(0, Math.floor((sx - reach) / tile)); tx <= Math.min(across - 1, Math.ceil((sx + reach) / tile)); tx += 1) {
    const left = 1 - (1 - smooth(rad * 1.2, reach, Math.hypot(tx * tile - sx, ty * tile - sy))) * smooth(1.5, 5, rad), n = ty * across + tx;
    r[n] *= left;
    g[n] *= left;
    b[n] *= left;
  }
}
