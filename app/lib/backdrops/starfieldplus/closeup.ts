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
  // Two or three big dark spots, in the middle latitudes.
  const spots = Array.from({ length: 3 }, () => {
    const lon = random() * Math.PI * 2;
    const lat = (random() < 0.5 ? -1 : 1) * (0.25 + random() * 0.35);
    return { at: [Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon)] as const, size: Math.cos(0.11 + random() * 0.07) };
  });
  for (let y = 0; y < SUN_H; y += 1) {
    for (let x = 0; x < SUN_W; x += 1) {
      const [px, py, pz] = sphereAt(x, y);
      // The nearest two centres: the nearest gives the shape, a near tie draws the seam between them.
      let [best, next, tone] = [-2, -2, 0];
      for (const centre of centres) {
        const dot = px * centre.at[0] + py * centre.at[1] + pz * centre.at[2];
        if (dot > best) [next, best, tone] = [best, dot, centre.tone];
        else if (dot > next) next = dot;
      }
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

  const outer = glow > 0 ? Math.min(w, r * (1.5 + glow * 1.1) + glow * 6) : r;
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
        const u = (((Math.floor(((lon + Math.PI / 2) / Math.PI) * (SUN_W / 2) + shift + turn) % SUN_W) + SUN_W) % SUN_W) | 0;
        const cell = sunMap[row + u];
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

/**
 * A big planet, lit on the side facing its sun (`lx, ly, lz`, as `litDisc`): `bands` stripes across it, tipped by `tilt`
 * (0 for none: then dark patches turning with `spin`, like seas and land). Same lit and night sides and dithered edge as `litDisc`.
 */
export function bandedDisc(pixels: Uint32Array, w: number, h: number, cx: number, cy: number, r: number, lx: number, ly: number, lz: number, colour: number, night: number, bands: number, tilt: number, spin: number, which: number, white: number): void {
  const black = pixel(0, 0, 0);
  const dark = mix(black, colour, 0.74);
  const darker = mix(black, colour, 0.55);
  const paleBand = mix(colour, white, 0.2);
  const tones = [colour, darker, paleBand, dark];
  const [ct, st] = [Math.cos(tilt), Math.sin(tilt)];
  const shift = hash(which) * MAP_W;
  const turn = (spin / (Math.PI * 2)) * MAP_W;
  const x0 = Math.max(0, Math.floor(cx - r));
  const x1 = Math.min(w - 1, Math.ceil(cx + r));
  const y0 = Math.max(0, Math.floor(cy - r));
  const y1 = Math.min(h - 1, Math.ceil(cy + r));
  for (let y = y0; y <= y1; y += 1) {
    const ny = (y + 0.5 - cy) / r;
    const lat = Math.asin(Math.max(-1, Math.min(1, ny)));
    const row = Math.min(MAP_H - 1, Math.floor(((lat + Math.PI / 2) / Math.PI) * MAP_H)) * MAP_W;
    const across = Math.sqrt(Math.max(0.0001, 1 - ny * ny));
    for (let x = x0; x <= x1; x += 1) {
      const nx = (x + 0.5 - cx) / r;
      const d2 = nx * nx + ny * ny;
      if (d2 > 1) continue;
      const brightness = nx * lx + ny * ly - Math.sqrt(1 - d2) * lz;
      const bayer = BAYER[(x & 3) + ((y & 3) << 2)];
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
