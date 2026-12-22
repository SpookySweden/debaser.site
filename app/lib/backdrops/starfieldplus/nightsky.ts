/**
 * NIGHT SKY, THE PLACE'S OWN SKY (Luke, 2026-12-22: "it should look more like a night sky by the time we get that close, with some
 * exceptions for nebulas"): what comes up as everything far draws away (`./faraway.ts`).
 *
 * - THE FAR GALAXIES (`drawSmall`): small soft tilted smudges, never a hard point, so they are not taken for stars; only where
 *   the galaxy's own suns and dust do not stand in front of them, so there are few along its disc and many over it, at its rim, in a small galaxy.
 * - A GREAT NEBULA (`drawNebula`), only for a system that lies in one: a wall with a burning edge over a dark hollow and blue
 *   gas streaming off it, or threads, or dark globes in front of a glow. Made once a place, as the sky all round it (a cube of
 *   directions), then only looked up: each by its cloud's own numbers, so no two are alike.
 *
 * Seeded and pure: no clock. The site's own dots and dyes; nothing is loaded, traced or copied.
 */
import { mix } from '../engine';
import { seeded, type Camera } from './universe';

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16);
const smooth = (a: number, b: number, x: number): number => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/* ------------------------------------------------------------------ the far galaxies */

export const SMALL = {
  /** How many there are all round, and the least and the most of a half length (radians). */
  count: 2600,
  least: 0.0045,
  most: 0.016,
  /** How bright the brightest is at its middle. */
  light: 0.6,
};
type Small = { x: number; y: number; z: number; long: number; flat: number; lean: number; rank: number; ink: number };
let small: { seed: number; list: Small[] } | null = null;
function smallOf(seed: number): Small[] {
  if (small?.seed === seed) return small.list;
  const random = seeded((seed ^ 0x3c6ef372) >>> 0);
  const list = Array.from({ length: SMALL.count }, (): Small => {
    const y = random() * 2 - 1;
    const turn = random() * Math.PI * 2;
    const r = Math.sqrt(1 - y * y);
    // (Most are small: a big one is one in dozens.)
    return { x: r * Math.cos(turn), y, z: r * Math.sin(turn), long: SMALL.least + (SMALL.most - SMALL.least) * random() ** 5, flat: 0.22 + 0.68 * random(), lean: random() * Math.PI, rank: random(), ink: random() };
  });
  small = { seed, list };
  return list;
}

export type SmallLook = {
  seed: number;
  /** How much of them there is, 0 to 1. */
  share: number;
  /** How much of the galaxy stands in front, that way (0 none, 1 all of it). */
  before: (x: number, y: number, z: number) => number;
  /** Their inks, and the empty sky's. */
  inks: readonly number[];
  black: number;
};
/** Draws them on the empty cells; says how many. */
export function drawSmall(pixels: Uint32Array, w: number, h: number, camera: Camera, look: SmallLook): number {
  if (look.share <= 0) return 0;
  let drawn = 0;
  const { focal } = camera;
  for (const g of smallOf(look.seed)) {
    const depth = g.x * camera.fx + g.y * camera.fy + g.z * camera.fz;
    if (depth < 0.2) continue;
    const cx = w / 2 + ((g.x * camera.rx + g.y * camera.ry + g.z * camera.rz) / depth) * focal;
    const cy = h / 2 - ((g.x * camera.ux + g.y * camera.uy + g.z * camera.uz) / depth) * focal;
    if (cx < 0 || cx >= w || cy < 0 || cy >= h) continue;
    const clear = look.share * (1 - Math.min(1, look.before(g.x, g.y, g.z)));
    const lit = smooth(0, 0.15, clear - g.rank);
    if (lit <= 0) continue;
    drawn += 1;
    const long = Math.max(1.5, g.long * focal);
    const short = Math.max(0.75, long * g.flat);
    const [c, s] = [Math.cos(g.lean), Math.sin(g.lean)];
    const ink = look.inks[Math.floor(g.ink * look.inks.length)];
    const light = SMALL.light * lit * (0.45 + 0.55 * smooth(1, 4, long));
    const reach = Math.ceil(long);
    for (let y = Math.max(0, Math.floor(cy) - reach); y <= Math.min(h - 1, Math.floor(cy) + reach); y += 1) {
      for (let x = Math.max(0, Math.floor(cx) - reach); x <= Math.min(w - 1, Math.floor(cx) + reach); x += 1) {
        const [dx, dy] = [x + 0.5 - cx, y + 0.5 - cy];
        const u = (dx * c + dy * s) / long;
        const v = (dy * c - dx * s) / short;
        const q = u * u + v * v;
        if (q >= 1) continue;
        const i = y * w + x;
        if (pixels[i] !== 0) continue;
        const k = light * (1 - Math.sqrt(q)) ** 0.8;
        // (Its edge goes in dots, its middle whole: soft, with no hard point.)
        if (k < 0.3 && k * 3.4 <= BAYER[(x & 3) + ((y & 3) << 2)]) continue;
        pixels[i] = mix(look.black, ink, Math.max(0.12, k));
      }
    }
  }
  return drawn;
}

/* ------------------------------------------------------------------ a great nebula, all round */

export type NebulaKind = 'cliff' | 'veil' | 'globes';
export type NebulaPlace = { key: number; kind: NebulaKind; /** Its inks: the wall's dark, its middle, its burning edge; the gas over it, near and far. */ inks: readonly [number, number, number, number, number] };

/** Cells along a face of the cube the sky is kept on. */
const N = 192;
const FACE = N * N;
const light = new Uint8Array(FACE * 6);
const stops = new Uint8Array(FACE * 6);
const colour = new Uint32Array(FACE * 6);
let made: string | null = null;

const LATTICE = 32;
let table: Float32Array | null = null;
/** Smooth seeded noise in space, 0 to 1. */
function noise(x: number, y: number, z: number): number {
  if (table === null) {
    const random = seeded(90210);
    table = Float32Array.from({ length: LATTICE ** 3 }, () => random());
  }
  const [ix, iy, iz] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  let [fx, fy, fz] = [x - ix, y - iy, z - iz];
  [fx, fy, fz] = [fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy), fz * fz * (3 - 2 * fz)];
  const [x0, x1] = [ix & 31, (ix + 1) & 31];
  const [y0, y1] = [(iy & 31) << 5, ((iy + 1) & 31) << 5];
  const [z0, z1] = [(iz & 31) << 10, ((iz + 1) & 31) << 10];
  const t = table;
  const a = t[x0 + y0 + z0] + (t[x1 + y0 + z0] - t[x0 + y0 + z0]) * fx;
  const b = t[x0 + y1 + z0] + (t[x1 + y1 + z0] - t[x0 + y1 + z0]) * fx;
  const c = t[x0 + y0 + z1] + (t[x1 + y0 + z1] - t[x0 + y0 + z1]) * fx;
  const d = t[x0 + y1 + z1] + (t[x1 + y1 + z1] - t[x0 + y1 + z1]) * fx;
  const e = a + (b - a) * fy;
  return e + (c + (d - c) * fy - e) * fz;
}
/** Three finer turns of it again: rock and froth. */
const fineOf = (x: number, y: number, z: number): number => (many(x, y, z) * 7 + noise(x * 8.3, y * 8.3, z * 8.3 + 5) * 0.9 + noise(x * 16.9 + 2, y * 16.9, z * 16.9) * 0.4) / 8.3;
const many = (x: number, y: number, z: number): number => (noise(x, y, z) * 4 + noise(x * 2.03 + 7, y * 2.03, z * 2.03) * 2 + noise(x * 4.1, y * 4.1 + 3, z * 4.1)) / 7;
/** Sharp-backed: 1 along a crease, falling off either side. */
const crease = (x: number, y: number, z: number): number => 1 - Math.abs(2 * noise(x, y, z) - 1);

/** The way cell (`u`, `v`) of a face looks. */
function wayOf(face: number, u: number, v: number, out: Float64Array): void {
  const [x, y, z] = face === 0 ? [1, v, -u] : face === 1 ? [-1, v, u] : face === 2 ? [u, 1, -v] : face === 3 ? [u, -1, v] : face === 4 ? [u, v, 1] : [-u, v, -1];
  const l = Math.sqrt(x * x + y * y + z * z);
  out[0] = x / l;
  out[1] = y / l;
  out[2] = z / l;
}

/** The whole sky of a place, made at once (how the building spreads it over the way in: the design). */
function makeNebula(place: NebulaPlace): void {
  const random = seeded(place.key >>> 0);
  const [ox, oy, oz] = [random() * 31, random() * 31, random() * 31];
  // Which way is up off the wall: over the galaxy's disc, leaned.
  const [turn, tip] = [random() * Math.PI * 2, 0.15 + 0.45 * random()];
  const [nx, ny, nz] = [Math.sin(tip) * Math.cos(turn), Math.cos(tip), Math.sin(tip) * Math.sin(turn)];
  const rough = 0.75 + 0.6 * random();
  const level = -0.12 + 0.2 * random();
  const [deep, body, edge, near, wide] = place.inks;
  const d = new Float64Array(3);
  for (let i = 0; i < FACE * 6; i += 1) {
    const at = i % FACE;
    wayOf(Math.floor(i / FACE), (((at % N) + 0.5) / N) * 2 - 1, ((Math.floor(at / N) + 0.5) / N) * 2 - 1, d);
    const [x, y, z] = [d[0], d[1], d[2]];
    const up = x * nx + y * ny + z * nz;
    let l = 0;
    let stop = 0;
    let ink = body;
    if (place.kind === 'cliff') {
      // (Its line goes by the way round, hardly by the height: so it is one jagged edge, with no holes through it and no islands over it.)
      const round = 1 / Math.max(0.2, Math.sqrt(Math.max(0, 1 - up * up)));
      const lean = 0.9 * up;
      const [px, py, pz] = [(x - nx * lean) * round, (y - ny * lean) * round, (z - nz * lean) * round];
      const ridge = level + rough * (0.7 * (many(px * 1.7 + ox, py * 1.7 + oy, pz * 1.7 + oz) - 0.5) + 0.2 * (crease(px * 3.1 + oy + 0.5 * noise(px * 5, py * 5 + ox, pz * 5), py * 3.1 + oz + 0.5 * noise(px * 5 + oy, py * 5, pz * 5), pz * 3.1 + ox) ** 4 - 0.2) + 0.15 * (crease(px * 8 + oz, py * 8 + oy, pz * 8 + ox) ** 3 - 0.25) + 0.08 * (noise(px * 24 + ox, py * 24, pz * 24) - 0.5));
      const under = ridge - up;
      if (under > 0) {
        // The wall: folds lit from over it, its edge burning, its depths dark.
        const f = 4.6;
        const g = 0.035;
        const fold = fineOf(x * f + oz, y * f + ox, z * f + oy);
        const over = fineOf((x + nx * g) * f + oz, (y + ny * g) * f + ox, (z + nz * g) * f + oy);
        const lit = Math.max(0, Math.min(1, 0.38 + (fold - over) * 7.5));
        const lane = 1 - 0.7 * smooth(0.5, 0.72, many(x * 3.1 + oy, y * 3.1 + oz, z * 3.1 + ox));
        l = (0.1 + 0.62 * Math.exp(-under * 3.4)) * (0.3 + 1.05 * lit) * lane;
        const rim = Math.exp(-under / 0.016) * (0.55 + 0.6 * noise(x * 7 + oz, y * 7, z * 7));
        l = Math.max(l, rim);
        ink = mix(mix(deep, body, smooth(0.08, 0.42, l)), edge, Math.max(smooth(0.5, 0.9, l) * Math.exp(-under * 6), Math.min(1, rim)));
        stop = 1 - Math.exp(-under * 22);
      } else {
        // The gas streaming off it, in streaks drawn out upward, thinning into a wide faint glow.
        const flat = 0.78 * up;
        const [sx, sy, sz] = [x - nx * flat, y - ny * flat, z - nz * flat];
        const streak = 0.6 * crease(sx * 7 + ox, sy * 7 + oz, sz * 7 + oy) ** 2 + 0.4 * crease(sx * 17 + oy, sy * 17 + ox, sz * 17 + oz) ** 3;
        const steam = Math.exp(under / 0.13) * (0.16 + 0.62 * streak);
        const glow = 0.27 * Math.exp(under / 0.5) * (0.3 + 1.1 * many(x * 2.4 + oy, y * 2.4 + ox, z * 2.4 + oz));
        l = steam + glow;
        ink = mix(wide, near, Math.min(1, steam * 2.2));
        stop = 0.35 * Math.min(1, steam);
      }
    } else if (place.kind === 'veil') {
      // Threads, thin and crossing, each side of a sheet its own colour; clear sky between.
      // (Bent twice over, so they fray and cross; and drawn out one way, as a shell is that has been running for ages.)
      const along = 0.62 * up;
      const [px, py, pz] = [x - nx * along, y - ny * along, z - nz * along];
      const q = 0.9 * (many(x * 2.2 + ox, y * 2.2 + oy, z * 2.2 + oz) - 0.5) + 0.22 * (many(x * 8 + oz, y * 8 + ox, z * 8 + oy) - 0.5);
      const where = smooth(0.44, 0.62, many(x * 1.5 + oz, y * 1.5 + ox, z * 1.5 + oy));
      const wane = 0.25 + 0.95 * noise(x * 6 + oy, y * 6, z * 6);
      const one = Math.max(crease((px + q) * 3.1 + oy, (py - q) * 3.1 + oz, (pz + q) * 3.1 + ox) ** 34, 0.7 * crease((px + q) * 7.3 + ox, (py - q) * 7.3 + oz, (pz + q) * 7.3 + oy) ** 22);
      const two = Math.max(crease((px - q) * 4.6 + oz, (py + q) * 4.6 + oy, (pz - q) * 4.6 + ox) ** 34, 0.7 * crease((px - q) * 9.1 + oy, (py + q) * 9.1 + ox, (pz - q) * 9.1 + oz) ** 22);
      l = where * wane * (0.95 * Math.max(one, two)) + 0.17 * where * many(x * 3 + ox, y * 3, z * 3);
      ink = one > two ? mix(near, edge, one * one * 0.35) : body;
    } else {
      // A glow all over, patchy, and dark globes hanging in front of it, each with one bright side.
      const glow = many(x * 1.9 + ox, y * 1.9 + oy, z * 1.9 + oz);
      l = 0.5 * smooth(0.36, 0.7, glow) * (0.4 + 1.1 * fineOf(x * 5 + oz, y * 5, z * 5));
      ink = mix(wide, body, smooth(0.45, 0.68, glow));
      const globe = (px: number, py: number, pz: number): number => 0.72 * noise(px * 5.2 + oz, py * 5.2 + ox, pz * 5.2 + oy) + 0.2 * noise(px * 13 + ox, py * 13 + oy, pz * 13 + oz) + 0.08 * noise(px * 31, py * 31 + oy, pz * 31);
      const here = globe(x, y, z);
      const inside = here - 0.68;
      if (inside > 0) {
        const side = globe(x + nx * 0.03, y + ny * 0.03, z + nz * 0.03) - here;
        const rim = Math.exp(-inside / 0.02) * smooth(0, 0.06, -side);
        l = 0.75 * rim + 0.03;
        ink = mix(deep, edge, Math.min(1, rim * 1.4));
        stop = 1 - Math.exp(-inside / 0.012);
      }
    }
    light[i] = Math.round(255 * Math.max(0, Math.min(1, l)));
    stops[i] = Math.round(255 * Math.max(0, Math.min(1, stop)));
    colour[i] = ink;
  }
}

const TONES = 9;
/** Draws a place's nebula round the camera, `share` of it (0 to 1): its light on the empty cells, its walls over what is behind them. */
export function drawNebula(pixels: Uint32Array, w: number, h: number, camera: Camera, place: NebulaPlace, share: number, black: number): void {
  if (share <= 0) return;
  const key = `${place.key} ${place.kind} ${place.inks.join(' ')}`;
  if (made !== key) {
    makeNebula(place);
    made = key;
  }
  const { fx, fy, fz, rx, ry, rz, ux, uy, uz, focal } = camera;
  for (let sy = 0; sy < h; sy += 1) {
    const b = h / 2 - sy - 0.5;
    const row = sy * w;
    const across = (sy & 3) << 2;
    for (let sx = 0; sx < w; sx += 1) {
      const a = sx + 0.5 - w / 2;
      const x = fx * focal + rx * a + ux * b;
      const y = fy * focal + ry * a + uy * b;
      const z = fz * focal + rz * a + uz * b;
      const [ax, ay, az] = [x < 0 ? -x : x, y < 0 ? -y : y, z < 0 ? -z : z];
      let face = 0;
      let u = 0;
      let v = 0;
      if (ax >= ay && ax >= az) [face, u, v] = x > 0 ? [0, -z / ax, y / ax] : [1, z / ax, y / ax];
      else if (ay >= az) [face, u, v] = y > 0 ? [2, x / ay, -z / ay] : [3, x / ay, z / ay];
      else [face, u, v] = z > 0 ? [4, x / az, y / az] : [5, -x / az, y / az];
      const t = BAYER[(sx & 3) + across];
      // (Read a little aside by its place in the dots, so the cube's own squares never show.)
      const gu = (((u + 1) / 2) * N + t - 0.5) | 0;
      const gv = (((v + 1) / 2) * N + BAYER[((sx + 2) & 3) + (((sy + 1) & 3) << 2)] - 0.5) | 0;
      const i = face * FACE + (gv >= N ? N - 1 : gv < 0 ? 0 : gv) * N + (gu >= N ? N - 1 : gu < 0 ? 0 : gu);
      const o = row + sx;
      const over = (stops[i] / 255) * share > t;
      if (pixels[o] !== 0 && !over) continue;
      const tone = Math.floor((light[i] / 255) * share * TONES + t);
      pixels[o] = tone <= 0 ? (over ? 0 : pixels[o]) : mix(black, colour[i], Math.min(1, tone / TONES));
    }
  }
}
