/**
 * A TRUE ECLIPSE: a moon (or a world, or another sun) before the sun. Nothing here knows when one is: it is handed where the bodies stand in this picture, and asks of a place how much of the sun's face they leave.
 * From that one share comes all of it: the dark spot with its soft edge that goes over a world seen from space, the day that fails on the ground, the sky dark overhead with sunset all round (the air out there, past the
 * shadow's edge, still has the sun), the stars, and the sun's own outer air, which is always there and far too faint to be seen by day.
 *
 * Lengths are the world's radii, from its middle; ways are in whatever frame it is handed (the globe's: the facing one). Two suns are two faces, each with what stands before it. Pure: no clock, no state.
 */
import { mix, pixel } from '../../engine';

/** `glows`: a sun itself (it hides another's face and is no dark disc before it). `seen`: how much of its shadow an eye can follow (not given: all of it; `followed`). */
export type Ball = { x: number; y: number; z: number; r: number; glows?: boolean; seen?: number };
/**
 * While the universe runs quick a moon is round its world in seconds, and its shadow over it in less time than a picture stands: an eye has only the mean of that, a hundredth less light, and no spot. So much of a shadow is seen as it takes
 * time to go over (`seconds`, real ones): nothing under a third of one, all of it from two on.
 */
export const followed = (seconds: number): number => smooth(0.3, 2, seconds);
/** One sun as this world has it, what stands between, and its share of the day's light there (1 for a sun alone). */
export type Faced = Ball & { share: number; before: readonly Ball[] };
export type Eclipse = readonly Faced[];

const clamp = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (a: number, b: number, v: number): number => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

/** How much of a disc `a` wide (half) another, `b` wide and `c` apart, leaves. */
export function leaves(a: number, b: number, c: number): number {
  if (c >= a + b) return 1;
  if (c <= Math.abs(a - b)) return b >= a ? 0 : 1 - (b / a) ** 2;
  const turn = (cos: number): number => Math.acos(Math.min(1, Math.max(-1, cos))), u = turn((c * c + a * a - b * b) / (2 * c * a)), v = turn((c * c + b * b - a * a) / (2 * c * b));
  const both = a * a * u + b * b * v - 0.5 * Math.sqrt(Math.max(0, (-c + a + b) * (c + a - b) * (c - a + b) * (c + a + b)));
  return clamp(1 - both / (Math.PI * a * a));
}

/** How much of a sun's face is left at a place. */
export function faceLeft(sun: Faced, x: number, y: number, z: number): number {
  const sx = sun.x - x, sy = sun.y - y, sz = sun.z - z, far = Math.sqrt(sx * sx + sy * sy + sz * sz), wide = sun.r / far;
  let left = 1;
  for (const b of sun.before) {
    const bx = b.x - x, by = b.y - y, bz = b.z - z, near = Math.sqrt(bx * bx + by * by + bz * bz);
    if (near >= far || near <= b.r) continue;
    // (The way between the two as a chord: of so small angles the cosine tells nothing.)
    const ax = bx / near - sx / far, ay = by / near - sy / far, az = bz / near - sz / far;
    left *= 1 - (b.seen ?? 1) * (1 - leaves(wide, b.r / near, Math.sqrt(ax * ax + ay * ay + az * az)));
  }
  return left;
}

/** Whether anything's shadow falls on the world at all (its air with it): only what may. */
export function falls(suns: readonly Faced[]): Eclipse | undefined {
  let any = false;
  const out = suns.map((sun) => {
    const l = Math.hypot(sun.x, sun.y, sun.z), before = sun.before.filter((b) => {
      if (b.seen === 0) return false;
      const along = (b.x * sun.x + b.y * sun.y + b.z * sun.z) / l;
      if (along <= 0 || along >= l) return false;
      // (How far past the world's middle the shadow's own middle goes, and how wide its soft edge is there.)
      const aside = Math.sqrt(Math.max(0, b.x * b.x + b.y * b.y + b.z * b.z - along * along)) * (l / (l - along)), edge = b.r + ((b.r + sun.r) * along) / (l - along);
      return aside < 1.02 + edge;
    });
    any ||= before.length > 0;
    return { ...sun, before };
  });
  return any ? out : undefined;
}

/** What is left of the day at a place, of all its suns that are up there (1: all of it, or it is night there anyway), into `LEFT`: and how much day there is to lose. */
export const LEFT = { left: 1, day: 0 };
export function leftAt(e: Eclipse, x: number, y: number, z: number): number {
  const l = Math.sqrt(x * x + y * y + z * z) || 1;
  let all = 0, left = 0, day = 0;
  for (const sun of e) {
    const sx = sun.x - x, sy = sun.y - y, sz = sun.z - z, mu = (sx * x + sy * y + sz * z) / (l * Math.sqrt(sx * sx + sy * sy + sz * sz));
    const up = smooth(-0.12, 0.06, mu), w = sun.share * up * (0.1 + (mu > 0 ? mu : 0));
    if (up > day) day = up;
    if (w <= 0) continue;
    all += w;
    left += sun.before.length === 0 ? w : w * faceLeft(sun, x, y, z);
  }
  LEFT.day = day;
  return (LEFT.left = all > 0 ? left / all : 1);
}

/** The darkest place of a world, where a shadow's middle meets it: how much is left there, how much day there is to lose, and the way to it from the world's middle (null: it meets it nowhere). */
export function darkestOf(e: Eclipse): { left: number; day: number; at: readonly [number, number, number] | null } {
  let out: ReturnType<typeof darkestOf> = { left: 1, day: 0, at: null };
  for (const sun of e) for (const b of sun.before) {
    const l = Math.hypot(sun.x - b.x, sun.y - b.y, sun.z - b.z), [x, y, z] = [(sun.x - b.x) / l, (sun.y - b.y) / l, (sun.z - b.z) / l];
    // (Down the line from the sun through what stands before it, to the ground, or as near as it comes.)
    const along = b.x * x + b.y * y + b.z * z, h = along * along - (b.x * b.x + b.y * b.y + b.z * b.z - 1), down = h >= 0 ? along - Math.sqrt(h) : along;
    const [px, py, pz] = [b.x - down * x, b.y - down * y, b.z - down * z], far = Math.hypot(px, py, pz) || 1, left = leftAt(e, px / far, py / far, pz / far);
    if (left < out.left) out = { left, day: LEFT.day, at: [px / far, py / far, pz / far] };
  }
  return out;
}

/**
 * THE EYE. What is left where the whole face is hidden: the light of the air outside the shadow, about a sixteen-thousandth of the day under air like ours, next to none without any. The picture shows light by its own power (`SHOWN`), against
 * what the eye has opened to, and the eye never makes up for all of it: the darkest noon still looks like deep dusk. The deeper the dark one stands in, the more the eye takes each part of what it sees for itself (`PARTS`): land far out
 * that has a hundredth of its sun again is a glow under the edge of the sky, and no noon.
 */
const AIRLIT = 6e-5, AIRLESS = 3e-6, SHOWN = 1 / 2.2, KEEPS = 0.12, PARTS = 0.2;
/** How bright a place with `left` of its light is shown, to an eye that stands in `eye` of its own. */
export const shownAt = (left: number, eye: number): number => (left / eye) ** (SHOWN + (PARTS - SHOWN) * darkOf(eye, AIRLIT)) * eye ** KEEPS;
/** The same for one who stands in it, his eye opened to that very light (`air`: how thick there): how bright his land is shown, and how much of that is the sun's own light (the rest the sky's, which throws no shadow). 1 and 1 by day. */
export function standingIn(left: number, air: number): { shown: number; direct: number } {
  const least = AIRLESS + (AIRLIT - AIRLESS) * clamp(air / 0.5), eye = Math.max(least, left);
  return { shown: shownAt(eye, eye), direct: clamp((left - least) / eye) };
}
/** How far into the dark that is: 0 by day, 1 where the whole face is hidden. */
const darkOf = (eye: number, least: number): number => clamp(Math.log(eye) / Math.log(least));

/** ...and never brighter than it is to one who stands in that light himself. */
const atMost = (left: number, eye: number): number => Math.min(left ** KEEPS, shownAt(left, eye));
/** The air that gives the sky its light, at four heights (radii: 5, 10, 20 and 35 kilometres of ours), and how much of it there is at each. The thin air high up still has the sun hundreds of kilometres nearer than the low. */
const SHELLS = [[0.0008, 0.535], [0.0016, 0.287], [0.0031, 0.082], [0.0055, 0.0126]] as const, AIR_ALL = SHELLS.reduce((all, [, much]) => all + much, 0);
/** The sun's outer air, in its face's own brightness by how many of its radii out (Baumbach's sum, measured at eclipses); and how bright a day's sky is, in the same. */
const corona = (r: number): number => 1e-6 * (2.565 * r ** -17 + 1.425 * r ** -7 + 0.0532 * r ** -2.5);
const DAY_SKY = 3e-6;
/** So many of its radii out it is drawn at most. */
const CORONA = 12;

/** A picture of a world just drawn, as `shade` needs it. `cam`: where the eye is, the ways right, down and ahead (12 numbers, in the eclipse's frame), `k`: half the picture's height as a tangent; (cx, cy) the picture's middle, `r` half its height. */
export type Drawn = {
  cam: ArrayLike<number>; k: number; cx: number; cy: number; r: number; width: number; height: number; x0: number; y0: number; x1: number; y1: number;
  /** How thick its air is, how far it reaches (radii), and how much of its sky is drawn over one (0 from space). */
  thick: number; airTop: number; skyIn: number;
  /** From which row down column `x` is ground, where hills stand up; none: the ball's own edge. */
  skyline?: (x: number) => number;
  /** Whether cloud stands before the sky at a cell. */
  clouded?: (x: number, y: number) => boolean;
  /** The air's colour at sunset; white as its sun makes it; each sun's ink. */
  dusk: number; white: number; inks: readonly number[];
  /** What was there before the world and its sky were drawn. */
  behind: Uint32Array | null;
};

/** The net's cells, and what it holds of each of its places: how bright its ground and its sky are, and how much of the sky's light there has come the long way, from past the shadow's edge. */
let TOP = new Float64Array(0);
let ground = new Float32Array(0), sky = new Float32Array(0), warm = new Float32Array(0), high = new Float32Array(0);
const lum = (c: number): number => (0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255)) / 255;
const times = (c: number, k: number): number => pixel(Math.min(255, Math.round((c & 255) * k)), Math.min(255, Math.round(((c >>> 8) & 255) * k)), Math.min(255, Math.round(((c >>> 16) & 255) * k)));

/** What the last picture was seen by: the light the eye had opened to, what is left where it stands, and how many pictures there were (for the checks). */
export const SEEN = { eye: 1, here: 1, times: 0 };
/** The picture in what light is left. */
export function shade(pixels: Uint32Array, e: Eclipse, d: Drawn): void {
  const { cam, k, cx, cy, r, width, x0, y0, x1, y1 } = d, [ox, oy, oz] = [cam[0], cam[1], cam[2]], far = Math.hypot(ox, oy, oz), [ux, uy, uz] = [ox / far, oy / far, oz / far];
  const least = AIRLESS + (AIRLIT - AIRLESS) * clamp(d.thick / 0.5), within = d.thick > 0 ? clamp(d.skyIn * 1.6) : smooth(0.06, 0.02, far - 1);
  // (From space the eye has the whole lit world before it and does not open to the spot; under that world's sky it does.)
  const here = (1 + (Math.max(least, leftAt(e, ox, oy, oz)) - 1) * LEFT.day) ** within, dark = darkOf(here, least), dip = far > 1 ? -Math.sqrt(1 - 1 / (far * far)) : 0;
  // (Under its sky one sees a small part of the world, and a wide net will do.)
  const NET = d.skyIn > 0 ? 8 : 4, wide = Math.floor((x1 - x0) / NET) + 2, tall = Math.floor((y1 - y0) / NET) + 2;
  if (ground.length < wide * tall) [ground, sky, warm, high] = [0, 0, 0, 0].map(() => new Float32Array(wide * tall));
  const c0 = far * far - 1, overSky = d.skyIn > 0;
  let told = 0;
  for (let j = 0; j < tall; j += 1) for (let i = 0; i < wide; i += 1) {
    const u = ((x0 + i * NET + 0.5 - cx) / r) * k, v = ((y0 + j * NET + 0.5 - cy) / r) * k;
    let dx = cam[9] + u * cam[3] + v * cam[6], dy = cam[10] + u * cam[4] + v * cam[7], dz = cam[11] + u * cam[5] + v * cam[8];
    const n = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz), s = j * wide + i;
    dx *= n; dy *= n; dz *= n;
    const b = ox * dx + oy * dy + oz * dz, disc = b * b - c0, t = b >= 0 ? 0 : disc >= 0 ? -b - Math.sqrt(disc) : -b, gx = ox + t * dx, gy = oy + t * dy, gz = oz + t * dz, gl = Math.sqrt(gx * gx + gy * gy + gz * gz);
    const under = Math.max(least, leftAt(e, gx / gl, gy / gl, gz / gl)); ground[s] = 1 + (under - 1) * LEFT.day;
    if (!overSky) { sky[s] = ground[s]; warm[s] = 0; told += Math.log(ground[s]); continue; }
    // (The sky toward a way is the air that way: near overhead, hundreds of kilometres off low down.)
    const up = dx * ux + dy * uy + dz * uz, a = clamp((up - dip) / (1 - dip)), side = Math.sqrt(Math.max(1e-9, 1 - up * up)), flat = Math.sqrt(1 - a * a) / side, wx = (dx - up * ux) * flat + a * ux, wy = (dy - up * uy) * flat + a * uy, wz = (dz - up * uz) * flat + a * uz;
    let air = 0;
    for (const [h, much] of SHELLS) { const go = -a + Math.sqrt(a * a + 2 * h + h * h); air += much * leftAt(e, ux + go * wx, uy + go * wy, uz + go * wz); }
    sky[s] = 1 + (Math.max(least, air / AIR_ALL) - 1) * LEFT.day; warm[s] = a;
    told += Math.log(disc >= 0 && b < 0 ? ground[s] : sky[s]);
  }
  // (The eye opens to all it sees, not to the one spot it stands on: beside the shadow's edge half the sky has its sun again.)
  const eye = Math.exp((told / (wide * tall)) * within);
  // (Each by itself, not as a list: the site itself reads none of them, and for such a list the builder's shrinker wrote `[1,1,0]=...`, which no browser reads. `Temp/gas-way/built.cjs` looks for it now.)
  SEEN.eye = eye;
  SEEN.here = here;
  SEEN.times += 1;
  for (let s = 0; s < wide * tall; s += 1) {
    ground[s] = atMost(ground[s], eye);
    if (!overSky) { sky[s] = ground[s]; continue; }
    // (Red by how long a way through the low air its light has come, as at sunset: low down only.)
    sky[s] = atMost(sky[s], eye);
    high[s] = smooth(0.02, 0.3, warm[s]);
    warm[s] = dark * dark * smooth(0.2, 0.5, sky[s]) * Math.exp(-((warm[s] / 0.13) ** 2));
  }
  // (Little light has little colour, and that is bluish: the more so the less there is. Whole numbers, of 256, for it is asked of every cell.)
  const grey = Math.round(0.45 * dark * 256), [lessR, moreB] = [Math.round(0.13 * dark * 256), Math.round(0.2 * dark * 256)], [duskR, duskG, duskB] = [d.dusk & 255, (d.dusk >>> 8) & 255, (d.dusk >>> 16) & 255];
  const rim = (1 + d.airTop) ** 2, stars = dark > 0.5 ? d.behind : null, each = 1 / NET;
  if (TOP.length < width) TOP = new Float64Array(width);
  if (d.skyline !== undefined) for (let x = x0; x <= x1; x += 1) TOP[x] = d.skyline(x);
  const fx = k / r, ox3 = ox * cam[3] + oy * cam[4] + oz * cam[5];
  for (let y = y0; y <= y1; y += 1) {
    const j = ((y - y0) / NET) | 0, fv = (y - y0) * each - j, v = (y + 0.5 - cy) * fx, row = j * wide, line = y * width;
    const rx = cam[9] + v * cam[6], ry = cam[10] + v * cam[7], rz = cam[11] + v * cam[8], rb = ox * rx + oy * ry + oz * rz;
    for (let i = 0; i < wide - 1; i += 1) {
      const s = row + i, from = x0 + i * NET, to = Math.min(x1, from + NET - 1);
      const g0 = ground[s] * (1 - fv) + ground[s + wide] * fv, g1 = (ground[s + 1] * (1 - fv) + ground[s + wide + 1] * fv - g0) * each, s0 = sky[s] * (1 - fv) + sky[s + wide] * fv, s1 = (sky[s + 1] * (1 - fv) + sky[s + wide + 1] * fv - s0) * each;
      const w0 = warm[s] * (1 - fv) + warm[s + wide] * fv, w1 = (warm[s + 1] * (1 - fv) + warm[s + wide + 1] * fv - w0) * each;
      for (let x = from; x <= to; x += 1) {
        const at = line + x, c = pixels[at], q = x - from;
        let land: boolean;
        if (d.skyline !== undefined) land = y >= TOP[x];
        else {
          const u = (x + 0.5 - cx) * fx, b = rb + u * ox3, dx = rx + u * cam[3], dy = ry + u * cam[4], dz = rz + u * cam[5], dd = dx * dx + dy * dy + dz * dz;
          land = b < 0 && b * b >= c0 * dd;
          if (!land && !overSky && (c === 0 || far * far - (b * b) / dd > rim)) continue;
        }
        if (!land && d.skyline !== undefined && !overSky) continue;
        const f = land ? g0 + g1 * q : s0 + s1 * q, F = (f * 256) | 0;
        let a = c & 255, g = (c >>> 8) & 255, b = (c >>> 16) & 255;
        if (F < 256) {
          if (grey > 0) {
            const all = (77 * a + 151 * g + 28 * b) >> 8, lost = 256 - F, part = (grey * lost) >> 8, own = 256 - part;
            a = (((a * own + all * part) >> 8) * (256 - ((lessR * lost) >> 8))) >> 8; g = (g * own + all * part) >> 8; b = (((b * own + all * part) >> 8) * (256 + ((moreB * lost) >> 8))) >> 8;
          }
          a = (a * F) >> 8; g = (g * F) >> 8; b = (b * F) >> 8; if (b > 255) b = 255;
        }
        if (!land && overSky) {
          const red = ((w0 + w1 * q) * 205) | 0;
          if (red > 0) { a += ((((duskR * F) >> 8) - a) * red) >> 8; g += ((((duskG * F) >> 8) - g) * red) >> 8; b += ((((duskB * F) >> 8) - b) * red) >> 8; }
          // (The stars, where the sky has grown darker than they are; few low down, through so much air.)
          if (stars !== null && f < 0.5 && stars[at] !== 0 && d.clouded?.(x, y) !== true) {
            const star = stars[at], much = smooth(0.5, 0.25, f) * 0.85 * (high[s] + (high[s + 1] - high[s]) * q * each);
            if (lum(star) * much * 255 > 0.3 * a + 0.59 * g + 0.11 * b) { pixels[at] = times(star, much); continue; }
          }
        }
        pixels[at] = (255 << 24) | (b << 16) | (g << 8) | a;
      }
    }
  }
  if (far - 1 < 0.2) e.forEach((sun, n) => { if (sun.before.length > 0) face(pixels, sun, d, d.inks[n] ?? d.white, here, eye, dark); });
}

/** A sun's face with what stands before it, and round it its outer air, each cell by how much of it they cover. */
function face(pixels: Uint32Array, sun: Faced, d: Drawn, ink: number, here: number, eye: number, dark: number): void {
  const { cam, k, cx, cy, r, width, height } = d;
  const seen = (b: Ball): { x: number; y: number; r: number } | null => {
    const [x, y, z] = [b.x - cam[0], b.y - cam[1], b.z - cam[2]], deep = x * cam[9] + y * cam[10] + z * cam[11];
    return deep <= 0 ? null : { x: cx + ((x * cam[3] + y * cam[4] + z * cam[5]) / deep / k) * r, y: cy + ((x * cam[6] + y * cam[7] + z * cam[8]) / deep / k) * r, r: ((b.r / deep) / k) * r };
  };
  const s = seen(sun);
  if (s === null || s.x < -60 || s.x > width + 60 || s.y < -60 || s.y > height + 60) return;
  const over = sun.before.filter((b) => b.glows !== true).map(seen).filter((b): b is NonNullable<typeof b> => b !== null && Math.hypot(b.x - s.x, b.y - s.y) < b.r + s.r + 2);
  if (over.length === 0) return;
  const reach = Math.min(90, Math.ceil(s.r * CORONA) + 2), pale = mix(ink, d.white, 0.75), pearl = mix(ink, d.white, 0.9), was = pixels.slice();
  const bare = (x: number, y: number): boolean => x >= 0 && x < width && y >= 0 && y < height && (d.skyline === undefined || y < d.skyline(x));
  /** The sky so far out from its middle, its mean all round: near it in its glow, farther out without. */
  const round = (out: number): number => { let [n, a, b, c] = [0, 0, 0, 0]; for (let q = 0; q < 24; q += 1) { const [x, y] = [Math.floor(s.x + Math.cos((q / 12) * Math.PI) * out), Math.floor(s.y + Math.sin((q / 12) * Math.PI) * out)]; if (!bare(x, y)) continue; const v = was[y * width + x]; n += 1; a += v & 255; b += (v >>> 8) & 255; c += (v >>> 16) & 255; } return n === 0 ? pixel(0, 0, 0) : pixel(Math.round(a / n), Math.round(b / n), Math.round(c / n)); };
  const beside = round(s.r + 2.5), without = round(s.r + 11);
  for (let y = Math.max(0, Math.floor(s.y - reach)); y <= Math.min(height - 1, s.y + reach); y += 1) for (let x = Math.max(0, Math.floor(s.x - reach)); x <= Math.min(width - 1, s.x + reach); x += 1) {
    if (!bare(x, y)) continue;
    const at = y * width + x, away = Math.hypot(x + 0.5 - s.x, y + 0.5 - s.y);
    // (Its glow in the air or in a cloud goes as its face does.)
    let c = dark > 0 && away < s.r + 11 ? mix(was[at], without, dark * smooth(s.r + 11, s.r + 5, away)) : was[at];
    if (d.clouded?.(x, y) === true) { pixels[at] = c; continue; }
    let [bright, air, hidden] = [0, 0, 0];
    const fine = away < Math.max(s.r, ...over.map((b) => b.r)) + 3 ? 9 : 1, all = fine * fine;
    for (let q = 0; q < all; q += 1) {
      const [px, py] = [x + ((q % fine) + 0.5) / fine, y + (Math.floor(q / fine) + 0.5) / fine], out = Math.sqrt((px - s.x) ** 2 + (py - s.y) ** 2) / s.r;
      if (over.some((b) => (px - b.x) ** 2 + (py - b.y) ** 2 < b.r * b.r)) { if (out < 1) hidden += 1; continue; }
      if (out < 1) bright += 1;
      else if (out < CORONA) air += corona(out) * (1 - (out / CORONA) ** 2);
    }
    if (hidden > 0) c = mix(c, mix(beside, without, dark), hidden / all);
    // (Its outer air is light added to the sky's own, and shown as that is: by day it is lost in it.)
    const more = dark * 0.75 * (shownAt(air / all / DAY_SKY + Math.max(1e-7, here), eye) - shownAt(Math.max(1e-7, here), eye));
    if (more > 0.01) c = mix(c, pearl, Math.min(1, more));
    // (The last sliver of its face still blinds: it is thirty thousand times as bright as the sky beside it.)
    if (bright > 0) c = mix(c, pale, Math.min(1, (bright / all) * 30));
    pixels[at] = c;
  }
}
