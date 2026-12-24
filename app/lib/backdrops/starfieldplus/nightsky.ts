/**
 * NIGHT SKY, THE PLACE'S OWN SKY (Luke, 2026-12-22: "it should look more like a night sky by the time we get that close, with some
 * exceptions for nebulas"): what comes up as everything far draws away (`./faraway.ts`).
 *
 * - THE FAR GALAXIES (`drawSmall`): in all the sky at most four with a shape, a faint soft smudge up to six cells long, the map's nearest; every other one faint cell. Never one you can make out
 *   the arms of (Luke, 2026-12-22, at a planet: "the outer universe shouldnt be so visible or look so close"), at any hour; only where
 *   the galaxy's own suns and dust do not stand in front of them, so there are few along its disc and many over it, at its rim, in a small galaxy.
 * - HOW DARK IT IS (`skyHour`), by the universe's own hour: a glow all over before the sky clears, black through the long middle, a faint ember
 *   warmth everywhere as the universe draws in, and black again once it stands still.
 *
 * Seeded and pure: no clock of its own (the hour is handed to it). The site's own dots and dyes; nothing is loaded, traced or copied.
 */
import { allOf, type Steps } from '../shared/slices';
import { seenWays, waysOf, waySteps } from './in-view';
import { mix } from '../engine';
import { WIDTH, widthAt } from '../cyclical/cosmology';
import type { NightGalaxy } from '../cyclical/nightmap';
import { seeded, type Camera } from './universe';
import { overPage } from './on-page';
import type { GreatSky, Moved } from '../cyclical/great-sky';
import { leanOnScreen } from './rim-lean';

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
  /** Of the far galaxies: how many there are, and how much bigger they look (the universe drawing in brings them nearer). */
  galaxies: number;
  grow: number;
  /** 1 while they are newly lit (small and blue), 0 later. */
  young: number;
};
/** Shares of a cycle: the sky has cleared by here; the first suns; every galaxy lit. The numbers of how dark it is are all here. */
export const HOURS = { cleared: 0.09, suns: 0.25, lit: 0.38, cooling: 0.78, still: 0.85, warm: 0.2, first: 0.5 };
/** The sky at this share of a cycle (none given: the long middle). */
export function skyHour(hour: number | undefined): SkyHour {
  if (hour === undefined) return { glow: 0, first: false, galaxies: 1, grow: 1, young: 0 };
  const at = Math.min(hour, HOURS.still);
  const first = at < HOURS.cleared;
  // (How far it has drawn in from its widest, 0 to 1, whole when it stands still.)
  const drawnIn = at < WIDTH.turn ? 0 : Math.max(0, Math.min(1, (WIDTH.widest / Math.max(1, widthAt(at - 1e-9)) - 1) / (WIDTH.widest - 1)));
  return {
    glow: first ? HOURS.first * (1 - smooth(0.02, HOURS.cleared, at)) : HOURS.warm * drawnIn * (1 - smooth(HOURS.cooling, HOURS.still, at)),
    first,
    // (None left by the time all is drawn in: nor for one who stays on in an old galaxy when the next universe begins, whose hour is past the end.)
    galaxies: smooth(HOURS.suns, HOURS.lit, at) * (1 - smooth(0.5, 1, drawnIn)),
    grow: 1 + 0.25 * drawnIn,
    young: 1 - smooth(HOURS.suns, 0.5, at),
  };
}

/** The brighter of two inks in each of red, green and blue. */
const brighter = (a: number, b: number): number => (0xff000000 | Math.max(a & 0xff0000, b & 0xff0000) | Math.max(a & 0xff00, b & 0xff00) | Math.max(a & 0xff, b & 0xff)) >>> 0;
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
  const [red, green, blue] = [ground & 0xff, ground & 0xff00, ground & 0xff0000];
  const solid = ground >>> 24 === 255;
  const dark = (c: number): boolean => solid && c !== 0 && (c & 0xff) <= red && (c & 0xff00) <= green && (c & 0xff0000) <= blue;
  const black = (x: number, y: number): number => (x < 0 || y < 0 || x >= w || y >= h ? 0 : dark(pixels[y * w + x]) ? 1 : 0);
  for (let y = 0; y < h; y += 1) {
    const row = y * w;
    for (let x = 0; x < w; x += 1) {
      const was = pixels[row + x];
      if (was !== 0 && (!through || (dark(was) && black(x - 1, y) + black(x + 1, y) + black(x, y - 1) + black(x, y + 1) >= 2))) continue;
      const light = BAYER[(x & 3) + ((y & 3) << 2)] < part ? high : low;
      pixels[row + x] = was === 0 ? light : brighter(was, light);
    }
  }
}

/** `drawGlow` over a sky with nothing in it yet (its dots come again every four cells, both ways). */
export function fillGlow(sky: Uint32Array, w: number, h: number, ground: number, ink: number, glow: number): void {
  const rows = Math.min(4, h);
  sky.fill(0, 0, rows * w);
  drawGlow(sky, w, rows, ground, ink, glow);
  for (let y = 4; y < h; y += 1) sky.copyWithin(y * w, (y & 3) * w, ((y & 3) + 1) * w);
}
/** A whole sky's light (`sky`, a cell each) laid behind all that is drawn, and through what is faint, as `drawGlow` does with one ink. */
export function laySky(pixels: Uint32Array, sky: Uint32Array, w: number, h: number, ground: number): void {
  if (blacks.length !== pixels.length) blacks = new Uint8Array(pixels.length);
  // (In whole numbers a loop can hold.)
  const on = new Int32Array(pixels.buffer, pixels.byteOffset, pixels.length);
  const from = new Int32Array(sky.buffer, sky.byteOffset, sky.length);
  const [red, green, blue] = [ground & 0xff, ground & 0xff00, ground & 0xff0000];
  // (A hole's own black stays: judged before any of it is laid. `brighter` than the ground in nothing, on a ground that is solid.)
  const solid = ground >>> 24 === 255;
  for (let i = 0; i < on.length; i += 1) {
    const c = on[i];
    blacks[i] = c !== 0 && solid && (c & 0xff) <= red && (c & 0xff00) <= green && (c & 0xff0000) <= blue ? 1 : 0;
  }
  for (let y = 0, i = 0; y < h; y += 1) for (let x = 0; x < w; x += 1, i += 1) {
    const light = from[i];
    if (light === 0) continue;
    const was = on[i];
    if (was === 0) {
      on[i] = light;
      continue;
    }
    if (blacks[i] === 1 && (x > 0 ? blacks[i - 1] : 0) + (x < w - 1 ? blacks[i + 1] : 0) + (y > 0 ? blacks[i - w] : 0) + (y < h - 1 ? blacks[i + w] : 0) >= 2) continue;
    on[i] = 0xff000000 | Math.max(was & 0xff0000, light & 0xff0000) | Math.max(was & 0xff00, light & 0xff00) | Math.max(was & 0xff, light & 0xff);
  }
}
let blacks = new Uint8Array(0);

/**
 * AUTO's step (`cyclical/auto-near.ts`), the faint field's: the first `keep` of a list dealt in no order, so what goes is
 * thinned evenly all over and the loop is that much shorter. The last few of those kept are part faded, so a list growing or shrinking
 * comes and goes softly. All kept: 1. (The far galaxies are never thinned: few as they are, three in four of them gone saved 0.1 to 0.2 ms.)
 */
const keptOf = (n: number, keep = 1): number => Math.ceil(n * Math.max(0, Math.min(1, keep)));
const edgeOf = (k: number, kept: number, n: number): number => (kept >= n ? 1 : Math.min(1, (kept - k) / (0.04 * n)));

/* ------------------------------------------------------------------ the faint field */

/** The very many stars too faint to know one by one: single cells, thick where the galaxy is, hardly any out of it. */
export const FIELD = { count: 30000, light: 0.66 };
type FieldStars = { seed: number; way: Float32Array; rank: Float32Array; bright: Float32Array; heat: Float32Array; /** How much of the galaxy lies behind each, and for which sky that was worked out. */ behind: Float32Array; asked: Float64Array };
let field: FieldStars | null = null;
const fieldOf = (seed: number): FieldStars => (field?.seed === seed ? field : allOf(dealField(seed)));
/** The faint field of galaxy `seed`, and the small far galaxies, ahead of their first picture (NO HITCH). */
export function* fieldSteps(seed: number): Steps<void> {
  if (field?.seed !== seed) yield* dealField(seed);
  if (field !== null) yield* waySteps(field.way, FIELD.count);
  smallOf(seed);
}
function* dealField(seed: number): Steps<FieldStars> {
  const random = seeded((seed ^ 0x1f83d9ab) >>> 0);
  const n = FIELD.count;
  const made: FieldStars = { seed, way: new Float32Array(n * 3), rank: new Float32Array(n), bright: new Float32Array(n), heat: new Float32Array(n), behind: new Float32Array(n), asked: new Float64Array(n) };
  for (let k = 0; k < n; k += 1) {
    if (k % 4000 === 3999) yield;
    const y = random() * 2 - 1;
    const turn = random() * Math.PI * 2;
    const r = Math.sqrt(1 - y * y);
    made.way[k * 3] = r * Math.cos(turn);
    made.way[k * 3 + 1] = y;
    made.way[k * 3 + 2] = r * Math.sin(turn);
    made.rank[k] = random();
    // (Each step fainter there are more of them.)
    made.bright[k] = 0.22 + 0.78 * random() ** 3;
    made.heat[k] = random();
  }
  field = made;
  return made;
}
/** `sky`: a number that changes whenever `through` would answer differently (while you stand still it does not, and each star keeps its answer).
 * `through`: how much of the galaxy lies that way (0 to 1); `inkOf`: a star's ink by its own number. On empty cells only. */
export function drawField(pixels: Uint32Array, w: number, h: number, camera: Camera, look: { seed: number; share: number; keep?: number; sky: number; through: (x: number, y: number, z: number) => number; inkOf: (heat: number) => number; black: number }): void {
  if (look.share <= 0) return;
  const stars = fieldOf(look.seed);
  const { fx, fy, fz, rx, ry, rz, ux, uy, uz, focal } = camera;
  const { way, rank, behind, asked } = stars;
  // (Nothing nearer the edge of sight than the screen's corner: most are turned away with one sum.)
  const corner = focal / Math.sqrt(focal * focal + (w * w + h * h) / 4) - 1e-3;
  const kept = keptOf(FIELD.count, look.keep);
  const ways = waysOf(way, FIELD.count);
  seenWays(ways, FIELD.count, fx, fy, fz, corner, 0, 0, 0, 2);
  for (let word = 0; word << 5 < kept; word += 1) for (let bits = ways.seen[word]; bits !== 0; bits &= bits - 1) {
    const k = (word << 5) + 31 - Math.clz32(bits & -bits);
    if (k >= kept) break;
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
    const lit = smooth(0, 0.1, (0.05 + 0.95 * behind[k]) * look.share - rank[k]) * edgeOf(k, kept, FIELD.count);
    if (lit > 0) pixels[sy * w + sx] = overPage(look.black, look.inkOf(stars.heat[k]), FIELD.light * stars.bright[k] * lit);
  }
}

/* ------------------------------------------------------------------ the far galaxies */

export const SMALL = {
  /** How many are painted in all round, behind the map's own. */
  count: 3400,
  /** The half length of one near enough to have a shape, the least and the most, in cells (the map's nearest few alone: `nightmap.ts` `shapes`). Every other is one cell. */
  least: 1.2,
  cells: 3,
  /** How bright the brightest is at its middle, and how bright a single one: a faint star's light. */
  light: 0.5,
  dot: 0.34,
};
type Small = { x: number; y: number; z: number; rank: number; ink: number };
let small: { seed: number; list: Small[] } | null = null;
function smallOf(seed: number): Small[] {
  if (small?.seed === seed) return small.list;
  const random = seeded((seed ^ 0x3c6ef372) >>> 0);
  const list = Array.from({ length: SMALL.count }, (): Small => {
    const y = random() * 2 - 1;
    const turn = random() * Math.PI * 2;
    const r = Math.sqrt(1 - y * y);
    return { x: r * Math.cos(turn), y, z: r * Math.sin(turn), rank: random(), ink: random() };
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
  /** The map's own galaxies alight round this one, each where the web has it, and how much of them shows (1: close to a star). Drawn first; the rest are painted in behind them. */
  real?: readonly NightGalaxy[];
  shown?: number;
  /** THE DARK FROM ONE SIDE: where each painted one stands now (`../cyclical/great-sky.ts`; the map's own come moved already). */
  great?: GreatSky | null;
};
/** Draws them on the empty cells, the map's own first; says how many. */
export function drawSmall(pixels: Uint32Array, w: number, h: number, camera: Camera, look: SmallLook): number {
  let drawn = 0;
  const { focal } = camera;
  /** Where one is on the screen: its cell's number (-1: off it, or behind), and its middle in `at`. */
  const at = { x: 0, y: 0 };
  const cellOf = (g: { x: number; y: number; z: number }): number => {
    const depth = g.x * camera.fx + g.y * camera.fy + g.z * camera.fz;
    if (depth < 0.2) return -1;
    at.x = w / 2 + ((g.x * camera.rx + g.y * camera.ry + g.z * camera.rz) / depth) * focal;
    at.y = h / 2 - ((g.x * camera.ux + g.y * camera.uy + g.z * camera.uz) / depth) * focal;
    return at.x < 0 || at.x >= w || at.y < 0 || at.y >= h ? -1 : Math.floor(at.y) * w + Math.floor(at.x);
  };
  /** One cell on the rim is two, along it. */
  const stretch = (g: { x: number; y: number; z: number }, rim: { x: number; y: number; z: number }, ink: number): void => {
    const lean = leanOnScreen(camera, g, rim);
    const [x, y] = [Math.floor(at.x) + Math.round(Math.cos(lean)), Math.floor(at.y) + Math.round(Math.sin(lean))];
    if (x >= 0 && x < w && y >= 0 && y < h && pixels[y * w + x] === 0) pixels[y * w + x] = ink;
  };
  for (const g of look.real ?? []) {
    const cell = cellOf(g);
    if (cell < 0) continue;
    const lit = g.lit * (look.shown ?? 1) * smooth(0, 0.5, 1 - Math.min(1, look.before(g.x, g.y, g.z)));
    if (lit <= 0.02) continue;
    drawn += 1;
    if (g.shape > 0) {
      const own = Math.min(SMALL.cells, (SMALL.least + (SMALL.cells - SMALL.least) * g.shape) * look.grow);
      // (On the rim of the dark's patch: twice as long, half as wide, along it; never longer than any may be.)
      const [long, short] = g.rim === undefined ? [own, own * g.flat] : [Math.min(SMALL.cells, own * 2), (own * g.flat) / 2];
      smudge(pixels, w, h, at.x, at.y, long, Math.max(0.75, short), g.rim === undefined ? g.lean : leanOnScreen(camera, g, g.rim), g.ink, SMALL.light * lit, look.black);
    } else if (pixels[cell] === 0) {
      pixels[cell] = overPage(look.black, g.ink, SMALL.dot * lit);
      if (g.rim !== undefined) stretch(g, g.rim, pixels[cell]);
    }
  }
  if (look.share <= 0) return drawn;
  for (const g of smallOf(look.seed)) {
    if (g.rank >= look.share) continue;
    const now = look.great ? look.great.move(g, (g.ink * 5.13) % 1) : g;
    if (now === null) continue;
    const moved = now === g ? null : (now as Moved);
    const cell = cellOf(now);
    if (cell < 0 || pixels[cell] !== 0) continue;
    const lit = smooth(0, 0.05, look.share * (1 - Math.min(1, look.before(now.x, now.y, now.z))) - g.rank) * (moved?.shown ?? 1);
    if (lit <= 0) continue;
    drawn += 1;
    // (Each goes over to its later colour in its own time.)
    const inks = look.young > (g.ink * 7.31) % 1 ? look.youngInks : look.inks;
    const ink = inks[Math.floor(g.ink * inks.length)];
    pixels[cell] = overPage(look.black, moved === null || !look.great ? ink : look.great.ink(ink, moved.red), SMALL.dot * lit * (0.5 + 0.5 * ((g.ink * 3.7) % 1)));
    if (moved?.rim) stretch(moved, moved.rim, pixels[cell]);
  }
  return drawn;
}
/** One of them: a soft tilted oval on the empty cells, its half lengths in cells. */
function smudge(pixels: Uint32Array, w: number, h: number, cx: number, cy: number, long: number, short: number, lean: number, ink: number, light: number, black: number): void {
  const [c, s] = [Math.cos(lean), Math.sin(lean)];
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
      pixels[i] = overPage(black, ink, Math.max(0.12, k));
    }
  }
}
