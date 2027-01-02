/**
 * THE BLOOM (CYCLICAL OMEGA; Luke, 2026-12-11: "i want the colour of the sytems sun to bloom into the aura of the system
 * itself, expanding onto the unviersal stage too in a colourful way"): every sun's own colour, as a glow filling the space round
 * it. Strongest at the sun, past the planets, out over the whole view; from a neighbouring star, the system's coloured halo.
 *
 * Each sun is a ball of thin glowing gas, thickest at its middle; how bright it is along one line of sight from where the camera
 * is has a short exact sum (`bloomSun`), the same from inside it as from far off. The suns add up tile by tile (4 by 4 cells,
 * the dither's own square), so two suns' colours meet and mix, and the sum is drawn in dithered steps on the cells nothing else
 * is drawn on, or as light on a faint dot (`bloomDraw`): a planet and its night, a bright star or a name is never touched.
 */
import { pixel } from '../engine';
import type { Camera } from './universe';

/** Where a hue goes as it darkens (degrees): yellow through gold to amber (never olive), green to green, cyan to blue, pink to purple. */
const DEEPER: ReadonlyArray<readonly [number, number]> = [[0, -8], [20, 10], [40, 22], [60, 40], [73, 48], [80, 102], [90, 116], [120, 130], [150, 162], [180, 200], [200, 216], [240, 246], [270, 264], [300, 286], [330, 316], [360, 352]];
/** A colour with its hue moved (degrees to degrees), as bright as it was, and no paler than `full` (a grey stays grey). */
function rehued(colour: number, to: (hue: number) => number, full: number): number {
  const r = colour & 255;
  const g = (colour >>> 8) & 255;
  const b = (colour >>> 16) & 255;
  const top = Math.max(r, g, b);
  const span = top - Math.min(r, g, b);
  if (span <= top * 0.06) return colour;
  const hue = 60 * (top === r ? ((g - b) / span + 6) % 6 : top === g ? (b - r) / span + 2 : (r - g) / span + 4);
  const next = (to(hue) + 360) % 360;
  const wide = Math.max(span, top * full);
  const part = (shift: number): number => {
    const k = (shift + next / 60) % 6;
    return Math.round(top - wide * Math.max(0, Math.min(1, Math.min(k, 4 - k))));
  };
  return pixel(part(5), part(3), part(1));
}
/** A colour's neighbour on the wheel, this many degrees round. */
export const hueTurned = (colour: number, by: number): number => rehued(colour, (hue) => hue + by, 0);

/** Each colour's dark end: as bright as the colour itself, its hue moved the way a glowing thing's does as it cools. */
const deeps = new Map<number, number>();
export function deepOf(colour: number): number {
  const have = deeps.get(colour);
  if (have !== undefined) return have;
  const made = rehued(colour, (hue) => {
    let n = 1;
    while (n < DEEPER.length - 1 && DEEPER[n][0] < hue) n += 1;
    const [a, c] = [DEEPER[n - 1], DEEPER[n]];
    return a[1] + ((c[1] - a[1]) * (hue - a[0])) / (c[0] - a[0]);
  }, 0.6);
  if (deeps.size > 4000) deeps.clear();
  deeps.set(colour, made);
  return made;
}

/** Off: none of it (the checks that hold OMEGA's picture to STARFIELDPLUS's). */
export const BLOOM = { on: true };
/** The dither, as whole numbers: how many of a square's sixteen cells must be lit before this one is. */
const BAYER = Uint8Array.from([0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]);
/** The light of each step the glow is drawn in, as a share of the sun's own colour; and the dithered steps from one to the next. */
const STEP = 0.05;
const BETWEEN = 4;
/**
 * The glow's parts: how far from the sun each is half as bright (a share of its system's reach), how bright at its middle, how
 * much of the colour's dark end is in it, and how faint is nothing. Seen from `out` away it is never wider than `within` of that,
 * so from inside it still falls away from the sun to a dark sky, and is never one flat colour over the whole view.
 */
const NEAR = { size: 0.3, light: 0.42, within: 0.16, deep: 0.5, least: 0.01 }; /* REAL D16 */
const WIDE = { size: 1.4, light: 0.3, within: 0.42, deep: 1, least: 0.02 }; /* REAL D16 */
/** And close round the sun itself (in its own radii), while that is wide enough to see. */
const CORE = { size: 1.15, light: 0.85, within: 9, deep: 0.3, least: 0.03 }; /* REAL D16 */
const PARTS = [NEAR, WIDE, CORE];
/** No sun's glow is thinner than this on the screen (cells). */
const THINNEST = 4.5;
/** However many suns there are, the glow is never more than this much of a sun's own light. */
const MOST = 0.6;
/** The suns' colours added up on three grids: a small glow on the fine one, a wide soft one on a coarser (`COARSE`: from how wide). */
const TILES = [4, 8, 16];
const COARSE = [0, 14, 30];
const grids = TILES.map((tile) => ({ tile, across: 0, down: 0, sum: new Float32Array(0), any: false }));

/** Before a drawing's suns: nothing glowing yet. */
export function bloomStart(w: number, h: number): void {
  halos.length = 0;
  const [tw, th] = [Math.ceil(w / 16) * 16, Math.ceil(h / 16) * 16];
  for (const grid of grids) {
    grid.across = tw / grid.tile;
    grid.down = th / grid.tile;
    const size = grid.across * grid.down * 3;
    if (grid.sum.length !== size) grid.sum = new Float32Array(size);
    else if (grid.any) grid.sum.fill(0);
    grid.any = false;
  }
}

/**
 * One sun's glow added: at (x, y, z) in the world's units, `radius` big, its system reaching `reach`; `light` 0 to 1. A ball of gas whose
 * thickness falls off as 1 / (a² + distance²)^1.5 adds up, along a line passing `b` from its middle with that `along` ahead, to
 * (1 + along / √(b² + a² + along²)) / (b² + a²) (times a²/2, so it is 1 through the middle seen from far off).
 */
export function bloomSun(camera: Camera, w: number, h: number, x: number, y: number, z: number, reach: number, radius: number, colour: number, light: number): void {
  const dx = x - camera.x;
  const dy = y - camera.y;
  const dz = z - camera.z;
  const right = dx * camera.rx + dy * camera.ry + dz * camera.rz;
  const up = dx * camera.ux + dy * camera.uy + dz * camera.uz;
  const ahead = dx * camera.fx + dy * camera.fy + dz * camera.fz;
  const out2 = right * right + up * up + ahead * ahead;
  const out = Math.sqrt(out2);
  const focal = camera.focal;
  const deep = deepOf(colour);
  for (let p = 0; p < 3; p += 1) {
    // Never thinner than THINNEST cells, but paler the more it has been thickened.
    const part = PARTS[p];
    const own = Math.min(part.size * (p === 2 ? radius : reach), Math.max(part.within * out, radius));
    if (p === 2 && own * focal < THINNEST * out) continue;
    const a = Math.max(own, (THINNEST * out) / focal);
    // (Big enough for a halo of its own, `bloomHalo`: that takes the core's place.)
    const own2 = p === 2 && ahead > 0 ? Math.max(0, Math.min(1, 1.8 - ((radius / ahead) * focal) / 12)) : 1;
    const bright = part.light * light * own2 * Math.min(1, (own / a) ** 0.8);
    const least = part.least;
    if (bright <= least) continue;
    const red = (colour & 255) + ((deep & 255) - (colour & 255)) * part.deep;
    const green = ((colour >>> 8) & 255) + (((deep >>> 8) & 255) - ((colour >>> 8) & 255)) * part.deep;
    const blue = ((colour >>> 16) & 255) + (((deep >>> 16) & 255) - ((colour >>> 16) & 255)) * part.deep;
    const far = out > a * 4;
    if (far && ahead < out * 0.1) continue;
    const onScreen = far ? (a / ahead) * focal : Infinity;
    const grid = grids[onScreen >= COARSE[2] ? 2 : onScreen >= COARSE[1] ? 1 : 0];
    const tile = grid.tile;
    const across = grid.across;
    let x0 = 0;
    let x1 = across - 1;
    let y0 = 0;
    let y1 = grid.down - 1;
    if (far) {
      // Far enough off to be a patch: only the tiles it can be seen in.
      const wide = Math.sqrt(bright / least) * onScreen * 1.2;
      const sx = w / 2 + (right / ahead) * focal;
      const sy = h / 2 - (up / ahead) * focal;
      x0 = Math.max(0, Math.floor((sx - wide) / tile));
      x1 = Math.min(x1, Math.floor((sx + wide) / tile));
      y0 = Math.max(0, Math.floor((sy - wide) / tile));
      y1 = Math.min(y1, Math.floor((sy + wide) / tile));
      if (x0 > x1 || y0 > y1) continue;
    }
    grid.any = true;
    const sum = grid.sum;
    const a2 = a * a;
    const scale = bright * a2 * 0.5;
    for (let ty = y0; ty <= y1; ty += 1) {
      const vy = h / 2 - (ty + 0.5) * tile;
      for (let tx = x0, at = (ty * across + x0) * 3; tx <= x1; tx += 1, at += 3) {
        const vx = (tx + 0.5) * tile - w / 2;
        const dot = vx * right + vy * up + focal * ahead;
        const along2 = (dot * dot) / (vx * vx + vy * vy + focal * focal);
        const b2 = out2 - along2 + a2;
        // (From far off the last part is as good as 1 + 1: the square root is saved.)
        const glow = ((far ? 2 : 1 + (dot < 0 ? -1 : 1) * Math.sqrt(along2 / (b2 + along2))) * scale) / b2 - least;
        if (glow <= 0) continue;
        sum[at] += glow * red;
        sum[at + 1] += glow * green;
        sum[at + 2] += glow * blue;
      }
    }
  }
}

/** A coarse grid's light added to the next finer one's, blended between its tiles. */
function spread(from: (typeof grids)[number], into: (typeof grids)[number]): void {
  if (!from.any) return;
  into.any = true;
  const { across, down, sum } = from;
  for (let ty = 0; ty < into.down; ty += 1) {
    const cy = ty >> 1;
    const oy = Math.min(down - 1, Math.max(0, (ty & 1) === 0 ? cy - 1 : cy + 1));
    for (let tx = 0, at = ty * into.across * 3; tx < into.across; tx += 1, at += 3) {
      const cx = tx >> 1;
      const ox = Math.min(across - 1, Math.max(0, (tx & 1) === 0 ? cx - 1 : cx + 1));
      const a = (cy * across + cx) * 3;
      const b = (cy * across + ox) * 3;
      const c = (oy * across + cx) * 3;
      const d = (oy * across + ox) * 3;
      into.sum[at] += sum[a] * 0.5625 + (sum[b] + sum[c]) * 0.1875 + sum[d] * 0.0625;
      into.sum[at + 1] += sum[a + 1] * 0.5625 + (sum[b + 1] + sum[c + 1]) * 0.1875 + sum[d + 1] * 0.0625;
      into.sum[at + 2] += sum[a + 2] * 0.5625 + (sum[b + 2] + sum[c + 2]) * 0.1875 + sum[d + 2] * 0.0625;
    }
  }
}

/**
 * The cells a planet, moon or hole is drawn over, one mark a cell (`kept`, the screen's size): its night is left as dark as it was.
 * (One look a cell, however many dots share a row: a list of spans to a row was walked for every faint cell.) `keptSpans` holds
 * each span marked, so the next drawing clears only those.
 */
let kept = new Uint8Array(0);
let keptW = 0;
const keptSpans: number[] = [];

/** Before the glow is drawn: no discs to be left alone yet, then each one (`bloomKeep`). */
export function bloomKeepNone(h: number): void {
  // (A drawing of another height: none of the last one's marks.)
  if (kept.length !== keptW * h) kept = new Uint8Array(0);
  else for (let n = 0; n < keptSpans.length; n += 2) kept.fill(0, keptSpans[n], keptSpans[n + 1]);
  keptSpans.length = 0;
}

export function bloomKeep(w: number, h: number, cx: number, cy: number, r: number): void {
  if (kept.length !== w * h) {
    kept = new Uint8Array(w * h);
    keptSpans.length = 0;
  }
  keptW = w;
  const top = Math.max(0, Math.floor(cy - r));
  const end = Math.min(h - 1, Math.ceil(cy + r));
  for (let y = top; y <= end; y += 1) {
    const dy = y + 0.5 - cy;
    const half = Math.sqrt(Math.max(0, r * r - dy * dy));
    const from = Math.max(0, Math.floor(cx - half));
    const to = Math.min(w - 1, Math.ceil(cx + half));
    if (from > to) continue;
    kept.fill(1, y * w + from, y * w + to + 1);
    keptSpans.push(y * w + from, y * w + to + 1);
  }
}

/** What is kept out of the glow, a mark for every cell of a picture `w` wide; null: nothing is. */
export const keptMarks = (w: number): Uint8Array | null => (kept.length === 0 || keptW !== w ? null : kept);
const isKept = (x: number, y: number): boolean => kept.length !== 0 && kept[y * keptW + x] === 1;

/* ------------------------------------------------------------------ the halo round a sun close up */
/** How bright a halo is from a sun's edge out (`LONG` places), its rays' own light, and each way round it (`WAYS`). */
const LONG = 256;
const WAYS = 256;
type Halo = { which: number; cx: number; cy: number; ball: number; far: number; scale: number; fall: Float32Array; ray: Float32Array; way: Float32Array; rays: boolean; inks: Float32Array };
const halos: Halo[] = [];
const spare: Halo[] = [];

/**
 * A sun close up, its halo: from its edge (`ball`) out to `out`, `light` at the edge, in so many flat `steps` (0: one smooth
 * fall) that fall so fast; and its rays (`rays` of them, out to `rayOut`, `thin` narrow), turned by `turn`. Drawn with the
 * rest of the glow (`bloomDraw`), added to it, so the two are one light.
 */
export function bloomHalo(which: number, cx: number, cy: number, ball: number, out: number, light: number, steps: number, falls: number, colour: number, rays: number, rayOut: number, rayLight: number, thin: number, turn: number): void {
  if (halos.length >= 4) return;
  for (const halo of halos) if (halo.which === which) return;
  const halo = spare[halos.length] ?? { which, cx, cy, ball, far: 0, scale: 0, fall: new Float32Array(LONG + 1), ray: new Float32Array(LONG + 1), way: new Float32Array(WAYS), rays: false, inks: new Float32Array(65 * 3) };
  spare[halos.length] = halo;
  halo.which = which;
  halo.cx = cx;
  halo.cy = cy;
  halo.ball = ball;
  halo.rays = rays > 0;
  halo.far = rays > 0 ? Math.max(out, rayOut) : out;
  halo.scale = LONG / (halo.far - ball);
  for (let n = 0; n <= LONG; n += 1) {
    const d = ball + ((halo.far - ball) * n) / LONG;
    const u = Math.min(1, (d - ball) / (out - ball));
    const smooth = (1 - u) ** falls;
    let k = smooth;
    if (steps > 0) {
      const s = Math.max(0, 1 - u / 0.62);
      k = 0.3 * (1 - u) ** 2 + (0.7 * Math.ceil(s * steps)) / steps;
    }
    halo.fall[n] = light * k;
    halo.ray[n] = rays > 0 ? rayLight * Math.max(0, 1 - (d - ball) / (rayOut - ball)) ** 1.6 : 0;
  }
  if (rays > 0) {
    for (let n = 0; n < WAYS; n += 1) {
      // (Round by the same short way as `haloTile`: no arctangent for a cell.)
      const q = (n / WAYS) * 4;
      const side = q % 1;
      const quarter = Math.floor(q);
      const [x, y] = quarter === 0 ? [1 - side, side] : quarter === 1 ? [-side, 1 - side] : quarter === 2 ? [side - 1, -side] : [side, side - 1];
      const a = Math.atan2(y, x) + turn;
      const odd = rays === 4 ? 1 : 0.62 + 0.38 * Math.sin(Math.floor(((a / (Math.PI * 2) + 8) * rays + 0.5) % rays) * 2.7);
      halo.way[n] = odd * Math.abs(Math.cos(a * rays * 0.5)) ** thin;
    }
  }
  const deep = deepOf(colour);
  for (let n = 0; n <= 64; n += 1) {
    const l = n / 64;
    const k = Math.max(0, 1 - l / 0.5);
    for (let c = 0; c < 24; c += 8) halo.inks[n * 3 + c / 8] = (((colour >>> c) & 255) * (1 - k) + ((deep >>> c) & 255) * k) * l;
  }
  halos.push(halo);
}

/** How bright a halo is at a place (across and down from its sun's middle). */
function lightOf(halo: Halo, dx: number, dy: number): number {
  const d2 = dx * dx + dy * dy;
  if (d2 >= halo.far * halo.far) return 0;
  const at = (Math.sqrt(d2) - halo.ball) * halo.scale;
  const n = at > 0 ? at | 0 : 0;
  if (!halo.rays) return halo.fall[n];
  const p = dy / (Math.abs(dx) + Math.abs(dy));
  const q = dx >= 0 ? (dy >= 0 ? p : 4 + p) : 2 - p;
  return halo.fall[n] + halo.ray[n] * halo.way[((q * (WAYS / 4)) | 0) & (WAYS - 1)];
}

/** The halos a tile is in (the tile's middle given): how many (`nearbys`), and which (`nearby`); -1 where it is wholly inside a sun. */
const nearby: Halo[] = [];
let nearbys = 0;
function halosNear(x: number, y: number): number {
  nearbys = 0;
  for (let n = 0; n < halos.length; n += 1) {
    const halo = halos[n];
    const dx = x - halo.cx;
    const dy = y - halo.cy;
    const d2 = dx * dx + dy * dy;
    const far = halo.far + 4;
    if (d2 >= far * far) continue;
    const inside = halo.ball - 4;
    if (inside > 0 && d2 < inside * inside) return -1;
    nearby[nearbys] = halo;
    nearbys += 1;
  }
  return nearbys;
}

/**
 * The light at each corner of the tiles (made once a drawing, when first wanted: `cornerAt`): five to a corner, the glow's three
 * colours (the mean of the four tiles there, held under a sun's own light), how bright that is, and the halos' light.
 */
let cornersNow = new Float32Array(0);
let cornersMade = new Int32Array(0);
let drawing = 0;
function cornerAt(grid: (typeof grids)[number], tx: number, ty: number): number {
  const n = ty * (grid.across + 1) + tx;
  const at = n * 5;
  if (cornersMade[n] === drawing) return at;
  cornersMade[n] = drawing;
  const { sum, across } = grid;
  const x0 = tx > 0 ? tx - 1 : 0;
  const x1 = tx < across ? tx : across - 1;
  const y0 = (ty > 0 ? ty - 1 : 0) * across;
  const y1 = (ty < grid.down ? ty : grid.down - 1) * across;
  const [a, b, c, d] = [(y0 + x0) * 3, (y0 + x1) * 3, (y1 + x0) * 3, (y1 + x1) * 3];
  const red = (sum[a] + sum[b] + sum[c] + sum[d]) * 0.25;
  const green = (sum[a + 1] + sum[b + 1] + sum[c + 1] + sum[d + 1]) * 0.25;
  const blue = (sum[a + 2] + sum[b + 2] + sum[c + 2] + sum[d + 2]) * 0.25;
  const top = (red > green ? (red > blue ? red : blue) : green > blue ? green : blue) / 255;
  const held = top <= 0 ? 0 : Math.min(MOST, top / (1 + top * 0.9)) / top;
  cornersNow[at] = red * held;
  cornersNow[at + 1] = green * held;
  cornersNow[at + 2] = blue * held;
  cornersNow[at + 3] = top * held;
  let light = 0;
  for (let k = 0; k < halos.length; k += 1) light += lightOf(halos[k], tx * 4 - halos[k].cx, ty * 4 - halos[k].cy);
  cornersNow[at + 4] = light;
  return at;
}
/** A tile's light as even as this from corner to corner is blended across it; else its halo is drawn cell by cell. */
const EVEN = 0.06;
const hue = new Float32Array(3);
/** The tile's colour at each step of brightness, made as it is first wanted (`shadeOf`: for which tile it was made). */
const shades = new Uint32Array(Math.ceil(1 / STEP) + 2);
const shadeOf = new Int32Array(shades.length);
let tiles = 0;

/** One tile of the sky with a sun's halo in it: its brightness cell by cell, so the halo's steps are round; its colour one for the tile. */
function haloTile(pixels: Uint32Array, w: number, h: number, tx: number, ty: number, grid: (typeof grids)[number], gr: number, gg: number, gb: number, share: number, lifts: boolean, night: number, haze: Int32Array | null): void {
  const a = cornerAt(grid, tx, ty);
  const b = cornerAt(grid, tx + 1, ty);
  const c = cornerAt(grid, tx, ty + 1);
  const d = cornerAt(grid, tx + 1, ty + 1);
  const at = cornersNow;
  for (let n = 0; n < 3; n += 1) hue[n] = (at[a + n] + at[b + n] + at[c + n] + at[d + n]) * 0.25;
  for (let n = 0; n < nearbys; n += 1) {
    const halo = nearby[n];
    const ink = Math.min(64, Math.round(lightOf(halo, tx * 4 + 2 - halo.cx, ty * 4 + 2 - halo.cy) * 64)) * 3;
    for (let k = 0; k < 3; k += 1) hue[k] += halo.inks[ink + k];
  }
  const most = Math.max(hue[0], hue[1], hue[2]);
  if (most < 0.5) return;
  const red = hue[0] / most;
  const green = hue[1] / most;
  const blue = hue[2] / most;
  tiles = (tiles + 1) | 0;
  const la = at[a + 4];
  const lb = at[b + 4];
  const lc = at[c + 4];
  const ld = at[d + 4];
  const even = Math.max(la, lb, lc, ld) - Math.min(la, lb, lc, ld) < EVEN;
  const kind = even ? 1 : 0;
  const ta = at[a + 3] + la * kind;
  const tb = at[b + 3] + lb * kind;
  const tc = at[c + 3] + lc * kind;
  const td = at[d + 3] + ld * kind;
  const xEnd = Math.min(w, tx * 4 + 4);
  const yEnd = Math.min(h, ty * 4 + 4);
  const black = 0xff000000;
  for (let y = ty * 4; y < yEnd; y += 1) {
    const v = ((y & 3) + 0.5) * 0.25;
    const left = ta + (tc - ta) * v;
    const slope = (tb + (td - tb) * v - left) * 0.25;
    const row = y * w;
    const line = (y & 3) << 2;
    for (let x = tx * 4; x < xEnd; x += 1) {
      const was = pixels[row + x];
      const hazy = haze !== null && was !== 0 && lifts && isHaze(was, haze[row + x]) && !isKept(x, y);
      if (was !== 0 && !hazy && (!lifts || (was & 0x808080) !== 0 || isKept(x, y))) continue;
      let light = left + slope * ((x & 3) + 0.5);
      if (!even) for (let n = 0; n < nearbys; n += 1) light += lightOf(nearby[n], x + 0.5 - nearby[n].cx, y + 0.5 - nearby[n].cy);
      const level = ((light > 0.92 ? 0.92 : light) * share) / STEP;
      const whole = level | 0;
      const lit = whole === 0 ? (level * 16 + 0.5) | 0 : (((level - whole) * BETWEEN + 0.5) | 0) * (16 / BETWEEN);
      const on = BAYER[line + (x & 3)] < lit ? whole + 1 : whole;
      if (on === 0) continue;
      if (shadeOf[on] !== tiles) {
        shadeOf[on] = tiles;
        const k = on * STEP * 255;
        const rest = 1 - Math.min(1, on * STEP * 1.6);
        shades[on] = (black | (Math.min(255, gb * rest + blue * k) << 16) | (Math.min(255, gg * rest + green * k) << 8) | Math.min(255, gr * rest + red * k)) >>> 0;
      }
      const shade = shades[on];
      if (was === 0) pixels[row + x] = shade;
      else if (hazy) {
        const k = on * STEP * 255;
        pixels[row + x] = (black | (over((was >>> 16) & 255, blue * k) << 16) | (over((was >>> 8) & 255, green * k) << 8) | over(was & 255, red * k)) >>> 0;
      }
      else if (night > 0) {
        // (NEBULAE: a sun in a cloud lights the cloud before it, as `bloomRow` has it: brighter of the two only, its halo cut a dark disc out of the cloud.)
        const k = on * STEP * 255;
        const by = 1 - night;
        const lit = (add: number, own: number, over: number): number => Math.min(255, own + add * k * night + Math.max(0, over - own) * by);
        pixels[row + x] = (black | (lit(blue, (was >>> 16) & 255, (shade >>> 16) & 255) << 16) | (lit(green, (was >>> 8) & 255, (shade >>> 8) & 255) << 8) | lit(red, was & 255, shade & 255)) >>> 0;
      }
      else pixels[row + x] = (black | (Math.max((shade >>> 16) & 255, (was >>> 16) & 255) << 16) | (Math.max((shade >>> 8) & 255, (was >>> 8) & 255) << 8) | Math.max(shade & 255, was & 255)) >>> 0;
    }
  }
}

/** Whether something bright is drawn on every cell of a tile. */
function covered(pixels: Uint32Array, w: number, x0: number, y0: number, x1: number, y1: number): boolean {
  if ((pixels[y0 * w + x0] & 0x808080) === 0) return false;
  for (let y = y0; y < y1; y += 1) for (let x = x0; x < x1; x += 1) if ((pixels[y * w + x] & 0x808080) === 0) return false;
  return true;
}

/**
 * The glow drawn: painted on the empty sky, and added as light to a faint dot or a flame already there (so nothing thin ever
 * looks darker than the glow behind it), never on a planet, a moon or a hole (`bloomKeep`), nor on anything bright.
 * `ground` is what the empty sky is painted, `share` how much of the glow (0 to 1); `lift` off: the empty sky only (over a ground).
 * `night` (`./faraway.ts`, 0 to 1): there the dots are laid on the ground's own colour already, so only the glow's light is added to
 * them, in its own dots (the ground added again, from the glow's first whole step in, drew the edge of a great disc round the sun).
 * `haze`: the inks of the gas you stand in (`nebula/live.ts` `hazeThere`), where there is any: on that the glow goes over softly however bright the haze is, the less of it the brighter. (It is not laid on what is bright, for that is a sun or a world: so where haze grew half as bright as may be the glow stopped, and a flat disc stood round the star with a hard pale rim, an eye.)
 */
export function bloomDraw(pixels: Uint32Array, w: number, h: number, ground: number, share: number, lift = true, night = 0, haze: Int32Array | null = null): void {
  if (share <= 0) return;
  spread(grids[2], grids[1]);
  spread(grids[1], grids[0]);
  const { across, sum, any } = grids[0];
  if (!any && halos.length === 0) return;
  const down = Math.ceil(h / 4);
  const gr = ground & 255;
  const gg = (ground >>> 8) & 255;
  const gb = (ground >>> 16) & 255;
  const wide = Math.ceil(w / 4);
  if (halos.length > 0) {
    const corners = (across + 1) * (grids[0].down + 1);
    if (cornersMade.length !== corners) {
      cornersNow = new Float32Array(corners * 5);
      cornersMade = new Int32Array(corners);
    }
    drawing = (drawing + 1) | 0;
  }
  // (On a theme whose sky is pale, light added would be ink rubbed out.)
  const lifts = lift && gr < 96 && gg < 96 && gb < 96;
  // (A row of tiles at a time, its own function: called ninety times a drawing, it is made fast once and stays so; the whole drawing
  // as one loop was made fast part way through each time and thrown away at its end.)
  for (let ty = 0; ty < down; ty += 1) bloomRow(pixels, w, h, ty, across, sum, wide, gr, gg, gb, share, lifts, night, haze);
}
/** What a cell of haze has once so much light is added: ever less of it, the nearer to full it is. */
const over = (was: number, add: number): number => was + (add * (255 - was)) / 255;
/** Whether what stands on a cell is the haze itself (and a grain in it, but no sun and no world). */
function isHaze(was: number, ink: number): boolean {
  if ((ink & 0xffffff) === 0) return false;
  const more = (was & 255) + ((was >>> 8) & 255) + ((was >>> 16) & 255) - (ink & 255) - ((ink >>> 8) & 255) - ((ink >>> 16) & 255);
  return more > -12 && more < 120;
}

/** One row of the glow's tiles (`bloomDraw`). */
function bloomRow(pixels: Uint32Array, w: number, h: number, ty: number, across: number, sum: Float32Array, wide: number, gr: number, gg: number, gb: number, share: number, lifts: boolean, night: number, haze: Int32Array | null): void {
  const black = 0xff000000;
  {
    const yEnd = Math.min(h, ty * 4 + 4);
    for (let tx = 0, at = ty * across * 3; tx < wide; tx += 1, at += 3) {
      const r = sum[at];
      const g = sum[at + 1];
      const b = sum[at + 2];
      const top = r > g ? (r > b ? r : b) : g > b ? g : b;
      const near = halos.length > 0 ? halosNear(tx * 4 + 2, ty * 4 + 2) : 0;
      // (Wholly inside a sun: there is nothing there to light.)
      if (near < 0 || (near === 0 && top < 1)) continue;
      // (A tile a planet or a sun is drawn all over has nothing to light.)
      if (haze === null && covered(pixels, w, tx * 4, ty * 4, Math.min(w, tx * 4 + 4), yEnd)) continue;
      if (near > 0) {
        haloTile(pixels, w, h, tx, ty, grids[0], gr, gg, gb, share, lifts, night, haze);
        continue;
      }
      // Many suns together never wash out: the sum is held under a sun's own light.
      const level = (Math.min(MOST, top / 255 / (1 + (top / 255) * 0.9)) * share) / STEP;
      const whole = Math.floor(level);
      const lit = whole === 0 ? Math.floor(level * 16 + 0.5) : Math.floor((level - whole) * BETWEEN + 0.5) * (16 / BETWEEN);
      if (whole === 0 && lit === 0) continue;
      const k0 = (whole * STEP * 255) / top;
      const k1 = ((whole + 1) * STEP * 255) / top;
      const t0 = 1 - Math.min(1, whole * STEP * 1.6);
      const t1 = 1 - Math.min(1, (whole + 1) * STEP * 1.6);
      const low = whole === 0 ? 0 : (black | (Math.min(255, gb * t0 + b * k0) << 16) | (Math.min(255, gg * t0 + g * k0) << 8) | Math.min(255, gr * t0 + r * k0)) >>> 0;
      const high = (black | (Math.min(255, gb * t1 + b * k1) << 16) | (Math.min(255, gg * t1 + g * k1) << 8) | Math.min(255, gr * t1 + r * k1)) >>> 0;
      const left = tx * 4;
      const xEnd = Math.min(w, left + 4);
      for (let y = ty * 4; y < yEnd; y += 1) {
        const row = y * w;
        const line = (y & 3) << 2;
        for (let x = left; x < xEnd; x += 1) {
          const was = pixels[row + x];
          if (was === 0) {
            pixels[row + x] = BAYER[line + (x & 3)] < lit ? high : low;
            continue;
          }
          if (haze !== null && lifts && isHaze(was, haze[row + x]) && !isKept(x, y)) {
            const add = BAYER[line + (x & 3)] < lit ? k1 : k0;
            pixels[row + x] = (black | (over((was >>> 16) & 255, b * add) << 16) | (over((was >>> 8) & 255, g * add) << 8) | over(was & 255, r * add)) >>> 0;
            continue;
          }
          if (!lifts || (whole === 0 && night <= 0) || (was & 0x808080) !== 0 || isKept(x, y)) continue;
          if (night > 0) {
            const add = BAYER[line + (x & 3)] < lit * night ? k1 : k0;
            const base = whole === 0 ? 0 : t0 * (1 - night);
            pixels[row + x] = (black | (Math.min(255, ((was >>> 16) & 255) + gb * base + b * add) << 16) | (Math.min(255, ((was >>> 8) & 255) + gg * base + g * add) << 8) | Math.min(255, (was & 255) + gr * base + r * add)) >>> 0;
            continue;
          }
          const wr = Math.min(255, (was & 255) + (low & 255));
          const wg = Math.min(255, ((was >>> 8) & 255) + ((low >>> 8) & 255));
          const wb = Math.min(255, ((was >>> 16) & 255) + ((low >>> 16) & 255));
          pixels[row + x] = (black | (wb << 16) | (wg << 8) | wr) >>> 0;
        }
      }
    }
  }
}
