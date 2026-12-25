import { mix } from '../engine';
import { H, W, type Cycle, type RailState } from './rails';
import { baseOf, placeDots, type Lifted, type LiftView } from './lift';

/**
 * CYCLICAL OMEGA's deep field (OMEGA GRAND part 4; Luke, 2026-12-11: "the scale of everything needs to feel much greater"):
 * behind the galaxies of the web, the far ones. From zoom 2, single faint cells, thick along the web's threads and thin in its
 * voids, as many on the screen at every zoom: each doubling of it fades a finer lot in as the coarser one spreads off the edges.
 * They lie in two sheets that move slower than the web as you drag, so the web has depth. From zoom 24 each galaxy has a few
 * companions, small smudges about it. None of them can be visited, aimed at or pointed at: this file draws, and answers nothing.
 *
 * PORTABLE: pure but for the buffer given and the `Web` kept between frames; seeded, so one place is the same every visit.
 */

/** From which zoom they show, and when they are all there; about how many on the screen; how fast each sheet moves. */
export const DEEP = { from: 2, full: 4, count: 1400, paces: [0.85, 0.7] as readonly number[], least: 0.3, more: 1.4, tones: [0.18, 0.28, 0.42] as readonly number[], dashes: 40, evened: 0.7 };
/** Companions: from which zoom (and when they are all there), how many, how many of its galaxy's own radii off. */
export const COMPANIONS = { from: 24, full: 30, least: 2, most: 7, near: 3, far: 8, tones: [0.3, 0.5] as readonly number[], /** How far past the screen's edges a galaxy may stand and a companion of it still show. */ margin: 1200 };

/** How thick the web is, square by square, and its colour there: what the far ones' thickness and colour follow. */
export type Web = { key: string; across: number; down: number; rich: Float32Array; ink: Uint32Array; /** The share of the web the holes have not had, its root: the far ones go out with it. */ light: number };
const [ACROSS, DOWN] = [96, 48];
export const newWeb = (): Web => ({ key: '', across: ACROSS, down: DOWN, rich: new Float32Array(ACROSS * DOWN), ink: new Uint32Array(ACROSS * DOWN), light: 0 });

const webs = new WeakMap<object, Web>();
/** The `Web` kept for one cycle (each of PARALLEL's panes has its own). */
export function webOf(cycle: object): Web {
  let web = webs.get(cycle);
  if (web === undefined) webs.set(cycle, (web = newWeb()));
  return web;
}

/** The web's galaxies now: where each is, whether a hole has it, and the colour it is drawn in. */
export type Dots = { n: number; x: ArrayLike<number>; y: ArrayLike<number>; gone: ArrayLike<number>; colour: (dot: number) => number };

/**
 * A reading of the web under way, its buffers kept with the `Web`: a slice of it a picture, so a picture never carries the
 * whole (all at once it was 2.4 ms every 18 s: a hitch; 2026-12-12). `stage` 0: counting galaxies, from `at`; 1: smoothing
 * the counts; 2: each square's rank and colour, and the web is the new one.
 */
export const READ = { galaxies: 2000 } as const;
type Reading = { busy: boolean; key: string; stage: number; at: number; count: Float32Array; next: Float32Array; seen: Float32Array; red: Float32Array; green: Float32Array; blue: Float32Array; all: number[]; ranks: Float32Array };
const readings = new WeakMap<Web, Reading>();
const SQUARES = ACROSS * DOWN;
const blank = (): Float32Array => new Float32Array(SQUARES);
const newReading = (): Reading => ({ busy: false, key: '', stage: 0, at: 0, count: blank(), next: blank(), seen: blank(), red: blank(), green: blank(), blue: blank(), all: [0, 0, 0, 0], ranks: new Float32Array(513) });

/**
 * The web read again, when `key` says it has changed (say, the cycle's number and its moment to a four-hundredth). `cast`: the
 * colour of the province a place is in, if there are provinces; the far ones are half it. The first reading is whole (there
 * is nothing to show until it is done); after it each call does one slice, and the web stays as it was until the last.
 */
export function readWeb(web: Web, key: string, dots: Dots, cast?: (x: number, y: number) => number): void {
  let reading = readings.get(web);
  if (reading === undefined) readings.set(web, (reading = newReading()));
  if (!reading.busy) {
    if (web.key === key) return;
    Object.assign(reading, { busy: true, key, stage: 0, at: 0 });
    reading.count.fill(0);
    reading.seen.fill(0);
    reading.red.fill(0);
    reading.green.fill(0);
    reading.blue.fill(0);
    reading.all.fill(0);
    reading.ranks.fill(0);
  }
  do {
    if (reading.stage === 0) countDots(reading, dots);
    else if (reading.stage === 1) smoothCounts(reading);
    else finish(web, reading, dots, cast);
  } while (reading.busy && web.key === '');
}

/** NO HITCH: the first reading is whole, in the picture that comes near enough: 8 ms in a browser that has never run it. So it is run beforehand, a slice a picture, for nobody. */
const practice = { web: { ...newWeb(), key: 'none' }, times: 0, drawn: 0, pixels: new Uint32Array(96 * 54) };
export function practiseWeb(dots: Dots): void {
  if (practice.times >= 3) {
    // (And then drawn small, a few times.)
    if (practice.drawn >= 6) return;
    practice.drawn += 1;
    drawDeepField(practice.pixels, 96, 54, { s: (96 / W) * 6, z: 2 + practice.drawn, cx: W / 2, cy: H / 2 }, practice.web, 0);
    DEEP_DREW.cells = DEEP_DREW.made = 0;
    return;
  }
  const key = `practice ${practice.times}`;
  readWeb(practice.web, key, dots);
  if (practice.web.key === key) practice.times += 1;
}

function countDots(reading: Reading, dots: Dots): void {
  const { count, seen, red, green, blue, all } = reading;
  const end = Math.min(dots.n, reading.at + READ.galaxies);
  for (let n = reading.at; n < end; n += 1) {
    if (dots.gone[n] === 1) continue;
    const at = Math.min(DOWN - 1, Math.max(0, Math.floor((dots.y[n] / H) * DOWN))) * ACROSS + Math.min(ACROSS - 1, Math.max(0, Math.floor((dots.x[n] / W) * ACROSS)));
    const colour = dots.colour(n);
    count[at] += 1;
    seen[at] += 1;
    red[at] += colour & 255;
    green[at] += (colour >>> 8) & 255;
    blue[at] += (colour >>> 16) & 255;
    all[0] += colour & 255;
    all[1] += (colour >>> 8) & 255;
    all[2] += (colour >>> 16) & 255;
    all[3] += 1;
  }
  reading.at = end;
  if (end >= dots.n) reading.stage = 1;
}

/** Smoothed four times, across and down by turns (the universe goes round, both ways). */
function smoothCounts(reading: Reading): void {
  let [from, to] = [reading.count, reading.next];
  for (let pass = 0; pass < 4; pass += 1) {
    if (pass % 2 === 0) {
      for (let row = 0; row < SQUARES; row += ACROSS) {
        for (let x = 0; x < ACROSS; x += 1) to[row + x] = (from[row + (x === 0 ? ACROSS - 1 : x - 1)] + 2 * from[row + x] + from[row + (x === ACROSS - 1 ? 0 : x + 1)]) / 4;
      }
    } else {
      for (let at = 0; at < SQUARES; at += 1) to[at] = (from[(at + SQUARES - ACROSS) % SQUARES] + 2 * from[at] + from[(at + ACROSS) % SQUARES]) / 4;
    }
    const was = from;
    from = to;
    to = was;
  }
  reading.stage = 2;
}

/** Each square by how many are thinner (half of the web is under a half), and its colour. */
function finish(web: Web, reading: Reading, dots: Dots, cast?: (x: number, y: number) => number): void {
  const { count, seen, red, green, blue, all, ranks } = reading;
  let most = 0;
  for (let at = 0; at < SQUARES; at += 1) if (count[at] > most) most = count[at];
  for (let at = 0; at < SQUARES; at += 1) ranks[Math.floor((512 * count[at]) / (most || 1))] += 1 / SQUARES;
  for (let n = 0, under = 0; n <= 512; n += 1) {
    const here = ranks[n];
    ranks[n] = under + here / 2;
    under += here;
  }
  for (let at = 0; at < SQUARES; at += 1) web.rich[at] = ranks[Math.floor((512 * count[at]) / (most || 1))];
  web.light = dots.n === 0 ? 0 : Math.sqrt(all[3] / dots.n);
  for (let at = 0; at < SQUARES; at += 1) {
    const some = seen[at] > 0;
    const n = some ? seen[at] : Math.max(1, all[3]);
    const own = (0xff000000 | (Math.round((some ? blue[at] : all[2]) / n) << 16) | (Math.round((some ? green[at] : all[1]) / n) << 8) | Math.round((some ? red[at] : all[0]) / n)) >>> 0;
    web.ink[at] = cast === undefined ? own : mix(own, cast((((at % ACROSS) + 0.5) / ACROSS) * W, ((Math.floor(at / ACROSS) + 0.5) / DOWN) * H), 0.5);
  }
  web.key = reading.key;
  reading.busy = false;
}

/** Thirty-two bits for a place in a sheet. */
function dealt(a: number, b: number, c: number): number {
  let v = Math.imul(a ^ 0x2f8a5c31, 0x9e3779b1) ^ Math.imul(b + 0x3c6ef372, 0x85ebca6b) ^ Math.imul(c + 0x1b873593, 0xc2b2ae35);
  v = Math.imul(v ^ (v >>> 15), 0x2c1b3c6d);
  v = Math.imul(v ^ (v >>> 12), 0x297a2d39);
  return (v ^ (v >>> 15)) >>> 0;
}
const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
const fold = (v: number, span: number): number => v - span * Math.floor(v / span);
/** How many columns of the first lot's lattice cross the universe (half as many rows): this many make `DEEP.count` on a wide screen. */
const COLUMNS = 85 * Math.sqrt(DEEP.count / 1400);

/** A view of the cosmos, as `sim.ts`'s `View` has it: cells a unit, the zoom, and the screen's middle. */
export type DeepView = { readonly s: number; readonly z: number; readonly cx: number; readonly cy: number };

/** What the last drawing did, for the checks: cells lit, and squares of the lattice it had to work out. */
export const DEEP_DREW = { cells: 0, made: 0 };

/**
 * A square of one lot's lattice, 4 by 4 (smaller ones leave less of a square off the screen to look through), worked out once: where in it each far one stands (in lattice steps), how thick the web
 * must be for it (`a`), how far its lot must have come in (`b`, the earliest first), its tone and whether it is a dash (`how`).
 * All of it is dealt from the place, so it never goes stale: a picture only moves it and asks the web (working it out each
 * picture cost 0.7 ms or more; 2026-12-12, the coordinator's budget is 0.2).
 */
const TILE = 4;
type Tile = { u: Float32Array; v: Float32Array; a: Float32Array; b: Float32Array; how: Uint8Array };
/** By sheet, lot and place; all dropped when there are too many (a long drag), and the screen's worth worked out again. */
const tiles = new Map<number, Tile>();
const KEPT = 6000;
function tileOf(sheet: number, lot: number, columns: number, rows: number, tx: number, ty: number): Tile {
  // One number for the square (string keys, built for every square of every picture, showed in the timing).
  const key = ((ty + 32768) * 65536 + tx + 32768) * 64 + lot * 2 + sheet;
  let tile = tiles.get(key);
  if (tile !== undefined) return tile;
  DEEP_DREW.made += 1;
  const size = TILE * TILE;
  const order = new Float64Array(size);
  const dealtHere = new Uint32Array(size * 2);
  for (let n = 0; n < size; n += 1) {
    const seed = dealt(fold(tx * TILE + (n % TILE), columns), fold(ty * TILE + Math.floor(n / TILE), rows), lot * 2 + sheet);
    const more = dealt(seed, lot, 7);
    dealtHere[2 * n] = seed;
    dealtHere[2 * n + 1] = more;
    order[n] = ((more >>> 10) & 1023) * size + n;
  }
  order.sort();
  tile = { u: new Float32Array(size), v: new Float32Array(size), a: new Float32Array(size), b: new Float32Array(size), how: new Uint8Array(size) };
  for (let k = 0; k < size; k += 1) {
    const n = order[k] % size;
    const [seed, more] = [dealtHere[2 * n], dealtHere[2 * n + 1]];
    tile.u[k] = (n % TILE) + (seed & 255) / 256;
    tile.v[k] = Math.floor(n / TILE) + ((seed >>> 8) & 255) / 256;
    tile.a[k] = (more & 1023) / 1024;
    tile.b[k] = ((more >>> 10) & 1023) / 1024;
    // The tone (0 to 2); 4: one in forty, a tilted dash; 8: which way it tilts.
    tile.how[k] = ((more >>> 20) % 3) | ((seed >>> 16) % DEEP.dashes === 0 ? 4 : 0) | ((seed >>> 30) & 1 ? 8 : 0);
  }
  if (tiles.size >= KEPT) tiles.clear();
  tiles.set(key, tile);
  return tile;
}

/**
 * Where on the web each column and row of the screen looks, worked out once a picture: the two squares each side of it, how far
 * between them, and the square whose colour it takes (`richAt` for every far one was most of the drawing's cost).
 */
const across = { a: new Int32Array(0), b: new Int32Array(0), f: new Float64Array(0), ink: new Int32Array(0) };
const down = { a: new Int32Array(0), b: new Int32Array(0), f: new Float64Array(0), ink: new Int32Array(0) };
function looks(table: typeof across, cells: number, from: number, step: number, squares: number, stride: number): void {
  if (table.a.length < cells) Object.assign(table, { a: new Int32Array(cells), b: new Int32Array(cells), f: new Float64Array(cells), ink: new Int32Array(cells) });
  for (let n = 0; n < cells; n += 1) {
    const q = from + n * step;
    const u = (q - Math.floor(q)) * squares;
    const at = u - 0.5 + squares;
    const i = Math.floor(at);
    table.a[n] = (i % squares) * stride;
    table.b[n] = ((i + 1) % squares) * stride;
    table.f[n] = at - i;
    table.ink[n] = Math.min(squares - 1, u | 0) * stride;
  }
}

/** The far galaxies, over the goo and under everything else. `lit` (0 to 1): how bright they are. */
export function drawDeepField(pixels: Uint32Array, w: number, h: number, view: DeepView, web: Web, ground: number, lit = 1): void {
  DEEP_DREW.cells = 0;
  DEEP_DREW.made = 0;
  const { s, z } = view;
  const light = lit * web.light;
  const there = clamp01((z - DEEP.from) / (DEEP.full - DEEP.from));
  if (there <= 0 || light <= 0 || web.key === '') return;
  // In the thick of the web there are more and in a void fewer, but not so many or so few that the screen is full or bare.
  let mean = 0;
  for (let n = 0; n < 25; n += 1) {
    const [ux, uy] = [fold((view.cx + (((n % 5) - 2) * w) / 5 / s) / W, 1), fold((view.cy + ((Math.floor(n / 5) - 2) * h) / 5 / s) / H, 1)];
    mean += (DEEP.least + DEEP.more * richAt(web, ux * ACROSS, uy * DOWN)) / 25;
  }
  const even = mean ** -DEEP.evened / (DEEP.least + DEEP.more);
  // A cell's place on the web (not the sheet's), for each column and row.
  looks(across, w, (view.cx - w / 2 / s) / W, 1 / s / W, ACROSS, 1);
  looks(down, h, (view.cy - h / 2 / s) / H, 1 / s / H, DOWN, ACROSS);
  const { rich, ink: inks } = web;
  const { a: left, b: right, f: fx, ink: inkX } = across;
  const { a: upper, b: lower, f: fy, ink: inkY } = down;
  const { least, more, tones } = DEEP;
  let cells = 0;
  const top = Math.floor(Math.log2(z));
  const t = Math.log2(z) - top;
  for (let sheet = 0; sheet < DEEP.paces.length; sheet += 1) {
    const pace = DEEP.paces[sheet];
    // A sheet is the universe at `pace` of its size, and goes round as it does: so it moves at `pace` of the view's movement.
    const [sw, sh] = [W * pace, H * pace];
    const [x0, y0] = [view.cx * pace - w / 2 / s, view.cy * pace - h / 2 / s];
    for (let lot = 0; lot <= top; lot += 1) {
      // The newest lot comes in as the others thin out, so that there are always as many.
      const come = (lot === top ? (4 ** t - 1) / 3 : 1) * there * 1.04;
      if (come <= 0) continue;
      const columns = Math.round(pace * COLUMNS * 2 ** lot);
      const rows = Math.round((pace * COLUMNS * 2 ** lot) / 2);
      const [px, py] = [sw / columns, sh / rows];
      const [kx, ky] = [px * s, py * s];
      // The squares of the lattice the screen is over.
      const [tx0, tx1] = [Math.floor(x0 / px / TILE), Math.floor((x0 + w / s) / px / TILE)];
      const [ty0, ty1] = [Math.floor(y0 / py / TILE), Math.floor((y0 + h / s) / py / TILE)];
      for (let ty = ty0; ty <= ty1; ty += 1) {
        const oy = (ty * TILE * py - y0) * s;
        for (let tx = tx0; tx <= tx1; tx += 1) {
          const ox = (tx * TILE * px - x0) * s;
          const tile = tileOf(sheet, lot, columns, rows, tx, ty);
          for (let n = 0; n < TILE * TILE && tile.b[n] < come; n += 1) {
            const x = Math.floor(ox + tile.u[n] * kx);
            if (x < 0 || x >= w) continue;
            const y = Math.floor(oy + tile.v[n] * ky);
            if (y < 0 || y >= h) continue;
            // Whether it is there: the more of the web there is, the likelier; it fades in, and never blinks.
            const [l, r, u, d] = [left[x], right[x], upper[y], lower[y]];
            const gx = fx[x];
            const low = rich[u + l] * (1 - gx) + rich[u + r] * gx;
            const thick = (least + more * (low + (rich[d + l] * (1 - gx) + rich[d + r] * gx - low) * fy[y])) * even;
            const shown = Math.min(thick * 1.04 - tile.a[n], come - tile.b[n]) / 0.04;
            if (shown <= 0) continue;
            const at = y * w + x;
            const how = tile.how[n];
            const tone = tones[how & 3] * Math.min(1, shown) * light;
            const ink = inks[inkY[y] + inkX[x]];
            pixels[at] = mix(pixels[at] === 0 ? ground : pixels[at], ink, tone);
            cells += 1;
            if ((how & 4) === 0) continue;
            // A tilted dash.
            const [x2, y2] = [x + 1, y + (how & 8 ? 1 : -1)];
            if (x2 < w && y2 >= 0 && y2 < h) pixels[y2 * w + x2] = mix(pixels[y2 * w + x2] === 0 ? ground : pixels[y2 * w + x2], ink, tone);
          }
        }
      }
    }
  }
  DEEP_DREW.cells = cells;
}

/** The web's thickness between its squares, 0 to 1. */
function richAt(web: Web, ux: number, uy: number): number {
  const [x, y] = [ux - 0.5 + ACROSS, uy - 0.5 + DOWN];
  const [ix, iy] = [Math.floor(x), Math.floor(y)];
  const [fx, fy] = [x - ix, y - iy];
  const [a, b, c, d] = [ix % ACROSS, (ix + 1) % ACROSS, (iy % DOWN) * ACROSS, ((iy + 1) % DOWN) * ACROSS];
  const low = web.rich[c + a] * (1 - fx) + web.rich[c + b] * fx;
  return low + (web.rich[d + a] * (1 - fx) + web.rich[d + b] * fx - low) * fy;
}

/**
 * One galaxy's companions, before the galaxies are drawn: where it is on the screen, how long its oval is (its long half, in
 * cells), a number of its own (its place in the web's list) and the colour it is drawn in.
 */
export function drawCompanions(pixels: Uint32Array, w: number, h: number, z: number, x: number, y: number, r: number, own: number, colour: number, ground: number, light = 1): number {
  const there = clamp01((z - COMPANIONS.from) / (COMPANIONS.full - COMPANIONS.from)) * light;
  if (there <= 0) return 0;
  const how = COMPANIONS.least + (dealt(own, 1, 99) % (COMPANIONS.most - COMPANIONS.least + 1));
  let cells = 0;
  for (let n = 0; n < how; n += 1) {
    const seed = dealt(own, n, 41);
    const turn = ((seed & 1023) / 1024) * Math.PI * 2;
    // The nearer ones the likelier.
    const k = ((seed >>> 10) & 1023) / 1024;
    const off = r * (COMPANIONS.near + (COMPANIONS.far - COMPANIONS.near) * k * k);
    const cx = Math.floor(x + Math.cos(turn) * off);
    const cy = Math.floor(y + Math.sin(turn) * off * 0.8);
    // Two, three or four cells of it: a bright one, and what is round it.
    const size = 2 + ((seed >>> 20) % 3);
    const side = (seed >>> 24) & 1 ? 1 : -1;
    for (let m = 0; m < size; m += 1) {
      const px = cx + (m === 1 || m === 3 ? 1 : 0);
      const py = cy + (m >= 2 ? side : 0);
      if (px < 0 || px >= w || py < 0 || py >= h) continue;
      pixels[py * w + px] = mix(pixels[py * w + px] === 0 ? ground : pixels[py * w + px], colour, COMPANIONS.tones[m === 0 ? 1 : 0] * there);
      cells += 1;
    }
  }
  return cells;
}

/**
 * The galaxies that may have a companion in view, listed again after `every` pictures, or once the view has gone far, sunk or
 * risen (they move slowly): looking through all of them each picture cost 0.2 ms. The list takes in more than is asked
 * (`wider` of the margin, from `sooner` of the zoom), so none is missing between listings.
 */
export const LIST = { every: 30, wider: 1.5, sooner: 0.7 } as const;
const near = { cycle: null as Cycle | null, w: 0, age: 0, x: 0, y: 0, height: 1, k: 1, n: 0, dot: new Int32Array(0) };

/** `placeDots` for the companions: the galaxies seen at a zoom that has them, `COMPANIONS.margin` past the edges, from the list. */
export function placeStand(out: Lifted, cycle: Cycle, rails: RailState, view: LiftView): void {
  // GL6c: at the spread's `k` a step of the camera moves the galaxies k times as far, and as `k` steps back they come in from
  // past the list: so it counts, as the height does.
  const k = view.k ?? 1;
  const cells = (baseOf(view.w, view.h) / view.height) * k;
  const moved = Math.hypot(fold(view.x - near.x + W / 2, W) - W / 2, fold(view.y - near.y + H / 2, H) - H / 2) * cells;
  near.age += 1;
  if (near.cycle !== cycle || near.w !== view.w || near.age >= LIST.every || moved > COMPANIONS.margin / 4 || Math.abs(view.height / near.height - 1) > 0.08 || Math.abs(k / near.k - 1) > 0.08) {
    placeDots(out, cycle, rails, view, COMPANIONS.margin * LIST.wider, COMPANIONS.from * LIST.sooner);
    if (near.dot.length < out.dot.length) near.dot = new Int32Array(out.dot.length);
    near.dot.set(out.dot.subarray(0, out.n));
    Object.assign(near, { cycle, w: view.w, age: 0, x: view.x, y: view.y, height: view.height, k, n: out.n });
  }
  placeDots(out, cycle, rails, view, COMPANIONS.margin, COMPANIONS.from, near);
}

/** The galaxies as `lift.ts` places them (`placeStand`: `placeDots` with `COMPANIONS.margin` past the edges). */
export type Stand = { readonly n: number; readonly dot: ArrayLike<number>; readonly x: ArrayLike<number>; readonly y: ArrayLike<number>; readonly zoom: ArrayLike<number>; readonly light: ArrayLike<number> };

/**
 * Every standing galaxy's companions, before the galaxies are drawn (each galaxy covers its own): from the deep web's placing, so
 * each is as far in as its galaxy stands and as faded. `size(dot, zoom)` is a galaxy's long half in cells, `colour(dot)` its ink.
 */
export function drawAllCompanions(pixels: Uint32Array, w: number, h: number, stand: Stand, size: (dot: number, zoom: number) => number, colour: (dot: number) => number, ground: number, skip = -1): number {
  let cells = 0;
  for (let n = 0; n < stand.n; n += 1) {
    const [dot, zoom, x, y] = [stand.dot[n], stand.zoom[n], stand.x[n], stand.y[n]];
    const light = Math.min(1, stand.light[n]);
    if (dot === skip || zoom <= COMPANIONS.from || light <= 0) continue;
    const r = size(dot, zoom);
    const reach = r * COMPANIONS.far + 4;
    if (x < -reach || x >= w + reach || y < -reach || y >= h + reach) continue;
    cells += drawCompanions(pixels, w, h, zoom, x, y, r, dot, colour(dot), ground, light);
  }
  return cells;
}
