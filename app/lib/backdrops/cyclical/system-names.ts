/**
 * THE PICKER (docs/lanes/picker/REPORT.md): what its system is called, written in the sky's own picture, over all else in it. (As page text the names would trail behind: the sky is made on a thread of its own.)
 * The sun has its whole name, a world its numeral; the one picked and the one pointed at have their whole name, twice as large, and a ring of dots. Where there is no room for all, those and the sun go first.
 * A name stands beside its own world, nearer it than any other, off every window, every ball and every other name, and keeps its side as long as it fits there. `named` remembers where: a name is its world under a hand.
 * Type and dotted rings in the theme's moon-ink, as the map's other marks. Nothing here is made anew for a picture but the cells of the letters.
 */
import { dye, mix, pixel, type EngineEnv, type Palette } from '../engine';
import { moonPick, pairPick, scratch, drawnLast } from '../starfieldplus/draw-lists';
import { BAYER } from '../starfieldplus/draw-marks';
import { bodyUnder } from '../starfieldplus/hands-picks';
import { NAMED, named } from '../starfieldplus/picker';
import type { StarState } from '../starfieldplus/state';
import { numeral, MOON_LETTERS } from '../system-list';
import { edged } from './map-marks';
import { FACE, LETTER } from './map-words';
import type { Picker } from './system-says';

/** A letter never under so many screen pixels high; the ring so many cells out from its ball, none round a ball over `ball` cells; a name begins `room` cells from its ball, and another's is `apart` off. */
export const NAMES = { high: 20, ring: 3, ball: 20, room: 6, apart: 3, ink: 0.92, quiet: 0.78 };
/** To the right, the left, under, over, and the four corners. */
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]] as const;
/** The sun, its partner, a moon: as `p`. */
const SUN = -1, PARTNER = -3, MOON = -4;

/**
 * The letters that three cells can't tell apart (a V is a U there, a K and an X an H), wider: of these names a numeral is all there is, so a V must be a V. The rest are the map's own.
 */
const WIDER: Readonly<Record<string, readonly string[]>> = {
  V: ['10001', '10001', '01010', '01010', '00100'],
  X: ['10001', '01010', '00100', '01010', '10001'],
  K: ['1001', '1010', '1100', '1010', '1001'],
  M: ['10001', '11011', '10101', '10001', '10001'],
  N: ['1001', '1101', '1011', '1001', '1001'],
  W: ['10001', '10001', '10101', '11011', '10001'],
  Y: ['10001', '01010', '00100', '00100', '00100'],
};
const rowsOf = (letter: string): readonly string[] | undefined => WIDER[letter] ?? FACE[letter];
const stepOf = (letter: string): number => (rowsOf(letter)?.[0].length ?? LETTER.w) + LETTER.gap;
/** A ringed world's ring reaches so many of its radii: its name stands off the ring, and the dots that pick it go round it. (Up to so many cells: right beside it, off the ring would be off the picture, and there it stands at the ball. Evenly, so that on the way there no name leaps.) */
const RINGED = 2.3, RING_MOST = 46;
/** How far a world drawn `rad` cells large reaches, its ring with it. */
const reachOf = (rad: number, ring: boolean): number => (ring && rad > 1.2 ? Math.max(rad, Math.min(rad * RINGED, RING_MOST)) : rad);

type Item = { p: number; text: string; x: number; y: number; r: number; big: boolean; rank: number };
const MOST = 24;
const ITEMS: Item[] = Array.from({ length: MOST }, () => ({ p: 0, text: '', x: 0, y: 0, r: 0, big: false, rank: 0 }));
const ORDER: Item[] = [];
const PUT = new Float32Array(MOST * 4);
let items = 0, put = 0;
/** The side each name has in its sky, by its world (`p + 4`). */
const KEPT = new WeakMap<StarState, { k: number; side: Int8Array }>();

function item(p: number, text: string, x: number, y: number, r: number, big: boolean, rank: number): void {
  if (items >= MOST) return;
  const it = ITEMS[items];
  [it.p, it.text, it.x, it.y, it.r, it.big, it.rank] = [p, text, x, y, r, big, rank];
  items += 1;
}
const first = (a: Item, b: Item): number => a.rank - b.rank;
/** How far a box is from a place. */
const offBox = (x0: number, y0: number, x1: number, y1: number, x: number, y: number): number => Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(y0 - y, 0, y - y1));

/** Whether a name of `it` may stand in this box. */
function free(it: Item, x0: number, y0: number, x1: number, y1: number, env: EngineEnv): boolean {
  if (x0 < 1 || y0 < 1 || x1 > env.w - 1 || y1 > env.h - 1) return false;
  for (const s of env.solids) if (x0 < s.x1 + 1 && x1 > s.x0 - 1 && y0 < s.y1 + 1 && y1 > s.y0 - 1) return false;
  for (let n = 0; n < put; n += 1) if (x0 < PUT[n * 4 + 2] + NAMES.apart && x1 > PUT[n * 4] - NAMES.apart && y0 < PUT[n * 4 + 3] + 2 && y1 > PUT[n * 4 + 1] - 2) return false;
  const own = offBox(x0, y0, x1, y1, it.x, it.y) - it.r;
  for (let n = 0; n < items; n += 1) {
    const other = ITEMS[n];
    if (other === it) continue;
    const off = offBox(x0, y0, x1, y1, other.x, other.y) - other.r;
    // (On no other ball, and nearer its own than any. A world's moon may have it both ways: they are one family. And the sun: where its worlds are all about it, its whole name is still nobody else's.)
    if (off < 1 || (off <= own && it.p !== SUN && it.p !== MOON && other.p !== MOON)) return false;
  }
  return true;
}

const box = { x0: 0, y0: 0, x1: 0, y1: 0 };
/** Where a name `wide` by `high` stands on side `s` of `it`. */
function boxAt(it: Item, s: number, wide: number, high: number): void {
  const [sx, sy] = SIDES[s], room = it.r + NAMES.room, by = sx !== 0 && sy !== 0 ? Math.SQRT1_2 : 1;
  const [x, y] = [it.x + sx * room * by, it.y + sy * room * by];
  box.x0 = Math.round(sx > 0 ? x : sx < 0 ? x - wide : x - wide / 2);
  box.y0 = Math.round(sy > 0 ? y : sy < 0 ? y - high : y - high / 2);
  box.x1 = box.x0 + wide;
  box.y1 = box.y0 + high;
}
function wideOf(text: string, size: number): number {
  let wide = -LETTER.gap;
  for (let n = 0; n < text.length; n += 1) wide += stepOf(text[n]);
  return wide * size;
}
/** The first side of `it`, from the one it had, where `text` has room (-1: none): `box` is there then. */
function sideFor(it: Item, text: string, size: number, had: number, env: EngineEnv): number {
  for (let n = 0; n < SIDES.length; n += 1) {
    const s = (n + had) % SIDES.length;
    boxAt(it, s, wideOf(text, size), LETTER.h * size);
    if (free(it, box.x0, box.y0, box.x1, box.y1, env)) return s;
  }
  return -1;
}

const cells = new Set<number>();
function letters(text: string, x0: number, y0: number, size: number, w: number, h: number): void {
  let left = x0;
  for (let n = 0; n < text.length; left += stepOf(text[n]) * size, n += 1) {
    const rows = rowsOf(text[n]);
    if (rows === undefined) continue;
    for (let y = 0; y < LETTER.h * size; y += 1) for (let x = 0; x < rows[0].length * size; x += 1) {
      const [cx, cy] = [left + x, y0 + y];
      if (rows[Math.floor(y / size)][Math.floor(x / size)] === '1' && cx >= 0 && cx < w && cy >= 0 && cy < h) cells.add(cy * w + cx);
    }
  }
}
function ring(x: number, y: number, r: number, w: number, h: number): void {
  const dots = Math.max(8, Math.round((Math.PI * 2 * r) / 2.6));
  for (let d = 0; d < dots; d += 1) {
    const a = (d / dots) * Math.PI * 2, cx = Math.floor(x + Math.cos(a) * r), cy = Math.floor(y + Math.sin(a) * r);
    if (cx >= 0 && cx < w && cy >= 0 && cy < h) cells.add(cy * w + cx);
  }
}
/** As far as they have come: dot by dot, as MARK AND GO's mark goes. (Put in order of its threshold, no letter is half an ink.) */
function thin(shown: number, w: number): void {
  if (shown < 1) for (const at of cells) if (BAYER[(Math.floor(at / w) & 3) * 4 + ((at % w) & 3)] >= shown) cells.delete(at);
}

/** Whether something nearer covers the middle of world `p` of the system at (the last picture's own list). */
function covered(k: number, p: number, x: number, y: number): boolean {
  const s = scratch;
  let depth = Infinity;
  for (let n = 0; n < drawnLast.is; n += 1) if (s.kind[n] === 1 && s.system[n] === k && (s.which[n] - 1) % 16 === p) depth = s.depth[n];
  for (let n = 0; n < drawnLast.is; n += 1) if (s.kind[n] <= 1 && s.depth[n] < depth && Math.hypot(s.sx[n] - x, s.sy[n] - y) < s.rad[n]) return true;
  return false;
}

/** The names of what `picker` stands at, over the finished picture. `cell`: how many screen pixels a cell is. */
export function drawNames(galaxy: StarState, picker: Picker, pixels: Uint32Array, palette: Palette, env: EngineEnv, cell: number): void {
  // (What is pointed at, by the last picture's names: then they are written anew.)
  const { k, says } = picker, { w, h } = env, { visit } = galaxy;
  const hand = env.pointer !== null && !env.pointer.down ? bodyUnder(galaxy, env.pointer.x, env.pointer.y) : null;
  const over = picker.over > -2 ? picker.over : hand !== null && hand[0] === k ? hand[1] : -2;
  [NAMED.of, NAMED.n, NAMED.k] = [galaxy, 0, k];
  if (picker.shown <= 0 || k < 0 || visit === null) return;
  [items, put] = [0, 0];
  const picked = visit.planet;
  const sunX = galaxy.lastX[k], sunY = galaxy.lastY[k];
  if (!Number.isNaN(sunX) && sunX >= 0 && sunX < w && sunY >= 0 && sunY < h) item(SUN, says.name, sunX, sunY, galaxy.sunR, over === SUN, over === SUN ? 1 : 2);
  for (let n = 0; n < pairPick.n; n += 1) if (pairPick.k[n] === k && pairPick.sx[n] >= 0 && pairPick.sx[n] < w && pairPick.sy[n] >= 0 && pairPick.sy[n] < h) item(PARTNER, `${says.name} B`, pairPick.sx[n], pairPick.sy[n], 2, false, 20);
  for (const world of says.worlds) {
    const x = galaxy.pickX[world.p], y = galaxy.pickY[world.p], r = reachOf(galaxy.pickR[world.p], galaxy.systems[k].planets[world.p].ring);
    // (A ball as large as the picture needs its name still: where it stands beside it.)
    if (!(x >= 0 && x < w && y >= 0 && y < h) || (world.p !== picked && covered(k, world.p, x, y))) continue;
    const big = world.p === picked || world.p === over;
    item(world.p, big ? world.name : numeral(world.p), x, y, r, big, world.p === picked ? 0 : world.p === over ? 1 : 3 + world.p);
  }
  if (picker.moon >= 0 && picked >= 0) for (let n = 0; n < moonPick.n; n += 1) {
    const at = n * 6, x = moonPick.at[at + 3], y = moonPick.at[at + 4];
    if (moonPick.at[at] === k && moonPick.at[at + 1] === picked && moonPick.at[at + 2] === picker.moon && x >= 0 && x < w && y >= 0 && y < h) item(MOON, `${numeral(picked)}-${MOON_LETTERS[picker.moon]}`, x, y, 2, true, 1);
  }
  let kept = KEPT.get(galaxy);
  if (kept === undefined || kept.k !== k) KEPT.set(galaxy, (kept = { k, side: new Int8Array(24) }));
  ORDER.length = 0;
  for (let n = 0; n < items; n += 1) ORDER.push(ITEMS[n]);
  ORDER.sort(first);
  const ground = env.ground === undefined || env.ground === 0 ? pixel(0, 0, 0) : env.ground, moonInk = dye(palette, 'moon-ink');
  const least = Math.max(1, Math.ceil(NAMES.high / (LETTER.h * Math.max(1, cell)) - 0.01));
  for (const it of ORDER) {
    const had = kept.side[it.p + 4], grown = it.p === over && it.p !== picked;
    let text = it.text, size = least * (it.big ? 2 : 1), side = sideFor(it, text, size, had, env);
    // (No room for its whole name so large: its numeral, then, or the sun's name as it was, rather than nothing.)
    if (side < 0 && it.big && it.p >= SUN) {
      [text, size] = [it.p < 0 ? it.text : numeral(it.p), least];
      side = sideFor(it, text, size, had, env);
    }
    cells.clear();
    if (it.big && it.r <= NAMES.ball) ring(it.x, it.y, Math.max(1, it.r) + NAMES.ring, w, h);
    if (side >= 0) {
      // (One only pointed at keeps the side it had before: it goes back there as the hand goes.)
      if (!grown) kept.side[it.p + 4] = side;
      PUT.set([box.x0, box.y0, box.x1, box.y1], put * 4);
      put += 1;
      if (it.p >= SUN) named(it.p, box.x0, box.y0, box.x1, box.y1);
      letters(text, box.x0, box.y0, size, w, h);
    }
    // (Pointed at by its numeral it grows: where the numeral was stays its own, or hand and name would chase each other.)
    if (grown && it.p >= SUN) {
      boxAt(it, had, wideOf(it.p < 0 ? it.text : numeral(it.p), least), LETTER.h * least);
      named(it.p, box.x0, box.y0, box.x1, box.y1);
    }
    if (cells.size === 0) continue;
    thin(picker.shown, w);
    edged(pixels, w, h, cells, mix(ground, moonInk, it.big || it.p === SUN ? NAMES.ink : NAMES.quiet), ground);
  }
}
