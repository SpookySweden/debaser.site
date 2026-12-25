/**
 * INTO A GAS WORLD: its air at every nearness. Level 0 is the whole ball, the grown map (`grow.ts`); each level over it is a window of 512 squares a side round the place under the
 * camera, twice as fine as the one below, made from the same map with finer curls (`curls.ts`) bending its edges. They are filled a few rows a picture, and only where the camera
 * has come to; a place without its fine level yet is read from the coarser one, so nothing ever waits. Four numbers a square:
 *   0 how high the cloud stands (0 a gap, 255 a head), 1 its dust, 2 the deck under it, 3 how strong a thunder tower stands there.
 */
import { CURL, type Curls } from './curls';
import type { GasAir } from './grow';

export const WINDOW = 512;
export const LEVELS = 10;
type Level = { cells: Uint8Array; /** The window's corner, in this level's squares (its rows and columns are kept rolled round). */ x: number; y: number; /** Which rows are made for that corner. */ rowX: Int32Array; rowY: Int32Array; done: boolean };
export type Skin = { readonly air: GasAir; readonly curls: Curls; readonly levels: Level[]; /** The finest level that may be read, going over from one to the next evenly. */ fine: number };

/** The whole ball with its curls, level 0 (a twentieth of a second's work: the helper does it). */
export function wholeOf(air: GasAir, curls: Curls): Uint8Array {
  const whole = new Uint8Array(air.w * air.h * 4);
  for (let j = 0; j < air.h; j += 1) fillRow(air, curls, 0, 0, j, air.w, whole, j * air.w * 4, air.w - 1);
  return whole;
}
export function makeSkin(air: GasAir, curls: Curls, whole = wholeOf(air, curls)): Skin {
  return { air, curls, levels: [{ cells: whole, x: 0, y: 0, rowX: new Int32Array(0), rowY: new Int32Array(0), done: true }], fine: 0 };
}

/** One row of level `l`: `many` squares from column `from`, at row `row`, put at `at` (columns rolled round by `mask`). */
function fillRow(air: GasAir, curls: Curls, l: number, from: number, row: number, many: number, out: Uint8Array, at: number, mask: number): void {
  const { w, h, cells } = air;
  const k = 1 / (1 << l);
  const y = (row + 0.5) * k - 0.5;
  const polar = Math.min(1, Math.max(0, Math.min(y, h - 1 - y) / 40));
  // The three sizes: a square of curls every 64, 8 and 1 of the map's squares; each read at the halving that matches this level.
  const mipA = Math.max(0, 3 - l), mipB = Math.max(0, 6 - l), mipC = Math.max(0, 9 - l);
  const A = curls[mipA], B = curls[mipB], C = curls[mipC], a = CURL >> mipA, b = CURL >> mipB, c = CURL >> mipC;
  const a1 = a / 64, b1 = b / 8, c1 = c;
  const ja = (Math.floor(y * a1 * 2.2) & (a - 1)) * a, jb = (Math.floor(y * b1 * 1.7 + 77) & (b - 1)) * b, jc = (Math.floor(y * c1 * 1.3 + 31) & (c - 1)) * c;
  const ja2 = (Math.floor(y * a1 * 3.1 + a * 0.37) & (a - 1)) * a, jb2 = (Math.floor(y * b1 * 1.2 + b * 0.61) & (b - 1)) * b;
  for (let n = 0; n < many; n += 1) {
    const col = from + n;
    const x = (col + 0.5) * k - 0.5;
    const pa = (ja + (Math.floor(x * a1) & (a - 1))) * 2, ax = A[pa] - 128, ay = A[pa + 1] - 128;
    // (Each size is pushed aside by the one over it, so none is seen to come again and again.)
    const pb = (((jb + ((Math.floor(ay * b * 0.011) & (b - 1)) * b)) & (b * b - 1)) + (Math.floor(x * b1 + ax * b * 0.012) & (b - 1))) * 2;
    const bx = B[pb] - 128, by = B[pb + 1] - 128;
    const pc = (((jc + ((Math.floor(by * c * 0.008) & (c - 1)) * c)) & (c * c - 1)) + (Math.floor(x * c1 + bx * c * 0.009) & (c - 1))) * 2;
    const cx = C[pc] - 128, cy = C[pc + 1] - 128;
    const mx = x + (ax * 0.017 + bx * 0.0062 + cx * 0.0011) * polar;
    let my = y + (ay * 0.0085 + by * 0.0036 + cy * 0.0008) * polar;
    if (my < 0) my = 0; else if (my > h - 1.001) my = h - 1.001;
    const xi = Math.floor(mx), yi = Math.floor(my), fx = mx - xi, fy = my - yi;
    const p = (yi * w + (xi & (w - 1))) * 4, q = (yi * w + ((xi + 1) & (w - 1))) * 4, down = w * 4;
    const w0 = (1 - fx) * (1 - fy), w1 = fx * (1 - fy), w2 = (1 - fx) * fy, w3 = fx * fy;
    const ice = cells[p] * w0 + cells[q] * w1 + cells[p + down] * w2 + cells[q + down] * w3;
    const dust = cells[p + 1] * w0 + cells[q + 1] * w1 + cells[p + down + 1] * w2 + cells[q + down + 1] * w3;
    const whirl = cells[p + 2] * w0 + cells[q + 2] * w1 + cells[p + down + 2] * w2 + cells[q + down + 2] * w3;
    const thread = cells[p + 3] * w0 + cells[q + 3] * w1 + cells[p + down + 3] * w2 + cells[q + down + 3] * w3;
    // (The finer the curl, the lower it stands; and calm ice is smoother than a belt that is torn open.)
    const torn = 0.55 + 0.45 * Math.max(0, 1 - Math.abs(ice - 120) / 130);
    // (And the great curls come in clumps, not all over.)
    const wild = 0.35 + 1.3 * Math.max(0, Math.min(1, (whirl2(cells, w, xi, yi) - 4) / 26));
    // (A great storm's edge is a wall: the air it turns away rises round it.)
    const wall = whirl > 146 ? Math.max(0, 1 - Math.abs(whirl - 166) / 20) : 0;
    const high = ice * 0.86 + 14 + wall * 46 + (thread - 128) * 0.42 + (ay * 0.1 * wild + bx * 0.24 + cy * 0.12) * torn;
    const o = at + ((col & mask) << 2);
    out[o] = high < 0 ? 0 : high > 255 ? 255 : high;
    const dirt = dust + (ax * 0.1 + by * 0.1) * wild + (thread - 128) * 0.2;
    out[o + 1] = dirt < 0 ? 0 : dirt > 255 ? 255 : dirt;
    const pd = (ja2 + (Math.floor(x * a1 + a * 0.5) & (a - 1))) * 2, pe = (jb2 + (Math.floor(x * b1 + b * 0.25) & (b - 1))) * 2;
    // (Gaps lie in streets, along the wind.)
    const under = 128 + (A[pd] - 128) * 0.85 + (B[pe + 1] - 128) * 0.45 + cx * 0.15;
    out[o + 2] = under < 0 ? 0 : under > 255 ? 255 : under;
    // Thunder towers: where the air is torn open and whirls with the ball (a belt), in clumps; none in calm zones.
    const tower = (B[pe] - 128) * 1.5 + (A[pd + 1] - 128) * 1.3 + cy * 0.1 - 118 - Math.max(0, whirl - 176) * 0.8 - Math.max(0, ice - 170) * 0.35 + wall * 105;
    out[o + 3] = tower < 0 ? 0 : tower > 100 ? 255 : tower * 2.55;
  }
}

/**
 * The windows brought round the place (`x`, `y`, in the map's squares) as far as level `want`, at most `rows` rows made; says how many it made. Coarse levels first: what is far is
 * wanted before what is near.
 */
export function tend(skin: Skin, x: number, y: number, want: number, rows: number): number {
  let left = rows;
  const top = Math.min(LEVELS, Math.ceil(want));
  for (let l = 1; l <= top; l += 1) {
    if (skin.levels[l] === undefined) skin.levels[l] = { cells: new Uint8Array(WINDOW * WINDOW * 4), x: 0, y: 0, rowX: new Int32Array(WINDOW).fill(-(1 << 30)), rowY: new Int32Array(WINDOW).fill(-(1 << 30)), done: false };
    const level = skin.levels[l];
    // (The corner goes in hops, so a slow drift asks for nothing most pictures.)
    const cx = Math.round((x * (1 << l) - WINDOW / 2) / 32) * 32, cy = Math.round((y * (1 << l) - WINDOW / 2) / 16) * 16;
    if (cx !== level.x || cy !== level.y) {
      // (A whole window stands where it is till there is time to bring it on, unless the camera has all but left it.)
      const far = Math.max(Math.abs(cx - level.x), Math.abs(cy - level.y));
      const costs = Math.abs(cx - level.x) + Math.abs(cy - level.y) + 6;
      if (level.done && far <= 160 && costs > left && left < rows) continue;
      const hop = level.done && far <= 160;
      [level.x, level.y] = [cx, cy];
      level.done = false;
      // (Begun, a hop is done in one go: half brought on it could not be read.)
      if (hop) left = Math.max(left, costs + 8);
    }
    if (!level.done) {
      let whole = true;
      for (let n = 0; n < WINDOW; n += 1) {
        const row = cy + n, r = row & (WINDOW - 1);
        const same = level.rowY[r] === row;
        if (same && level.rowX[r] === cx) continue;
        if (left <= 0) { whole = false; break; }
        const moved = same ? cx - level.rowX[r] : WINDOW;
        // (Only the columns that came in.)
        if (moved > 0 && moved < WINDOW) fillRow(skin.air, skin.curls, l, level.rowX[r] + WINDOW, row, moved, level.cells, r * WINDOW * 4, WINDOW - 1);
        else if (moved < 0 && moved > -WINDOW) fillRow(skin.air, skin.curls, l, cx, row, -moved, level.cells, r * WINDOW * 4, WINDOW - 1);
        else fillRow(skin.air, skin.curls, l, cx, row, WINDOW, level.cells, r * WINDOW * 4, WINDOW - 1);
        level.rowX[r] = cx; level.rowY[r] = row;
        left -= Math.min(1, 0.01 + Math.abs(moved) / WINDOW);
      }
      level.done = whole;
    }
    if (!level.done) break;
  }
  return rows - left;
}
/** The finest level whose window is whole round the camera now. */
export function ready(skin: Skin, want: number): number {
  let l = 0;
  while (l < Math.min(LEVELS, Math.ceil(want)) && skin.levels[l + 1]?.done === true) l += 1;
  return l;
}

/** How torn the grown air is round a square of the map: how much its ice changes within a few squares. */
function whirl2(cells: Uint8Array, w: number, x: number, y: number): number {
  const at = y * w, l = cells[(at + ((x - 5) & (w - 1))) * 4], r = cells[(at + ((x + 6) & (w - 1))) * 4], h = cells.length / (w * 4);
  const u = cells[(Math.max(0, y - 3) * w + (x & (w - 1))) * 4], d = cells[(Math.min(h - 1, y + 4) * w + (x & (w - 1))) * 4];
  return Math.abs(l - r) * 1.6 + Math.abs(u - d) * 0.5;
}
