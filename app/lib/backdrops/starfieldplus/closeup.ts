/**
 * STARFIELDPLUS-2 step 3, CLOSE UP (SPEC-backgrounds.md, Luke 2026-11-30: "lets make it the best it can be"): what a sun and a
 * planet look like once they are big on the screen. Only drawn when a body is big (a sun more than `CLOSE.sun` cells across
 * its radius, a planet more than `CLOSE.planet`; the check sets them to Infinity to see the old sky), so every far view is cell for cell what it was.
 *
 * A sun: its heat colour deepening toward the edge in dithered rings (limb darkening), granulation and a few dark sunspots
 * turning with the sun's spin, and a corona: streamers of dithered haze going out into the dark, turning slowly. A planet:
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
/** 0 to 1 over a sphere's surface, wrapping round in longitude; granulation, with a few dark sunspots in it. */
const surface = new Float32Array(MAP_W * MAP_H);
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
(() => {
  const fine = new Float32Array(MAP_W * MAP_H);
  noiseMap(surface, 10, 27182);
  noiseMap(fine, 24, 16180);
  for (let n = 0; n < surface.length; n += 1) surface[n] = surface[n] * 0.6 + fine[n] * 0.4;
  // A few sunspots: dark, in pairs, near the middle latitudes.
  const random = seeded(5772);
  for (let s = 0; s < 5; s += 1) {
    const [cx, cy] = [random() * MAP_W, MAP_H * (0.3 + random() * 0.4)];
    for (let y = 0; y < MAP_H; y += 1) {
      for (let x = 0; x < MAP_W; x += 1) {
        let dx = Math.abs(x - cx);
        dx = Math.min(dx, MAP_W - dx);
        const d = (dx / 1.7) ** 2 + ((y - cy) / 1.2) ** 2;
        if (d < 6) surface[y * MAP_W + x] = Math.max(0, surface[y * MAP_W + x] - 0.9 * (1 - d / 6));
      }
    }
  }
})();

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

const SHADES = 6;
const shade = new Uint32Array(SHADES);

/**
 * A big sun: the disc with its surface, then the corona. `core` is its brightest tone; `spin` its turn in radians; `which` makes
 * each sun turned and flipped its own way. The corona only lands on empty cells, and `glow` (the GLOW knob) is how far it
 * reaches: none at 0.
 */
export function sunClose(pixels: Uint32Array, w: number, h: number, cx: number, cy: number, r: number, glow: number, colour: number, core: number, spin: number, which: number): void {
  const black = pixel(0, 0, 0);
  // Brightest to darkest: the hot middle, the colour, then three deepening toward the edge.
  shade[0] = core;
  shade[1] = mix(colour, core, 0.4);
  shade[2] = colour;
  shade[3] = mix(black, colour, 0.78);
  shade[4] = mix(black, colour, 0.58);
  shade[5] = mix(black, colour, 0.4);
  const flip = hash(which) < 0.5 ? 1 : -1;
  const shift = hash(which + 7) * MAP_W;
  const turn = (spin / (Math.PI * 2)) * MAP_W * flip;

  const outer = glow > 0 ? Math.min(w, r * (1.5 + glow * 1.1) + glow * 6) : r;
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
    const row = Math.min(MAP_H - 1, Math.floor(((lat + Math.PI / 2) / Math.PI) * MAP_H)) * MAP_W;
    const across = Math.sqrt(Math.max(0.0001, 1 - ny * ny));
    for (let x = x0; x <= x1; x += 1) {
      const ddx = x + 0.5 - cx;
      const d2 = ddx * ddx + ddy * ddy;
      const i = y * w + x;
      if (d2 <= rr) {
        const nx = ddx / r;
        const mu = Math.sqrt(Math.max(0, 1 - d2 / rr));
        const lon = Math.asin(Math.max(-1, Math.min(1, nx / across)));
        const u = (((Math.floor(((lon + Math.PI / 2) / Math.PI) * (MAP_W / 2) + shift + turn) % MAP_W) + MAP_W) % MAP_W) | 0;
        // Limb darkening (bright middle), the granules lifting or dropping a cell's level, an ordered dither between the tones.
        const level = 0.12 + (1 - mu) * 0.95 + (0.5 - surface[row + u]) * 0.6 * (0.45 + mu * 0.55) + (BAYER[(x & 3) + ((y & 3) << 2)] - 0.5) * 0.18;
        pixels[i] = shade[level < 0.16 ? 0 : level < 0.34 ? 1 : level < 0.55 ? 2 : level < 0.7 ? 3 : level < 0.84 ? 4 : 5];
        continue;
      }
      if (glow <= 0 || pixels[i] !== 0) continue;
      const d = Math.sqrt(d2);
      if (d >= outer) continue;
      // The corona: a haze thinning outward, in streamers by direction (a pseudo-angle: no arctangent), turning slowly.
      const pa = ddy / (Math.abs(ddx) + Math.abs(ddy));
      const dir = ddx >= 0 ? 1 + pa : 3 - pa;
      const lobe = streamers[((Math.floor(dir * 64 + slow) % STREAMERS) + STREAMERS) % STREAMERS];
      const k = (1 - (d - r) / (outer - r)) ** 2 * (0.55 + 0.9 * lobe);
      if (k > BAYER[(x & 3) + ((y & 3) << 2)] * 1.15) pixels[i] = mix(black, colour, 0.18 + Math.min(1, k) * 0.55);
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
