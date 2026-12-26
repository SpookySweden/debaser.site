/**
 * INTO A GAS WORLD: its air at every nearness. Level 0 is the whole ball, the grown map (`grow.ts`); each level over it is a window of 512 squares a side round the place under the
 * camera, twice as fine as the one below, made from the same map with finer curls (`curls.ts`) bending its edges. They are filled a few rows a picture, and only where the camera
 * has come to; a place without its fine level yet is read from the coarser one, so nothing ever waits. Four numbers a square:
 *   0 how high the cloud stands (0 a gap, 255 a head), 1 its dust, 2 the deck under it, 3 how strong a thunder tower stands there.
 */
import { CURL, type Curls } from './curls';
import type { GasAir } from './grow';
import { STREET, streets } from './streets';

export const WINDOW = 512;
export const LEVELS = 10;
export type Level = { cells: Uint8Array; /** What tone its tops are from over them (`topRow`). */ tops: Uint8Array; /** How high each square stands (`heightOf`). */ high: Uint8Array; /** The sun on each square (128: as on a level one), for which sun it was worked out, and how far that has come. */ lit: Uint8Array; sun: number; next: number; /** Which stretches of 32 squares of each row still want their light. */ dim: Uint8Array; /** The window's corner, in this level's squares (its rows and columns are kept rolled round). */ x: number; y: number; /** Which rows are made for that corner. */ rowX: Int32Array; rowY: Int32Array; done: boolean; /** Where anything stands (`standing`), by tiles of `1 << tile` squares a side: each row's own, and all rows' with their neighbours'. */ tile: number; row: Uint8Array; stands: Uint8Array; /** Which rows have changed since the kernel last read them (`tops.ts`). */ fresh: Uint8Array };
export type Skin = { readonly air: GasAir; readonly curls: Curls; readonly levels: Level[]; /** The finest level that may be read, going over from one to the next evenly. */ fine: number };

/** The whole ball with its curls, level 0 (a twentieth of a second's work: the helper does it). */
export function wholeOf(air: GasAir, curls: Curls): Uint8Array {
  const whole = new Uint8Array(air.w * air.h * 4);
  for (let j = 0; j < air.h; j += 1) fillRow(air, curls, 0, 0, j, air.w, whole, j * air.w * 4, air.w - 1);
  return whole;
}
/**
 * How high the tops stand, 0 to 255 (255: a depth of the decks, `DEEP`): the sheets only as much as their tone says, and softly; on them the great towers' heads, over 100. From far off none
 * can be told (stamped there all the same they were hard white pimples); nearer the greatest, and then the more the nearer (`GREAT`: how strong one must be), till every one stands that one meets among them.
 */
const GREAT = [255, 255, 255, 255, 255, 255, 214, 120, 40, 40, 40];
const headOf = (tower: number): number => 100 + Math.round(155 * ((tower - 40) / 215));
export function makeSkin(air: GasAir, curls: Curls, whole = wholeOf(air, curls)): Skin {
  return { air, curls, levels: [{ cells: whole, tops: new Uint8Array(0), high: new Uint8Array(0), lit: new Uint8Array(0), sun: 0, next: WINDOW, dim: new Uint8Array(0), x: 0, y: 0, rowX: new Int32Array(0), rowY: new Int32Array(0), done: true, tile: 0, row: new Uint8Array(0), stands: new Uint8Array(0), fresh: new Uint8Array(0) }], fine: 0 };
}

/** Thunder towers stand on a loose lattice, one to so many of the map's squares: the same ones from above (here, from level `HEADS_FROM` up) and among them (`near.ts`). */
export const TOWER_GRID = 1.15, HEADS_FROM = 1;
export const lot = (a: number, b: number, c: number): number => {
  let x = (Math.imul(a + 1013, 374761393) + Math.imul(b + 77, 668265263) + Math.imul(c + 5, 1440662683)) | 0;
  x = Math.imul(x ^ (x >>> 13), 1274126177);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
};
/** What is known of each place of the lattice, one more than its strength (0: not asked yet); the camera's own longitude may be up to a turn and a half from the map's middle. */
const strengths = new WeakMap<GasAir, Uint8Array>();
const ACROSS = 3200, FIRST_I = 1600, FIRST_J = 8;
function strengthsOf(air: GasAir): Uint8Array {
  let known = strengths.get(air);
  if (known === undefined) strengths.set(air, (known = new Uint8Array(ACROSS * (Math.ceil(air.h / TOWER_GRID) + FIRST_J * 2))));
  return known;
}
/** How strong a tower stands at place (`i`, `j`) of the lattice (0: none, to 255): where the air is torn open and whirls with the ball (a belt), in clumps; none in calm zones. */
function towerAt(air: GasAir, curls: Curls, known: Uint8Array, i: number, j: number): number {
  const key = (j + FIRST_J) * ACROSS + i + FIRST_I;
  if (key < 0 || key >= known.length) return 0;
  if (known[key] !== 0) return known[key] - 1;
  const { w, h, cells } = air, A = curls[0], B = curls[3], b = CURL >> 3, a1 = CURL / 64, b1 = b / 8;
  const x = (i + 0.15 + 0.7 * lot(i, j, 81)) * TOWER_GRID, y = (j + 0.15 + 0.7 * lot(i, j, 82)) * TOWER_GRID;
  const yi = Math.max(0, Math.min(h - 1, Math.floor(y))), o = (yi * w + (Math.floor(x) & (w - 1))) * 4, ice = cells[o], whirl = cells[o + 2];
  const wall = whirl > 146 ? Math.max(0, 1 - Math.abs(whirl - 166) / 20) : 0;
  const pd = ((Math.floor(y * a1 * 3.1 + CURL * 0.37) & (CURL - 1)) * CURL + (Math.floor(x * a1 + CURL * 0.5) & (CURL - 1))) * 2, pe = ((Math.floor(y * b1 * 1.2 + b * 0.61) & (b - 1)) * b + (Math.floor(x * b1 + b * 0.25) & (b - 1))) * 2;
  const tower = (B[pe] - 128) * 1.5 + (A[pd + 1] - 128) * 1.3 - 118 - Math.max(0, whirl - 176) * 0.8 - Math.max(0, ice - 170) * 0.35 + wall * 105;
  // (Not at every place there is air for one, and few rise all the way.)
  const luck = lot(i, j, 87), strong = tower <= 0 || luck < 0.4 ? 0 : Math.floor((tower > 100 ? 254 : tower * 2.54) * (0.35 + 0.65 * luck));
  known[key] = strong + 1;
  return strong;
}
/** The towers' heads across one row of a level, seen from above: each a heap of round lumps, as high at its middle as it is strong. */
function stampHeads(air: GasAir, curls: Curls, l: number, from: number, row: number, many: number, out: Uint8Array, at: number, mask: number): void {
  const k = 1 / (1 << l), y = (row + 0.5) * k - 0.5, x0 = (from + 0.5) * k - 0.5, x1 = x0 + many * k, fine = curls[1], n1 = (CURL >> 1) - 1, known = strengthsOf(air);
  const j0 = Math.floor((y - 1.2) / TOWER_GRID - 0.85), j1 = Math.ceil((y + 1.2) / TOWER_GRID), i0 = Math.floor((x0 - 1.4) / TOWER_GRID - 0.85), i1 = Math.ceil((x1 + 1.4) / TOWER_GRID);
  for (let j = j0; j <= j1; j += 1) for (let i = i0; i <= i1; i += 1) {
    const strong = towerAt(air, curls, known, i, j);
    if (strong <= 40) continue;
    const cx = (i + 0.15 + 0.7 * lot(i, j, 81)) * TOWER_GRID, cy = (j + 0.15 + 0.7 * lot(i, j, 82)) * TOWER_GRID, size = lot(i, j, 84), r0 = 0.16 + strong * 0.0008 + 0.24 * size * size, long = 1 + 0.5 * lot(i, j, 86);
    // (One great lump and six round it, drawn out along the wind.)
    for (let q = 0; q < 7; q += 1) {
      const way = q * 0.167 + lot(i, j, 110 + q) * 0.16, r = q === 0 ? r0 : r0 * (0.28 + 0.42 * lot(i, j, 150 + q)), off = q === 0 ? 0 : r0 * (0.6 + 0.5 * lot(i, j, 170 + q)), turn = (way - Math.floor(way)) * 4;
      // (Round without a sine: along a diamond, near enough.)
      const ax = turn < 2 ? 1 - turn : turn - 3, ay = turn < 1 ? turn : turn < 3 ? 2 - turn : turn - 4, al = Math.sqrt(ax * ax + ay * ay), bx = cx + (ax / al) * off * long, dy = (y - (cy + (ay / al) * off)) / r;
      if (dy * dy > 1.2) continue;
      const wide = r * 1.12, n0 = Math.max(0, Math.ceil((bx - wide - x0) / k)), n2 = Math.min(many - 1, Math.floor((bx + wide - x0) / k)), high = strong * (q === 0 ? 1 : 0.45 + 0.45 * lot(i, j, 190 + q));
      const ty = (Math.floor(y * 58) & n1) * (n1 + 1);
      for (let n = n0; n <= n2; n += 1) {
        const x = x0 + n * k, dx = (x - bx) / r, p = (ty + (Math.floor(x * 58) & n1)) * 2;
        const d = 1 + (fine[p] - 128) * 0.0034 - dx * dx - dy * dy;
        if (d <= 0) continue;
        const v = high * (0.42 + 0.58 * Math.sqrt(d > 1 ? 1 : d)) + (fine[p + 1] - 128) * 0.12, o = at + (((from + n) & mask) << 2) + 3;
        if (v > out[o]) out[o] = v > 255 ? 255 : v;
      }
    }
  }
}

/** How strongly a level's streets stand out: from the whole ball (none yet) to near by. */
const OWN = [0, 0.22, 0.5, 0.75, 0.95, 1];
/**
 * What tone the tops are at a place, seen from over them. The grown air leads at every nearness (`led`: the very tone the whole ball has there), so a belt, a fold and a storm's rim seen from
 * afar are found again from near by, only bigger. In it lie two sheets, a low one a little darker than that and a high one paler, each in streets along the wind (`streets.ts`): the high one
 * closes evenly from a belt, where but a few streets of it lie, to a calm zone, where but a few gaps are left; evened out they are the grown tone again. (Once the sheets had tones of their own and
 * opened and closed as much by chance as by the air: other belts than the world's stood there, and of its whites and its darks nothing.) (`s0`: the whole fields, `fieldAt`.)
 */
function topOver(l: number, x: number, y: number, ice: number, led: number, s0: number): number {
  const { lie, heaps } = streets(), wy = y + (ice - 128) * 0.014;
  // (Three sizes, each from the halving that fits this level: whole fields where the high sheet closes or opens, a street some ten squares long, and the swellings it is heaped of.)
  const s1 = street(lie, Math.max(0, 3 - l), x * 9, wy * 12) - 128, s2 = street(heaps, Math.max(0, 5 - l), x * 34 + 91, wy * 56 + 37) - 128;
  // (In the darkest belt a few streets are left yet, and in the palest zone a few gaps.)
  const open = (led - 122) * 1.5, c = Math.min(1, Math.max(0, ((open < -75 ? -75 : open > 75 ? 75 : open) + s0 * 0.35 + s1 * 0.85 + s2 * 0.3) / 170 + 0.5)), high = c * c * (3 - 2 * c);
  const low = 22 + led * 0.45 + s0 * 0.1 + s1 * 0.18, top = 124 + led * 0.42 + s2 * 0.3;
  const out = led + (low + (top - low) * high - led) * OWN[Math.min(5, l)];
  return out < 0 ? 0 : out > 255 ? 255 : out;
}
/** How far the high sheet closes over a whole field (128: neither way). Broad enough to be asked at every eighth square of a level. */
const fieldAt = (x: number, y: number): number => street(streets().lie, 0, x * 2.3 + 170, y * 3.1 + 60) - 128;
/** The streets at a place of their square (in its finest cells), from its halving `mip`, evenly between four of its cells. */
function street(all: Uint8Array[], mip: number, x: number, y: number): number {
  const m = all[mip], n = STREET >> mip, k = 1 / (1 << mip), px = x * k - 0.5, py = y * k - 0.5, xi = Math.floor(px), yi = Math.floor(py), fx = px - xi, fy = py - yi, a = (yi & (n - 1)) * n, b = ((yi + 1) & (n - 1)) * n, l = xi & (n - 1), r = (xi + 1) & (n - 1);
  const t = m[a + l] + (m[a + r] - m[a + l]) * fx, u = m[b + l] + (m[b + r] - m[b + l]) * fx;
  return t + (u - t) * fy;
}

/** One row of level `l`: `many` squares from column `from`, at row `row`, put at `at` (columns rolled round by `mask`). */
function fillRow(air: GasAir, curls: Curls, l: number, from: number, row: number, many: number, out: Uint8Array, at: number, mask: number, tops: Uint8Array | null = null): void {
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
  // (Its ice is grained as seen from afar; from near a deck is smooth, and only its edge curls.)
  const rough = l < 1 ? 0.24 : l < 2 ? 0.19 : 0.13;
  let field = 0, fields = 0;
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
    const broad = ice * 0.86 + 14 + wall * 46 + (thread - 128) * 0.42 + ay * 0.1 * wild * torn, grain = (bx * rough + cy * rough * rough * 2.1) * torn, high = broad + grain;
    if (tops !== null) {
      if (n === 0 || (col & 7) === 0) { const c = col & ~7; field = fieldAt((c + 0.5) * k - 0.5, y); fields = (fieldAt((c + 8.5) * k - 0.5, y) - field) / 8; }
      // (Its grain goes as the streets come: from near by they are what is fine on it.)
      tops[(at >> 2) + (col & mask)] = topOver(l, x, y, ice, broad + (l < 3 ? grain * (1 - 0.33 * l) : 0), field + fields * (col & 7));
    }
    const o = at + ((col & mask) << 2);
    out[o] = high < 0 ? 0 : high > 255 ? 255 : high;
    const dirt = dust + (ax * 0.1 + by * 0.1) * wild + (thread - 128) * 0.2;
    out[o + 1] = dirt < 0 ? 0 : dirt > 255 ? 255 : dirt;
    const pd = (ja2 + (Math.floor(x * a1 + a * 0.5) & (a - 1))) * 2, pe = (jb2 + (Math.floor(x * b1 + b * 0.25) & (b - 1))) * 2;
    // (Gaps lie in streets, along the wind.)
    const under = 128 + (A[pd] - 128) * 0.85 + (B[pe + 1] - 128) * 0.45 + cx * 0.15;
    out[o + 2] = under < 0 ? 0 : under > 255 ? 255 : under;
    // (Nearer, the towers' own heads: `stampHeads`.)
    if (l >= HEADS_FROM) { out[o + 3] = 0; continue; }
    const tower = (B[pe] - 128) * 1.5 + (A[pd + 1] - 128) * 1.3 + cy * 0.1 - 118 - Math.max(0, whirl - 176) * 0.8 - Math.max(0, ice - 170) * 0.35 + wall * 105;
    out[o + 3] = tower < 0 ? 0 : tower > 100 ? 255 : tower * 2.55;
  }
  if (l >= HEADS_FROM) stampHeads(air, curls, l, from, row, many, out, at, mask);
}

/** A level's window with nothing in it yet. (So none of its rows is new to anyone: all 512 said and laid at once, empty, were a long picture for nothing.) */
export const newLevel = (l: number): Level => ({ cells: new Uint8Array(WINDOW * WINDOW * 4), tops: new Uint8Array(WINDOW * WINDOW), high: new Uint8Array(WINDOW * WINDOW), lit: new Uint8Array(WINDOW * WINDOW).fill(128), sun: -1, next: 0, dim: new Uint8Array(WINDOW * (WINDOW >> 5)), x: 0, y: 0, rowX: new Int32Array(WINDOW).fill(-(1 << 30)), rowY: new Int32Array(WINDOW).fill(-(1 << 30)), done: false, tile: Math.min(5, Math.max(2, l - 1)), row: new Uint8Array(WINDOW * (WINDOW >> 2)), stands: new Uint8Array((WINDOW >> 2) ** 2), fresh: new Uint8Array(WINDOW) });
/**
 * The windows brought round the place (`x`, `y`, in the map's squares) as far as level `want`, at most `rows` rows made; says how many it made. Coarse levels first: what is far is
 * wanted before what is near.
 */
export function tend(skin: Skin, x: number, y: number, want: number, rows: number, sun: SunLine): number {
  let left = rows, lamp = Math.max(12, rows / 4);
  const top = Math.min(LEVELS, Math.ceil(want));
  for (let l = 1; l <= top; l += 1) {
    if (skin.levels[l] === undefined) skin.levels[l] = newLevel(l);
    const level = skin.levels[l];
    // (The corner goes in hops, so a slow drift asks for nothing most pictures.)
    const cx = Math.round((x * (1 << l) - WINDOW / 2) / 32) * 32, cy = Math.round((y * (1 << l) - WINDOW / 2) / 16) * 16;
    let came: [number, number] | null = null;
    if (cx !== level.x || cy !== level.y) {
      // (A whole window stands where it is till there is time to bring it on, unless the camera has all but left it.)
      const far = Math.max(Math.abs(cx - level.x), Math.abs(cy - level.y));
      const costs = Math.abs(cx - level.x) + Math.abs(cy - level.y) + 6;
      if (level.done && far <= 160 && costs > left && left < rows) continue;
      const hop = level.done && far <= 160;
      if (hop) came = [level.x, level.y]; else level.next = 0;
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
        if (moved > 0 && moved < WINDOW) fillRow(skin.air, skin.curls, l, level.rowX[r] + WINDOW, row, moved, level.cells, r * WINDOW * 4, WINDOW - 1, level.tops);
        else if (moved < 0 && moved > -WINDOW) fillRow(skin.air, skin.curls, l, cx, row, -moved, level.cells, r * WINDOW * 4, WINDOW - 1, level.tops);
        else fillRow(skin.air, skin.curls, l, cx, row, WINDOW, level.cells, r * WINDOW * 4, WINDOW - 1, level.tops);
        if (moved > 0) marks(level, l, r, moved < WINDOW ? level.rowX[r] + WINDOW : cx, Math.min(moved, WINDOW)); else marks(level, l, r, cx, moved > -WINDOW ? -moved : WINDOW);
        level.rowX[r] = cx; level.rowY[r] = row; level.fresh[r] = 1;
        left -= Math.min(1, 0.01 + Math.abs(moved) / WINDOW);
      }
      if (whole) standing(level);
      if (whole && came !== null) {
        // (What came in lies as on a level place till its own light is worked out, below, some rows a picture.)
        // (So does what a shadow from there may fall on: whose line toward the sun leaves the old window.)
        const x0 = came[0], y0 = came[1], x1 = x0 + WINDOW, y1 = y0 + WINDOW, ex = sun.x * sun.far * (1 << l), ey = sun.y * sun.far * (1 << l);
        for (let row = cy; row < cy + WINDOW; row += 1) {
          const r = row & (WINDOW - 1), fresh = row < y0 || row >= y1, over = row + ey < y0 || row + ey >= y1;
          for (let x = cx; x < cx + WINDOW; x += 32) {
            const c = x & (WINDOW - 1), here = fresh || x < x0 || x >= x1;
            if (here) { level.lit.fill(128, r * WINDOW + c, r * WINDOW + c + 32); level.fresh[r] = 1; }
            if (here || over || x + ex < x0 || x + 31 + ex >= x1) level.dim[r * (WINDOW >> 5) + (c >> 5)] = 1;
          }
        }
        level.next = 0;
        level.done = true;
      } else if (whole) {
        if (level.next === 0) { level.sun = sun.key; level.dim.fill(1); }
        while (level.next < WINDOW && left > 0) { left -= 0.3 * lightDim(level, 1 << l, sun, cy + level.next, cx); level.next += 1; }
        level.done = level.next >= WINDOW;
      }
    }
    if (level.done && (level.sun !== sun.key || level.next < WINDOW)) {
      // (The sun has gone a little way, or new ground has come in: the light follows, some rows a picture.)
      if (level.sun !== sun.key) { level.sun = sun.key; level.next = 0; level.dim.fill(1); }
      while (level.next < WINDOW && lamp > 0) { lamp -= lightDim(level, 1 << l, sun, level.y + level.next, level.x); level.next += 1; }
    }
    if (!level.done) break;
  }
  return rows - left;
}
/** A row just made: how high each square stands, and how high the head is that stands in each tile (0: none). */
function marks(level: Level, l: number, r: number, from: number, many: number): void {
  const { cells, tops, high, row, tile } = level, wide = 1 << tile, great = GREAT[l];
  for (let n = 0; n < many; n += wide) {
    const c = (from + n) & (WINDOW - 1);
    let most = 0;
    for (let k = 0; k < wide; k += 1) {
      const q = r * WINDOW + c + k, t = cells[(q << 2) + 3];
      if (t > great) { const z = headOf(t); high[q] = z; tops[q] = Math.min(255, 138 + t * 0.44); if (z > most) most = z; } else high[q] = tops[q] * 0.36;
    }
    row[r * (WINDOW >> 2) + (c >> tile)] = most;
  }
}
function standing(level: Level): void {
  const { row, stands, tile } = level, many = WINDOW >> tile;
  stands.fill(0);
  const own = new Uint8Array(many * many);
  for (let r = 0; r < WINDOW; r += 1) for (let c = 0; c < many; c += 1) { const z = row[r * (WINDOW >> 2) + c], q = (r >> tile) * many + c; if (z > own[q]) own[q] = z; }
  for (let t = 0; t < many; t += 1) for (let c = 0; c < many; c += 1) {
    const z = own[t * many + c];
    if (z > 0) for (let b = -1; b <= 1; b += 1) for (let a = -1; a <= 1; a += 1) { const q = ((t + b) & (many - 1)) * many + ((c + a) & (many - 1)); if (stands[q] < z) stands[q] = z; }
  }
}
/** The light of what still wants it in a row; says how much of a row that was. */
function lightDim(level: Level, s: number, sun: SunLine, row: number, from: number): number {
  const { dim } = level, base = (row & (WINDOW - 1)) * (WINDOW >> 5);
  let many = 0;
  for (let x = from; x < from + WINDOW; x += 32) {
    const q = base + ((x & (WINDOW - 1)) >> 5);
    if (dim[q] === 0) continue;
    dim[q] = 0; many += 1; level.fresh[row & (WINDOW - 1)] = 1;
    lightRow(level, s, sun, row, x, x + 32);
  }
  return many / (WINDOW >> 5) + 0.01;
}
/** How high a square of a window stands (0 past its edge). */
function highAt(high: Uint8Array, x: number, y: number, x0: number, x1: number, y0: number, y1: number): number {
  const nx = Math.floor(x + 0.5), ny = Math.floor(y + 0.5);
  return nx < x0 || nx >= x1 || ny < y0 || ny >= y1 ? 0 : high[(ny & (WINDOW - 1)) * WINDOW + (nx & (WINDOW - 1))];
}
/** The sun's line over the map near the camera: which way (for one of the decks' depths over the ground), how fast it rises over that, how far a shadow can reach; `key`: which line it is. */
export type SunLine = { readonly x: number; readonly y: number; readonly falls: number; readonly far: number; readonly key: number };
/** How far off toward the sun a sheet's height is asked, in the map's squares, how much a step down that way lights it, and the most of it (128: as light again). Soft: cloud, not a crust. */
const LEANS = 0.16, LEAN = 0.6, MOST = 15;
/**
 * How the sun falls on the squares `from` to `to` of a row: a lit side and a dim one by how the tops rise toward it, and the shadow of whatever stands between, looked for at six places along
 * the sun's line, soft at its end.
 */
function lightRow(level: Level, s: number, sun: SunLine, row: number, from: number, to: number): void {
  const { high, lit, tile } = level, wide = 1 << tile, edge = WINDOW - 1, base = (row & edge) * WINDOW, lx = sun.x * s, ly = sun.y * s, reach = sun.far, yFrom = level.y, xFrom = level.x, yEnd = yFrom + WINDOW, xEnd = xFrom + WINDOW;
  for (let c = (Math.floor(from) >> tile) << tile; c < to; c += wide) {
    if (calm(level, s, c / s, (c + wide - 1) / s, row / s, row / s, sun.x * reach, sun.y * reach, 255)) {
      // (Nothing stands there: how the sheet leans toward the sun is all its light and shade.)
      let ax = Math.round(lx * LEANS), ay = row + Math.round(ly * LEANS); if (c + ax < xFrom || c + wide + ax > xEnd) ax = 0; if (ay < yFrom || ay >= yEnd) ay = row;
      const at = base + (c & edge), there = (ay & edge) * WINDOW;
      for (let k = 0; k < wide; k += 1) { const d = (high[at + k] - high[there + ((c + ax + k) & edge)]) * LEAN; lit[at + k] = 128 + (d > MOST ? MOST : d < -MOST ? -MOST : d); }
      continue;
    }
    for (let x = c; x < c + wide; x += 1) {
      const q = base + (x & edge), here = high[q], head = here > 100;
      let by = head ? 0.12 : LEANS;
      if (by * s < 1.5) by = 1.5 / s;
      const rise = (here - highAt(high, x + lx * by, row + ly * by, xFrom, xEnd, yFrom, yEnd)) / (255 * by);
      let li = head ? (rise < -1.3 ? 0.62 : rise > 0.8 ? 1.24 : 1 + rise * 0.3) : 1 + Math.max(-MOST, Math.min(MOST, (here - highAt(high, Math.round(x + lx * LEANS), row + Math.round(ly * LEANS), xFrom, xEnd, yFrom, yEnd)) * LEAN)) / 128;
      if (here < 230) {
        let over = 0;
        for (let k = 0; k < 6; k += 1) { const d = reach * (0.05 + k * 0.17), z = d * sun.falls * 255 + here; if (z > 250) break; const o = highAt(high, x + lx * d, row + ly * d, xFrom, xEnd, yFrom, yEnd) - z; if (o > over) over = o; }
        if (over > 0) li *= 1 - 0.55 * Math.min(1, over / 28);
      }
      lit[q] = li * 128;
    }
  }
}
/** Whether nothing stands in a stretch of a level (`x0` to `x1`, `y0` to `y1`, the map's squares), nor, on the way from there by `dx`, `dy`, as high as a line that rises to `top` over it: a calm sheet, that needs no more than its colour. */
export function calm(level: Level, s: number, x0: number, x1: number, y0: number, y1: number, dx: number, dy: number, top: number): boolean {
  const { stands, tile } = level, many = WINDOW >> tile, k = s / (1 << tile), wide = (x1 - x0) * k, high = (y1 - y0) * k;
  if (stands.length === 0 || wide > 5 || high > 5) return false;
  const steps = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) * k);
  for (let n = 0; n <= steps; n += 1) {
    const u = steps === 0 ? 0 : n / steps, over = Math.max(0, u - 1 / steps) * top, ax = Math.floor((x0 + dx * u) * k), bx = Math.floor((x1 + dx * u) * k), ay = Math.floor((y0 + dy * u) * k), by = Math.floor((y1 + dy * u) * k);
    for (let b = ay; b <= by; b += 1) for (let a = ax; a <= bx; a += 1) if (stands[(b & (many - 1)) * many + (a & (many - 1))] > over) return false;
  }
  return true;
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
