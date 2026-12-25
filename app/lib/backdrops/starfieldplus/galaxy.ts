import { allOf, type Steps } from '../shared/slices';
import { dye, mix, pixel, type Palette } from '../engine';
import { arc, drawnOut, grand, imageOf, skyX, skyY, skyZ, spot, twinOf } from './grand';
import { seeded, type Camera } from './universe';
import { overPage } from './on-page';
import type { NightGalaxy } from '../cyclical/nightmap';

/**
 * THE GALAXY (STARFIELDPLUS-2 step 1, SPEC-backgrounds.md "STARFIELDPLUS"; Luke, 2026-11-30: "lets make it the best it can
 * be"): the sky behind the systems gets a shape. A band of stars right round the sky (the galaxy the universe sits in, seen
 * from inside), thicker and warmer toward its heart, with a dark lane of dust down its middle; and a few galaxies far off,
 * small tilted ovals with a bright core. All of it is at infinity (directions only, like the far stars), so it turns as you
 * look round and never comes nearer.
 *
 * Still the site's pixel style: the band's glow is an ordered dither on every other cell (as the nebulae are), its stars and
 * the far galaxies single dots in the dyes. Everything is made by the same seeded generator, nothing drawn by hand or copied.
 * GALAXY 0 draws none of it (the sky as it was before).
 */

/** The band's own frame: N is square to its plane, A points at its heart, B lies along it a quarter turn on. */
const N = (() => {
  const [x, y, z] = [0.42, 0.78, 0.46];
  const l = Math.hypot(x, y, z);
  return { x: x / l, y: y / l, z: z / l };
})();
const A = (() => {
  // A direction in the band's plane: (1, 0, 0) with its N part taken out.
  const d = 1 * N.x;
  const [x, y, z] = [1 - d * N.x, -d * N.y, -d * N.z];
  const l = Math.hypot(x, y, z);
  return { x: x / l, y: y / l, z: z / l };
})();
const B = { x: N.y * A.z - N.z * A.y, y: N.z * A.x - N.x * A.z, z: N.x * A.y - N.y * A.x };
/** The band's frame, for the check: N square to its plane, A toward its heart. */
export const BAND_FRAME = { N, A };

/** How thick the band is (a sine of its height above its middle line): thin along it, puffed up round its heart. */
const THIN = 0.075;
const PUFF = 0.1;
/** The dust lane: a little off the middle, narrower than the band. */
const LANE_AT = 0.012;
const LANE = 0.02;

/** How many stars the band has at GALAXY 100. About a fifth of them are in view looking along it. */
export const MOST_BAND = 24000;

/**
 * The band's stars, kept in `BUCKETS` stretches along it (`start`: where each stretch begins; `middle`: its middle direction),
 * so a picture only looks at the stretches in front of it. Within a stretch the order is the seed's, so the first so many of
 * each (GALAXY under 100) are a fair share of it.
 */
type Band = { dirs: Float32Array; bright: Float32Array; tone: Float32Array; start: Int32Array; middle: Float32Array };
const BUCKETS = 64;
let band: Band | null = null;

/** The band's stars, made once from a seed: clumped into star clouds, thinned in the dust lane, crowded toward the heart. */
export function bandStars(): Band {
  return band ?? allOf(bandSteps());
}
/** The same, some of them at a time (NO HITCH). */
export function* bandSteps(): Steps<Band> {
  if (band !== null) return band;
  const random = seeded(31337);
  const gauss = () => {
    const u = Math.max(1e-9, random());
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * random());
  };
  const clouds = Array.from({ length: 36 }, () => ({ turn: random() * Math.PI * 2, height: gauss() * 0.04, spread: 0.02 + random() * 0.05 }));
  const dirs = new Float32Array(MOST_BAND * 3);
  const bright = new Float32Array(MOST_BAND);
  const tone = new Float32Array(MOST_BAND);
  const bucketOf = new Int32Array(MOST_BAND);
  let n = 0;
  let tried = 0;
  while (n < MOST_BAND) {
    if ((tried += 1) % 600 === 0) yield;
    let turn: number;
    let height: number;
    const pick = random();
    if (pick < 0.3) {
      const cloud = clouds[Math.floor(random() * clouds.length)];
      turn = cloud.turn + gauss() * cloud.spread * 1.6;
      height = cloud.height + gauss() * cloud.spread * 0.6;
    } else {
      // Two in five toward the heart, the rest anywhere round.
      turn = pick < 0.6 ? gauss() * 0.9 : random() * Math.PI * 2;
      const heart = Math.max(0, Math.cos(turn)) ** 3;
      height = gauss() * (THIN + PUFF * heart) * 0.9;
    }
    const heart = Math.max(0, Math.cos(turn));
    const lane = Math.abs(height - LANE_AT) / (LANE * (0.6 + 0.8 * heart));
    if (lane < 1 && random() < 0.85 * (1 - lane * lane)) continue;
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    const along = Math.sqrt(Math.max(0, 1 - height * height));
    dirs[n * 3] = (c * A.x + s * B.x) * along + height * N.x;
    dirs[n * 3 + 1] = (c * A.y + s * B.y) * along + height * N.y;
    dirs[n * 3 + 2] = (c * A.z + s * B.z) * along + height * N.z;
    bright[n] = 0.1 + 0.4 * random() ** 2.5 + 0.08 * heart;
    // Warmer toward the heart (old stars), bluer out along the band.
    tone[n] = Math.min(0.999, Math.max(0, random() * 0.6 + heart * 0.4));
    bucketOf[n] = Math.floor((((turn / (Math.PI * 2)) % 1) + 1) % 1 * BUCKETS) % BUCKETS;
    n += 1;
  }
  // Into stretches (a counting sort that keeps the seed's order within each).
  const start = new Int32Array(BUCKETS + 1);
  for (let k = 0; k < MOST_BAND; k += 1) start[bucketOf[k] + 1] += 1;
  for (let b = 0; b < BUCKETS; b += 1) start[b + 1] += start[b];
  const fill = start.slice(0, BUCKETS);
  const [sd, sb, st] = [new Float32Array(MOST_BAND * 3), new Float32Array(MOST_BAND), new Float32Array(MOST_BAND)];
  for (let k = 0; k < MOST_BAND; k += 1) {
    if (k % 4000 === 0) yield;
    const to = fill[bucketOf[k]]++;
    sd.set(dirs.subarray(k * 3, k * 3 + 3), to * 3);
    sb[to] = bright[k];
    st[to] = tone[k];
  }
  const middle = new Float32Array(BUCKETS * 3);
  for (let b = 0; b < BUCKETS; b += 1) {
    const turn = ((b + 0.5) / BUCKETS) * Math.PI * 2;
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    middle[b * 3] = c * A.x + s * B.x;
    middle[b * 3 + 1] = c * A.y + s * B.y;
    middle[b * 3 + 2] = c * A.z + s * B.z;
  }
  band = { dirs: sd, bright: sb, tone: st, start, middle };
  return band;
}

/** A far galaxy: its direction, how big (a sine of its half length), how flat, which way it leans, its tint (`ink`: a colour of its own). */
export type Far = { x: number; y: number; z: number; size: number; flat: number; lean: number; tone: number; ink?: number; at?: { readonly x: number; readonly y: number; readonly z: number; readonly off: number } };
let fars: Far[] | null = null;

export function farGalaxies(): Far[] {
  if (fars !== null) return fars;
  const random = seeded(8086);
  const out: Far[] = [];
  while (out.length < 9) {
    const z = random() * 2 - 1;
    const turn = random() * Math.PI * 2;
    const r = Math.sqrt(1 - z * z);
    const [x, y, zz] = [r * Math.cos(turn), z, r * Math.sin(turn)];
    // Off the band: the band's own dust hides what is behind it.
    if (Math.abs(x * N.x + y * N.y + zz * N.z) < 0.3) continue;
    out.push({ x, y, z: zz, size: 0.012 + random() * 0.022, flat: 0.25 + random() * 0.5, lean: random() * Math.PI, tone: random() });
  }
  fars = out;
  return out;
}

/** OMEGA (DIVE part 4): the web's own galaxies in place of the nine painted ones, when set (`cyclical/websky.ts`). */
export const farSky: { list: Far[] | null; /** Where one stands in the galaxy's own numbers, and its radius: with it, a neighbour with a place is seen there from outside (`seenFrom`); none: all are infinitely far. */ from?: { x: number; y: number; z: number; r: number } | null; /** The universe's hour (a share of its cycle), for how dark its sky is (`nightsky.ts`). */ hour?: number; /** What the map says at that hour (`cyclical/nightmap.ts`): its galaxies alight round this one, and how many of all there are, 0 to 1. */ near?: readonly NightGalaxy[]; share?: number; /** While the universe is still a hot soup (`cyclical/soup.ts`): lays it on an empty sky, and says whether it did. */ soup?: (sky: Uint32Array, w: number, h: number, camera: Camera) => boolean } = { list: null };

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16);

/** exp(-t * t), t from 0 to 3 in 96 steps: the band's fall-off across, and the lane's. */
const FALL = Float32Array.from({ length: 97 }, (_, n) => Math.exp(-((n / 32) ** 2)));

/** The glow is worked out exactly every this many cells across a row, in a straight line between (even: the dither's pattern). */
const SKIP = 16;

const SHADES = 32;
const warmShades = new Uint32Array(SHADES);
const coolShades = new Uint32Array(SHADES);

/** Adds the colours the band's glow was last drawn in to `into` (`bendRim` keeps its dither even). */
export function glowColours(into: number[]): void {
  into.push(...warmShades, ...coolShades);
}

export type GalaxyColours = {
  /** Colours the far stars and galaxies by heat (COLOURS SKY), or else by `set`. */
  sky: boolean;
  set: (tone: number) => number;
};

/**
 * Draws the band's glow, its stars and the far galaxies into an empty picture (before the far stars and everything nearer,
 * which are drawn over it). `amount` is GALAXY, 0 to 1.
 */
export function drawGalaxy(camera: Camera, w: number, h: number, pixels: Uint32Array, amount: number, palette: Palette, colours: GalaxyColours, light = 1, distant = 1): void {
  // (OMEGA, DIVE part 4: no band of its own inside a galaxy of the web, but the web's galaxies are its sky.)
  if (amount <= 0) {
    if (farSky.list !== null) drawFarGalaxies(camera, w, h, pixels, palette, colours, pixel(0, 0, 0), distant);
    return;
  }
  const black = pixel(0, 0, 0);
  const focal = camera.focal;
  const warm = colours.sky ? dye(palette, 'vellum') : colours.set(0.15);
  const cool = colours.sky ? dye(palette, 'light-blue') : colours.set(0.65);
  for (let s = 0; s < SHADES; s += 1) {
    const k = 0.06 + ((s + 0.5) / SHADES) * 0.22 * (0.5 + 0.5 * amount);
    warmShades[s] = overPage(black, warm, k);
    coolShades[s] = overPage(black, cool, k);
  }

  // The glow, every other cell. A cell's direction is F*focal + R*dx - U*dy (dx, dy from the middle of the screen); its height
  // above the band and how near the heart it looks are that, dotted with N and A, over its length.
  const nF = N.x * camera.fx + N.y * camera.fy + N.z * camera.fz;
  const nR = N.x * camera.rx + N.y * camera.ry + N.z * camera.rz;
  const nU = N.x * camera.ux + N.y * camera.uy + N.z * camera.uz;
  const aF = A.x * camera.fx + A.y * camera.fy + A.z * camera.fz;
  const aR = A.x * camera.rx + A.y * camera.ry + A.z * camera.rz;
  const aU = A.x * camera.ux + A.y * camera.uy + A.z * camera.uz;
  const ff = focal * focal;
  const strength = 0.35 + 0.65 * amount;
  // Beyond this height nothing of the glow is drawn (the fall-off is under 0.02 at the band's thickest).
  const far = 0.36;
  if (grand.on && light > 0) {
    // Bent round OMEGA's giant hole (`./grand.ts`): each cell by the sky it shows.
    const across = (w + 1) >> 1;
    const down = (h + 1) >> 1;
    for (let gy = 0; gy < down; gy += 1) {
      const row = gy * across;
      const out = gy * 2 * w + (gy & 1);
      const bayerRow = (gy & 3) << 2;
      for (let gx = 0; gx < across; gx += 1) {
        const i = row + gx;
        const [x, y, z] = [skyX[i], skyY[i], skyZ[i]];
        const height = N.x * x + N.y * y + N.z * z;
        if (height > far || height < -far || (x === 0 && y === 0 && z === 0)) continue;
        const toward = A.x * x + A.y * y + A.z * z;
        const heart = toward > 0 ? toward * toward : 0;
        const t = ((height < 0 ? -height : height) / (THIN + PUFF * heart * (toward > 0 ? toward : 0))) * 32;
        if (t >= 64) continue;
        const off = height - LANE_AT;
        const l = ((off < 0 ? -off : off) / (LANE * (0.6 + 0.8 * heart))) * 32;
        const lane = l >= 96 ? 1 : 1 - 0.8 * FALL[l | 0];
        const k = FALL[t | 0] * lane * (0.5 + 0.9 * heart) * strength * light;
        const threshold = BAYER[(gx & 3) + bayerRow];
        if (k * 1.5 <= threshold || gx * 2 + (gy & 1) >= w) continue;
        const shade = Math.min(SHADES - 1, Math.floor(k * SHADES));
        pixels[out + gx * 2] = heart > threshold ? warmShades[shade] : coolShades[shade];
      }
    }
  }
  for (let y = light > 0 && !grand.on ? 0 : h; y < h; y += 2) {
    const dy = y - h / 2;
    const nRow = nF * focal - nU * dy;
    const aRow = aF * focal - aU * dy;
    const row = y * w;
    const bayerRow = ((y >> 1) & 3) << 2;
    const dyy = ff + dy * dy;
    // Worked out exactly every `SKIP` cells, in a straight line between (all of it changes smoothly and slowly along a row):
    // the height above the band, and from how near the heart it looks, how thick the band and its lane are there, how
    // bright, and how warm.
    let x1 = -w / 2;
    let inv = 1 / Math.sqrt(dyy + x1 * x1);
    let height1 = (nRow + nR * x1) * inv;
    let toward = (aRow + aR * x1) * inv;
    let heart1 = toward > 0 ? toward * toward : 0;
    let thick1 = 1 / (THIN + PUFF * heart1 * Math.max(0, toward));
    let lane1 = 1 / (LANE * (0.6 + 0.8 * heart1));
    for (let x0 = 0; x0 < w; x0 += SKIP) {
      const [height0, heart0, thick0, lane0] = [height1, heart1, thick1, lane1];
      x1 = x0 + SKIP - w / 2;
      inv = 1 / Math.sqrt(dyy + x1 * x1);
      height1 = (nRow + nR * x1) * inv;
      toward = (aRow + aR * x1) * inv;
      heart1 = toward > 0 ? toward * toward : 0;
      thick1 = 1 / (THIN + PUFF * heart1 * Math.max(0, toward));
      lane1 = 1 / (LANE * (0.6 + 0.8 * heart1));
      // Off the band at both ends, on the same side: the whole span is (it is a straight line between).
      if ((height0 > far && height1 > far) || (height0 < -far && height1 < -far)) continue;
      const end = Math.min(w, x0 + SKIP);
      const [dh, dheart, dthick, dlane] = [(height1 - height0) / SKIP, (heart1 - heart0) / SKIP, (thick1 - thick0) / SKIP, (lane1 - lane0) / SKIP];
      for (let x = x0 + ((y >> 1) & 1); x < end; x += 2) {
        const part = x - x0;
        const height = height0 + dh * part;
        // Across the band: past three of its thicknesses the fall-off is nothing.
        const t = (height < 0 ? -height : height) * (thick0 + dthick * part) * 32;
        if (t >= 64) continue;
        const heart = heart0 + dheart * part;
        const off = height - LANE_AT;
        const l = (off < 0 ? -off : off) * (lane0 + dlane * part) * 32;
        const lane = l >= 96 ? 1 : 1 - 0.8 * FALL[l | 0];
        const k = FALL[t | 0] * lane * (0.5 + 0.9 * heart) * strength * light;
        const threshold = BAYER[((x >> 1) & 3) + bayerRow];
        if (k * 1.5 <= threshold) continue;
        const i = row + x;
        if (pixels[i] !== 0) continue;
        const shade = Math.min(SHADES - 1, Math.floor(k * SHADES));
        pixels[i] = heart > threshold ? warmShades[shade] : coolShades[shade];
      }
    }
  }

  // The band's stars.
  const stars = bandStars();
  // A stretch can be in view only if its middle is within this of straight ahead: the corner of the screen, plus half a
  // stretch, plus the band's thickness (its stars stray at most about 0.4 off its middle line).
  const corner = Math.atan(Math.hypot(w / 2, h / 2) / focal);
  const reach = Math.cos(Math.min(Math.PI, corner + Math.PI / BUCKETS + 0.45 + (grand.on ? grand.ring * 3.5 : 0)));
  for (let b = 0; b < BUCKETS; b += 1) {
    if (stars.middle[b * 3] * camera.fx + stars.middle[b * 3 + 1] * camera.fy + stars.middle[b * 3 + 2] * camera.fz < reach) continue;
    const first = stars.start[b];
    const last = first + Math.round(amount * light * (stars.start[b + 1] - first));
    drawBandStars(stars, first, last, camera, w, h, pixels, colours, warm, cool, dye(palette, 'white'), black);
  }

  drawFarGalaxies(camera, w, h, pixels, palette, colours, black, distant);
}

function drawBandStars(stars: Band, first: number, last: number, camera: Camera, w: number, h: number, pixels: Uint32Array, colours: GalaxyColours, warm: number, cool: number, white: number, black: number): void {
  const focal = camera.focal;
  for (let n = first; n < last; n += 1) {
    let x = stars.dirs[n * 3], y = stars.dirs[n * 3 + 1], z = stars.dirs[n * 3 + 2];
    let spread = 1;
    if (grand.on) {
      const twin = twinOf(x, y, z);
      if (twin > 0.1) {
        const d = spot.x * camera.fx + spot.y * camera.fy + spot.z * camera.fz;
        if (d > 0.05) arc(pixels, w, h, w / 2 + ((spot.x * camera.rx + spot.y * camera.ry + spot.z * camera.rz) / d) * focal, h / 2 - ((spot.x * camera.ux + spot.y * camera.uy + spot.z * camera.uz) / d) * focal, spot.spread, overPage(black, stars.tone[n] > 0.72 ? warm : cool, drawnOut(stars.bright[n] * twin, spot.spread)), black);
      }
      imageOf(x, y, z);
      x = spot.x;
      y = spot.y;
      z = spot.z;
      spread = spot.spread;
    }
    const depth = x * camera.fx + y * camera.fy + z * camera.fz;
    if (depth < 0.05) continue;
    const sx = w / 2 + ((x * camera.rx + y * camera.ry + z * camera.rz) / depth) * focal;
    const sy = h / 2 - ((x * camera.ux + y * camera.uy + z * camera.uz) / depth) * focal;
    if (sx < 0 || sx >= w || sy < 0 || sy >= h) continue;
    const tone = stars.tone[n];
    const base = colours.sky ? (tone > 0.72 ? warm : tone > 0.45 ? white : cool) : colours.set(tone);
    if (spread > 1.4) arc(pixels, w, h, sx, sy, spread, overPage(black, base, drawnOut(stars.bright[n], spread)), black);
    else pixels[Math.floor(sy) * w + Math.floor(sx)] = overPage(black, base, stars.bright[n]);
  }
}

/**
 * THE NEIGHBOURS OF A GALAXY SEEN FROM OUTSIDE (docs/lanes/the-sky/FEEDBACK.md, 25 December, 21:12Z). From among its suns they are as good as infinitely far. From outside each has its own place on the thread, and grows and shrinks as the
 * galaxy does: infinitely far there too, a row of discs stood as large as ever beside a galaxy that had become a speck. From so many radii off its middle to so many the one goes over into the other; where one came in the two are the same.
 */
export const NEIGHBOURS = { from: 1.5, till: 3.5 };
const spotted = { x: 0, y: 0, z: 0, size: 0 };
/** The way to a neighbour from where one stands (one long), and how large it is seen (a sine). */
export function seenFrom(far: Far, from: { readonly x: number; readonly y: number; readonly z: number; readonly r: number } | null | undefined): { x: number; y: number; z: number; size: number } {
  Object.assign(spotted, { x: far.x, y: far.y, z: far.z, size: far.size });
  const { at } = far;
  if (from == null || at === undefined) return spotted;
  const t = Math.max(0, Math.min(1, Math.log(Math.max(1e-6, Math.hypot(from.x, from.y, from.z) / from.r) / NEIGHBOURS.from) / Math.log(NEIGHBOURS.till / NEIGHBOURS.from)));
  if (t <= 0) return spotted;
  const much = t * t * (3 - 2 * t);
  const [dx, dy, dz] = [at.x - from.x, at.y - from.y, at.z - from.z];
  const off = Math.max(1e-6, Math.hypot(dx, dy, dz));
  const [x, y, z] = [far.x + (dx / off - far.x) * much, far.y + (dy / off - far.y) * much, far.z + (dz / off - far.z) * much];
  const long = Math.max(1e-6, Math.hypot(x, y, z));
  // (Never larger than half the sky: one may fly right by it.)
  return Object.assign(spotted, { x: x / long, y: y / long, z: z / long, size: Math.min(0.5, far.size * (at.off / off) ** much) });
}
/** The far galaxies: small tilted ovals, a dithered haze round a bright core. */
function drawFarGalaxies(camera: Camera, w: number, h: number, pixels: Uint32Array, palette: Palette, colours: GalaxyColours, black: number, light: number): void {
  const focal = camera.focal;
  for (const far of farSky.list ?? farGalaxies()) {
    const seen = seenFrom(far, farSky.from);
    let { x: fx, y: fy, z: fz } = seen;
    const { size } = seen;
    if (grand.on) {
      imageOf(fx, fy, fz);
      ({ x: fx, y: fy, z: fz } = spot);
    }
    const depth = fx * camera.fx + fy * camera.fy + fz * camera.fz;
    if (depth < 0.2) continue;
    const cx = w / 2 + ((fx * camera.rx + fy * camera.ry + fz * camera.rz) / depth) * focal;
    const cy = h / 2 - ((fx * camera.ux + fy * camera.uy + fz * camera.uz) / depth) * focal;
    const long = (size * focal) / depth;
    if (long < 1.5 || cx < -long || cx > w + long || cy < -long || cy > h + long) continue;
    const short = Math.max(1, long * far.flat);
    const [c, s] = [Math.cos(far.lean), Math.sin(far.lean)];
    const tint = far.ink !== undefined ? far.ink : colours.sky ? dye(palette, far.tone < 0.5 ? 'vellum' : far.tone < 0.8 ? 'light-blue' : 'salmon') : colours.set(far.tone);
    const core = overPage(black, dye(palette, 'white'), 0.75 * light);
    // (A painted one, seen from outside a galaxy (`light` 0.4 at the far end): its haze goes down to the light the web's own are laid at there, `WEBSKY.light`
    // 0.6. NATURAL's inks are paler than the free ones, and beside a small galaxy it read as the brighter of the two. In a galaxy, and in STARFIELDPLUS, `light` is 1.)
    const pale = far.ink === undefined ? (1 + 2 * light) / 3 : 1;
    const x0 = Math.max(0, Math.floor(cx - long)), x1 = Math.min(w - 1, Math.ceil(cx + long));
    const y0 = Math.max(0, Math.floor(cy - long)), y1 = Math.min(h - 1, Math.ceil(cy + long));
    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) {
        const [ddx, ddy] = [x + 0.5 - cx, y + 0.5 - cy];
        const u = (ddx * c + ddy * s) / long;
        const v = (ddy * c - ddx * s) / short;
        const q = u * u + v * v;
        if (q >= 1) continue;
        const i = y * w + x;
        if (q < 0.04) {
          pixels[i] = core;
          continue;
        }
        const k = (1 - Math.sqrt(q)) ** 1.5;
        if (k * 1.3 * light > BAYER[(x & 3) + ((y & 3) << 2)]) pixels[i] = overPage(black, tint, (0.25 + 0.45 * k) * pale);
      }
    }
    // However small, the cell its middle falls in is core.
    const [mx, my] = [Math.floor(cx), Math.floor(cy)];
    if (mx >= 0 && mx < w && my >= 0 && my < h) pixels[my * w + mx] = core;
  }
}
