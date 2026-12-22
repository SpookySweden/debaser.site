/**
 * NIGHT SKY, THE PLACE'S OWN SKY (Luke, 2026-12-22: "it should look more like a night sky by the time we get that close, with some
 * exceptions for nebulas"): what comes up as everything far draws away (`./faraway.ts`).
 *
 * - THE FAR GALAXIES (`drawSmall`): small soft tilted smudges, never a hard point, so they are not taken for stars; only where
 *   the galaxy's own suns and dust do not stand in front of them, so there are few along its disc and many over it, at its rim, in a small galaxy.
 * - HOW DARK IT IS (`skyHour`), by the universe's own hour: a warm glowing soup all over, seething slowly, cream to gold to orange, until the sky clears, then deep red and out, black through the long middle, a faint ember
 *   warmth everywhere as the universe draws in, and black again once it stands still.
 *
 * Seeded and pure: no clock of its own (the hour is handed to it). The site's own dots and dyes; nothing is loaded, traced or copied.
 */
import { type Palette, dye, mix } from '../engine';
import { WIDTH, widthAt, yearsAt } from '../cyclical/cosmology';
import { seeded, type Camera } from './universe';

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16);
const smooth = (a: number, b: number, x: number): number => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/* ------------------------------------------------------------------ the universe's hour */

export type SkyHour = {
  /** How much light the empty sky has of its own, 0 (black) to 1, and which of the two it is: the first glow, or the last warmth. */
  glow: number;
  first: boolean;
  /** Of the first glow: how far it has cooled: -1 cream, -0.5 gold, 0 orange, as the sky clears, 1 the last of it, deep red. */
  cooled: number;
  /** Of the far galaxies: how many there are, and how much bigger they look (the universe drawing in brings them nearer). */
  galaxies: number;
  grow: number;
  /** 1 while they are newly lit (small and blue), 0 later. */
  young: number;
};
/** The first glow, by the universe's AGE (never its width, which is not to scale so early): as hot as this when the sky clears, cooler as it ages, and nothing is left to see
 * at `out` (about 2.8 million years; both in kelvin). Until it clears it is soup: cream up to `white` years, then gold and orange, evenly by how many times older it is.
 * The wide view draws the same sky with `skyHour` and `glowInk`. */
export const FIRST_GLOW = { white: 1_000, cleared: 380_000, hot: 3000, out: 800 };
/** Shares of a cycle: the first suns; every galaxy lit. The numbers of how dark it is are all here. */
export const HOURS = { suns: 0.25, lit: 0.38, cooling: 0.78, still: 0.85, warm: 0.2, first: 0.74, fog: 0.6 };
/** The sky at this share of a cycle (none given: the long middle). */
export function skyHour(hour: number | undefined): SkyHour {
  if (hour === undefined) return { glow: 0, first: false, cooled: 0, galaxies: 1, grow: 1, young: 0 };
  const at = Math.min(hour, HOURS.still);
  const years = Math.max(FIRST_GLOW.white, yearsAt(at));
  const kelvin = FIRST_GLOW.hot * (FIRST_GLOW.cleared / years) ** (2 / 3);
  const cooled = years < FIRST_GLOW.cleared ? Math.log(years / FIRST_GLOW.white) / Math.log(FIRST_GLOW.cleared / FIRST_GLOW.white) - 1 : Math.min(1, (FIRST_GLOW.hot - kelvin) / (FIRST_GLOW.hot - FIRST_GLOW.out));
  const first = cooled < 1;
  // (How far it has drawn in from its widest, 0 to 1, whole when it stands still.)
  const drawnIn = at < WIDTH.turn ? 0 : Math.max(0, Math.min(1, (WIDTH.widest / Math.max(1, widthAt(at - 1e-9)) - 1) / (WIDTH.widest - 1)));
  return {
    glow: first ? cooled < 0 ? HOURS.first + (HOURS.first - HOURS.fog) * cooled : HOURS.first * (1 - cooled) : HOURS.warm * drawnIn * (1 - smooth(HOURS.cooling, HOURS.still, at)),
    first,
    cooled: first ? cooled : 0,
    galaxies: smooth(HOURS.suns, HOURS.lit, at) * (1 - 0.7 * smooth(0.5, 1, drawnIn)),
    grow: 1 + 0.9 * drawnIn,
    young: 1 - smooth(HOURS.suns, 0.5, at),
  };
}

/** Its ink, from the site's own dyes: the first glow goes cream, gold, orange, deep red as it cools (red well before it is out); the last warmth is a light red. */
export function glowInk(hour: SkyHour, palette: Palette): number {
  if (!hour.first) return dye(palette, 'light-red');
  const orange = dye(palette, 'tangerine');
  if (hour.cooled >= 0) return mix(orange, dye(palette, 'deep-red'), Math.min(1, hour.cooled * 1.6));
  const white = dye(palette, 'vellum');
  const gold = mix(mix(white, dye(palette, 'daffodil'), 0.5), orange, 0.25);
  // (Never a flat white over a whole screen: it is hard on the eyes.)
  return hour.cooled < -0.5 ? mix(mix(white, gold, 0.45), gold, (hour.cooled + 1) * 2) : mix(gold, orange, (hour.cooled + 0.5) * 2);
}

/** The soup's slow movement, 0 (a cooler hollow) to 1 (a hot swell), at a place given by three numbers (close up: which way you look; the wide view: where on the web), `t` in
 * seconds. One function for both, so that near and far are the same soup. No dice and nothing kept. */
export function seethe(x: number, y: number, z: number, t: number): number {
  const a = Math.sin(5.1 * x + 0.21 * t + 1.9 * Math.sin(3.7 * z - 0.13 * t + 2.3 * y));
  const b = Math.sin(6.3 * y - 0.17 * t + 1.7 * Math.sin(4.9 * x + 0.11 * t - 1.6 * z));
  const c = Math.sin(11.7 * z + 0.29 * t + 2.1 * Math.sin(7.9 * y + 0.19 * t + 3.1 * x));
  const d = Math.sin(23 * x - 0.37 * t + 2.4 * Math.sin(17 * y + 0.23 * t) + 9 * z);
  return Math.max(0, Math.min(1, 0.5 + 0.21 * a + 0.19 * b + 0.15 * c + 0.08 * d));
}
/** The soup's ink on the page at one swell (`v`, from `seethe`): the hollows cooler and half as bright, the swells hotter, never over `hour.glow`; `stir` 0: all one, as `glowInk` at `hour.glow`. */
export function soupInk(hour: SkyHour, palette: Palette, ground: number, v: number, stir: number, light: number): number {
  const off = (0.5 - v) * stir;
  const ink = glowInk({ ...hour, cooled: Math.max(-1, Math.min(0.9, hour.cooled + 0.75 * off)) }, palette);
  return mix(ground, ink, Math.max(0, Math.min(1, hour.glow * (1 - 0.5 * (1 - v) * stir) * light)));
}
const SOUP_STEPS = 48;
const SOUP_GRID = 10;
const soupTable = new Uint32Array(SOUP_STEPS + 1);
let soupRow = new Float32Array(0);
/** The soup before the sky clears, as you see it from inside it (`light` 0 to 1: how much of it is up). It hides what is faint, like the glow after it, and a hole's black stays black. */
export function drawSoup(pixels: Uint32Array, w: number, h: number, ground: number, camera: Camera, look: { hour: SkyHour; palette: Palette; clock: number; light: number }): void {
  const stir = look.hour.cooled < 0 ? 1 : Math.max(0, 1 - look.hour.cooled * 8);
  if (look.light <= 0.004) return;
  for (let n = 0; n <= SOUP_STEPS; n += 1) soupTable[n] = soupInk(look.hour, look.palette, ground, n / SOUP_STEPS, stir, look.light);
  // (Worked out every tenth cell each way and drawn between: it is broad and slow.)
  const across = Math.ceil(w / SOUP_GRID) + 1;
  const down = Math.ceil(h / SOUP_GRID) + 1;
  if (soupRow.length !== across * down) soupRow = new Float32Array(across * down);
  const { fx, fy, fz, rx, ry, rz, ux, uy, uz, focal } = camera;
  for (let q = 0; q < down; q += 1) {
    const v = -(q * SOUP_GRID - h / 2) / focal;
    for (let p = 0; p < across; p += 1) {
      const u = (p * SOUP_GRID - w / 2) / focal;
      const [x, y, z] = [fx + u * rx + v * ux, fy + u * ry + v * uy, fz + u * rz + v * uz];
      const l = SOUP_STEPS / Math.sqrt(x * x + y * y + z * z);
      soupRow[q * across + p] = SOUP_STEPS * seethe((x * l) / SOUP_STEPS, (y * l) / SOUP_STEPS, (z * l) / SOUP_STEPS, look.clock);
    }
  }
  for (let y = 0; y < h; y += 1) {
    const q = Math.floor(y / SOUP_GRID);
    const t = y / SOUP_GRID - q;
    for (let x = 0; x < w; x += 1) {
      const i = y * w + x;
      const was = pixels[i];
      if (was !== 0 && blackDisc(pixels, w, h, x, y, ground)) continue;
      const p = Math.floor(x / SOUP_GRID);
      const s = x / SOUP_GRID - p;
      const at = q * across + p;
      const v = (soupRow[at] * (1 - s) + soupRow[at + 1] * s) * (1 - t) + (soupRow[at + across] * (1 - s) + soupRow[at + across + 1] * s) * t;
      const ink = soupTable[Math.min(SOUP_STEPS, Math.floor(v + BAYER[(x & 3) + ((y & 3) << 2)]))];
      pixels[i] = was === 0 ? ink : brighter(was, ink);
    }
  }
}

/** The brighter of two inks in each of red, green and blue. */
const brighter = (a: number, b: number): number => (0xff000000 | Math.max(a & 0xff0000, b & 0xff0000) | Math.max(a & 0xff00, b & 0xff00) | Math.max(a & 0xff, b & 0xff)) >>> 0;
const blackAt = (pixels: Uint32Array, w: number, h: number, x: number, y: number, ground: number): number => {
  const c = x < 0 || y < 0 || x >= w || y >= h ? 0 : pixels[y * w + x];
  return c !== 0 && brighter(c, ground) === ground ? 1 : 0;
};
/** A cell of a hole's own black: no brighter than the page, and two more like it beside, above or below (a lone one is a dark grain). */
const blackDisc = (pixels: Uint32Array, w: number, h: number, x: number, y: number, ground: number): boolean =>
  blackAt(pixels, w, h, x, y, ground) === 1 && blackAt(pixels, w, h, x - 1, y, ground) + blackAt(pixels, w, h, x + 1, y, ground) + blackAt(pixels, w, h, x, y - 1, ground) + blackAt(pixels, w, h, x, y + 1, ground) >= 2;
/** The empty sky's own light, put on every empty cell in the site's dots between two of its steps. `ink` at `glow` over `ground`.
 * `through`: it shines through what is faint too, so that no grain is a dark speck on it. A hole's own black (no brighter than `ground`, two
 * more of it beside, above or below) stays black. */
export function drawGlow(pixels: Uint32Array, w: number, h: number, ground: number, ink: number, glow: number, through = false): void {
  if (glow <= 0.004) return;
  const STEP = 0.03;
  const level = glow / STEP;
  const low = mix(ground, ink, Math.floor(level) * STEP);
  const high = mix(ground, ink, (Math.floor(level) + 1) * STEP);
  const part = level - Math.floor(level);
  for (let y = 0; y < h; y += 1) {
    const row = y * w;
    for (let x = 0; x < w; x += 1) {
      const was = pixels[row + x];
      if (was !== 0 && (!through || blackDisc(pixels, w, h, x, y, ground))) continue;
      const light = BAYER[(x & 3) + ((y & 3) << 2)] < part ? high : low;
      pixels[row + x] = was === 0 ? light : brighter(was, light);
    }
  }
}

/* ------------------------------------------------------------------ the faint field */

/** The very many stars too faint to know one by one: single cells, thick where the galaxy is, hardly any out of it. */
export const FIELD = { count: 30000, light: 0.66 };
type FieldStars = { seed: number; way: Float32Array; rank: Float32Array; bright: Float32Array; heat: Float32Array; /** How much of the galaxy lies behind each, and for which sky that was worked out. */ behind: Float32Array; asked: Float64Array };
let field: FieldStars | null = null;
function fieldOf(seed: number): FieldStars {
  if (field?.seed === seed) return field;
  const random = seeded((seed ^ 0x1f83d9ab) >>> 0);
  const n = FIELD.count;
  field = { seed, way: new Float32Array(n * 3), rank: new Float32Array(n), bright: new Float32Array(n), heat: new Float32Array(n), behind: new Float32Array(n), asked: new Float64Array(n) };
  for (let k = 0; k < n; k += 1) {
    const y = random() * 2 - 1;
    const turn = random() * Math.PI * 2;
    const r = Math.sqrt(1 - y * y);
    field.way[k * 3] = r * Math.cos(turn);
    field.way[k * 3 + 1] = y;
    field.way[k * 3 + 2] = r * Math.sin(turn);
    field.rank[k] = random();
    // (Each step fainter there are more of them.)
    field.bright[k] = 0.22 + 0.78 * random() ** 3;
    field.heat[k] = random();
  }
  return field;
}
/** `sky`: a number that changes whenever `through` would answer differently (while you stand still it does not, and each star keeps its answer).
 * `through`: how much of the galaxy lies that way (0 to 1); `inkOf`: a star's ink by its own number. On empty cells only. */
export function drawField(pixels: Uint32Array, w: number, h: number, camera: Camera, look: { seed: number; share: number; sky: number; through: (x: number, y: number, z: number) => number; inkOf: (heat: number) => number; black: number }): void {
  if (look.share <= 0) return;
  const stars = fieldOf(look.seed);
  const { fx, fy, fz, rx, ry, rz, ux, uy, uz, focal } = camera;
  const { way, rank, behind, asked } = stars;
  // (Nothing nearer the edge of sight than the screen's corner: most are turned away with one sum.)
  const corner = focal / Math.sqrt(focal * focal + (w * w + h * h) / 4) - 1e-3;
  for (let k = 0; k < FIELD.count; k += 1) {
    const x = way[k * 3];
    const y = way[k * 3 + 1];
    const z = way[k * 3 + 2];
    const depth = x * fx + y * fy + z * fz;
    if (depth < corner || rank[k] >= look.share) continue;
    const sx = Math.floor(w / 2 + ((x * rx + y * ry + z * rz) / depth) * focal);
    if (sx < 0 || sx >= w) continue;
    const sy = Math.floor(h / 2 - ((x * ux + y * uy + z * uz) / depth) * focal);
    if (sy < 0 || sy >= h || pixels[sy * w + sx] !== 0) continue;
    if (asked[k] !== look.sky) {
      behind[k] = look.through(x, y, z);
      asked[k] = look.sky;
    }
    const lit = smooth(0, 0.1, (0.05 + 0.95 * behind[k]) * look.share - rank[k]);
    if (lit > 0) pixels[sy * w + sx] = mix(look.black, look.inkOf(stars.heat[k]), FIELD.light * stars.bright[k] * lit);
  }
}

/* ------------------------------------------------------------------ the far galaxies */

export const SMALL = {
  /** How many there are all round, and the least and the most of a half length (radians). */
  count: 3400,
  least: 0.0045,
  most: 0.026,
  /** How bright the brightest is at its middle. */
  light: 0.72,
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
    return { x: r * Math.cos(turn), y, z: r * Math.sin(turn), long: SMALL.least + (SMALL.most - SMALL.least) * random() ** 7, flat: 0.14 + 0.82 * random() ** 1.3, lean: random() * Math.PI, rank: random(), ink: random() };
  });
  small = { seed, list };
  return list;
}

export type SmallLook = {
  seed: number;
  /** How much of them there is, 0 to 1, and how many times their size they are drawn. */
  share: number;
  grow: number;
  /** How much of the galaxy stands in front, that way (0 none, 1 all of it). */
  before: (x: number, y: number, z: number) => number;
  /** Their inks (and while newly lit, and what share of them still are), and the empty sky's. */
  inks: readonly number[];
  youngInks: readonly number[];
  young: number;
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
    const long = Math.max(1.5, g.long * focal * look.grow);
    const short = Math.max(0.75, long * g.flat);
    const [c, s] = [Math.cos(g.lean), Math.sin(g.lean)];
    // (Each goes over to its later colour in its own time.)
    const inks = look.young > (g.ink * 7.31) % 1 ? look.youngInks : look.inks;
    const ink = inks[Math.floor(g.ink * inks.length)];
    const light = SMALL.light * lit * (0.45 + 0.55 * smooth(1, 4, long));
    const reach = Math.ceil(long);
    // (Big enough, and turned to face us: two arms wound round its middle.)
    const arms = long > 4 && g.flat > 0.5 ? Math.min(1, (long - 4) / 2) : 0;
    for (let y = Math.max(0, Math.floor(cy) - reach); y <= Math.min(h - 1, Math.floor(cy) + reach); y += 1) {
      for (let x = Math.max(0, Math.floor(cx) - reach); x <= Math.min(w - 1, Math.floor(cx) + reach); x += 1) {
        const [dx, dy] = [x + 0.5 - cx, y + 0.5 - cy];
        const u = (dx * c + dy * s) / long;
        const v = (dy * c - dx * s) / short;
        const q = u * u + v * v;
        if (q >= 1) continue;
        const i = y * w + x;
        if (pixels[i] !== 0) continue;
        const wound = arms > 0 && q > 0.05 ? 1 - arms * 0.75 * (0.5 - 0.5 * Math.cos(2 * Math.atan2(v, u) + 5.2 * Math.log(q) * (g.rank < 0.5 ? 1 : -1))) : 1;
        const k = light * (1 - Math.sqrt(q)) ** (arms > 0 ? 0.55 : 0.8) * wound;
        // (Its edge goes in dots, its middle whole: soft, with no hard point.)
        if (k < 0.3 && k * 3.4 <= BAYER[(x & 3) + ((y & 3) << 2)]) continue;
        pixels[i] = mix(look.black, ink, Math.max(0.12, k));
      }
    }
  }
  return drawn;
}
