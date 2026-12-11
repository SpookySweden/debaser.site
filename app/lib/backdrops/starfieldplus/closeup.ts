/**
 * STARFIELDPLUS-2 step 3, CLOSE UP (SPEC-backgrounds.md, Luke 2026-11-30: "lets make it the best it can be"): what a sun and a
 * planet look like once they are big on the screen. Only drawn when a body is big (a sun more than `CLOSE.sun` cells across
 * its radius, a planet more than `CLOSE.planet`; the check sets them to Infinity to see the old sky), so every far view is cell for cell what it was.
 *
 * A sun (R1201-27; Luke, 2026-12-01: "im not a huge fan of the texture on the stars when up close"): a few big flat shapes in
 * three or four of its own tones, edges stepped, never grained or dithered; the heat deepening toward the edge in two hard
 * steps; a bright hard rim; two or three big dark spots; all turning with the sun's spin; and a clean halo in stepped rings
 * with chunky streamers, dithered only where it fades into the dark. A planet:
 * bands (some), or dark patches that turn (the rest). All made from one noise map on a sphere, drawn once, and a handful of
 * numbers: nothing is made anew while drawing.
 */
import { mix, pixel } from '../engine';
import { seeded } from './universe';

/** A sun bigger than this (radius in cells) gets a surface; a planet bigger than this gets bands or patches, and rings three. */
export const CLOSE = { sun: 8, planet: 5 };
/** OMEGA's suns close up burn (`sunBurn`); off, they are STARFIELDPLUS's, for the checks that hold OMEGA's picture to its dot for dot (`cover`: that nothing is drawn where the planet followed covers it). */
export const BURN = { on: true, cover: true };

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16);

/* ------------------------------------------------------------------ the noise map: longitude across, latitude down */
const MAP_W = 128;
const MAP_H = 64;
/** Smoother and bigger, for a planet's patches. */
const patches = new Float32Array(MAP_W * MAP_H);

function noiseMap(into: Float32Array, cells: number, seed: number): void {
  const random = seeded(seed);
  const lattice = new Float32Array(cells * cells);
  for (let n = 0; n < lattice.length; n += 1) lattice[n] = random();
  for (let y = 0; y < MAP_H; y += 1) {
    for (let x = 0; x < MAP_W; x += 1) {
      const fx = (x / MAP_W) * cells;
      const fy = (y / MAP_H) * (cells - 1);
      const [ix, iy] = [Math.floor(fx), Math.floor(fy)];
      const [tx, ty] = [fx - ix, fy - iy];
      const [sx, sy] = [tx * tx * (3 - 2 * tx), ty * ty * (3 - 2 * ty)];
      const at = (cx: number, cy: number) => lattice[(cy % cells) * cells + (cx % cells)];
      const top = at(ix, iy) * (1 - sx) + at(ix + 1, iy) * sx;
      const bottom = at(ix, iy + 1) * (1 - sx) + at(ix + 1, iy + 1) * sx;
      into[y * MAP_W + x] = top * (1 - sy) + bottom * sy;
    }
  }
}

noiseMap(patches, 6, 31415);
(() => {
  const fine = new Float32Array(MAP_W * MAP_H);
  noiseMap(fine, 17, 14142);
  for (let n = 0; n < patches.length; n += 1) patches[n] = patches[n] * 0.62 + fine[n] * 0.38;
})();
/**
 * The ground of planet `which` (as `bandedDisc` turns it: `which` its own shift round) at `angle` radians round from where its
 * map starts and latitude `lat`: the patch map's value there, low where `bandedDisc` draws its dark patches (seas, for the
 * weather: `climate.ts`).
 */
export function groundAt(which: number, angle: number, lat: number): number {
  const row = Math.min(MAP_H - 1, Math.max(0, Math.floor(((lat + Math.PI / 2) / Math.PI) * MAP_H)));
  const u = ((Math.floor((angle / (Math.PI * 2)) * MAP_W + hash(which) * MAP_W) % MAP_W) + MAP_W) % MAP_W;
  return patches[row * MAP_W + u];
}

/* ------------------------------------------------------------------ the sun's shapes (R1201-27) */
const SUN_W = 512;
const SUN_H = 256;
/** Per cell of the sun's map: its shape's tone step (0 to 2), plus SEAM on the line between two shapes, or SPOT. */
const sunMap = new Uint8Array(SUN_W * SUN_H);
const SEAM = 8;
const SPOT = 16;

/** The point on the unit sphere for a cell of the map (longitude across, latitude down). */
function sphereAt(x: number, y: number): [number, number, number] {
  const lon = ((x + 0.5) / SUN_W) * Math.PI * 2;
  const lat = ((y + 0.5) / SUN_H) * Math.PI - Math.PI / 2;
  return [Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon)];
}

/** Makes the sun's map, once: middling convection cells with a thin darker seam between them (Luke's pick, A). */
function makeSunMap(): void {
  const random = seeded(27182);
  const point = (): [number, number, number] => {
    const z = random() * 2 - 1;
    const a = random() * Math.PI * 2;
    const q = Math.sqrt(1 - z * z);
    return [q * Math.cos(a), z, q * Math.sin(a)];
  };
  const centres = Array.from({ length: 48 }, () => ({ at: point(), tone: Math.floor(random() * 3) }));
  // Their places in one flat row: read for every cell of the map (6 million times), they are a tenth of the wait as that.
  const places = Float64Array.from(centres.flatMap((centre) => centre.at));
  // Two or three big dark spots, in the middle latitudes.
  const spots = Array.from({ length: 3 }, () => {
    const lon = random() * Math.PI * 2;
    const lat = (random() < 0.5 ? -1 : 1) * (0.25 + random() * 0.35);
    return { at: [Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon)] as const, size: Math.cos(0.11 + random() * 0.07) };
  });
  for (let y = 0; y < SUN_H; y += 1) {
    for (let x = 0; x < SUN_W; x += 1) {
      const spot = sphereAt(x, y);
      const px = spot[0], py = spot[1], pz = spot[2];
      // The nearest two centres: the nearest gives the shape, a near tie draws the seam between them.
      let best = -2, next = -2, nearest = 0;
      for (let c = 0; c < places.length; c += 3) {
        const dot = px * places[c] + py * places[c + 1] + pz * places[c + 2];
        if (dot > best) {
          next = best;
          best = dot;
          nearest = c;
        } else if (dot > next) next = dot;
      }
      const tone = centres[nearest / 3].tone;
      let value = best - next < 0.008 ? tone | SEAM : tone;
      if (spots.some((spot) => px * spot.at[0] + py * spot.at[1] + pz * spot.at[2] > spot.size)) value = SPOT;
      sunMap[y * SUN_W + x] = value;
    }
  }
}
makeSunMap();

/** A tiny number from a number: which sun, which planet, so each one is turned and flipped its own way. */
function hash(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/** Corona streamers by pseudo-angle: how bright the haze is in each direction (256 slots round). */
const STREAMERS = 256;
const streamers = new Float32Array(STREAMERS);
(() => {
  const random = seeded(8675);
  const lobes = Array.from({ length: 7 }, () => ({ at: random() * STREAMERS, wide: 3 + random() * 7, size: 0.5 + random() * 0.5 }));
  for (let n = 0; n < STREAMERS; n += 1) {
    let k = 0;
    for (const lobe of lobes) {
      let d = Math.abs(n - lobe.at);
      d = Math.min(d, STREAMERS - d);
      k = Math.max(k, lobe.size * Math.max(0, 1 - d / lobe.wide));
    }
    streamers[n] = k;
  }
})();

const SHADES = 5;
/** How bright a cell is (its three channels added). */
const shineOf = (p: number): number => (p & 255) + ((p >>> 8) & 255) + ((p >>> 16) & 255);
const shade = new Uint32Array(SHADES);
const ring = new Uint32Array(3);

/**
 * A big sun: the disc with its surface, then the halo. `core` is its brightest tone; `spin` its turn in radians; `which` makes
 * each sun turned and flipped its own way. The halo only lands on empty cells, and `glow` (the GLOW knob) is how far it
 * reaches: none at 0. From `CLOSE.sun` to twice that the shapes come in (no seams and fewer steps while it is small), so a
 * sun growing on the screen does not jump from the plain disc to the shapes.
 */
export function sunClose(pixels: Uint32Array, w: number, h: number, cx: number, cy: number, r: number, glow: number, colour: number, core: number, spin: number, which: number): void {
  const black = pixel(0, 0, 0);
  // Brightest to darkest: the hot middle, the colour lifted, the colour, then two deeper.
  shade[0] = core;
  shade[1] = mix(colour, core, 0.45);
  shade[2] = colour;
  shade[3] = mix(black, colour, 0.74);
  shade[4] = mix(black, colour, 0.52);
  ring[0] = mix(black, colour, 0.55);
  ring[1] = mix(black, colour, 0.42);
  ring[2] = mix(black, colour, 0.3);
  const flip = hash(which) < 0.5 ? 1 : -1;
  const shift = hash(which + 7) * SUN_W;
  const turn = (spin / (Math.PI * 2)) * SUN_W * flip;
  const grown = Math.min(1, Math.max(0, (r - CLOSE.sun) / CLOSE.sun));
  // A seam is about 0.03 of a turn of the sphere wide: drawn only once that is a cell or more on the screen, so it never
  // breaks into dots.
  const seamsOn = grown >= 0.5 && r >= 40;
  const stepMost = grown >= 0.25 ? 2 : 1;
  const rimFrom = grown >= 0.25 ? r - Math.max(1, r * 0.05) : r + 1;

  // The halo's reach is held to the screen's width (its cost), never under the disc: the box drawn is the reach round the
  // middle, and a sun bigger than the screen was cut by it in a straight vertical line (B11, Luke's shot of 2026-12-06).
  const outer = glow > 0 ? Math.max(r, Math.min(w, r * (1.5 + glow * 1.1) + glow * 6)) : r;
  // Big on the screen the map's cells (SUN_H rows down the sphere) are many dots each and their stairs show as hard straight
  // edges: from a cell 2 dots tall to 4 the read is shifted by up to a cell, in the dither, so a shape's edge breaks up.
  const jitter = Math.min(1, Math.max(0, (r * Math.PI) / SUN_H / 2 - 1));
  // A flat collar of stepped rings close round the disc; beyond it the haze, dithered as it fades into the dark.
  const stepped = Math.min(outer, r * 1.25);
  const x0 = Math.max(0, Math.floor(cx - outer));
  const x1 = Math.min(w - 1, Math.ceil(cx + outer));
  const y0 = Math.max(0, Math.floor(cy - outer));
  const y1 = Math.min(h - 1, Math.ceil(cy + outer));
  const rr = r * r;
  const slow = Math.floor(spin * 6);
  for (let y = y0; y <= y1; y += 1) {
    const ddy = y + 0.5 - cy;
    const ny = ddy / r;
    // Down the sphere at this row: the map row, and how wide a turn is here.
    const lat = Math.asin(Math.max(-1, Math.min(1, ny)));
    const row = Math.min(SUN_H - 1, Math.floor(((lat + Math.PI / 2) / Math.PI) * SUN_H)) * SUN_W;
    const across = Math.sqrt(Math.max(0.0001, 1 - ny * ny));
    for (let x = x0; x <= x1; x += 1) {
      const ddx = x + 0.5 - cx;
      const d2 = ddx * ddx + ddy * ddy;
      const i = y * w + x;
      if (d2 <= rr) {
        const d = Math.sqrt(d2);
        // The rim: a hard bright line round the edge.
        if (d >= rimFrom) {
          pixels[i] = shade[0];
          continue;
        }
        const mu = Math.sqrt(Math.max(0, 1 - d2 / rr));
        const lon = Math.asin(Math.max(-1, Math.min(1, ddx / r / across)));
        const nudge = jitter > 0 ? (BAYER[(x & 3) + ((y & 3) << 2)] - 0.5) * jitter : 0;
        const u = (((Math.floor(((lon + Math.PI / 2) / Math.PI) * (SUN_W / 2) + shift + turn + nudge) % SUN_W) + SUN_W) % SUN_W) | 0;
        const at = jitter > 0 ? Math.min(SUN_H - 1, Math.max(0, Math.floor(((lat + Math.PI / 2) / Math.PI) * SUN_H + (BAYER[((x + 2) & 3) + (((y + 1) & 3) << 2)] - 0.5) * jitter))) * SUN_W : row;
        const cell = sunMap[at + u];
        // The heat deepening toward the edge in two hard steps; the shape's own step on top; a seam or spot darker still.
        // (each step two shades deep, so the edge reads darker than the middle whatever cells lie on it)
        const limb = mu > 0.62 ? 0 : mu > 0.3 ? 2 : 3;
        const step = cell === SPOT ? 4 : seamsOn && (cell & SEAM) !== 0 ? limb + 2 : limb + Math.min(stepMost, cell & 7);
        pixels[i] = shade[Math.min(SHADES - 1, step)];
        continue;
      }
      if (glow <= 0) continue;
      const d = Math.sqrt(d2);
      if (d >= outer) continue;
      const under = pixels[i];
      // The halo: thinning outward in streamers by direction (a pseudo-angle: no arctangent), turning slowly. The collar
      // takes the streamers in chunky wedges, three flat tones; the haze beyond is the collar's last tone, thinning in a dither.
      const pa = ddy / (Math.abs(ddx) + Math.abs(ddy));
      const dir = ddx >= 0 ? 1 + pa : 3 - pa;
      if (d < stepped) {
        const slot = Math.floor((dir * 64 + slow) / 8) * 8;
        const lobe = streamers[((slot % STREAMERS) + STREAMERS) % STREAMERS];
        const k = (1 - (d - r) / (stepped - r)) * (0.5 + 0.6 * lobe);
        const tone = k > 0.6 ? ring[0] : k > 0.3 ? ring[1] : ring[2];
        // The collar is flat and lit: faint dust and far stars behind it are covered (no holes in it), brighter things stay.
        if (under === 0 || shineOf(under) < shineOf(tone)) pixels[i] = tone;
        continue;
      }
      if (under !== 0) continue;
      const lobe = streamers[((Math.floor(dir * 64 + slow) % STREAMERS) + STREAMERS) % STREAMERS];
      const k = (1 - (d - r) / (outer - r)) ** 2 * (0.55 + 0.9 * lobe);
      if (k > BAYER[(x & 3) + ((y & 3) << 2)] * 1.15) pixels[i] = ring[2];
    }
  }
}

/* ------------------------------------------------------------------ OMEGA's burning sun */

/** Its noise: one map wrapped round the sphere (longitude across, latitude down), and one wrapped both ways (round it, and out). */
const BURN_W = 256;
const BURN_H = 128;
const FLAME_W = 128;
const FLAME_H = 64;
const burnMap = new Float32Array(BURN_W * BURN_H);
const flameMap = new Float32Array(FLAME_W * FLAME_H);
(() => {
  const random = seeded(16180);
  // Clumps on the sphere: a lattice in space, read where the sphere's skin cuts it, so nothing pinches at the poles.
  const N = 32;
  const lattice = Float32Array.from({ length: N * N * N }, () => random());
  const at = (x: number, y: number, z: number): number => lattice[(x & (N - 1)) + (y & (N - 1)) * N + (z & (N - 1)) * N * N];
  const noise = (x: number, y: number, z: number): number => {
    const [ix, iy, iz] = [Math.floor(x), Math.floor(y), Math.floor(z)];
    const soft = (t: number) => t * t * (3 - 2 * t);
    const [tx, ty, tz] = [soft(x - ix), soft(y - iy), soft(z - iz)];
    const mid = (a: number, b: number, t: number) => a + (b - a) * t;
    const row = (oy: number, oz: number) => mid(at(ix, iy + oy, iz + oz), at(ix + 1, iy + oy, iz + oz), tx);
    return mid(mid(row(0, 0), row(1, 0), ty), mid(row(0, 1), row(1, 1), ty), tz);
  };
  for (let y = 0; y < BURN_H; y += 1) {
    const lat = ((y + 0.5) / BURN_H) * Math.PI - Math.PI / 2;
    for (let x = 0; x < BURN_W; x += 1) {
      const lon = (x / BURN_W) * Math.PI * 2;
      const [px, py, pz] = [Math.cos(lat) * Math.cos(lon) + 4, Math.sin(lat) + 4, Math.cos(lat) * Math.sin(lon) + 4];
      burnMap[y * BURN_W + x] = noise(px * 3.2, py * 3.2, pz * 3.2) * 0.4 + noise(px * 7, py * 7, pz * 7) * 0.4 + noise(px * 14, py * 14, pz * 14) * 0.2;
    }
  }
  const tile = (x: number, y: number, n: number, m: number, plane: number): number => {
    const [ix, iy] = [Math.floor(x), Math.floor(y)];
    const soft = (t: number) => t * t * (3 - 2 * t);
    const [tx, ty] = [soft(x - ix), soft(y - iy)];
    const a = at(ix % n, iy % m, plane) * (1 - tx) + at((ix + 1) % n, iy % m, plane) * tx;
    const b = at(ix % n, (iy + 1) % m, plane) * (1 - tx) + at((ix + 1) % n, (iy + 1) % m, plane) * tx;
    return a * (1 - ty) + b * ty;
  };
  for (let y = 0; y < FLAME_H; y += 1) {
    for (let x = 0; x < FLAME_W; x += 1) {
      const [u, v] = [x / FLAME_W, y / FLAME_H];
      flameMap[y * FLAME_W + x] = tile(u * 10, v * 4, 10, 4, 1) * 0.45 + tile(u * 22, v * 8, 22, 8, 9) * 0.35 + tile(u * 32, v * 16, 32, 16, 20) * 0.2;
    }
  }
})();

/** A map read between its cells, wrapped across and (with `h` a power of two) down. */
function readMap(map: Float32Array, w: number, h: number, u: number, v: number): number {
  const [iu, iv] = [Math.floor(u), Math.floor(v)];
  const [tu, tv] = [u - iu, v - iv];
  const a = iu & (w - 1);
  const b = (iu + 1) & (w - 1);
  const c = (iv & (h - 1)) * w;
  const d = ((iv + 1) & (h - 1)) * w;
  const top = map[c + a] + (map[c + b] - map[c + a]) * tu;
  return top + (map[d + a] + (map[d + b] - map[d + a]) * tu - top) * tv;
}

/** How far apart two colours are. */
const apart = (a: number, b: number): number => Math.abs((a & 255) - (b & 255)) + Math.abs(((a >>> 8) & 255) - ((b >>> 8) & 255)) + Math.abs(((a >>> 16) & 255) - ((b >>> 16) & 255));
/** How long the flames are along the row being drawn (`sunBurn`): -1 where not worked out yet. */
let flameRow = new Float32Array(512);
let flameNext = new Float32Array(512);
/** The cells of each row that something in front covers whole: from the first to the last of them (none: the last before the first). */
export type Cover = { from: Int32Array; to: Int32Array };
const BURN_TONES = 6;
const burn = new Uint32Array(BURN_TONES);
const flame = new Uint32Array(4);

/**
 * CYCLICAL OMEGA's big sun, burning (2026-12-11; in place of `sunClose`, which STARFIELDPLUS keeps). The disc in six flat
 * tones, white-hot in the middle and cooling to a dark edge, mottled: clumps of hotter and cooler, their edges as ragged as
 * they fall, boiling slowly as it turns. Round it a corona of flames licking outward, solid against the edge and thinning
 * into the dark in a dither. A pale or yellow sun cools toward `warm` (the theme's orange); any other deepens in its own
 * colour. `glow` (the GLOW knob) is how far the corona reaches: none at 0. `cover`: the cells of each row that what is drawn
 * over it next covers whole (from, to; none where to is before from), which are left as they are.
 */
export function sunBurn(pixels: Uint32Array, w: number, h: number, cx: number, cy: number, r: number, glow: number, colour: number, core: number, warm: number, clock: number, which: number, cover?: Cover): void {
  const black = pixel(0, 0, 0);
  const [cr, cg, cb] = [colour & 255, (colour >>> 8) & 255, (colour >>> 16) & 255];
  const pale = Math.min(cr, cg, cb) >= 140;
  const yellow = cr >= 190 && cg >= 120 && cb < 140;
  const cool = pale ? warm : yellow ? mix(colour, warm, 0.7) : colour;
  // Nothing to cool to (a sky all of one colour): its own colour, darker.
  const edge = (pale || yellow) && apart(cool, colour) < 60 ? mix(black, colour, 0.7) : cool;
  burn[0] = core;
  // A colour with no brighter core of its own (a theme's one star colour) steps down from itself.
  const plain = apart(core, colour) < 90;
  burn[1] = plain ? mix(colour, pale || yellow ? edge : black, 0.14) : mix(colour, core, 0.5);
  burn[2] = pale || plain ? mix(colour, pale || yellow ? edge : black, 0.38) : colour;
  burn[3] = pale ? mix(colour, edge, 0.85) : mix(mix(colour, edge, 0.6), black, 0.14);
  burn[4] = mix(black, edge, 0.68);
  burn[5] = mix(black, edge, 0.44);
  flame[0] = mix(black, edge, 0.74);
  flame[1] = mix(black, edge, 0.54);
  flame[2] = mix(black, edge, 0.38);
  flame[3] = mix(black, edge, 0.25);
  const flip = hash(which) < 0.5 ? 1 : -1;
  const shift = hash(which + 7) * BURN_W;
  // Two readings of the same clumps, turning at different speeds: where they fall together it is hottest, so it boils.
  const turnA = shift + clock * 2 * flip;
  const turnB = shift * 1.7 + clock * 1.1 * flip;
  const grown = Math.min(1, Math.max(0, (r - CLOSE.sun) / CLOSE.sun));
  // As far as the old halo's, held to the screen's width (B11: never under the disc).
  const outer = glow > 0 ? Math.max(r, Math.min(w, r * (1.5 + glow * 1.1) + glow * 6)) : r;
  const reach = Math.max(1e-6, outer - r);
  const x0 = Math.max(0, Math.floor(cx - outer));
  const x1 = Math.min(w - 1, Math.ceil(cx + outer));
  const y0 = Math.max(0, Math.floor(cy - outer));
  const y1 = Math.min(h - 1, Math.ceil(cy + outer));
  const rr = r * r;
  const out = clock * 4;
  // The clumps are worked out every few cells along a row and shared out between, the fewer the smaller the sun.
  const gap = r >= 36 ? 4 : r >= 18 ? 2 : 1;
  const churn = 0.3 + 0.4 * grown;
  // The flames' lengths likewise, every few cells of every few rows, blended between.
  const block = r >= 100 ? 5 : r >= 70 ? 4 : r >= 40 ? 3 : r >= 20 ? 2 : 1;
  if (flameRow.length < w + 8) [flameRow, flameNext] = [new Float32Array(w + 8), new Float32Array(w + 8)];
  flameNext.fill(-1);
  const flameAt = (x: number, y: number): number => {
    const [dx, dy] = [x + 0.5 - cx, y + 0.5 - cy];
    const far = Math.sqrt(dx * dx + dy * dy) / r;
    const dir = (Math.atan2(dy, dx) / (Math.PI * 2) + 0.5) * FLAME_W * 2;
    // Each bends one way and the other as it climbs, so none is a straight spike.
    const bend = (readMap(flameMap, FLAME_W, FLAME_H, dir * 0.5 + 31, far * 9 - out * 0.6) - 0.5) * Math.max(0, Math.min(1, (far - 1) * 2.5)) * 26;
    const lick = readMap(flameMap, FLAME_W, FLAME_H, dir + bend + shift, far * 22 - out);
    return 0.08 + 2 * lick * lick * lick;
  };
  const flameEnd = (m: number, top: number, down: number): number => {
    if (flameRow[m] < 0) flameRow[m] = flameAt(x0 + m * block, top);
    if (down === 0) return flameRow[m];
    if (flameNext[m] < 0) flameNext[m] = flameAt(x0 + m * block, top + block);
    return flameRow[m] + ((flameNext[m] - flameRow[m]) * down) / block;
  };
  for (let y = y0; y <= y1; y += 1) {
    const ddy = y + 0.5 - cy;
    const ny = Math.max(-1, Math.min(1, ddy / r));
    const v = ((asinOf(ny) + Math.PI / 2) / Math.PI) * (BURN_H - 1);
    const across = Math.sqrt(Math.max(0.0001, 1 - ny * ny)) * r;
    const bayerRow = (y & 3) << 2;
    const row = y * w;
    const clumpAt = (x: number): number => {
      const u = ((asinOf((x + 0.5 - cx) / across) + Math.PI / 2) / Math.PI) * (BURN_W / 2);
      return readMap(burnMap, BURN_W, BURN_H, u + turnA, v) + readMap(burnMap, BURN_W, BURN_H, u + turnB + 97, BURN_H - 1 - v) - 1;
    };
    // This row's share of the disc: none when it is above or below it.
    const half = ddy * ddy < rr ? Math.sqrt(rr - ddy * ddy) : -1;
    const from = half < 0 ? x1 + 1 : Math.max(x0, Math.ceil(cx - half - 0.5));
    const to = half < 0 ? x1 : Math.min(x1, Math.floor(cx + half - 0.5));
    const hidFrom = cover === undefined ? 0 : cover.from[y];
    const hidTo = cover === undefined ? -1 : cover.to[y];
    let next = from <= to ? clumpAt(from) : 0;
    for (let x = from; x <= to; ) {
      if (x >= hidFrom && x + gap <= hidTo + 1) {
        // On past what is covered, in whole steps, so the clumps beyond it fall where they always do.
        x += Math.floor((hidTo + 1 - x) / gap) * gap;
        if (x <= to) next = clumpAt(x);
        continue;
      }
      const last = Math.min(to + 1, x + gap);
      const a = next;
      next = clumpAt(Math.min(last, to));
      const by = (next - a) / (last - x);
      for (let n = 0; x < last; x += 1, n += 1) {
        const ddx = x + 0.5 - cx;
        // Cooler to the edge (a sun's own limb), the clumps hotter and cooler than it.
        const heat = 0.36 + 0.54 * Math.sqrt(Math.max(0, 1 - (ddx * ddx + ddy * ddy) / rr)) + (a + by * n) * churn;
        pixels[row + x] = burn[heat > 0.87 ? 0 : heat > 0.72 ? 1 : heat > 0.55 ? 2 : heat > 0.33 ? 3 : heat > 0.16 ? 4 : 5];
      }
    }
    if (glow <= 0) continue;
    const down = (y - y0) % block;
    if (down === 0) {
      [flameRow, flameNext] = [flameNext, flameRow];
      if (y === y0) flameRow.fill(-1);
      flameNext.fill(-1);
    }
    let [until, right, step, long, was] = [-1, 0, 0, 0, 0];
    for (let x = x0; x <= x1; x += 1) {
      if (x >= from && x <= to) {
        x = to;
        continue;
      }
      if (x >= hidFrom && x < hidTo) {
        x = hidTo;
        continue;
      }
      const ddx = x + 0.5 - cx;
      const d2 = ddx * ddx + ddy * ddy;
      if (d2 >= outer * outer) continue;
      const d = Math.sqrt(d2);
      const k = 1 - (d - r) / reach;
      const bayer = BAYER[(x & 3) + bayerRow];
      // The haze round it all, and the flames in it: as long as the licks are strong, streaming outward.
      const haze = k * k * 0.42;
      let lit = haze;
      if (k > 0.3) {
        if (x >= until) {
          // A new block: its two ends, from this row of them and the next.
          const m = Math.floor((x - x0) / block);
          const at = x0 + m * block;
          const left = until === at ? right : flameEnd(m, y - down, down);
          right = flameEnd(m + 1, y - down, down);
          step = (right - left) / block;
          long = left + step * (x - at);
          until = at + block;
        } else long += step * (x - was);
        was = x;
        lit += Math.max(0, 1 - (d - r) / (reach * long));
      }
      if (lit <= bayer) continue;
      // A flame covers all that was drawn behind it, whatever its light (a galaxy, a black hole's ring); the haze, nothing.
      if (lit > 0.36 || pixels[row + x] === 0) pixels[row + x] = flame[lit > 1.05 ? 0 : lit > 0.75 ? 1 : lit > 0.36 ? 2 : 3];
    }
  }
}

/**
 * ATMOSPHERES (R1201-40 push 3; Luke, 2026-12-02, to "how thick should planet atmospheres look?": "Thin, thicker on giants
 * (Recommended)"): how thick a planet's air is, as a share of its radius. Giants (radius over 0.5) the thickest, the middling
 * banded ones thinner, the small rocky ones a hairline or none at all (about half of them have no air).
 */
export function airOf(radius: number, tone: number): number {
  if (radius > 0.5) return 0.03 + (radius - 0.5) * 0.05;
  if (radius > 0.36) return 0.017;
  return (tone * 37.1) % 1 < 0.45 ? 0 : 0.008;
}

/** An atmosphere thinner than this many cells is not drawn (a planet just past `CLOSE.planet` looks as it did). */
const AIR_LEAST = 0.75;

/**
 * How a disc is lit when less than half the ball can be seen (SKYLINE: from 1.1 radii out only a cap about 25 degrees across):
 * the cap is spread over the whole disc, so a point that far from its middle is lit as the true ground there is. Per share of the
 * disc's radius squared, `sin(a) / d` and `cos(a)` of the true angle `a` from the middle of what is seen; made for one `cap`
 * at a time.
 */
const CAP_BINS = 512;
const capSin = new Float32Array(CAP_BINS + 1);
const capCos = new Float32Array(CAP_BINS + 1);
let capMade = -1;
function makeCap(cap: number): void {
  if (cap === capMade) return;
  capMade = cap;
  const k = cap / (Math.PI / 2);
  for (let b = 0; b <= CAP_BINS; b += 1) {
    const d = Math.sqrt(Math.min(1, (b + 0.5) / CAP_BINS));
    const a = Math.asin(d) * k;
    capSin[b] = Math.sin(a) / d;
    capCos[b] = Math.cos(a);
  }
}

/**
 * A big planet, lit on the side facing its sun (`lx, ly, lz`, as `litDisc`): `bands` stripes across it, tipped by `tilt`
 * (0 for none: then dark patches turning with `spin`, like seas and land). Same lit and night sides and dithered edge as `litDisc`.
 * With `air` (a share of the radius, `airOf`): a lit haze inside the edge on the sunny side, a dim twilight band where day turns
 * to night, and outside the edge a rim against space in three stepped shades, dithered only where it fades into the dark. All
 * in the planet's own colour paled, and the rim only on empty cells, the stars behind showing through.
 * With `cap` (the angle from the middle of what is seen to its edge, under a right angle when closer than a few radii): lit as
 * that much of the ball, so close up the ground under the camera is lit when it is day there.
 */
export function bandedDisc(pixels: Uint32Array, w: number, h: number, cx: number, cy: number, r: number, lx: number, ly: number, lz: number, colour: number, night: number, bands: number, tilt: number, spin: number, which: number, white: number, air = 0, cap = Math.PI / 2): void {
  const black = pixel(0, 0, 0);
  const dark = mix(black, colour, 0.74);
  const darker = mix(black, colour, 0.55);
  const paleBand = mix(colour, white, 0.2);
  const tones = [colour, darker, paleBand, dark];
  const [ct, st] = [Math.cos(tilt), Math.sin(tilt)];
  const shift = hash(which) * MAP_W;
  const turn = (spin / (Math.PI * 2)) * MAP_W;
  // The air, when it is thick enough on the screen to be seen: how far out it reaches, and its shades.
  const thick = air * r >= AIR_LEAST ? air : 0;
  const reach = r * (1 + thick);
  const haze = mix(colour, white, 0.5);
  const airShades = [haze, mix(black, haze, 0.62), mix(black, haze, 0.34)];
  const dusk = mix(night, haze, 0.25);
  // Seen whole (half the ball) unless `cap` says less; then its edge is lit as the true edge, and the rest by the table.
  const capped = cap < Math.PI / 2 - 1e-9;
  if (capped) makeCap(cap);
  const edgeSin = capped ? Math.sin(cap) : 1;
  const edgeCos = capped ? Math.cos(cap) : 0;
  const x0 = Math.max(0, Math.floor(cx - reach));
  const x1 = Math.min(w - 1, Math.ceil(cx + reach));
  const y0 = Math.max(0, Math.floor(cy - reach));
  const y1 = Math.min(h - 1, Math.ceil(cy + reach));
  for (let y = y0; y <= y1; y += 1) {
    const ny = (y + 0.5 - cy) / r;
    const lat = Math.asin(Math.max(-1, Math.min(1, ny)));
    const row = Math.min(MAP_H - 1, Math.floor(((lat + Math.PI / 2) / Math.PI) * MAP_H)) * MAP_W;
    const across = Math.sqrt(Math.max(0.0001, 1 - ny * ny));
    for (let x = x0; x <= x1; x += 1) {
      const nx = (x + 0.5 - cx) / r;
      const d2 = nx * nx + ny * ny;
      if (d2 > 1) {
        if (thick === 0) continue;
        // The rim against space: on the side toward the sun (a little round the edge, as air scatters), fading outward.
        const d = Math.sqrt(d2);
        const out = (d - 1) / thick;
        if (out >= 1) continue;
        const i = y * w + x;
        if (pixels[i] !== 0) continue;
        const sun = Math.min(1, Math.max(0, ((edgeSin * (nx * lx + ny * ly)) / d - edgeCos * lz + 0.18) / 0.5));
        const k = (1 - out) * sun;
        if (k <= 0) continue;
        const bayer = BAYER[(x & 3) + ((y & 3) << 2)];
        if (k > 0.62) pixels[i] = airShades[0];
        else if (k > 0.34) pixels[i] = airShades[1];
        else if (k > bayer * 0.34) pixels[i] = airShades[2];
        continue;
      }
      const bin = capped ? Math.min(CAP_BINS, (d2 * CAP_BINS) | 0) : 0;
      const brightness = capped ? capSin[bin] * (nx * lx + ny * ly) - capCos[bin] * lz : nx * lx + ny * ly - Math.sqrt(1 - d2) * lz;
      const bayer = BAYER[(x & 3) + ((y & 3) << 2)];
      if (thick > 0) {
        // Inside the edge on the sunny side, the air seen edge-on: a lit haze band, its inner edge dithered.
        const inward = (1 - Math.sqrt(d2)) / (thick * 0.6);
        if (inward < 1 && brightness > 0.12 && (inward < 0.7 || bayer < 0.5)) {
          pixels[y * w + x] = haze;
          continue;
        }
        // Where day turns to night: a dim, thin band in the air's colour, dithered on both sides.
        const band = (-0.12 - brightness) / (thick * 1.2);
        if (band > 0 && band < 1 && (band > 0.2 && band < 0.8 ? true : bayer < 0.5)) {
          pixels[y * w + x] = dusk;
          continue;
        }
      }
      let body = colour;
      if (bands > 0) {
        // Stripes across the planet's tipped axis, their edges wobbling a little and dithered.
        const v = (ny * ct - nx * st + 1) * 0.5 * bands + (patches[row + ((Math.floor((nx / across + 1) * 20 + shift) % MAP_W) + MAP_W) % MAP_W] - 0.5) * 0.7;
        const f = v - Math.floor(v);
        const index = Math.floor(v);
        // Edges dithered into the next stripe's tone.
        const edge = bayer < 0.5 ? (f < 0.14 ? -1 : f > 0.86 ? 1 : 0) : 0;
        body = tones[(((index + edge) % 4) + 4) % 4];
      } else {
        const lon = Math.asin(Math.max(-1, Math.min(1, nx / across)));
        const u = (((Math.floor(((lon + Math.PI / 2) / Math.PI) * (MAP_W / 2) + shift + turn) % MAP_W) + MAP_W) % MAP_W) | 0;
        const p = patches[row + u] + (bayer - 0.5) * 0.12;
        body = p < 0.36 ? darker : p < 0.46 ? dark : colour;
      }
      pixels[y * w + x] = brightness > 0.12 ? body : brightness > -0.12 && bayer < 0.5 ? body : night;
    }
  }
}

/** asin from -1 to 1 by table (the clouds ask it for every cell of a planet filling the screen). */
const ASIN_STEPS = 2048;
const ASIN = Float32Array.from({ length: ASIN_STEPS + 1 }, (_, n) => Math.asin(-1 + (2 * n) / ASIN_STEPS));
const asinOf = (v: number): number => ASIN[Math.round(((v < -1 ? -1 : v > 1 ? 1 : v) + 1) * (ASIN_STEPS / 2))];
/** A cloud's edge: clear under EDGE_LOW cover, solid from EDGE_LOW + 1 / EDGE_SPAN, dithered between. */
const EDGE_LOW = 0.12;
const EDGE_SPAN = 1 / 0.28;
/** The clouds read their grid once for each BLOCK x BLOCK dots (each dot keeps its own dither). */
const BLOCK = 2;

/**
 * CLIMATE AND WEATHER (DESCENT push 5, `climate.ts`): a planet's clouds and storms over its disc, as `bandedDisc` drew it (same
 * middle, radius, light, `cap` and, for a banded world, `tilt`). `cloud` and `storm` are its climate grid (`rows` of latitude by
 * `cols` round), `sunAt` the longitude its sun is over on that grid: the grid is turned so its sun sits where this disc is lit,
 * so the cloud that forms by day is on the lit side, the cloud of the cooling evening along the line into night. Each cell is
 * covered or not by a dither on how cloudy it is there (ragged at the edges by the patch map), in the planet's colour paled
 * toward white by day, faint on the night side; a storm darker, its core solid. Only over the disc (the air's rim stays).
 */
export function cloudDisc(pixels: Uint32Array, w: number, h: number, cx: number, cy: number, r: number, lx: number, ly: number, lz: number, colour: number, night: number, white: number, tilt: number, cap: number, cloud: Float32Array, storm: Float32Array, rows: number, cols: number, sunAt: number): void {
  const black = pixel(0, 0, 0);
  const lit = mix(colour, white, 0.72);
  const shade = mix(colour, white, 0.42);
  const dusk = mix(night, lit, 0.35);
  const dark = mix(night, white, 0.1);
  const stormLit = mix(black, lit, 0.6);
  const stormCore = mix(black, colour, 0.42);
  const stormDark = mix(black, night, 0.75);
  const [ct, st] = [Math.cos(tilt), Math.sin(tilt)];
  // Where the sun is over this disc, round the tipped axis: the grid's `sunAt` goes there.
  const turn = sunAt - Math.atan2(lx * ct + ly * st, -lz);
  const perLon = cols / (Math.PI * 2);
  const perLat = rows / Math.PI;
  const capped = cap < Math.PI / 2 - 1e-9;
  if (capped) makeCap(cap);
  const x0 = Math.max(0, Math.floor(cx - r));
  const x1 = Math.min(w - 1, Math.ceil(cx + r));
  const y0 = Math.max(0, Math.floor(cy - r));
  const y1 = Math.min(h - 1, Math.ceil(cy + r));
  // The grid is read once for each block of BLOCK x BLOCK dots: a grid cell spans dozens of dots up close, and read for every
  // dot the clouds cost SKYLINE 5.5 ms a frame on SERVER (push 5's frame budget). Each dot keeps its own dither, its own test
  // against the disc's edge and its own lit-or-night side; only where it sits on the grid is shared with its block.
  const r2 = r * r;
  for (let by = y0; by <= y1; by += BLOCK) {
    const yEnd = Math.min(y1, by + BLOCK - 1);
    // The block row's nearest line to the middle: past the disc, the whole row is.
    const dyNear = cy < by ? by - cy : cy > yEnd + 1 ? cy - (yEnd + 1) : 0;
    if (dyNear * dyNear > r2) continue;
    const ny = ((by + yEnd + 1) / 2 - cy) / r;
    for (let bx = x0; bx <= x1; bx += BLOCK) {
      const xEnd = Math.min(x1, bx + BLOCK - 1);
      const dxNear = cx < bx ? bx - cx : cx > xEnd + 1 ? cx - (xEnd + 1) : 0;
      if (dxNear * dxNear + dyNear * dyNear > r2) continue;
      const nx = ((bx + xEnd + 1) / 2 - cx) / r;
      // Latitude and longitude on the grid at the block's middle, round the tipped axis, turned so the grid's sun is over
      // the lit side. (A block on the rim may have its middle just off the disc: asinOf and `across` hold it.)
      const ty = ny * ct - nx * st;
      const tx = nx * ct + ny * st;
      const lat = asinOf(ty);
      const across = Math.sqrt(Math.max(0.0001, 1 - ty * ty));
      const lon = asinOf(tx / across) + turn;
      let row = (lat + Math.PI / 2) * perLat - 0.5;
      row = row < 0 ? 0 : row > rows - 1 ? rows - 1 : row;
      let col = lon * perLon - 0.5;
      col -= Math.floor(col / cols) * cols;
      // A hair below zero wraps to exactly `cols` in doubles: the seam itself, column 0.
      if (col >= cols) col = 0;
      const r0 = row | 0;
      const r1 = r0 + 1 < rows ? r0 + 1 : r0;
      const c0 = col | 0;
      const c1 = c0 + 1 < cols ? c0 + 1 : 0;
      const fr = row - r0;
      const fc = col - c0;
      const a = cloud[r0 * cols + c0] * (1 - fc) + cloud[r0 * cols + c1] * fc;
      const b = cloud[r1 * cols + c0] * (1 - fc) + cloud[r1 * cols + c1] * fc;
      const cover = a * (1 - fr) + b * fr;
      if (cover <= 0.02) continue;
      // Ragged: the patch map (turning with the grid) takes a bite out of thin cloud and fills in thick.
      const u = ((Math.floor((lon / (Math.PI * 2)) * MAP_W * 2) % MAP_W) + MAP_W) % MAP_W;
      const vrow = Math.min(MAP_H - 1, Math.floor(((lat + Math.PI / 2) / Math.PI) * MAP_H));
      const ragged = cover + (patches[vrow * MAP_W + u] - 0.5) * 0.6 * Math.min(1, cover * 2);
      const solid = (ragged - EDGE_LOW) * EDGE_SPAN;
      if (solid <= 0) continue;
      const sa = storm[r0 * cols + c0] * (1 - fc) + storm[r0 * cols + c1] * fc;
      const sb = storm[r1 * cols + c0] * (1 - fc) + storm[r1 * cols + c1] * fc;
      const fury = sa * (1 - fr) + sb * fr;
      // Billows: a finer turn of the patch map shades the hollows between the tops of thick cloud.
      const fine = cover > 0.35 ? patches[Math.min(MAP_H - 1, vrow * 2 % MAP_H) * MAP_W + ((u * 3) % MAP_W)] : 1;
      for (let y = by; y <= yEnd; y += 1) {
        const py = (y + 0.5 - cy) / r;
        for (let x = bx; x <= xEnd; x += 1) {
          const px = (x + 0.5 - cx) / r;
          const d2 = px * px + py * py;
          if (d2 > 1) continue;
          const bayer = BAYER[(x & 3) + ((y & 3) << 2)];
          // Banks, not a haze of dots: solid where it is cloudy, dithered only across the edge from clear to covered.
          if (bayer >= solid) continue;
          const brightness = capped ? capSin[Math.min(CAP_BINS, (d2 * CAP_BINS) | 0)] * (px * lx + py * ly) - capCos[Math.min(CAP_BINS, (d2 * CAP_BINS) | 0)] * lz : px * lx + py * ly - Math.sqrt(1 - d2) * lz;
          const day = brightness > 0.12 ? 2 : brightness > -0.12 ? (bayer < 0.5 ? 1 : 0) : 0;
          if (fury > 0.05 && bayer < fury * 1.2) pixels[y * w + x] = day === 0 ? stormDark : fury > 0.55 && bayer < fury * 0.6 ? stormCore : stormLit;
          else if (day === 2) pixels[y * w + x] = fine + (bayer - 0.5) * 0.2 < 0.42 ? shade : lit;
          else pixels[y * w + x] = day === 1 ? dusk : dark;
        }
      }
    }
  }
}
