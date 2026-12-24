/**
 * THE HEART, GRAND (CYCLICAL OMEGA; Luke, 2026-12-11: "So grand like when you look into it's direction and get close to it
 * it's all encompassing and warping the lens"): the supermassive hole at a galaxy's middle, and the whole sky bent round it.
 *
 * How: light's own paths past a black hole that does not turn. Everything depends on two numbers alone, how far off the hole
 * is (`far`, in its own radii) and how far from it on the sky you look, so a frame works out some three hundred paths
 * (`paths`) and everything is looked up among them:
 * - a far thing (a star, a galaxy, another system) is seen where its light ends up (`imageOf`), and again, fainter, on the
 *   hole's other side (`twinOf`); near the ring the two are drawn out into arcs (`spread`);
 * - a cell of the sky shows the place its line of sight ends at (`skyFrom`): the band's glow and the clouds, bent before
 *   they are dithered, so the dither stays even;
 * - the hot disc round it (`drawGrand`) is where those lines cross its plane: under the hole, over it and under it again.
 * The dark is as big as it truly looks from there: past a quarter of the sky from near by, and at the last more than the
 * screen. Dots and dithers only (the art rule: a simulated sky). STARFIELDPLUS has no such hole, so nothing here touches it.
 */
import type { Steps } from '../shared/slices';
import { mix } from '../engine';
import type { Camera } from './universe';
import { laidOn, onPage, overPage } from './on-page';

/** For the checks, as `BURN` and `MOONS` are: off, a heart is drawn and bends the sky as it did (`heart.ts`, `bendRim`). */
export const GRAND = { on: true };

/**
 * How much of a hole's detail is drawn (its grains and streaks; its disc finer or coarser): all of it, while pictures are
 * quick. Where they take `slow` milliseconds and more it sheds some, a little each picture, down to `least` (the disc coarser
 * first, under `coarse`: hardly to be seen, and under `coarser` in fours across, not twos); and takes it back,
 * slower, when they are under `quick`. (Between the two it stays as it is. For the checks: `on`, and the clock.)
 */
export const CARE = { on: true, now: (): number => performance.now(), slow: 10, quick: 7, least: 0.25, coarse: 0.85, coarser: 0.5 };
export type Care = { share: number; took: number; /** The last picture, how long. */ last: number };
export const newCare = (): Care => ({ share: 1, took: 0, last: 0 });
/** A picture with a hole in it took so long. */
export function careAfter(care: Care, ms: number): void {
  if (!CARE.on) {
    care.share = 1;
    return;
  }
  // (One that stumbled does not count for more than a slow one, and costs nothing by itself.)
  const both = Math.min(ms, care.last);
  care.last = ms;
  care.took += (Math.min(ms, 3 * CARE.slow) - care.took) * (care.took === 0 ? 0.3 : 0.1);
  if (care.took > CARE.slow && both > CARE.slow) care.share = Math.max(CARE.least, care.share - 0.02);
  else if (care.took < CARE.quick) care.share = Math.min(1, care.share + 0.003);
}

/** A hole's dark disc seen from far off, in its own radii. */
const DARK = Math.sqrt(27) / 2;
/** How big a heart's dark disc is, in the galaxy's units, from its hole's `r` (THINK's 5.6 times; the gulf round it, `cyclical/layout.ts`, holds it and its disc). */
export const grandRadius = (r: number): number => 5.6 * r;
/** The hot disc's inner and outer edge, in the hole's own radii. */
const DISC_IN = 2.7;
const DISC_OUT = 13;
/** TO THE HEART: how far off it is come to, and the nearest the wheel takes you, in the hole's own radii. */
export const ARRIVE_AT = 14;
export const NEAREST_AT = 2.9;
/** How slow the wheel is there: the share of a notch's nearer (as a power) that the distance takes. */
export const HEART_WHEEL = 0.5;
/**
 * And from how many times ARRIVE_AT's distance out it is the sky's whole notch again, growing to it smoothly from ARRIVE_AT,
 * in and out alike (Luke, 2026-12-11: "when zooming near black holes, in a single zoom it goes from one to the other ... the
 * zoom in here is important for scale"): no notch covers much more of the way than the one before (`heartStep`, `sim.ts`).
 */
export const HEART_STEP_TO = 3;
/**
 * Come near, the view tips up off its middle: once its dark is this much of the screen's height in radius its top edge stays
 * on the screen, sinking from there to `TOP_LAST` above the middle at the nearest. So the last of it is never all black: the
 * edge curves across, its matter burning along it and the bent sky over it (Luke, 2026-12-11: "its supposed to be visible as
 * a result of bending everything around it").
 */
const TOP_FROM = 0.38;
const TOP_LAST = 0.03;
/** How far below the screen's middle its own middle is to be, from `far` off it, in cells. */
export function sunk(size: number, distance: number, focal: number, h: number): number {
  const angleAt = (far: number) => Math.asin(Math.min(1, (DARK / far) * Math.sqrt(1 - 1 / far)));
  const edge = angleAt(Math.max(1.6, distance / (size / DARK)));
  const from = Math.atan((h * TOP_FROM) / focal);
  if (edge <= from) return 0;
  const k = Math.min(1, (edge - from) / (angleAt(NEAREST_AT) - from));
  return focal * Math.tan(edge - Math.atan((h * (TOP_FROM + (TOP_LAST - TOP_FROM) * k)) / focal));
}

/** The bend fades out from this far off to that, in the hole's own radii (by there the ring is a few cells). */
const FADE_FROM = 500;
const FADE_TO = 1100;

/** How the paths are kept: so many inside the dark disc's edge, so many outside it, each in steps round the hole. */
const INSIDE = 64;
const OUTSIDE = 192;
const PATHS = INSIDE + OUTSIDE;
const STEPS = 96;
const STEP = (Math.PI * 2) / STEPS;
const LOOKS = 2048;

/** 1 / the distance from the hole (in its radii) along each path, at each step round. */
const along = new Float32Array(PATHS * (STEPS + 1));
/** Each path's angle from the hole where it reaches the eye, and where in the sky it comes from (less than 0: from the other side). */
const seen = new Float32Array(PATHS);
const from = new Float32Array(PATHS);
/** By sin(angle / 2) of where you look: which path; and the sky it shows, as so much of the way to the hole and of the look. */
const pathAt = new Float32Array(LOOKS + 2);
const skyHole = new Float32Array(LOOKS + 2);
const skyLook = new Float32Array(LOOKS + 2);
/** By sin(angle / 2) of where a thing truly is: the cosine and sine of where it is seen, and of where its twin is. */
const IMAGES = 1024;
const imageC = new Float32Array(IMAGES + 2);
const imageS = new Float32Array(IMAGES + 2);
/** The angle `imageC` and `imageS` are of. */
const imageA = new Float64Array(IMAGES + 2);
const twinC = new Float32Array(IMAGES + 2);
const twinS = new Float32Array(IMAGES + 2);

/** The hole bending the sky this frame: the way to it, how far off it is (world units, and its own radii), and its dark edge. */
export type Grand = {
  /** Whether it bends the sky this frame (`drawn`: whether it is in sight). */
  on: boolean;
  drawn: boolean;
  /** The angle from its middle to the ring what is straight behind it is seen as. */
  ring: number;
  ex: number;
  ey: number;
  ez: number;
  distance: number;
  far: number;
  /** The angle from its middle to the edge of the dark. */
  edge: number;
  /** ...and to where the sky behind you is seen a second time, as close in to it as that goes. */
  inner: number;
  /** Where its middle is on the screen, and whether that is in front of the camera at all. */
  hx: number;
  hy: number;
  front: boolean;
  /** The cosine of how far round from straight ahead a thing may truly lie and still be bent into view (`GRAND_BESIDE` more than that, to be sure). */
  view: number;
};
const none = (): Grand => ({ on: false, drawn: false, ring: 0, ex: 0, ey: 0, ez: 1, distance: 1, far: 1, edge: 0, inner: 0, hx: 0, hy: 0, front: false, view: -1 });
const GRAND_BESIDE = 0.03;
export const grand: Grand = none();
/** The angles the tables above are by, the same for every hole: each look's, its sine and its cosine; and each image's. */
const LOOK_AT = Float64Array.from({ length: (LOOKS + 2) * 3 }, (_, i) => {
  const angle = 2 * Math.asin(Math.min(1, Math.floor(i / 3) / LOOKS));
  return i % 3 === 0 ? angle : i % 3 === 1 ? Math.sin(angle) : Math.cos(angle);
});
const IMAGE_AT = Float64Array.from({ length: IMAGES + 2 }, (_, n) => 2 * Math.asin(Math.min(1, n / IMAGES)));
let pathsFor = 0;
/** How far off the hole was that was passed over since (`passGrand`), its paths not laid as nothing of it is seen; 0: none. */
let owed = 0;
/** Counts the times the paths were laid again: what was worked out from them before is out of date when it moves. */
let epoch = 0;

const clamp01 = (v: number): number => (v > 0 ? (v < 1 ? v : 1) : 0);

/** The paths of the light that reaches an eye `far` radii from the hole. */
function paths(far: number): void {
  const last = owed > 0 ? owed : pathsFor;
  if (last > 0 && Math.abs(far / last - 1) < 5e-4) {
    if (owed > 0) layPaths(owed);
    return;
  }
  layPaths(far);
}
/**
 * As if `setGrand` had taken a hole that far off (its own radii) and another were taken after: what paths are laid for the next is
 * the same, but none is laid for this one.
 */
export function passGrand(far: number): void {
  const last = owed > 0 ? owed : pathsFor;
  if (!(last > 0 && Math.abs(far / last - 1) < 5e-4)) owed = far;
}
function layPaths(far: number): void {
  owed = 0;
  if (far === pathsFor) return;
  pathsFor = far;
  epoch += 1;
  const lapse = Math.sqrt(1 - 1 / far);
  const rim = Math.asin(Math.min(1, (DARK / far) * lapse));
  const edge = far > 1.5 ? rim : Math.PI - rim;
  const bendy = 1 - clamp01((far - FADE_FROM) / (FADE_TO - FADE_FROM));
  for (let i = 0; i < PATHS; i += 1) layPath(i, far, lapse, edge, bendy);
  looksLaid = false;
  layImages();
}
/** Whether the tables by where you look are of these paths: laid when first asked for (`skyFrom`, `drawGrand`), which not every picture does. */
let looksLaid = false;
/** One path of the light (by itself, as `bloomRow` is and for its reason: made fast once, it stays so). */
function layPath(i: number, far: number, lapse: number, edge: number, bendy: number): void {
  // Closer together toward the edge, inside it and out.
  const x = i < INSIDE ? 1 - (i + 0.5) / INSIDE : (i - INSIDE + 0.02) / (OUTSIDE - 1);
  const angle = i < INSIDE ? edge * (1 - x * x) : Math.min(Math.PI - 1e-4, edge + (Math.PI - edge) * x * x);
  seen[i] = angle;
  const b = (far * Math.sin(angle)) / lapse;
  let u = 1 / far;
  let v = Math.sqrt(Math.max(0, 1 / (b * b) - u * u * (1 - u))) * (angle < Math.PI / 2 ? 1 : -1);
  let end = -1;
  const row = i * (STEPS + 1);
  along[row] = u;
  for (let j = 1; j <= STEPS; j += 1) {
    if (end >= 0 || u > 1.2) {
      along[row + j] = end >= 0 ? 0 : 9;
      continue;
    }
    // u'' = -u + 1.5 u^2, a step at a time (fourth order).
    const k1 = -u + 1.5 * u * u;
    const u2 = u + (STEP / 2) * v, v2 = v + (STEP / 2) * k1;
    const k2 = -u2 + 1.5 * u2 * u2;
    const u3 = u + (STEP / 2) * v2, v3 = v + (STEP / 2) * k2;
    const k3 = -u3 + 1.5 * u3 * u3;
    const u4 = u + STEP * v3, v4 = v + STEP * k3;
    const k4 = -u4 + 1.5 * u4 * u4;
    const was = u;
    u += (STEP / 6) * (v + 2 * v2 + 2 * v3 + v4);
    v += (STEP / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
    if (u <= 0) {
      end = (j - 1 + was / (was - u)) * STEP;
      along[row + j] = 0;
    } else along[row + j] = u;
  }
  // Unbent, a path seen at an angle goes off at it: pi less the way round to where it does.
  const true_ = end >= 0 ? Math.PI - end : -Math.PI * 1.2;
  from[i] = i < INSIDE ? Number.NaN : angle + (true_ - angle) * bendy;
}
function layLooks(): void {
  if (looksLaid) return;
  looksLaid = true;
  // By where you look.
  let i = 0;
  for (let n = 0; n <= LOOKS + 1; n += 1) {
    const angle = LOOK_AT[n * 3];
    while (i < PATHS - 2 && seen[i + 1] < angle) i += 1;
    const at = i + clamp01((angle - seen[i]) / (seen[i + 1] - seen[i]));
    pathAt[n] = at;
    if (angle < seen[INSIDE]) [skyHole[n], skyLook[n]] = [0, 0];
    else {
      const k = Math.min(PATHS - 2, Math.floor(at));
      const a = from[k] + (from[k + 1] - from[k]) * (at - k);
      const s = LOOK_AT[n * 3 + 1];
      skyLook[n] = s < 1e-4 ? 1 : Math.sin(a) / s;
      skyHole[n] = Math.cos(a) - skyLook[n] * LOOK_AT[n * 3 + 2];
    }
  }
}
function layImages(): void {
  // By where a thing is: its picture, and its twin's (the paths go from the far side of the sky, through nought, to behind you).
  let one = INSIDE;
  let two = PATHS - 1;
  while (two > INSIDE && from[two] > 0) two -= 1;
  for (let n = 0; n <= IMAGES + 1; n += 1) {
    const a = IMAGE_AT[n];
    while (one < PATHS - 2 && from[one + 1] < a) one += 1;
    const p = seen[one] + (seen[one + 1] - seen[one]) * clamp01((a - from[one]) / (from[one + 1] - from[one]));
    imageA[n] = p;
    imageC[n] = Math.cos(p);
    imageS[n] = Math.sin(p);
    while (two > INSIDE && from[two] > -a) two -= 1;
    const q = seen[two] + (seen[two + 1] - seen[two]) * clamp01((-a - from[two]) / (from[two + 1] - from[two]));
    twinC[n] = Math.cos(q);
    twinS[n] = Math.sin(q);
  }
}

/** Takes the hole at (`x`, `y`, `z`), its dark disc `size` in radius, as what bends the sky this frame. */
export function setGrand(camera: Camera, x: number, y: number, z: number, size: number, w: number, h: number): void {
  const [dx, dy, dz] = [x - camera.x, y - camera.y, z - camera.z];
  const distance = Math.hypot(dx, dy, dz);
  const radius = size / DARK;
  grand.distance = distance;
  grand.far = Math.max(1.06, distance / radius);
  grand.on = grand.far < FADE_TO;
  [grand.ex, grand.ey, grand.ez] = distance > 0 ? [dx / distance, dy / distance, dz / distance] : [camera.fx, camera.fy, camera.fz];
  const rim = Math.asin(Math.min(1, (DARK / grand.far) * Math.sqrt(1 - 1 / grand.far)));
  grand.edge = grand.far > 1.5 ? rim : Math.PI - rim;
  const ahead = grand.ex * camera.fx + grand.ey * camera.fy + grand.ez * camera.fz;
  grand.front = ahead > 0.05;
  if (grand.front) {
    grand.hx = w / 2 + ((grand.ex * camera.rx + grand.ey * camera.ry + grand.ez * camera.rz) / ahead) * camera.focal;
    grand.hy = h / 2 - ((grand.ex * camera.ux + grand.ey * camera.uy + grand.ez * camera.uz) / ahead) * camera.focal;
  }
  paths(grand.far);
  grand.ring = Math.atan2(imageS[0], imageC[0]);
  grand.inner = Math.atan2(Math.abs(twinS[IMAGES]), twinC[IMAGES]);
  grand.view = Math.cos(Math.min(Math.PI, Math.atan(Math.hypot(w / 2, h / 2) / camera.focal) + grand.ring + GRAND_BESIDE));
}

/** The cosine of how far from the hole a thing may truly lie and still have a twin (`twinOf`). */
export const twinWithin = (): number => 1 - (imageS[0] * 2.2 + 0.03) ** 2 / 2 - 1e-6;

/**
 * Of what lies round the hole `setGrand` took: all that is nearer to it than this many of its own radii is off the screen, by
 * `spills` cells and more, bent or not (0: none can be said to be). By how far the hole itself is aside, or behind.
 */
export function clearWithin(camera: Camera, w: number, h: number, spills: number): number {
  const off = Math.acos(Math.max(-1, Math.min(1, grand.ex * camera.fx + grand.ey * camera.fy + grand.ez * camera.fz)));
  const room = off - Math.atan(Math.hypot(w / 2 + spills, h / 2 + spills) / camera.focal) - grand.ring - 0.02;
  return room <= 0 ? 0 : grand.far * Math.sin(Math.min(Math.PI / 2, room));
}

/** Everything there is round a hole, its streams and the suns pulled apart with it (`./around.ts`), lies within so many of its own radii. */
const ALL_WITHIN = 120;
/** How many cells past the screen's edge a thing may stand and still draw a cell on it (an arc, a stroke, a small hole's least size). */
const SPILLS = 80;
/**
 * Whether a hole with its dark disc `size` in radius is so far off, and so far aside or behind, that nothing of it or round it
 * can be on the screen (`far` into its own radii: `passGrand`). 0 where it may be.
 */
export function outOfSight(camera: Camera, x: number, y: number, z: number, size: number, w: number, h: number): number {
  const [dx, dy, dz] = [x - camera.x, y - camera.y, z - camera.z];
  const distance = Math.hypot(dx, dy, dz);
  const far = distance / (size / DARK);
  if (!(far > 2 * ALL_WITHIN)) return 0;
  // (What is behind it is moved aside by no more than its ring, about the root of 2 / `far`.)
  const wide = Math.atan(Math.hypot(w / 2 + SPILLS, h / 2 + SPILLS) / camera.focal) + Math.asin(ALL_WITHIN / far) + 2 * Math.sqrt(2 / far);
  if (wide >= Math.PI) return 0;
  return dx * camera.fx + dy * camera.fy + dz * camera.fz < Math.cos(wide) * distance ? Math.max(1.06, far) : 0;
}

/** How far off (world units) is so many of the hole's own radii, for a dark disc `size` in radius. */
export const radiiOff = (size: number, radii: number): number => (size / DARK) * radii;

/** How far out from its middle it is drawn, in cells (the hot disc's edge, or the screen's). */
export function grandReach(focal: number): number {
  if (grand.far < DISC_OUT * 1.6) return Infinity;
  return Math.max(24, focal * Math.tan(Math.min(1.45, Math.max(grand.edge * 1.3, Math.asin(Math.min(0.99, (DISC_OUT * 1.12 + 1) / grand.far))))));
}

/** Where a thing is seen (a way from the camera, one long), and how many times as long round the hole as it truly is. */
export const spot = { x: 0, y: 0, z: 0, spread: 1 };

/** Where the thing that lies that way (one long) is seen, into `spot`; `behind`: how far behind the hole it is, of how far off it is (1: as far off as the sky). */
export function imageOf(x: number, y: number, z: number, behind = 1): void {
  const c = Math.min(1, Math.max(-1, x * grand.ex + y * grand.ey + z * grand.ez));
  const t = Math.max(1e-4, Math.sqrt((1 - c) / 2));
  const at = t * IMAGES;
  const k = at | 0;
  const f = at - k;
  let cos = imageC[k] + (imageC[k + 1] - imageC[k]) * f;
  let sin = imageS[k] + (imageS[k + 1] - imageS[k]) * f;
  const s = 2 * t * Math.sqrt(Math.max(1e-9, 1 - t * t));
  if (behind < 1) {
    // As a lens goes: rings as wide as the root of how far behind a thing is, and one well aside moved by as much as that.
    const true_ = 2 * Math.asin(Math.min(1, t));
    const bent = (true_ + Math.sqrt(true_ * true_ + 4 * grand.ring * grand.ring * behind)) / 2;
    // (The angle of what lies between two of the table's is between theirs: worked out only where it may be the lesser.)
    const lens = bent < Math.min(imageA[k], imageA[k + 1]) - 1e-5 ? bent : Math.min(Math.atan2(sin, cos), bent);
    if (lens > true_) {
      cos = Math.cos(lens);
      sin = Math.sqrt(1 - cos * cos);
    } else {
      cos = c;
      sin = s;
    }
  }
  const look = sin / s;
  const hole = cos - look * c;
  spot.x = hole * grand.ex + look * x;
  spot.y = hole * grand.ey + look * y;
  spot.z = hole * grand.ez + look * z;
  spot.spread = look;
}

/** Where a place in the world behind the hole is seen, as a place on the screen (`spot.x`, `spot.y`); false: where it is, or off it. */
export function bendPoint(camera: Camera, x: number, y: number, z: number, w: number, h: number): boolean {
  const [dx, dy, dz] = [x - camera.x, y - camera.y, z - camera.z];
  const past = dx * grand.ex + dy * grand.ey + dz * grand.ez - grand.distance;
  if (past <= 0) return false;
  const length = Math.hypot(dx, dy, dz);
  // (A thing not far behind it is bent less.)
  imageOf(dx / length, dy / length, dz / length, past / (past + grand.distance));
  const depth = spot.x * camera.fx + spot.y * camera.fy + spot.z * camera.fz;
  if (depth < 0.02) return false;
  const sx = w / 2 + ((spot.x * camera.rx + spot.y * camera.ry + spot.z * camera.rz) / depth) * camera.focal;
  spot.y = h / 2 - ((spot.x * camera.ux + spot.y * camera.uy + spot.z * camera.uz) / depth) * camera.focal;
  spot.x = sx;
  return true;
}

/** Where the second picture of a thing that lies that way is seen, close in by the dark's edge, into `spot`; however faint. */
export function twinAt(x: number, y: number, z: number): void {
  const c = Math.min(1, Math.max(-1, x * grand.ex + y * grand.ey + z * grand.ez));
  const t = Math.max(1e-4, Math.sqrt((1 - c) / 2));
  const at = t * IMAGES;
  const k = at | 0;
  const f = at - k;
  const cos = twinC[k] + (twinC[k + 1] - twinC[k]) * f;
  const look = -(twinS[k] + (twinS[k + 1] - twinS[k]) * f) / (2 * t * Math.sqrt(Math.max(1e-9, 1 - t * t)));
  const hole = cos - look * c;
  spot.x = hole * grand.ex + look * x;
  spot.y = hole * grand.ey + look * y;
  spot.z = hole * grand.ez + look * z;
  spot.spread = -look;
}

/** Where its twin is seen, on the hole's other side: how bright (0 to 1) it is given back, 0 for none worth drawing. */
export function twinOf(x: number, y: number, z: number): number {
  const c = Math.min(1, Math.max(-1, x * grand.ex + y * grand.ey + z * grand.ez));
  const t = Math.max(1e-4, Math.sqrt((1 - c) / 2));
  const at = t * IMAGES;
  const k = at | 0;
  const f = at - k;
  const cos = twinC[k] + (twinC[k + 1] - twinC[k]) * f;
  const sin = twinS[k] + (twinS[k + 1] - twinS[k]) * f;
  // Fainter the farther it truly is from behind the hole, against how wide the hole bends.
  const wide = imageS[0] * 2.2 + 0.03;
  const bright = clamp01(1 - (2 * t) / wide);
  if (bright <= 0) return 0;
  const s = 2 * t * Math.sqrt(Math.max(1e-9, 1 - t * t));
  const look = -sin / s;
  const hole = cos - look * c;
  spot.x = hole * grand.ex + look * x;
  spot.y = hole * grand.ey + look * y;
  spot.z = hole * grand.ez + look * z;
  spot.spread = -look;
  return bright;
}

/** The sky one cell shows, for every other cell of every other row (as the glow and the clouds are drawn): a way, one long. */
export let skyX = new Float32Array(0);
export let skyY = new Float32Array(0);
export let skyZ = new Float32Array(0);
/** What the last `skyFrom` was worked out from (and whether there was one), and what this one is. */
const skyKept = new Uint8Array(1);
const skyLast = new Float64Array(18);
const skyKey = new Float64Array(18);
/** Cells across and down that are worked out exactly; those between are shared out. */
const GRID = 8;

/** Works out what every other cell of every other row (from the first; odd rows of those a cell on) shows; all noughts: the dark. */
export function skyFrom(camera: Camera, w: number, h: number): void {
  const across = (w + 1) >> 1;
  const down = (h + 1) >> 1;
  const size = across * down;
  if (skyX.length < size + 10) {
    [skyX, skyY, skyZ] = [new Float32Array(size + 10), new Float32Array(size + 10), new Float32Array(size + 10)];
    skyKept[0] = 0;
  }
  const { ex, ey, ez } = grand;
  const { focal } = camera;
  // The same view as the last time (nothing moved, nothing bent differently): the cells are as they were.
  const key = skyKey;
  key[0] = w;
  key[1] = h;
  key[2] = focal;
  key[3] = camera.fx;
  key[4] = camera.fy;
  key[5] = camera.fz;
  key[6] = camera.rx;
  key[7] = camera.ry;
  key[8] = camera.rz;
  key[9] = camera.ux;
  key[10] = camera.uy;
  key[11] = camera.uz;
  key[12] = ex;
  key[13] = ey;
  key[14] = ez;
  key[15] = epoch;
  key[16] = 0;
  key[17] = grand.edge;
  let same = skyKept[0] === 1;
  for (let k = 0; k < key.length && same; k += 1) same = key[k] === skyLast[k];
  if (same) {
    LAID.skyKept += 1;
    return;
  }
  LAID.sky += 1;
  layLooks();
  skyLast.set(key);
  skyKept[0] = 1;
  const one = (gx: number, gy: number, i: number): void => {
    const dx = gx * 2 + (gy & 1) - w / 2;
    const dy = gy * 2 - h / 2;
    let x = camera.fx * focal + camera.rx * dx - camera.ux * dy;
    let y = camera.fy * focal + camera.ry * dx - camera.uy * dy;
    let z = camera.fz * focal + camera.rz * dx - camera.uz * dy;
    const inv = 1 / Math.sqrt(x * x + y * y + z * z);
    x *= inv;
    y *= inv;
    z *= inv;
    const c = x * ex + y * ey + z * ez;
    const at = Math.sqrt(Math.max(0, (1 - c) / 2)) * LOOKS;
    const k = at | 0;
    // (On the dark's edge, no sharing out between a cell that shows sky and one that shows none.)
    const f = skyLook[k] === 0 || skyLook[k + 1] === 0 ? 0 : at - k;
    const look = skyLook[k] + (skyLook[k + 1] - skyLook[k]) * f;
    const hole = skyHole[k] + (skyHole[k + 1] - skyHole[k]) * f;
    skyX[i] = hole * ex + look * x;
    skyY[i] = hole * ey + look * y;
    skyZ[i] = hole * ez + look * z;
  };
  // The corners of blocks of them, shared out between; all of those near the hole, where the bend is sharp.
  const sharp = Math.cos(Math.min(Math.PI, grand.edge * 1.2 + 0.04));
  const near = (gx: number, gy: number): boolean => {
    const dx = gx * 2 - w / 2;
    const dy = gy * 2 - h / 2;
    const depth = focal * (camera.fx * ex + camera.fy * ey + camera.fz * ez) + dx * (camera.rx * ex + camera.ry * ey + camera.rz * ez) - dy * (camera.ux * ex + camera.uy * ey + camera.uz * ez);
    return depth > sharp * Math.sqrt(focal * focal + dx * dx + dy * dy);
  };
  // (Two kinds of row, a cell apart: each shared out among its own.)
  for (let gy0 = 0; gy0 < down; gy0 += GRID) {
    for (let gx0 = 0; gx0 < across; gx0 += GRID) {
      const gx1 = Math.min(across - 1, gx0 + GRID);
      const gy1 = Math.min(down, gy0 + GRID);
      const far = gx1 - gx0;
      if (far < GRID || gy1 - gy0 < GRID || near(gx0, gy0) || near(gx1, gy0) || near(gx0, gy1) || near(gx1, gy1) || near(gx0 + far / 2, gy0 + GRID / 2)) {
        const gxEnd = Math.min(across, gx0 + GRID);
        for (let gy = gy0; gy < gy1; gy += 1) {
          const row = gy * across;
          for (let gx = gx0; gx < gxEnd; gx += 1) one(gx, gy, row + gx);
        }
        continue;
      }
      for (let odd = 0; odd < 2; odd += 1) {
        // Its four corners, worked out in four spare places past the end.
        one(gx0, gy0 + odd, size);
        one(gx1, gy0 + odd, size + 1);
        one(gx0, gy0 + GRID + odd, size + 2);
        one(gx1, gy0 + GRID + odd, size + 3);
        for (let gy = gy0 + odd; gy < gy1; gy += 2) {
          const v = (gy - gy0 - odd) / GRID;
          let x = skyX[size] + (skyX[size + 2] - skyX[size]) * v;
          let y = skyY[size] + (skyY[size + 2] - skyY[size]) * v;
          let z = skyZ[size] + (skyZ[size + 2] - skyZ[size]) * v;
          const ax = (skyX[size + 1] + (skyX[size + 3] - skyX[size + 1]) * v - x) / GRID;
          const ay = (skyY[size + 1] + (skyY[size + 3] - skyY[size + 1]) * v - y) / GRID;
          const az = (skyZ[size + 1] + (skyZ[size + 3] - skyZ[size + 1]) * v - z) / GRID;
          for (let i = gy * across + gx0, end = i + GRID; i < end; i += 1) {
            skyX[i] = x;
            skyY[i] = y;
            skyZ[i] = z;
            x += ax;
            y += ay;
            z += az;
          }
        }
      }
    }
  }
}

/** A star's light, so drawn out: the more the bend spreads it, the more of it there is. */
export const drawnOut = (light: number, spread: number): number => Math.min(0.95, light * (1 + 0.45 * Math.min(6, Math.max(0, spread - 1))));

/** A far star seen through the bend, `spot` (with its spread): its cell, or the arc it is drawn out to; true if its middle is on the screen. */
export function arc(pixels: Uint32Array, w: number, h: number, sx: number, sy: number, spread: number, colour: number, black: number): void {
  const x = Math.floor(sx);
  const y = Math.floor(sy);
  if (x >= 0 && x < w && y >= 0 && y < h) pixels[y * w + x] = laidOn(pixels[y * w + x], colour);
  if (!(spread > 1.7) || !grand.front) return;
  const { hx, hy } = grand;
  const ox = sx - hx;
  const oy = sy - hy;
  const out = Math.sqrt(ox * ox + oy * oy);
  if (out < 3) return;
  const half = Math.min(spread * 1.3, out * 0.7, 44);
  const steps = Math.ceil(half);
  const c = Math.cos(1 / out);
  const s1 = Math.sin(1 / out);
  // (Its inks, the same both ways: each mixed once.)
  let inked = 0;
  for (let way = -1; way <= 1; way += 2) {
    const s = way * s1;
    let ax = ox;
    let ay = oy;
    for (let n = 1; n <= steps; n += 1) {
      const next = ax * c - ay * s;
      ay = ax * s + ay * c;
      ax = next;
      const px = Math.floor(hx + ax);
      const py = Math.floor(hy + ay);
      if (px < 0 || px >= w || py < 0 || py >= h) break;
      if (n > inked) {
        const k = n / (half + 1);
        arcInks[n] = overPage(black, colour, 1 - 0.85 * k * k);
        inked = n;
      }
      const i = py * w + px;
      pixels[i] = laidOn(pixels[i], arcInks[n]);
    }
  }
}
const arcInks = new Uint32Array(48);

/* ------------------------------------------------------------------------------------------------ the hole and its disc */

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16);
/** The plane the disc lies in: tipped this much from the galaxy's own. */
const TIP = 0.16;
const PX = Math.cos(0.7), PZ = Math.sin(0.7);
const QX = -Math.sin(0.7) * Math.cos(TIP), QY = Math.sin(TIP), QZ = Math.cos(0.7) * Math.cos(TIP);
const NX = -PZ * QY, NY = PZ * QX - PX * QZ, NZ = PX * QY;
export const GRAND_PLANE = { PX, PZ, QX, QY, QZ, NX, NY, NZ };

/** The disc's matter: bands from its inner edge out, each a ring of lighter and darker lengths, going round at its own pace. */
const BANDS = 128;
/** (The nearer in the closer together.) How far off a band is. */
const WIDE = Math.log(DISC_OUT / DISC_IN);
const bandRadius = (b: number): number => DISC_IN * Math.exp((WIDE * (b + 0.5)) / BANDS);
const ROUND = 1024;
let matter: Float32Array | null = null;
/** The brightest of its grains, and of the lanes they lie in (`wave`, times `fallen`), within `NEAR_BY` of a turn either way: what says that a stretch of the disc is empty without asking each cell of it (`emptyThere`). */
const NEAR_BY = 0.045;
const grainRoof = new Float32Array(BANDS * ROUND);
function mostAbout(from: Float32Array, to: Float32Array, long: number, back: number, on: number, first = 0, last = BANDS): void {
  for (let b = first; b < last; b += 1) {
    for (let a = 0; a < long; a += 1) {
      let most = 0;
      for (let k = -back; k <= on; k += 1) most = Math.max(most, from[b * long + ((a + k) & (long - 1))]);
      to[b * long + a] = most;
    }
  }
}
function matterOf(): Float32Array {
  if (matter !== null) return matter;
  const steps = matterSteps();
  let step = steps.next();
  while (step.done !== true) step = steps.next();
  return step.value;
}
/** The disc's matter made ahead of the first hole seen (NO HITCH). */
export function* matterSteps(): Steps<Float32Array> {
  if (matter !== null) return matter;
  const out = new Float32Array(BANDS * ROUND);
  let seed = 90210;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let b = 0; b < BANDS; b += 1) {
    if (b % 10 === 9) yield;
    const whole = 0.45 + 0.55 * random();
    const waves = Array.from({ length: 7 }, (_, n) => ({ many: Math.round(1 + n * n * 0.9 + random() * 3), at: random() * 6.283, much: 1 / (1 + n * 0.55) }));
    for (let a = 0; a < ROUND; a += 1) {
      let v = 0;
      for (const wave of waves) v += Math.sin((a / ROUND) * 6.28319 * wave.many + wave.at) * wave.much;
      out[b * ROUND + a] = whole * clamp01(0.55 + v * 0.22);
    }
  }
  // Each band a little of its neighbours, so they run into one another.
  for (let b = BANDS - 1; b > 0; b -= 1) for (let a = 0; a < ROUND; a += 1) out[b * ROUND + a] = out[b * ROUND + a] * 0.65 + out[(b - 1) * ROUND + a] * 0.35;
  yield;
  // And all of it grains and streaks, not a glow: lit ones, and gaps.
  for (let b = 0; b < BANDS; b += 1) {
    let g = random();
    const row = out.subarray(b * ROUND, (b + 1) * ROUND);
    const rough = 0.4 + 0.5 * clamp01((bandRadius(b) - 3) / 5);
    for (let a = 0; a < ROUND; a += 1) {
      if (random() < 0.22) g = random();
      row[a] *= 1 - rough + rough * 2.1 * g * g;
    }
  }
  // (A few bands at a time: in one go it would be a long picture again, NO HITCH.)
  for (let b = 0; b < BANDS; b += 8) {
    mostAbout(out, grainRoof, ROUND, 8, 9, b, b + 8);
    yield;
  }
  matter = out;
  return out;
}
/**
 * Where its matter lies: in lanes wound round it, close in; and farther out, where the disc frays, only along its arms, each
 * a stream of what it is drawing in (`./around.ts`), which runs on out to the sun it comes from. (Still: the matter goes
 * round through it.) How bright, by band and how far round.
 */
export const WIND = 1.7;
const WAVES = 256;
let wave = new Float32Array(BANDS * WAVES);
let laneRoof = new Float32Array(BANDS * WAVES);
let armsFor = '';
/** Those of the last holes drawn. */
const waves = new Map<string, [Float32Array<ArrayBuffer>, Float32Array<ArrayBuffer>]>();
const MOST_WAVES = 6;
/** The arms: how far round each would be at one radius off. */
export function setArms(arms: readonly number[]): void {
  const key = arms.map((a) => a.toFixed(3)).join();
  if (key === armsFor) return;
  armsFor = key;
  const kept = waves.get(key);
  if (kept !== undefined) {
    [wave, laneRoof] = kept;
    return;
  }
  wave = new Float32Array(BANDS * WAVES);
  if (waves.size >= MOST_WAVES) waves.clear();
  laneRoof = new Float32Array(BANDS * WAVES);
  waves.set(key, [wave, laneRoof]);
  for (let b = 0; b < BANDS; b += 1) armsBand(wave, b, arms);
  mostAbout(wave.map((v, n) => v * fallen[(n / WAVES) | 0]), laneRoof, WAVES, 2, 2);
}
const STRONG = [1, 0.85, 0.75];
/** One band of it. (A small plain loop of its own: NO HITCH, the first hole seen took 15 ms here.) */
function armsBand(into: Float32Array, b: number, arms: readonly number[]): void {
  const r = bandRadius(b);
  const deep = Math.log(r);
  const x = clamp01((r - 4) / 3.4);
  const frayed = x * x * (3 - 2 * x);
  for (let n = 0; n < WAVES; n += 1) {
    const turn = (n / WAVES) * Math.PI * 2;
    const wound = turn + WIND * deep;
    const lanes = Math.min(1.1, Math.max(0.12, 0.62 + 0.26 * Math.sin(2 * wound + 0.4) + 0.2 * Math.sin(3 * turn + 8 * deep + 1) + 0.14 * Math.sin(5 * wound + 5 * deep + 2)));
    let arm = 0;
    for (let k = 0; k < arms.length; k += 1) {
      const off = (wound - arms[k]) / (Math.PI * 2);
      const d = (off - Math.round(off)) * Math.PI * 2;
      // (Sharp on the side it leads with, ragged behind.)
      const broad = d > 0 ? 0.2 : 0.34 + 0.3 * frayed;
      arm = Math.max(arm, STRONG[k % 3] * Math.exp(-((d / broad) ** 2)));
    }
    into[b * WAVES + n] = lanes * (1 - frayed) * (0.75 + 0.35 * arm) + frayed * arm * (0.8 + 0.3 * lanes);
  }
}
const WAVE_STEP = WAVES / (Math.PI * 2);
const turned = new Float32Array(BANDS);
const fallen = new Float32Array(BANDS);
const speed = new Float32Array(BANDS);
for (let b = 0; b < BANDS; b += 1) {
  const r = bandRadius(b);
  fallen[b] = clamp01((r - DISC_IN) / 0.2) * (r < 3.4 ? 1 : (3.4 / r) ** 1.15) * clamp01((DISC_OUT - r) / 4) * 1.4;
  speed[b] = 0.75 * Math.sqrt(0.5 / (r - 1));
}

const SHADES = 48;
const shades = new Uint32Array(SHADES + 1);
/** The same outside the hole's shadow: no darker than the page, where there is one (`GrandLook.page`). */
const lights = new Uint32Array(SHADES + 1);
/** What a cell of matter that its dither leaves unlit is painted, by how bright the matter is: the page with a little of the matter's own shade. */
const veils = new Uint32Array(SHADES + 1);
const VEIL_SHADE = 0.16;
/**
 * HOT DISC (2026-12-24): how bright matter has to be to hide the sky behind it, cell by cell: none does at `HIDES_FROM`, all at `HIDES_ALL`, and between
 * them single cells give way, by a dither that keeps no step with the glow's (`BAYER`). So the disc thins out in dots: no line, no block.
 */
const HIDES_FROM = 0.04;
const HIDES_ALL = 0.35;
const VEIL = 64;
const VEILED_AT = Float32Array.from({ length: VEIL * VEIL }, (_, n) => {
  const slant = 0.06711056 * (n % VEIL) + 0.00583715 * Math.floor(n / VEIL);
  const part = (52.9829189 * (slant % 1)) % 1;
  // (Eased at both ends: the first cells to go are few, and the last.)
  return HIDES_FROM + (HIDES_ALL - HIDES_FROM) * (0.5 - Math.sin(Math.asin(1 - 2 * part) / 3));
});
/** And which matter it asks: up to three quarters of a band nearer or farther than its own (or a row and a half, where that is more: `loose`), cell by cell, so a bright grain's edge to the next band breaks up too. */
const ASKS = 1.5 * (WIDE / BANDS);
const VEILED_BY = Float32Array.from({ length: VEIL * VEIL }, (_, n) => ((0.7548777 * (n % VEIL) + 0.5698403 * Math.floor(n / VEIL)) % 1) - 0.5);

/** The same for a pair of cells in the matter with lanes, and what hides there: even steps along a row, each row begun by chance, since in step with `VEILED_AT` from row to row it wove a slant across the lanes. */
let lean = 7;
const LEANS_FROM = Float32Array.from({ length: 32 }, () => {
  lean = (Math.imul(lean, 1664525) + 1013904223) >>> 0;
  return lean / 4294967296;
});
const LEANS = Float32Array.from({ length: 1024 }, (_, n) => ((0.7548777 * (n & 31) + LEANS_FROM[n >> 5]) % 1) - 0.5);

/** A quick angle of (x, y), -pi to pi, to a thousandth. */
function turnOf(y: number, x: number): number {
  const ax = x < 0 ? -x : x;
  const ay = y < 0 ? -y : y;
  const big = ax > ay ? ax : ay;
  if (big === 0) return 0;
  const a = (ax > ay ? ay : ax) / big;
  const s = a * a;
  let r = ((-0.0464964749 * s + 0.15931422) * s - 0.327622764) * s * a + a;
  if (ay > ax) r = 1.57079637 - r;
  if (x < 0) r = 3.14159274 - r;
  return y < 0 ? -r : r;
}

export type GrandLook = { camera: Camera; clock: number; colour: number; white: number; black: number; light: number; /** Coming in, 0 to 1. */ part: number; /** How much of its detail (`CARE`; 1: all). */ share?: number; /** OMEGA's: the page behind the sky. Given: matter hides by degrees and in a dim ink of its own (`VEILED_AT`), never in black. */ page?: number; /** And the hole's own seed and how big it is beside the greatest (0 to 1), for its dark lanes (`LANES`). */ seed?: number; big?: number };

/** One line of sight worked out (`lineAt`): its path, whether it ends in the dark; and for its first and second crossing of the disc's plane, 1 / how far from the hole, how far round it, how bright for coming or going, and how far along. */
const ray = { path: 0, dark: false, u: [0, 0], turn: [0, 0], glow: [0, 0], round: [0, 0] };
/** What `lineAt` needs of the frame: the hole, the plane and the camera, in the camera's own ways. */
const view = { focal: 1, Ef: 0, Er: 0, Eu: 0, Nf: 0, Nr: 0, Nu: 0, Pf: 0, Pr: 0, Pu: 0, Qf: 0, Qr: 0, Qu: 0, Pe: 0, Qe: 0, tip: 1, side: 1 };

/**
 * The lines of sight the last picture laid, in the order it laid them (each: where it looked, and its `ray`). Where the view is
 * what it was (the camera, the hole, the paths: `tapeSame`), each is given back from here as it was worked out, not worked out
 * again: the matter goes round, but the lines of sight to it do not move.
 */
const TAPE = 12;
/** For the checks: how many lines of sight were worked out, and how many given back from the last picture's; and the same for `skyFrom`'s calls. */
export const LAID = { lines: 0, kept: 0, sky: 0, skyKept: 0 };
let tape = new Float64Array(TAPE * 4096);
let tapeN = 0;
let tapeAt = 0;
let tapeSame = false;
/** Whether this picture's lines are kept (only from the second of a view that is the same: a view that moves keeps nothing, and costs nothing). */
let tapeKeep = false;
let tapeHas = false;
const tapeKey = new Float64Array(19);
const tapeLast = new Float64Array(19);

/** The line of sight through (`dx`, `dy`) from the middle of the screen, into `ray` (from the last picture's, where it was laid the same). Not `whole`: a crossing that misses the disc says only how far off it is. */
function lineAt(dx: number, dy: number, whole = true): void {
  const o = tapeAt * TAPE;
  tapeAt += 1;
  if (tapeSame && tapeAt <= tapeN && tape[o] === dx && tape[o + 1] === dy) {
    ray.path = tape[o + 2];
    ray.dark = tape[o + 3] > 0;
    ray.u[0] = tape[o + 4];
    ray.turn[0] = tape[o + 5];
    ray.glow[0] = tape[o + 6];
    ray.round[0] = tape[o + 7];
    ray.u[1] = tape[o + 8];
    ray.turn[1] = tape[o + 9];
    ray.glow[1] = tape[o + 10];
    ray.round[1] = tape[o + 11];
    LAID.kept += 1;
    return;
  }
  LAID.lines += 1;
  lineFresh(dx, dy, whole);
  if (!tapeKeep) return;
  if (o + TAPE > tape.length) {
    const more = new Float64Array(tape.length * 2);
    more.set(tape);
    tape = more;
  }
  tape[o] = dx;
  tape[o + 1] = dy;
  tape[o + 2] = ray.path;
  tape[o + 3] = ray.dark ? 1 : 0;
  tape[o + 4] = ray.u[0];
  tape[o + 5] = ray.turn[0];
  tape[o + 6] = ray.glow[0];
  tape[o + 7] = ray.round[0];
  tape[o + 8] = ray.u[1];
  tape[o + 9] = ray.turn[1];
  tape[o + 10] = ray.glow[1];
  tape[o + 11] = ray.round[1];
  if (tapeAt > tapeN) tapeN = tapeAt;
}

/** The line of sight through (`dx`, `dy`) from the middle of the screen, worked out, into `ray`. */
function lineFresh(dx: number, dy: number, whole: boolean): void {
  const { focal, Pe, Qe, tip, side } = view;
  const inv = 1 / Math.sqrt(dx * dx + dy * dy + focal * focal);
  const c = (view.Ef * focal + view.Er * dx - view.Eu * dy) * inv;
  const t = Math.sqrt(c < 1 ? (1 - c) / 2 : 0);
  const at = t * LOOKS;
  const look = at | 0;
  const path = pathAt[look] + (pathAt[look + 1] - pathAt[look]) * (at - look);
  const pk = path >= PATHS - 1 ? PATHS - 2 : path | 0;
  const pf = path - pk;
  ray.path = path;
  ray.dark = skyLook[look] === 0;
  const s = 2 * t * Math.sqrt(1 - t * t) + 1e-9;
  const nd = (view.Nf * focal + view.Nr * dx - view.Nu * dy) * inv;
  const pd = (view.Pf * focal + view.Pr * dx - view.Pu * dy) * inv;
  const qd = (view.Qf * focal + view.Qr * dx - view.Qu * dy) * inv;
  let sine = 0;
  let cosine = 0;
  let turnedYet = false;
  // How far round the hole this line first crosses the disc's plane (and again half way round from there).
  let round = turnOf(side * tip * s, side * (nd - tip * c));
  if (round < 0) round += Math.PI;
  for (let hit = 0; hit < 2; hit += 1, round += Math.PI) {
    const step = round / STEP;
    const sk = step >= STEPS ? STEPS - 1 : step | 0;
    const sf = step - sk;
    const i = pk * (STEPS + 1) + sk;
    const u0 = along[i] + (along[i + 1] - along[i]) * sf;
    const u1 = along[i + STEPS + 1] + (along[i + STEPS + 2] - along[i + STEPS + 1]) * sf;
    ray.round[hit] = round;
    // (Between a path that falls in and one that does not, the nearer of the two.)
    const u = u0 > 1 !== u1 > 1 ? (pf < 0.5 ? u0 : u1) : u0 + (u1 - u0) * pf;
    ray.u[hit] = u < 1.2 ? u : 1.2;
    if (!whole && (ray.u[hit] <= UOUT || ray.u[hit] >= UIN)) continue;
    // (The second crossing's sine and cosine are the first's turned half way round.)
    if (hit === 0 || !turnedYet) {
      sine = Math.sin(round);
      cosine = Math.cos(round);
      turnedYet = true;
    } else {
      sine = -sine;
      cosine = -cosine;
    }
    const k = sine / s;
    const l = cosine + c * k;
    const p = k * pd - l * Pe;
    const q = k * qd - l * Qe;
    ray.turn[hit] = turnOf(q, p);
    const b = ray.u[hit] >= UIN ? 0 : bandOfU[((Math.max(UOUT, ray.u[hit]) - UOUT) * U_STEP) | 0];
    const g = 1 + speed[Math.min(BANDS - 1, b | 0)] * (q * Pe - p * Qe);
    // (Its second picture, thin along the dark: faint, so it is never taken for a rim.)
    ray.glow[hit] = g * g * (hit === 0 ? 0.95 : 0.45);
  }
}

const UIN = 1 / DISC_IN;
const UOUT = 1 / DISC_OUT;
/** By 1 / how far from the hole, from the disc's outer edge in: which band (in so many steps). */
const BY_U = 1024;
const bandOfU = new Uint8Array(BY_U + 1);
for (let n = 0; n <= BY_U; n += 1) bandOfU[n] = Math.min(BANDS - 1, Math.max(0, Math.floor((BANDS * Math.log(1 / (UOUT + ((UIN - UOUT) * n) / BY_U) / DISC_IN)) / WIDE)));
const U_STEP = BY_U / (UIN - UOUT);
const TURN_STEP = ROUND / (Math.PI * 2);

/** Matter thinner than this does not show. */
const THIN = 0.1;
/** How bright the disc's matter is there. */
function matterAt(noise: Float32Array, u: number, turn: number, glow: number): number {
  const band = bandOfU[((u - UOUT) * U_STEP) | 0];
  const a = turn * TURN_STEP + ROUND * 4 - turned[band];
  const n = a | 0;
  const f = a - n;
  const row = band * ROUND;
  const one = noise[row + (n & (ROUND - 1))];
  const lit = fallen[band] * wave[band * WAVES + ((((turn + Math.PI * 4) * WAVE_STEP) | 0) & (WAVES - 1))] * (one + (noise[row + ((n + 1) & (ROUND - 1))] - one) * f) * glow - THIN;
  return lit > 0 ? lit : 0;
}

/**
 * DARK LANES (HOT DISC 2, 2026-12-24; Luke: "you are correct about the contrast, try to keep that mindset and re introduce it artistically where possible"):
 * cooler, thicker strands lie between the hot ones and in front of them, drawn out by the turning into long thin lanes along the way round. Each lies in one
 * ring of a few bands and goes round with it, whole, at the pace of the matter there, for as long as the hole is there; so what one cell asks is one number
 * out of a table (`strandsOf`), made once by the hole's seed. Over 0: how thick the lane is; under 0: beside a lane, where the bright streaks stand.
 * A smaller hole has fewer. `deep`: how strongly they show.
 */
export const LANES = { on: true, deep: 1 };
/** Their ink in the last picture, 0 where there were none: what lights the faint and the empty (`bloom.ts`) leaves it, as it leaves the hole. */
export const LANE_INK = { is: 0 };
/** Matter thinner than `from` (its lane's light, without its grains) holds none; from `from` + 1 / `rise` on they are whole. The side that comes toward us is the brighter, so they are strongest there. */
const LANE = { from: 0.08, rise: 3.6, /** How much of the page is left in one, and how much of the matter's own shade is in it. */ page: 0.3, ember: 0.03, /** How much of a lane its brightest grains shine through. */ shine: 0.6, /** And how much brighter the matter beside one is, by how much it comes toward us. */ lit: 2.8 };
/** Their rings: how many bands each has, from the disc's inner edge out; past the last there are none. */
const RINGS = [9, 10, 12, 13, 15, 13];
const ringOf = new Uint8Array(BANDS).fill(RINGS.length);
/** How many bands have lanes (and the next two, which may ask one of them: `VEILED_BY`). */
const LANED = 2 + RINGS.reduce((a, b) => a + b, 0);
RINGS.reduce((from, many, n) => ringOf.fill(n, from, from + many) && from + many, 0);
const ringSpeed = Float64Array.from(RINGS, (many, n) => (DISC_IN / bandRadius(ringOf.indexOf(n) + many / 2 - 0.5)) ** 1.5);
/** How far round each band's lanes are, in this picture. */
const strandTurned = new Float32Array(BANDS);
const strandTables = new Map<string, Int8Array<ArrayBuffer>>();
const NO_STRANDS = new Int8Array(0);
let strands = NO_STRANDS;
function strandsOf(seed: number, big: number): Int8Array<ArrayBuffer> {
  const key = `${seed}/${big}`;
  const kept = strandTables.get(key);
  if (kept !== undefined) return kept;
  if (strandTables.size >= MOST_WAVES) strandTables.clear();
  const out = new Int8Array(BANDS * ROUND);
  strandTables.set(key, out);
  let dice = (Math.imul(seed | 0, 2654435761) ^ 0x5bd1e995) >>> 0;
  const random = (): number => {
    dice = (Math.imul(dice, 1664525) + 1013904223) >>> 0;
    return dice / 4294967296;
  };
  let from = 0;
  RINGS.forEach((many, n) => {
    const far = n / RINGS.length;
    // (Tight and many close to the hole, loose and few farther out; lengths of it as laid end to end, short ones and long.)
    let left = 26 * Math.min(0.72, (1 - far) ** 1.6) * big * (many / 10) * (0.85 + 0.3 * random());
    const turn = random();
    const step = random();
    for (let k = 0; left > 0; k += 1) {
      const half = random() < 0.45 ? 0.1 + 0.2 * random() : 0.4 + 0.85 * random() ** 1.5;
      left -= 2 * half;
      // (Each begins well away from the last, round and across: by chance they would lie on one another in one broad band.)
      const middle = ((turn + 0.618034 * k + 0.08 * random()) % 1) * Math.PI * 2;
      const across = (step + 0.381966 * k + 0.15 * random()) % 1;
      // Never broader than a third of its ring, and of uneven width: it swells and thins as it goes (`swell`).
      const wide = Math.min(many / 6.5, 1.7 - 0.9 * far) * (0.55 + 0.45 * random());
      const beat = [2 + 3 * random(), 5 + 4 * random(), random() * 6.28, random() * 6.28];
      // It crosses its ring at a flat angle, some more than others, so it meets the next; and it sways.
      const lean = (random() - 0.5) * (many - 2) * Math.min(1, 0.35 + half);
      const at = from + many / 2 + (across - 0.5) * (many - 2 - Math.abs(lean));
      const sway = (0.2 + 0.8 * random()) * Math.min(1, 2 * half);
      const phase = random() * 6.28;
      // The long ones split in two and close again; and here and there the bright runs through.
      const eye = half > 0.4 && random() < 0.75 ? { at: -0.75 + 0.9 * random(), long: 0.35 + 0.4 * random(), apart: 1.2 + 1.3 * random() } : null;
      const gap = half > 0.4 ? { at: -0.6 + 1.2 * random(), long: 0.05 + 0.08 * random() } : null;
      // Where it begins to come apart in dots: the farther out, the sooner.
      const whole = 0.55 - 0.45 * far;
      const steps = Math.ceil(half * TURN_STEP);
      for (let a = -steps; a <= steps; a += 1) {
        const t = a / steps;
        const swell = 0.68 + 0.22 * Math.sin(beat[0] * t * 2 + beat[2]) + 0.1 * Math.sin(beat[1] * t * 2 + beat[3]);
        const broad = wide * swell * (1 - t * t) ** 0.5;
        const end = clamp01((1 - Math.abs(t)) / (1 - whole));
        const through = gap === null ? 1 : clamp01(Math.abs(t - gap.at) / gap.long - 0.4);
        const full = end * (0.35 + 0.65 * end) * through * (0.75 + 0.4 * swell);
        const spine = at + lean * t * 0.5 + sway * Math.sin(3 * t + phase);
        const part = eye === null ? -1 : (t - eye.at) / eye.long;
        const open = eye !== null && part > 0 && part < 1 ? eye.apart * Math.sin(part * Math.PI) ** 0.7 : 0;
        const column = (Math.round(middle * TURN_STEP) + a + ROUND * 2) & (ROUND - 1);
        for (let b = from; b < from + many; b += 1) {
          const away = b + 0.5 - spine;
          const off = Math.min(Math.abs(away - open), Math.abs(away + open)) - broad * (open > 0 ? 0.75 : 1);
          const dark = clamp01(0.75 - 0.9 * off) * Math.min(1, (2.4 - far) * full);
          const i = b * ROUND + column;
          if (dark > 0.02) out[i] = Math.max(out[i], Math.round(127 * dark));
          // (Bright on the one side, toward the hole.)
          else if (out[i] <= 0 && away < 0 && off < 2.6) out[i] = Math.min(out[i], -Math.round(127 * (1 - far) * Math.min(1, full) * Math.min(1, (2.6 - off) / 1.6)));
        }
      }
    }
    from += many;
  });
  return out;
}
/** How much matter that glows so for its going comes toward us: what goes away gains nothing beside a lane. */
const comes = (glow: number): number => (glow > 0.4 ? glow - 0.4 : 0);
/** By what the table says, from -128: how dark a lane is (`LANES.deep` in it), and how much brighter the matter beside one. */
const darkBy = new Float64Array(256);
const litBy = new Float64Array(256);
/** How dark a lane is there (under 0: how near one it is), 1 at the most. */
function strandAt(u: number, turn: number, glow: number): number {
  const band = bandOfU[((u - UOUT) * U_STEP) | 0];
  const s = strands[band * ROUND + (((turn * TURN_STEP + ROUND * 4 - strandTurned[band]) | 0) & (ROUND - 1))];
  if (s === 0) return 0;
  const thick = (fallen[band] * wave[band * WAVES + ((((turn + Math.PI * 4) * WAVE_STEP) | 0) & (WAVES - 1))] * glow - LANE.from) * LANE.rise;
  return thick <= 0 ? 0 : ((thick < 1 ? thick : 1) * s * LANES.deep) / 127;
}
/** Which cells of a lane so dark are in it: by the dither of what hides (`VEILED_AT`, from `HIDES_FROM` over `HIDES_ALL` - `HIDES_FROM`), so that one table does for both. */
const REACH = HIDES_ALL - HIDES_FROM;
/** Whether a cell is in one: asked up to three quarters of a band (or a row and a half: `loose`) to either side, as what hides is (`VEILED_BY`), so that no edge of a lane runs straight. */
function inLane(x: number, y: number, u: number, turn: number, glow: number, loose: number, bright: number): boolean {
  const at = (y & (VEIL - 1)) * VEIL + (x & (VEIL - 1));
  const by = u * (1 + VEILED_BY[at] * loose);
  return by > UOUT && by < UIN && HIDES_FROM + REACH * (strandAt(by, turn, glow) - LANE.shine * bright) > VEILED_AT[at];
}

/** Matter no brighter than this leaves no cell lit and hides nothing: the dither's lowest step (`BAYER`), and less than `HIDES_FROM`. */
const NOTHING = 0.028;
/** Whether the disc is empty all through a stretch: from `uLow` to `uHigh` off, within `half` of `turn`, `glow` at the most. (Said only where it is sure.) */
function emptyThere(uLow: number, uHigh: number, turn: number, half: number, glow: number): boolean {
  if (uHigh <= UOUT || uLow >= UIN) return true;
  if (half > NEAR_BY) return false;
  const last = bandOfU[uLow <= UOUT ? 0 : Math.max(0, (((uLow - UOUT) * U_STEP) | 0) - 1)];
  const lane = (((turn + Math.PI * 4) * WAVE_STEP) | 0) & (WAVES - 1);
  const grain = turn * TURN_STEP + ROUND * 4;
  const enough = (NOTHING + THIN) / (glow * 1.001);
  // (A lane shows where the matter could glow so, whether its grains do or not.)
  const lanes = strands.length > 0 ? (NOTHING + THIN) / LANE.from : 0;
  for (let b = bandOfU[uHigh >= UIN ? BY_U : Math.min(BY_U, (((uHigh - UOUT) * U_STEP) | 0) + 1)]; b <= last; b += 1) {
    if (laneRoof[b * WAVES + lane] * Math.max(b < LANED ? lanes : 0, grainRoof[b * ROUND + (((grain - turned[b]) | 0) & (ROUND - 1))]) > enough) return false;
  }
  return true;
}

/** How the hiding comes in from the disc's inner rim: whole at 3.1. */
const RIM = 1 / (UIN - 1 / 3.1);

/**
 * The cells of one block that their dither left unlit with matter over them, still to be asked whether they hide. A pair of cells (and the pair under it) each:
 * where, and which of its four (1 and 2, under them 4 and 8); and 1 / how far off, how that goes on to the next cell, how far round, how bright for its going, how far off goes on to the row below.
 * (Kept here and asked together, in numbers alone: handed over one by one they cost as much again as all the disc.)
 */
const ASK_AT = 3;
const ASK_OF = 5;
const askAt = new Int32Array(ASK_AT * 80);
const askOf = new Float64Array(ASK_OF * 80);
/** The cells that hide (`VEILED_AT`), in the matter's dim ink; whether any did. */
function layVeils(pixels: Uint32Array, w: number, noise: Float32Array, asked: number, loose: number): boolean {
  let any = false;
  for (let n = 0; n < asked; n += 1) {
    const of = n * ASK_OF;
    const turn = askOf[of + 2];
    const glow = askOf[of + 3];
    const lane = (((turn + Math.PI * 4) * WAVE_STEP) | 0) & (WAVES - 1);
    const grain = turn * TURN_STEP + ROUND * 4;
    for (let open = askAt[n * ASK_AT + 2], k = 0; open > 0; open >>= 1, k += 1) {
      if ((open & 1) === 0) continue;
      const x = askAt[n * ASK_AT] + (k & 1);
      const y = askAt[n * ASK_AT + 1] + (k >> 1);
      const at = (y & (VEIL - 1)) * VEIL + (x & (VEIL - 1));
      const u = askOf[of] + ((k & 1) === 0 ? 0 : askOf[of + 1]) + (k < 2 ? 0 : askOf[of + 4]);
      const by = u * (1 + VEILED_BY[at] * loose);
      // (As `matterAt` has it; how far round is the same for all four.)
      const band = bandOfU[((by < UOUT ? 0 : by > UIN ? UIN - UOUT : by - UOUT) * U_STEP) | 0];
      const a = grain - turned[band];
      const g = a | 0;
      const row = band * ROUND;
      const one = noise[row + (g & (ROUND - 1))];
      const bright = fallen[band] * wave[band * WAVES + lane] * (one + (noise[row + ((g + 1) & (ROUND - 1))] - one) * (a - g)) * glow - THIN;
      // (Its inner rim, where it begins all at once beside the open sky, hides little yet.)
      const rim = (UIN - u) * RIM;
      if (bright <= HIDES_FROM || (rim < 1 ? bright * rim : bright) <= VEILED_AT[at]) continue;
      pixels[y * w + x] = veils[bright >= 1 ? SHADES : (bright * SHADES) | 0];
      any = true;
    }
  }
  return any;
}

/** The lines of sight worked out at every `BLOCK`th cell of this row of blocks and the next: 15 numbers each. */
const BLOCK = 8;
const NODE = 10;
let nodes = new Float32Array(0);

/** Draws the hole `setGrand` took, over `pixels`: the dark, and the matter round it (nothing else: it is seen by what it bends). `ink` gets every colour it put down. */
export function drawGrand(pixels: Uint32Array, w: number, h: number, look: GrandLook, ink?: Set<number>): void {
  const { camera, colour, white, black, page } = look;
  const veiled = page !== undefined;
  const { focal } = camera;
  layLooks();
  // (Two rows at a time; and what is worked out cell by cell, four cells.)
  const coarse = (look.share ?? 1) < CARE.coarse;
  // (And with still less of it: four cells across share each look at the matter.)
  const wide = coarse && (look.share ?? 1) < CARE.coarser;
  // Coming in or going: the cells it has so far, two by two.
  const { part } = look;
  const held = part < 1;
  const shown = (x: number, y: number): boolean => !held || BAYER[((x >> 1) & 3) + (((y >> 1) & 3) << 2)] <= part;
  const noise = matterOf();
  for (let n = 0; n <= SHADES; n += 1) {
    // (The realm's pulse warms its matter.)
    const k = Math.min(1, (n / SHADES) * (1 + 0.35 * clamp01(look.light)));
    shades[n] = k < 0.55 ? mix(black, colour, 0.22 + (k / 0.55) * 0.78) : mix(colour, white, ((k - 0.55) / 0.45) * 0.6);
    ink?.add(shades[n]);
    lights[n] = veiled ? onPage(shades[n], page) : shades[n];
    if (!veiled) continue;
    veils[n] = onPage(mix(page, shades[n], VEIL_SHADE), page);
    ink?.add(lights[n]);
    ink?.add(veils[n]);
  }
  ink?.add(black);
  for (let b = 0; b < BANDS; b += 1) {
    const r = bandRadius(b);
    turned[b] = (((look.clock * 1.1 * (DISC_IN / r) ** 1.5) / 6.28319) % 1) * ROUND;
  }
  // Its dark lanes, each ring of them going round at its own pace; and their ink: the page's deepest, with a breath of the matter's shade, never black.
  strands = veiled && LANES.on && look.seed !== undefined ? strandsOf(look.seed, look.big ?? 1) : NO_STRANDS;
  const deep = veiled ? mix(mix(black, page, LANE.page), shades[SHADES >> 1], LANE.ember) : black;
  if (strands.length > 0) {
    ink?.add(deep);
    for (let n = -127; n <= 127; n += 1) {
      darkBy[n + 128] = (Math.max(0, n) * LANES.deep * REACH) / 127;
      litBy[n + 128] = (Math.max(0, -n) * LANES.deep * LANE.lit) / 127;
    }
    LANE_INK.is = deep;
    for (let b = 0; b < BANDS; b += 1) strandTurned[b] = ringOf[b] === RINGS.length ? 0 : (((look.clock * 1.1 * ringSpeed[ringOf[b]]) / 6.28319) % 1) * ROUND;
  }
  const { ex, ey, ez } = grand;
  // Which side of the disc's plane the hole is seen from.
  let tip = NX * ex + NY * ey + NZ * ez;
  if (Math.abs(tip) < 1e-3) tip = tip < 0 ? -1e-3 : 1e-3;
  view.focal = focal;
  view.tip = tip;
  view.side = tip < 0 ? -1 : 1;
  view.Pe = PX * ex + PZ * ez;
  view.Qe = QX * ex + QY * ey + QZ * ez;
  view.Pf = PX * camera.fx + PZ * camera.fz;
  view.Pr = PX * camera.rx + PZ * camera.rz;
  view.Pu = PX * camera.ux + PZ * camera.uz;
  view.Qf = QX * camera.fx + QY * camera.fy + QZ * camera.fz;
  view.Qr = QX * camera.rx + QY * camera.ry + QZ * camera.rz;
  view.Qu = QX * camera.ux + QY * camera.uy + QZ * camera.uz;
  view.Nf = NX * camera.fx + NY * camera.fy + NZ * camera.fz;
  view.Nr = NX * camera.rx + NY * camera.ry + NZ * camera.rz;
  view.Nu = NX * camera.ux + NY * camera.uy + NZ * camera.uz;
  view.Ef = ex * camera.fx + ey * camera.fy + ez * camera.fz;
  view.Er = ex * camera.rx + ey * camera.ry + ez * camera.rz;
  view.Eu = ex * camera.ux + ey * camera.uy + ez * camera.uz;
  // The lines of sight are what the last picture's were if nothing they come from has moved.
  const tk = tapeKey;
  tk[0] = view.focal;
  tk[1] = view.Ef;
  tk[2] = view.Er;
  tk[3] = view.Eu;
  tk[4] = view.Nf;
  tk[5] = view.Nr;
  tk[6] = view.Nu;
  tk[7] = view.Pf;
  tk[8] = view.Pr;
  tk[9] = view.Pu;
  tk[10] = view.Qf;
  tk[11] = view.Qr;
  tk[12] = view.Qu;
  tk[13] = view.Pe;
  tk[14] = view.Qe;
  tk[15] = view.tip;
  tk[16] = view.side;
  tk[17] = epoch;
  tk[18] = coarse ? 1 : 0;
  let still = tapeHas;
  for (let k = 0; k < tk.length && still; k += 1) still = tk[k] === tapeLast[k];
  // (Seen twice in a row: kept from then; a third time: given back.)
  tapeSame = still && tapeN > 0;
  tapeKeep = still;
  if (!still) {
    tapeLast.set(tk);
    tapeHas = true;
    tapeN = 0;
  }
  tapeAt = 0;
  // (Behind you or well aside, not a line of sight on the screen comes near its disc: `grandReach`'s measure of it.)
  if (clearWithin(camera, w, h, 24) > DISC_OUT * 1.12 + 1) return;
  const reach = grandReach(focal);
  const whole = reach === Infinity || !grand.front;
  const x0 = whole ? 0 : Math.max(0, Math.floor(grand.hx - reach));
  const x1 = whole ? w - 1 : Math.min(w - 1, Math.ceil(grand.hx + reach));
  const y0 = whole ? 0 : Math.max(0, Math.floor(grand.hy - reach));
  const y1 = whole ? h - 1 : Math.min(h - 1, Math.ceil(grand.hy + reach));
  if (x1 < x0 || y1 < y0) return;
  const cols = Math.ceil((x1 - x0 + 1) / BLOCK);
  const rows = Math.ceil((y1 - y0 + 1) / BLOCK);
  const stride = (cols + 1) * NODE;
  const spare = stride * 2;
  if (nodes.length < spare + NODE * 9) nodes = new Float32Array(spare + NODE * 9);
  const fillRow = (to: number, dy: number): void => {
    for (let c = 0; c <= cols; c += 1) node(to + c * NODE, x0 + c * BLOCK + 0.5 - w / 2, dy);
  };
  /** One corner worked out, into its place among `nodes`. */
  const node = (i: number, dx: number, dy: number): void => {
    lineAt(dx, dy);
    {
      nodes[i] = ray.path;
      nodes[i + 1] = ray.dark ? 1 : 0;
      for (let hit = 0; hit < 2; hit += 1) {
        nodes[i + 2 + hit * 4] = ray.u[hit];
        nodes[i + 3 + hit * 4] = ray.turn[hit];
        nodes[i + 4 + hit * 4] = ray.glow[hit];
        nodes[i + 5 + hit * 4] = ray.round[hit];
      }
    }
  };
  /** One cell, worked out by itself. */
  const exactly = (x: number, y: number, kept = -1): void => {
    if (kept < 0) lineAt(x + 0.5 - w / 2, y + 0.5 - h / 2, false);
    else {
      // (A corner of the block: the line of sight is there already.)
      ray.path = nodes[kept];
      ray.dark = nodes[kept + 1] > 0;
      for (let hit = 0; hit < 2; hit += 1) {
        ray.u[hit] = nodes[kept + 2 + hit * 4];
        ray.turn[hit] = nodes[kept + 3 + hit * 4];
        ray.glow[hit] = nodes[kept + 4 + hit * 4];
        ray.round[hit] = nodes[kept + 5 + hit * 4];
      }
    }
    cellOf(x, y);
    if (!coarse) return;
    if (x < x1) cellOf(x + 1, y);
    if (y < y1) cellOf(x, y + 1);
    if (x < x1 && y < y1) cellOf(x + 1, y + 1);
  };
  const cellOf = (x: number, y: number): void => {
    if (!shown(x, y)) return;
    const table = ray.dark ? shades : lights;
    const thins = veiled && !ray.dark;
    for (let hit = 0; hit < 2; hit += 1) {
      const u = ray.u[hit];
      if (u <= UOUT || u >= UIN) continue;
      let bright = matterAt(noise, u, ray.turn[hit], ray.glow[hit]);
      const strand = thins && strands.length > 0 ? strandAt(u, ray.turn[hit], ray.glow[hit]) : 0;
      if (strand !== 0 && inLane(x, y, u, ray.turn[hit], ray.glow[hit], ASKS, bright)) {
        pixels[y * w + x] = deep;
        return;
      }
      if (strand < 0) bright *= 1 - LANE.lit * comes(ray.glow[hit]) * strand;
      if (bright > BAYER[(x & 3) + ((y & 3) << 2)] * 0.9) {
        pixels[y * w + x] = table[bright >= 1 ? SHADES : (bright * SHADES) | 0];
        return;
      }
      if (thins && bright > HIDES_FROM) {
        askAt[0] = x;
        askAt[1] = y;
        askAt[2] = 1;
        askOf[0] = u;
        askOf[2] = ray.turn[hit];
        askOf[3] = ray.glow[hit];
        if (layVeils(pixels, w, noise, 1, ASKS)) return;
      }
      if (bright > SOLID) {
        if (!thins) pixels[y * w + x] = black;
        return;
      }
    }
    if (ray.dark) pixels[y * w + x] = black;
  };
  /** The cells of a block that meets the disc, its crossings in `share`, two by two. (By itself, and `layFours`: in one piece with `block` it is too much for the browser to put `matterAt` in its place, and every number handed over is a scrap to be swept up.) */
  const layPairs = (bx: number, by: number, size: number, hits: number, dark: boolean): void => {
    const xEnd = Math.min(x1, bx + size - 1);
    const yEnd = Math.min(y1, by + size - 1);
    const table = dark ? shades : lights;
    const thins = veiled && !dark;
    const laned = thins && strands.length > 0;
    // (How far on the row below looks, for what hides there.)
    const uDown = (share[2] + share[3] * 0.5) / size;
    const vDown = (share[14] + share[15] * 0.5) / size;
    const loose = Math.max(ASKS, (hits & 1) !== 0 ? (3 * Math.abs(uDown)) / Math.max(UOUT, share[0]) : 0, (hits & 2) !== 0 ? (3 * Math.abs(vDown)) / Math.max(UOUT, share[12]) : 0);
    // (A third of a row and a half is enough for the lanes: more dissolves them where the disc is seen so flat that they are a cell or two wide.)
    const leaning = coarse ? loose : Math.max(ASKS, 0.35 * loose);
    let asked = 0;
    for (let y = by; y <= yEnd; y += coarse ? 2 : 1) {
      const v = (y - by) / size;
      let i = y * w + bx;
      const rowAt = (y & (VEIL - 1)) * VEIL;
      const bayerRow = (y & 3) << 2;
      const under = coarse && y < yEnd ? ((y + 1) & 3) << 2 : -1;
      let u0 = 0, us = 0, t0 = 0, ts = 0, g0 = 0, gs = 0, v0 = 0, vs = 0, q0 = 0, qs = 0, k0 = 0, ks = 0;
      if ((hits & 1) !== 0) {
        u0 = share[0] + share[2] * v;
        us = (share[1] + share[3] * v - u0) / size;
        t0 = share[4] + share[6] * v;
        ts = (share[5] + share[7] * v - t0) / size;
        g0 = share[8] + share[10] * v;
        gs = (share[9] + share[11] * v - g0) / size;
      }
      if ((hits & 2) !== 0) {
        v0 = share[12] + share[14] * v;
        vs = (share[13] + share[15] * v - v0) / size;
        q0 = share[16] + share[18] * v;
        qs = (share[17] + share[19] * v - q0) / size;
        k0 = share[20] + share[22] * v;
        ks = (share[21] + share[23] * v - k0) / size;
      }
      us *= 2;
      ts *= 2;
      gs *= 2;
      vs *= 2;
      qs *= 2;
      ks *= 2;
      // Two cells at a time: the same matter, each with its own dither.
      const cells = under >= 0 ? 4 : 2;
      const all = (1 << cells) - 1;
      for (let x = bx; x <= xEnd; x += 2, i += 2, u0 += us, t0 += ts, g0 += gs, v0 += vs, q0 += qs, k0 += ks) {
        const threshold = BAYER[(x & 3) + bayerRow] * 0.9;
        const nextly = BAYER[((x + 1) & 3) + bayerRow] * 0.9;
        // What lies in a dark lane is the lane's; the matter beside one burns brighter. (Out of the numbers the matter is made of, asked once for both: `matterAt`, `strandAt`.)
        let shut = 0;
        let near = 0;
        let bright = 0;
        // (The band a little nearer or farther that this pair asks, and where in it.)
        let own = -1;
        let grain = 0;
        let lane = 0;
        if (u0 > UOUT && u0 < UIN) {
          if (!laned) bright = matterAt(noise, u0, t0, g0);
          else {
            const band = bandOfU[((u0 - UOUT) * U_STEP) | 0];
            grain = t0 * TURN_STEP + ROUND * 4;
            lane = (((t0 + Math.PI * 4) * WAVE_STEP) | 0) & (WAVES - 1);
            const matter = fallen[band] * wave[band * WAVES + lane] * g0;
            if (matter > THIN) {
              const a = grain - turned[band];
              const n = a | 0;
              const row = band * ROUND;
              const one = noise[row + (n & (ROUND - 1))];
              bright = matter * (one + (noise[row + ((n + 1) & (ROUND - 1))] - one) * (a - n)) - THIN;
              if (bright < 0) bright = 0;
            }
            if (matter > LANE.from) {
              // (Asked a little nearer or farther than it is (`LEANS`): no edge of a lane runs straight. Without a question more than it takes: whether a lane is here, beside or neither is three ways to guess wrong.)
              const at = rowAt + (x & (VEIL - 1));
              const after = rowAt + ((x + 1) & (VEIL - 1));
              const by = (u0 * (1 + LEANS[((y & 31) << 5) + ((x >> 1) & 31)] * leaning) - UOUT) * U_STEP;
              own = bandOfU[by < 0 ? 0 : by > BY_U ? BY_U : by | 0];
              // (Past the last ring there are none.)
              if (band < LANED) {
                near = strands[own * ROUND + (((grain - strandTurned[own]) | 0) & (ROUND - 1))];
                const thick = (matter - LANE.from) * LANE.rise;
                const held = thick < 1 ? thick : 1;
                bright *= 1 + held * comes(g0) * litBy[near + 128];
                const dark = held * darkBy[near + 128] - LANE.shine * REACH * bright + HIDES_FROM;
                if (dark > VEILED_AT[at]) shut = 1;
                if (dark > VEILED_AT[after] && x < xEnd) shut |= 2;
                if (under >= 0) {
                  const low = ((y + 1) & (VEIL - 1)) * VEIL;
                  const lowBy = ((u0 + uDown) * (1 + LEANS[(((y + 1) & 31) << 5) + ((x >> 1) & 31)] * leaning) - UOUT) * U_STEP;
                  const next = bandOfU[lowBy < 0 ? 0 : lowBy > BY_U ? BY_U : lowBy | 0];
                  const deeper = held * darkBy[strands[next * ROUND + (((grain - strandTurned[next]) | 0) & (ROUND - 1))] + 128] - LANE.shine * REACH * bright + HIDES_FROM;
                  if (deeper > VEILED_AT[low + (x & (VEIL - 1))]) shut |= 4;
                  if (deeper > VEILED_AT[low + ((x + 1) & (VEIL - 1))] && x < xEnd) shut |= 8;
                }
              }
            }
            if (shut !== 0) {
              for (let k = 0; k < cells; k += 1) if ((shut & (1 << k)) !== 0) {
                if (shown(x + (k & 1), y + (k >> 1))) pixels[i + (k & 1) + (k < 2 ? 0 : w)] = deep;
              }
              if (shut === all) continue;
            }
          }
        }
        let solid = dark || bright > SOLID;
        const front = bright;
        if (bright <= SOLID && (bright <= threshold || bright <= nextly) && v0 > UOUT && v0 < UIN) {
          bright = matterAt(noise, v0, q0, k0);
          if (bright > SOLID) solid = true;
          if (laned && near === 0 && bright > front) {
            const strand = strandAt(v0, q0, k0);
            if (strand < 0) bright *= 1 - LANE.lit * comes(k0) * strand;
            else if (strand > 0) {
              for (let k = 0; k < cells; k += 1) {
                const cx = x + (k & 1);
                const cy = y + (k >> 1);
                if (cx > xEnd || !shown(cx, cy) || !inLane(cx, cy, v0 + vs * 0.5 * (k & 1) + vDown * (k >> 1), q0, k0, loose, front)) continue;
                pixels[cy * w + cx] = deep;
                shut |= 1 << k;
              }
              if (shut === all) continue;
            }
          }
        }
        const first = front >= bright;
        const much = first ? front : bright;
        // (Which of its cells are left unlit, for what hides there.)
        let open = 0;
        let lit = front > threshold ? front : bright;
        if ((shut & 1) !== 0 || !shown(x, y)) lit = -1;
        else if (lit > threshold) pixels[i] = table[lit >= 1 ? SHADES : (lit * SHADES) | 0];
        else if (thins) open = 1;
        else if (solid) pixels[i] = black;
        if (under >= 0) {
          for (let k = 0; k < 2 && x + k <= xEnd; k += 1) {
            const level = BAYER[((x + k) & 3) + under] * 0.9;
            const seen = front > level ? front : bright;
            if ((shut & (4 << k)) !== 0 || !shown(x + k, y + 1)) continue;
            if (seen > level) pixels[i + w + k] = table[seen >= 1 ? SHADES : (seen * SHADES) | 0];
            else if (thins) open |= 4 << k;
            else if (solid) pixels[i + w + k] = black;
          }
        }
        if (x !== xEnd && (shut & 2) === 0 && shown(x + 1, y)) {
          lit = front > nextly ? front : bright;
          if (lit > nextly) pixels[i + 1] = table[lit >= 1 ? SHADES : (lit * SHADES) | 0];
          else if (thins) open |= 2;
          else if (solid) pixels[i + 1] = black;
        }
        if (open === 0 || much <= HIDES_FROM) continue;
        if (first && own >= 0 && under < 0) {
          // (As `layVeils` has it, for the pair at once, in the band asked already.)
          const a = grain - turned[own];
          const n = a | 0;
          const row = own * ROUND;
          const one = noise[row + (n & (ROUND - 1))];
          const over = fallen[own] * wave[own * WAVES + lane] * (one + (noise[row + ((n + 1) & (ROUND - 1))] - one) * (a - n)) * g0 - THIN;
          const rim = (UIN - u0) * RIM;
          const hides = rim < 1 ? over * rim : over;
          if (over <= HIDES_FROM) continue;
          const ink = veils[over >= 1 ? SHADES : (over * SHADES) | 0];
          if ((open & 1) !== 0 && hides > VEILED_AT[rowAt + (x & (VEIL - 1))]) pixels[i] = ink;
          if ((open & 2) !== 0 && hides > VEILED_AT[rowAt + ((x + 1) & (VEIL - 1))]) pixels[i + 1] = ink;
          continue;
        }
        const at = asked * ASK_AT;
        const of = asked * ASK_OF;
        asked += 1;
        askAt[at] = x;
        askAt[at + 1] = y;
        askAt[at + 2] = open;
        askOf[of] = first ? u0 : v0;
        askOf[of + 1] = first ? us * 0.5 : vs * 0.5;
        askOf[of + 2] = first ? t0 : q0;
        askOf[of + 3] = first ? g0 : k0;
        askOf[of + 4] = first ? uDown : vDown;
      }
    }
    if (asked > 0) layVeils(pixels, w, noise, asked, loose);
  };
  /** The same, four cells across at one look. */
  const layFours = (bx: number, by: number, size: number, hits: number, dark: boolean): void => {
    const xEnd = Math.min(x1, bx + size - 1);
    const yEnd = Math.min(y1, by + size - 1);
    const table = dark ? shades : lights;
    const thins = veiled && !dark;
    const laned = thins && strands.length > 0;
    // (How far on the row below looks, for what hides there.)
    const uDown = (share[2] + share[3] * 0.5) / size;
    const vDown = (share[14] + share[15] * 0.5) / size;
    const loose = Math.max(ASKS, (hits & 1) !== 0 ? (3 * Math.abs(uDown)) / Math.max(UOUT, share[0]) : 0, (hits & 2) !== 0 ? (3 * Math.abs(vDown)) / Math.max(UOUT, share[12]) : 0);
    let asked = 0;
    for (let y = by; y <= yEnd; y += coarse ? 2 : 1) {
      const v = (y - by) / size;
      let i = y * w + bx;
      const bayerRow = (y & 3) << 2;
      const under = coarse && y < yEnd ? ((y + 1) & 3) << 2 : -1;
      let u0 = 0, us = 0, t0 = 0, ts = 0, g0 = 0, gs = 0, v0 = 0, vs = 0, q0 = 0, qs = 0, k0 = 0, ks = 0;
      if ((hits & 1) !== 0) {
        u0 = share[0] + share[2] * v;
        us = (share[1] + share[3] * v - u0) / size;
        t0 = share[4] + share[6] * v;
        ts = (share[5] + share[7] * v - t0) / size;
        g0 = share[8] + share[10] * v;
        gs = (share[9] + share[11] * v - g0) / size;
      }
      if ((hits & 2) !== 0) {
        v0 = share[12] + share[14] * v;
        vs = (share[13] + share[15] * v - v0) / size;
        q0 = share[16] + share[18] * v;
        qs = (share[17] + share[19] * v - q0) / size;
        k0 = share[20] + share[22] * v;
        ks = (share[21] + share[23] * v - k0) / size;
      }
      // Four cells at a time (the matter is taken from the middle of them), in two rows.
      us *= 4;
      ts *= 4;
      gs *= 4;
      vs *= 4;
      qs *= 4;
      ks *= 4;
      u0 += us * 0.375;
      t0 += ts * 0.375;
      g0 += gs * 0.375;
      v0 += vs * 0.375;
      q0 += qs * 0.375;
      k0 += ks * 0.375;
      for (let x = bx; x <= xEnd; x += 4, i += 4, u0 += us, t0 += ts, g0 += gs, v0 += vs, q0 += qs, k0 += ks) {
        let bright = u0 > UOUT && u0 < UIN ? matterAt(noise, u0, t0, g0) : 0;
        let solid = dark || bright > SOLID;
        let front = bright;
        if (bright <= SOLID && v0 > UOUT && v0 < UIN) {
          bright = matterAt(noise, v0, q0, k0);
          if (bright > SOLID) solid = true;
        }
        const first = front >= bright;
        const much = first ? front : bright;
        let strand = 0;
        let near = false;
        if (laned) {
          if (u0 > UOUT && u0 < UIN) strand = strandAt(u0, t0, g0);
          near = strand !== 0;
          if (strand === 0 && !first && v0 > UOUT && v0 < UIN) strand = strandAt(v0, q0, k0);
          if (strand < 0) {
            front *= 1 - LANE.lit * comes(near ? g0 : k0) * strand;
            bright *= 1 - LANE.lit * comes(near ? g0 : k0) * strand;
          }
        }
        for (let k = 0; k < 4 && x + k <= xEnd; k += 1) {
          for (let row = 0; row < (under >= 0 ? 2 : 1); row += 1) {
            const level = BAYER[((x + k) & 3) + (row === 0 ? bayerRow : under)] * 0.9;
            const seen = front > level ? front : bright;
            if (!shown(x + k, y + row)) continue;
            const own = (k - 1.5) / 4;
            if (strand !== 0 && inLane(x + k, y + row, near ? u0 + us * own + uDown * row : v0 + vs * own + vDown * row, near ? t0 + ts * own : q0 + qs * own, near ? g0 : k0, loose, front)) {
              pixels[i + row * w + k] = deep;
              continue;
            }
            if (seen > level) pixels[i + row * w + k] = table[seen >= 1 ? SHADES : (seen * SHADES) | 0];
            else if (thins) {
              if (much <= HIDES_FROM) continue;
              // (Each cell at its own place: the four share the glow's look, not what hides.)
              const at = asked * ASK_AT;
              const of = asked * ASK_OF;
              asked += 1;
              askAt[at] = x + k;
              askAt[at + 1] = y + row;
              askAt[at + 2] = 1;
              askOf[of] = first ? u0 + us * own + uDown * row : v0 + vs * own + vDown * row;
              askOf[of + 2] = first ? t0 + ts * own : q0 + qs * own;
              askOf[of + 3] = first ? g0 : k0;
            } else if (solid) pixels[i + row * w + k] = black;
          }
        }
      }
    }
    if (asked > 0) layVeils(pixels, w, noise, asked, loose);
  };
  /** One block of cells, `size` across, from its four corners. */
  const block = (bx: number, by: number, size: number, a: number, b: number, d: number, e: number): void => {
    const xEnd = Math.min(x1, bx + size - 1);
    const yEnd = Math.min(y1, by + size - 1);
    const least = Math.min(nodes[a], nodes[b], nodes[d], nodes[e]);
    const most = Math.max(nodes[a], nodes[b], nodes[d], nodes[e]);
    let one = least < INSIDE + EXACT_OUT && most > INSIDE - EXACT_IN;
    // Which of its two crossings may meet the disc anywhere in the block; and any that jump across it, cell by cell.
    let hits = 0;
    for (let hit = 0; hit < 2 && !one; hit += 1) {
      const u = 2 + hit * 4;
      const lo = Math.min(nodes[a + u], nodes[b + u], nodes[d + u], nodes[e + u]);
      const hi = Math.max(nodes[a + u], nodes[b + u], nodes[d + u], nodes[e + u]);
      if (hi <= UOUT || lo >= UIN) continue;
      hits |= 1 << hit;
      const n = u + 3;
      if (Math.abs(nodes[a + n] - nodes[b + n]) > 0.8 || Math.abs(nodes[a + n] - nodes[d + n]) > 0.8 || Math.abs(nodes[a + n] - nodes[e + n]) > 0.8) one = true;
    }
    if (one) {
      if (size === BLOCK) {
        // In quarters, each looked at again.
        const half = BLOCK / 2;
        // (Its own four corners are known.)
        nodes.copyWithin(spare, a, a + NODE);
        nodes.copyWithin(spare + 2 * NODE, b, b + NODE);
        nodes.copyWithin(spare + 6 * NODE, d, d + NODE);
        nodes.copyWithin(spare + 8 * NODE, e, e + NODE);
        for (let r = 0; r < 3; r += 1) for (let c = r === 1 ? 0 : 1; c < (r === 1 ? 3 : 2); c += 1) node(spare + (r * 3 + c) * NODE, bx + c * half + 0.5 - w / 2, by + r * half + 0.5 - h / 2);
        for (let r = 0; r < 2; r += 1) {
          for (let c = 0; c < 2; c += 1) {
            const at = spare + (r * 3 + c) * NODE;
            if (by + r * half <= y1 && bx + c * half <= x1) block(bx + c * half, by + r * half, half, at, at + NODE, at + 3 * NODE, at + 4 * NODE);
          }
        }
        return;
      }
      for (let y = by; y <= yEnd; y += coarse ? 2 : 1) for (let x = bx; x <= xEnd; x += coarse ? 2 : 1) exactly(x, y, coarse && x === bx && y === by ? a : -1);
      return;
    }
    const dark = nodes[a + 1] > 0;
    if (hits === 0) {
      if (dark) {
        for (let y = by; y <= yEnd; y += 1) {
          if (!held) pixels.fill(black, y * w + bx, y * w + xEnd + 1);
          else for (let x = bx; x <= xEnd; x += 1) if (shown(x, y)) pixels[y * w + x] = black;
        }
      }
      return;
    }
    // The two crossings, shared out across the block.
    if ((hits & 1) !== 0) shareOut(0, a, b, d, e);
    if ((hits & 2) !== 0) shareOut(1, a, b, d, e);
    // (Nothing to lay all through it, as in one block of three: no cell of it is asked.)
    if (!held && blockEmpty(0, (hits & 1) !== 0) && blockEmpty(12, (hits & 2) !== 0)) {
      if (dark) for (let y = by; y <= yEnd; y += 1) pixels.fill(black, y * w + bx, y * w + xEnd + 1);
      return;
    }
    if (wide) layFours(bx, by, size, hits, dark);
    else layPairs(bx, by, size, hits, dark);
  };
  fillRow(0, y0 + 0.5 - h / 2);
  let top = 0;
  for (let r = 0; r < rows; r += 1) {
    const by = y0 + r * BLOCK;
    const low = stride - top;
    fillRow(low, by + BLOCK + 0.5 - h / 2);
    for (let c = 0; c < cols; c += 1) block(x0 + c * BLOCK, by, BLOCK, top + c * NODE, top + (c + 1) * NODE, low + c * NODE, low + (c + 1) * NODE);
    top = low;
  }
}

/** A block's two crossings, as `drawGrand` shares them out: for each, 1 / how far off, how far round and how bright, each at the block's left and right, and how it goes down. */
const share = new Float64Array(24);
/** Whether the crossing shared out at `o` in `share` meets no matter anywhere in its block. */
function blockEmpty(o: number, meets: boolean): boolean {
  if (!meets) return true;
  const a = share[o], b = share[o + 1], c = a + share[o + 2], d = b + share[o + 3];
  const ta = share[o + 4], tb = share[o + 5], tc = ta + share[o + 6], td = tb + share[o + 7];
  const ga = share[o + 8], gb = share[o + 9], gc = ga + share[o + 10], gd = gb + share[o + 11];
  const low = Math.min(ta, tb, tc, td), high = Math.max(ta, tb, tc, td);
  return emptyThere(Math.min(a, b, c, d), Math.max(a, b, c, d), (low + high) / 2, (high - low) / 2, Math.max(ga, gb, gc, gd));
}
function shareOut(hit: number, a: number, b: number, d: number, e: number): void {
  const n = 2 + hit * 4;
  const o = hit * 12;
  for (let k = 0; k < 3; k += 1) {
    const p = nodes[a + n + k];
    const q = nodes[b + n + k];
    const r = nodes[d + n + k];
    const s = nodes[e + n + k];
    const at = o + k * 4;
    share[at] = p;
    if (k === 1) {
      share[at + 1] = p + around(q - p);
      share[at + 2] = around(r - p);
      share[at + 3] = around(s - q);
    } else {
      share[at + 1] = q;
      share[at + 2] = r - p;
      share[at + 3] = s - q;
    }
  }
}

/** Matter at least this bright hides what is behind it, all of it at once (STARFIELDPLUS; in OMEGA: `VEILED_AT`); and in both, the disc's own farther side. */
const SOLID = 0.1;
/** How many paths either side of the dark's edge are worked out cell by cell. */
const EXACT_IN = 6;
const EXACT_OUT = 12;
const around = (turn: number): number => (turn > Math.PI ? turn - Math.PI * 2 : turn < -Math.PI ? turn + Math.PI * 2 : turn);
