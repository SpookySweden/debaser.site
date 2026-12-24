/**
 * PIXEL MODE's arithmetic (SPEC-pixel-mode.md, push 1). Pure: no canvas, no DOM, so `Temp/check-animate-pixel.cjs` can hold every rule to
 * account. A pixel is a whole cell `(x, y)`; a laid mark is a set of cells, kept as row runs so replaying it is exact.
 *
 * Written from the algorithms' textbook forms (Bresenham's line, the midpoint idea for ellipses, a scanline flood fill) and from
 * Aseprite's documented behaviour (pixel perfect, Shift-constrained shapes, contiguous vs every-pixel bucket). No code is copied from
 * any editor.
 */

export type Cell = [number, number];
export type BrushShape = 'square' | 'round';

/** NEW PROJECT's square sizes, and the biggest side a new pixel project may have. */
export const PIXEL_SIZES = [16, 32, 48, 64, 128, 256] as const;
export const MAX_PIXEL_SIDE = 512;
/** A slot can ask for a bigger canvas than a new pixel project; past this it is no longer pixel work. */
export const MAX_SLOT_SIDE = 2048;
export const MIN_PIXEL_BRUSH = 1;
export const MAX_PIXEL_BRUSH = 16;

// ── zoom: whole steps only ─────────────────────────────────────────────────────────────────────

/**
 * The zoom ladder, in SCREEN pixels a drawing pixel. From 1x up every step is a whole number, so each drawing pixel stays a hard square of
 * one size. Below 1x only halvings, for a big canvas on a small screen. A view's zoom is in page pixels, which are not screen pixels when
 * the page is zoomed or Windows scales it (Luke's page is at 80%): the functions here take that `ratio` (devicePixelRatio) and give the
 * page zoom that comes to a whole step on the screen.
 */
export const ZOOM_STEPS = [0.25, 0.5, 1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 24, 32, 40, 48, 64] as const;
/** The pixel grid shows from this many screen pixels a drawing pixel. */
export const GRID_FROM_ZOOM = 4;

/** Where on the ladder the step at or below `zoom` is. */
function stepAt(zoom: number, ratio: number): number {
  let best = 0;
  ZOOM_STEPS.forEach((step, at) => {
    if (step <= zoom * ratio + 1e-6) best = at;
  });
  return best;
}

/** The nearest step at or below `zoom`. */
export function snapZoom(zoom: number, ratio = 1): number {
  return ZOOM_STEPS[stepAt(zoom, ratio)] / ratio;
}

/** One step in or out from `zoom`. */
export function stepZoom(zoom: number, direction: 1 | -1, ratio = 1): number {
  const next = Math.max(0, Math.min(ZOOM_STEPS.length - 1, stepAt(zoom, ratio) + direction));
  return ZOOM_STEPS[next] / ratio;
}

/** The biggest step at which a `width x height` sheet fits a `stageW x stageH` stage, with `margin` page pixels round it. */
export function fitZoom(stageW: number, stageH: number, width: number, height: number, ratio = 1, margin = 8): number {
  return snapZoom(Math.min((stageW - margin) / width, (stageH - margin) / height), ratio);
}

// ── lines ──────────────────────────────────────────────────────────────────────────────────────

/** Every cell of the straight line from one cell to another, both ends included, 8-connected (Bresenham). */
export function lineCells(x0: number, y0: number, x1: number, y1: number): Cell[] {
  const cells: Cell[] = [];
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  let x = x0;
  let y = y0;
  for (;;) {
    cells.push([x, y]);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y += sy;
    }
  }
  return cells;
}

/**
 * Pixel perfect: a 1-pixel line never doubles up at a turn. Where three cells in a row make an L (the middle one touches both others
 * side-on, the two ends touch only corner to corner), the middle one goes. Aseprite's and Pixelorama's documented behaviour.
 */
export function pixelPerfect(path: Cell[]): Cell[] {
  if (path.length < 3) return path.slice();
  const out: Cell[] = [path[0]];
  for (let i = 1; i < path.length - 1; i += 1) {
    const prev = out[out.length - 1];
    const cur = path[i];
    const next = path[i + 1];
    const sideOnPrev = Math.abs(prev[0] - cur[0]) + Math.abs(prev[1] - cur[1]) === 1;
    const sideOnNext = Math.abs(next[0] - cur[0]) + Math.abs(next[1] - cur[1]) === 1;
    const cornerOnly = Math.abs(prev[0] - next[0]) === 1 && Math.abs(prev[1] - next[1]) === 1;
    if (sideOnPrev && sideOnNext && cornerOnly) continue;
    out.push(cur);
  }
  out.push(path[path.length - 1]);
  return out;
}

/** A pen path in cells: each sample joined to the one before by a line, so a fast pen leaves no gaps. Repeats are dropped. */
export function joinSamples(samples: Cell[]): Cell[] {
  const out: Cell[] = [];
  for (let i = 0; i < samples.length; i += 1) {
    const [x, y] = samples[i];
    const piece = i === 0 ? [[x, y] as Cell] : lineCells(samples[i - 1][0], samples[i - 1][1], x, y).slice(1);
    for (const cell of piece) {
      const last = out[out.length - 1];
      if (last === undefined || last[0] !== cell[0] || last[1] !== cell[1]) out.push(cell);
    }
  }
  return out;
}

/**
 * Shift on a line: it snaps to the nearest of the eight directions (flat, upright, 45 degrees), keeping its longer reach.
 */
export function constrainLine(x0: number, y0: number, x1: number, y1: number): Cell {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const adx = Math.abs(dx);
  const ady = Math.abs(dy);
  if (adx > ady * 2) return [x1, y0];
  if (ady > adx * 2) return [x0, y1];
  const reach = Math.max(adx, ady);
  return [x0 + Math.sign(dx) * reach, y0 + Math.sign(dy) * reach];
}

// ── brushes ────────────────────────────────────────────────────────────────────────────────────

/** The cells one dab of a brush covers, centred on a cell. Square is `size x size`; round drops the corners that fall outside a circle. */
export function dabCells(cx: number, cy: number, size: number, shape: BrushShape): Cell[] {
  const n = Math.max(MIN_PIXEL_BRUSH, Math.min(MAX_PIXEL_BRUSH, Math.round(size)));
  const x0 = cx - Math.floor(n / 2);
  const y0 = cy - Math.floor(n / 2);
  const cells: Cell[] = [];
  // A quarter pixel in from the true circle: size 3 is a plus, size 2 a 2x2, size 4 a 4x4 with its corners off.
  const r = n / 2 - 0.25;
  const centreX = x0 + n / 2;
  const centreY = y0 + n / 2;
  for (let y = y0; y < y0 + n; y += 1) {
    for (let x = x0; x < x0 + n; x += 1) {
      if (shape === 'round' && n > 1) {
        const ox = x + 0.5 - centreX;
        const oy = y + 0.5 - centreY;
        if (ox * ox + oy * oy > r * r) continue;
      }
      cells.push([x, y]);
    }
  }
  return cells;
}

/** A set of cells, as the indexes `y * width + x`, clipped to the sheet. */
export class CellSet {
  readonly indexes = new Set<number>();

  constructor(
    readonly width: number,
    readonly height: number,
  ) {}

  add(x: number, y: number): void {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return;
    this.indexes.add(y * this.width + x);
  }

  addAll(cells: Iterable<Cell>): void {
    for (const [x, y] of cells) this.add(x, y);
  }

  has(x: number, y: number): boolean {
    return this.indexes.has(y * this.width + x);
  }

  get size(): number {
    return this.indexes.size;
  }
}

/** Every cell a brush covers along a path. */
export function stampPath(path: Cell[], size: number, shape: BrushShape, width: number, height: number): CellSet {
  const set = new CellSet(width, height);
  for (const [x, y] of path) set.addAll(dabCells(x, y, size, shape));
  return set;
}

/** A whole pen stroke, from raw pen positions in drawing pixels to the cells it lays. */
export function strokeCells(
  points: { x: number; y: number }[],
  options: { size: number; shape: BrushShape; perfect: boolean },
  width: number,
  height: number,
): CellSet {
  const path = joinSamples(points.map((p) => [Math.floor(p.x), Math.floor(p.y)] as Cell));
  // Pixel perfect is for 1-pixel lines, where a doubled corner shows; a wider brush covers it anyway.
  const shaped = options.perfect && Math.round(options.size) === 1 ? pixelPerfect(path) : path;
  return stampPath(shaped, options.size, options.shape, width, height);
}

// ── shapes ─────────────────────────────────────────────────────────────────────────────────────

/** The box two corners span, made square (from the first corner, toward the second) when `square` is on. */
export function spanBox(x0: number, y0: number, x1: number, y1: number, square: boolean): [number, number, number, number] {
  let ex = x1;
  let ey = y1;
  if (square) {
    const side = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    ex = x0 + (x1 < x0 ? -side : side);
    ey = y0 + (y1 < y0 ? -side : side);
  }
  return [Math.min(x0, ex), Math.min(y0, ey), Math.max(x0, ex), Math.max(y0, ey)];
}

/** A box between two corners, both included: filled, or its 1-pixel edge. */
export function boxCells(x0: number, y0: number, x1: number, y1: number, filled: boolean): Cell[] {
  const cells: Cell[] = [];
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) {
      if (filled || x === x0 || x === x1 || y === y0 || y === y1) cells.push([x, y]);
    }
  }
  return cells;
}

/**
 * An oval inside the box between two corners, both included. A cell is in when its middle is inside the ellipse that fits the box; the
 * outline is the cells of that shape with a side-on neighbour outside it, so it is one pixel thick and closed.
 */
export function ovalCells(x0: number, y0: number, x1: number, y1: number, filled: boolean): Cell[] {
  const a = (x1 - x0 + 1) / 2;
  const b = (y1 - y0 + 1) / 2;
  const cx = x0 + a;
  const cy = y0 + b;
  const inside = (x: number, y: number) => {
    if (x < x0 || x > x1 || y < y0 || y > y1) return false;
    const ox = (x + 0.5 - cx) / a;
    const oy = (y + 0.5 - cy) / b;
    return ox * ox + oy * oy <= 1 + 1e-9;
  };
  const cells: Cell[] = [];
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) {
      if (!inside(x, y)) continue;
      if (filled || !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1)) cells.push([x, y]);
    }
  }
  return cells;
}

// ── the bucket ─────────────────────────────────────────────────────────────────────────────────

/** Two pixels match when no channel (red, green, blue, see-through) differs by more than `tolerance` (0 to 255). */
function matches(data: Uint8ClampedArray | Uint8Array, i: number, target: [number, number, number, number], tolerance: number): boolean {
  return (
    Math.abs(data[i] - target[0]) <= tolerance &&
    Math.abs(data[i + 1] - target[1]) <= tolerance &&
    Math.abs(data[i + 2] - target[2]) <= tolerance &&
    Math.abs(data[i + 3] - target[3]) <= tolerance
  );
}

/**
 * The bucket on RGBA pixels. TOUCHING (`contiguous`) takes the pixels joined side-on to the pressed one that match its colour; EVERY takes
 * every matching pixel on the sheet. Returns the cells as indexes.
 */
export function bucketCells(
  data: Uint8ClampedArray | Uint8Array,
  width: number,
  height: number,
  x: number,
  y: number,
  tolerance: number,
  contiguous: boolean,
): CellSet {
  const set = new CellSet(width, height);
  if (x < 0 || y < 0 || x >= width || y >= height) return set;
  const s = (y * width + x) * 4;
  const target: [number, number, number, number] = [data[s], data[s + 1], data[s + 2], data[s + 3]];
  const tol = Math.max(0, Math.min(255, Math.round(tolerance)));
  if (!contiguous) {
    for (let i = 0; i < width * height; i += 1) if (matches(data, i * 4, target, tol)) set.indexes.add(i);
    return set;
  }
  // Scanline fill: run left and right along a row, then look at the rows above and below that run.
  const seen = new Uint8Array(width * height);
  const stack: number[] = [x, y];
  while (stack.length > 0) {
    const py = stack.pop() as number;
    const px = stack.pop() as number;
    if (seen[py * width + px] === 1 || !matches(data, (py * width + px) * 4, target, tol)) continue;
    let left = px;
    while (left > 0 && seen[py * width + left - 1] === 0 && matches(data, (py * width + left - 1) * 4, target, tol)) left -= 1;
    let right = px;
    while (right < width - 1 && seen[py * width + right + 1] === 0 && matches(data, (py * width + right + 1) * 4, target, tol)) right += 1;
    for (let cx = left; cx <= right; cx += 1) {
      seen[py * width + cx] = 1;
      set.indexes.add(py * width + cx);
      if (py > 0 && seen[(py - 1) * width + cx] === 0) stack.push(cx, py - 1);
      if (py < height - 1 && seen[(py + 1) * width + cx] === 0) stack.push(cx, py + 1);
    }
  }
  return set;
}

// ── runs: how a laid mark is kept ──────────────────────────────────────────────────────────────

/** Cells as row runs `row, from x, to x, ...` (the same shape as a smart-off FillOp's `runs`), rows in order. */
export function cellsToRuns(set: CellSet): number[] {
  const sorted = [...set.indexes].sort((a, b) => a - b);
  const runs: number[] = [];
  let row = -1;
  let from = -1;
  let to = -1;
  for (const index of sorted) {
    const y = Math.floor(index / set.width);
    const x = index - y * set.width;
    if (y === row && x === to + 1) {
      to = x;
      continue;
    }
    if (row >= 0) runs.push(row, from, to);
    row = y;
    from = x;
    to = x;
  }
  if (row >= 0) runs.push(row, from, to);
  return runs;
}

/** The box a list of runs covers, or null for none. */
export function runsBounds(runs: number[]): { x: number; y: number; w: number; h: number } | null {
  if (runs.length < 3) return null;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (let i = 0; i + 2 < runs.length; i += 3) {
    minY = Math.min(minY, runs[i]);
    maxY = Math.max(maxY, runs[i]);
    minX = Math.min(minX, runs[i + 1]);
    maxX = Math.max(maxX, runs[i + 2]);
  }
  return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 };
}

/** `#rrggbb` (or `#rgb`) as four bytes, fully solid. */
export function hexToRgba(colour: string): [number, number, number, number] {
  let hex = colour.replace('#', '');
  if (hex.length === 3) hex = hex.replace(/(.)/g, '$1$1');
  const n = parseInt(hex.slice(0, 6), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 255];
}

/**
 * A pixel mark laid on RGBA bytes: each run's pixels become the colour, fully solid, or fully clear for the eraser. This is the rule the
 * canvas painter follows (whole-pixel rectangles, nothing blended), written on bytes so a check can read it.
 */
export function paintRunsOnBytes(data: Uint8ClampedArray | Uint8Array, width: number, height: number, runs: number[], colour: string, erase: boolean): void {
  const [r, g, b, a] = erase ? [0, 0, 0, 0] : hexToRgba(colour);
  for (let i = 0; i + 2 < runs.length; i += 3) {
    const y = runs[i];
    if (y < 0 || y >= height) continue;
    for (let x = Math.max(0, runs[i + 1]); x <= Math.min(width - 1, runs[i + 2]); x += 1) {
      const p = (y * width + x) * 4;
      data[p] = r;
      data[p + 1] = g;
      data[p + 2] = b;
      data[p + 3] = a;
    }
  }
}

// ── SELECTION (push 2): a set of whole cells; moving, flipping and turning it is a whole-cell map ──────────────────

/** Cells whose centres lie inside a lasso's shape (even-odd, as ANIMATE's own lasso). */
export function polygonCells(points: readonly (readonly [number, number])[], width: number, height: number): CellSet {
  const set = new CellSet(width, height);
  if (points.length < 3) return set;
  const ys = points.map((p) => p[1]);
  const top = Math.max(0, Math.floor(Math.min(...ys)));
  const bottom = Math.min(height - 1, Math.ceil(Math.max(...ys)));
  for (let y = top; y <= bottom; y += 1) {
    const cy = y + 0.5;
    const crossings: number[] = [];
    for (let i = 0, j = points.length - 1; i < points.length; j = i, i += 1) {
      const [xi, yi] = points[i];
      const [xj, yj] = points[j];
      if (yi > cy !== yj > cy) crossings.push(((xj - xi) * (cy - yi)) / (yj - yi) + xi);
    }
    crossings.sort((a, b) => a - b);
    for (let k = 0; k + 1 < crossings.length; k += 2) {
      // A cell is in when its centre is: from the first centre at or past the crossing to the last before the next.
      const from = Math.max(0, Math.ceil(crossings[k] - 0.5));
      const to = Math.min(width - 1, Math.ceil(crossings[k + 1] - 0.5) - 1);
      for (let x = from; x <= to; x += 1) set.add(x, y);
    }
  }
  return set;
}

/** Every cell of a box from one corner cell to the other, inclusive. */
export function rectCells(x0: number, y0: number, x1: number, y1: number, width: number, height: number): CellSet {
  const set = new CellSet(width, height);
  for (let y = Math.max(0, Math.min(y0, y1)); y <= Math.min(height - 1, Math.max(y0, y1)); y += 1) {
    for (let x = Math.max(0, Math.min(x0, x1)); x <= Math.min(width - 1, Math.max(x0, x1)); x += 1) set.add(x, y);
  }
  return set;
}

/** All of the canvas. */
export function allCells(width: number, height: number): CellSet {
  return rectCells(0, 0, width - 1, height - 1, width, height);
}

/** Cells of `from` joined with `more` (Shift adds to a selection). */
export function joinCells(from: CellSet, more: CellSet): CellSet {
  const set = new CellSet(from.width, from.height);
  for (const i of from.indexes) set.indexes.add(i);
  for (const i of more.indexes) set.indexes.add(i);
  return set;
}

/** The box a cell set covers, or null when it is empty. */
export function cellBounds(set: CellSet): { x: number; y: number; w: number; h: number } | null {
  if (set.size === 0) return null;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const index of set.indexes) {
    const y = Math.floor(index / set.width);
    const x = index - y * set.width;
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  }
  return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 };
}

/**
 * A whole-cell map: x' = a·x + c·y + e, y' = b·x + d·y + f, with a..d each -1, 0 or 1 and e, f whole numbers. Moves, flips and quarter
 * turns are all of this kind, so a selection only ever lands on whole pixels and no colour is mixed.
 */
export type CellMap = readonly [number, number, number, number, number, number];
export const CELL_IDENTITY: CellMap = [1, 0, 0, 1, 0, 0];

export function mapCell(m: CellMap, x: number, y: number): Cell {
  return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
}

/** `second` after `first`. */
export function thenMap(first: CellMap, second: CellMap): CellMap {
  const [a1, b1, c1, d1, e1, f1] = first;
  const [a2, b2, c2, d2, e2, f2] = second;
  return [a2 * a1 + c2 * b1, b2 * a1 + d2 * b1, a2 * c1 + c2 * d1, b2 * c1 + d2 * d1, a2 * e1 + c2 * f1 + e2, b2 * e1 + d2 * f1 + f2];
}

/** A slide by whole pixels (a pen's drag is rounded to the nearest whole pixel first). */
export function slideMap(dx: number, dy: number): CellMap {
  return [1, 0, 0, 1, Math.round(dx), Math.round(dy)];
}

/** FLIP and TURN about the selection's own box: the box stays where it is (a turn keeps its top-left corner). */
export function boxMap(kind: 'flipX' | 'flipY' | 'turnRight' | 'turnLeft', box: { x: number; y: number; w: number; h: number }): CellMap {
  const { x, y, w, h } = box;
  if (kind === 'flipX') return [-1, 0, 0, 1, 2 * x + w - 1, 0];
  if (kind === 'flipY') return [1, 0, 0, -1, 0, 2 * y + h - 1];
  // Clockwise: (x, y) → (x + (h - 1) - (y - y0), y0 + (x - x0)); anticlockwise is its mirror.
  if (kind === 'turnRight') return [0, 1, -1, 0, x + y + h - 1, y - x];
  return [0, -1, 1, 0, x - y, y + x + w - 1];
}

/** The cells a selection covers after a map (those that land off the canvas are dropped). */
export function mapCells(set: CellSet, m: CellMap): CellSet {
  const out = new CellSet(set.width, set.height);
  for (const index of set.indexes) {
    const y = Math.floor(index / set.width);
    const x = index - y * set.width;
    const [nx, ny] = mapCell(m, x, y);
    out.add(nx, ny);
  }
  return out;
}

/** The colour of a pixel as `#rrggbb`, or null for a clear one (alpha under half counts as clear in pixel mode). */
export function pixelHex(data: Uint8ClampedArray | Uint8Array, width: number, x: number, y: number): string | null {
  const p = (y * width + x) * 4;
  if (data[p + 3] < 128) return null;
  return `#${[data[p], data[p + 1], data[p + 2]].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

/** A pixel mark as plain data: what a PixelOp carries besides its id and plane. */
export type PixelMark = { colour: string; runs: number[]; erase?: true };

/**
 * Lift what a selection holds and put it down through a whole-cell map, as pixel marks: first the selection's cells cleared, then one
 * mark per colour where the pixels land. Replaying the marks gives the same bytes every time, and every pixel that lands has a colour
 * that was in the selection. A null map takes the selection away (DELETE).
 */
export function liftAndPlace(data: Uint8ClampedArray | Uint8Array, width: number, height: number, set: CellSet, map: CellMap | null): PixelMark[] {
  const marks: PixelMark[] = [];
  const cleared = cellsToRuns(set);
  if (cleared.length > 0) marks.push({ colour: '#000000', runs: cleared, erase: true });
  if (map === null) return marks;
  const byColour = new Map<string, CellSet>();
  for (const index of set.indexes) {
    const y = Math.floor(index / width);
    const x = index - y * width;
    const hex = pixelHex(data, width, x, y);
    if (hex === null) continue;
    const [nx, ny] = mapCell(map, x, y);
    if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
    let cells = byColour.get(hex);
    if (cells === undefined) {
      cells = new CellSet(width, height);
      byColour.set(hex, cells);
    }
    cells.add(nx, ny);
  }
  for (const [colour, cells] of [...byColour.entries()].sort((p, q) => (p[0] < q[0] ? -1 : 1))) marks.push({ colour, runs: cellsToRuns(cells) });
  return marks;
}

/** Pixels copied out of a selection: each solid pixel's place and colour (COPY, CUT, PASTE). */
export type PixelClip = { width: number; height: number; cells: { x: number; y: number; colour: string }[] };

export function copyCells(data: Uint8ClampedArray | Uint8Array, width: number, height: number, set: CellSet): PixelClip {
  const cells: PixelClip['cells'] = [];
  for (const index of [...set.indexes].sort((a, b) => a - b)) {
    const y = Math.floor(index / width);
    const x = index - y * width;
    const colour = pixelHex(data, width, x, y);
    if (colour !== null) cells.push({ x, y, colour });
  }
  return { width, height, cells };
}

/** PASTE as pixel marks at the same place (off-canvas pixels dropped), and the cells it covers, which become the selection. */
export function pasteMarks(clip: PixelClip, width: number, height: number): { marks: PixelMark[]; covered: CellSet } {
  const covered = new CellSet(width, height);
  const byColour = new Map<string, CellSet>();
  for (const { x, y, colour } of clip.cells) {
    if (x < 0 || y < 0 || x >= width || y >= height) continue;
    covered.add(x, y);
    let cells = byColour.get(colour);
    if (cells === undefined) {
      cells = new CellSet(width, height);
      byColour.set(colour, cells);
    }
    cells.add(x, y);
  }
  const marks = [...byColour.entries()].sort((p, q) => (p[0] < q[0] ? -1 : 1)).map(([colour, cells]) => ({ colour, runs: cellsToRuns(cells) }));
  return { marks, covered };
}

/** Marks laying cells by colour, in a fixed order (cells off the canvas dropped). */
function colourMarks(cells: PixelClip['cells'], width: number, height: number): PixelMark[] {
  const byColour = new Map<string, CellSet>();
  for (const { x, y, colour } of cells) {
    if (x < 0 || y < 0 || x >= width || y >= height) continue;
    let set = byColour.get(colour);
    if (set === undefined) {
      set = new CellSet(width, height);
      byColour.set(colour, set);
    }
    set.add(x, y);
  }
  return [...byColour.entries()].sort((p, q) => (p[0] < q[0] ? -1 : 1)).map(([colour, set]) => ({ colour, runs: cellsToRuns(set) }));
}

/**
 * A paste FLOATS until it is let go, as in Aseprite: moving, flipping or turning it moves only the pasted pixels, and what was under them
 * comes back from `base` (the layer as it was before the paste). `map` null takes the paste away. `cells` are where the pasted pixels are
 * now, kept even past the canvas edge so they come back when moved in again. The marks: clear where it was, put the base back there, then
 * lay the pasted pixels where the map takes them.
 */
export function moveFloating(
  base: Uint8ClampedArray | Uint8Array,
  width: number,
  height: number,
  cells: PixelClip['cells'],
  map: CellMap | null,
): { marks: PixelMark[]; cells: PixelClip['cells']; covered: CellSet } {
  const was = new CellSet(width, height);
  const under: PixelClip['cells'] = [];
  for (const { x, y } of cells) {
    if (x < 0 || y < 0 || x >= width || y >= height || was.has(x, y)) continue;
    was.add(x, y);
    const colour = pixelHex(base, width, x, y);
    if (colour !== null) under.push({ x, y, colour });
  }
  const marks: PixelMark[] = [];
  const cleared = cellsToRuns(was);
  if (cleared.length > 0) marks.push({ colour: '#000000', runs: cleared, erase: true });
  marks.push(...colourMarks(under, width, height));
  const moved = map === null ? [] : cells.map(({ x, y, colour }) => {
    const [nx, ny] = mapCell(map, x, y);
    return { x: nx, y: ny, colour };
  });
  marks.push(...colourMarks(moved, width, height));
  const covered = new CellSet(width, height);
  for (const { x, y } of moved) if (x >= 0 && y >= 0 && x < width && y < height) covered.add(x, y);
  return { marks, cells: moved, covered };
}

/** True while every pasted pixel on the canvas is still exactly where and what it was laid: nothing drawn over the float since. */
export function floatIntact(data: Uint8ClampedArray | Uint8Array, width: number, height: number, cells: PixelClip['cells']): boolean {
  return cells.every(({ x, y, colour }) => x < 0 || y < 0 || x >= width || y >= height || pixelHex(data, width, x, y) === colour);
}

/** The outline of a cell set as unit edges (x0, y0, x1, y1 in pixels), for the marching line around a selection. */
export function cellEdges(set: CellSet): number[] {
  const edges: number[] = [];
  for (const index of set.indexes) {
    const y = Math.floor(index / set.width);
    const x = index - y * set.width;
    if (y === 0 || !set.has(x, y - 1)) edges.push(x, y, x + 1, y);
    if (y === set.height - 1 || !set.has(x, y + 1)) edges.push(x, y + 1, x + 1, y + 1);
    if (x === 0 || !set.has(x - 1, y)) edges.push(x, y, x, y + 1);
    if (x === set.width - 1 || !set.has(x + 1, y)) edges.push(x + 1, y, x + 1, y + 1);
  }
  return edges;
}

// ── SYMMETRY, TILED, SHADE, DITHER (push 3) ───────────────────────────────────────────────────

/** SYMMETRY: X gives a left-right twin, Y a top-bottom twin, BOTH all four. */
export type Symmetry = 'x' | 'y' | 'both';

/**
 * Where a tool's cells land on the canvas. The axes are kept doubled (twice the position in pixels), so an axis between two pixels
 * (an even width's middle) and one through a pixel's middle (an odd width's) are both whole numbers.
 */
export type Placement = { symmetry: Symmetry | null; axisX2: number; axisY2: number; tiled: boolean };

export const PLAIN_PLACEMENT: Placement = { symmetry: null, axisX2: 0, axisY2: 0, tiled: false };

/** A cell and its mirror twins: across the upright axis for X, the level one for Y, both and the corner twin for BOTH. */
export function mirrorCell(x: number, y: number, place: Placement): Cell[] {
  const s = place.symmetry;
  const out: Cell[] = [[x, y]];
  const mx = place.axisX2 - 1 - x;
  const my = place.axisY2 - 1 - y;
  if (s === 'x' || s === 'both') out.push([mx, y]);
  if (s === 'y' || s === 'both') out.push([x, my]);
  if (s === 'both') out.push([mx, my]);
  return out;
}

/**
 * The cells a tool lays, from where the tool went (cells may lie off the canvas): mirrored first, then wrapped round the edges when
 * TILED (drawing on a copy draws on the real one), else clipped to the canvas.
 */
export function placeCells(raw: Iterable<Cell>, width: number, height: number, place: Placement): CellSet {
  const set = new CellSet(width, height);
  const wrap = (v: number, n: number) => ((v % n) + n) % n;
  for (const [x, y] of raw) {
    for (const [cx, cy] of mirrorCell(x, y, place)) {
      if (place.tiled) set.add(wrap(cx, width), wrap(cy, height));
      else set.add(cx, cy);
    }
  }
  return set;
}

/** Only the cells also in the mask: with a selection, every mark (and every mirrored twin) stays inside it. A null mask keeps them all. */
export function clipCells(set: CellSet, mask: CellSet | null): CellSet {
  if (mask === null) return set;
  const out = new CellSet(set.width, set.height);
  for (const index of set.indexes) if (mask.indexes.has(index)) out.indexes.add(index);
  return out;
}

/** Every dab of a brush along a path, unclipped (cells may repeat; `placeCells` keeps one of each). */
export function dabsAlong(path: Cell[], size: number, shape: BrushShape): Cell[] {
  const out: Cell[] = [];
  for (const [x, y] of path) for (const cell of dabCells(x, y, size, shape)) out.push(cell);
  return out;
}

/** A pen stroke's dabs, unclipped: `strokeCells` before the canvas edge, for SYMMETRY and TILED to work on. */
export function strokeDabs(points: { x: number; y: number }[], options: { size: number; shape: BrushShape; perfect: boolean }): Cell[] {
  const path = joinSamples(points.map((p) => [Math.floor(p.x), Math.floor(p.y)] as Cell));
  const shaped = options.perfect && Math.round(options.size) === 1 ? pixelPerfect(path) : path;
  return dabsAlong(shaped, options.size, options.shape);
}

/**
 * SHADE: each pixel in the set whose colour is in the strip moves exactly one swatch along it (1 to the right, -1 to the left), as
 * one mark per new colour. Pixels of other colours, clear pixels and those at the strip's end stay as they are.
 */
export function shadeMarks(data: Uint8ClampedArray | Uint8Array, width: number, set: CellSet, strip: readonly string[], step: 1 | -1): PixelMark[] {
  const order = strip.map((c) => c.toLowerCase());
  const byColour = new Map<string, CellSet>();
  for (const index of set.indexes) {
    const y = Math.floor(index / width);
    const x = index - y * width;
    const here = pixelHex(data, width, x, y);
    if (here === null) continue;
    const at = order.indexOf(here);
    const to = at + step;
    if (at < 0 || to < 0 || to >= order.length || order[to] === here) continue;
    let cells = byColour.get(order[to]);
    if (cells === undefined) {
      cells = new CellSet(width, set.height);
      byColour.set(order[to], cells);
    }
    cells.add(x, y);
  }
  return [...byColour].map(([colour, cells]) => ({ colour, runs: cellsToRuns(cells) }));
}

/** DITHER's patterns: a 2-pixel checker, 25%, 50% (the 1-pixel checkerboard), 75%, and Bayer 4x4 at a chosen mix. */
export type DitherPattern = 'checker' | '25' | '50' | '75' | 'bayer';
export const DITHER_PATTERNS: readonly (DitherPattern | null)[] = [null, 'checker', '25', '50', '75', 'bayer'];

const BAYER2 = [
  [0, 2],
  [3, 1],
];
const BAYER4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

/**
 * Whether a pixel takes MAIN (true) or SECOND (false) under a pattern. The pattern is fixed to the canvas, so strokes and fills that
 * meet line up. `mix` is BAYER's share of MAIN in sixteenths (1 to 15).
 */
export function ditherMain(pattern: DitherPattern, mix: number, x: number, y: number): boolean {
  const m2 = (v: number) => ((v % 2) + 2) % 2;
  const m4 = (v: number) => ((v % 4) + 4) % 4;
  switch (pattern) {
    case 'checker':
      return m2(Math.floor(x / 2) + Math.floor(y / 2)) === 0;
    case '50':
      return m2(x + y) === 0;
    case '25':
      return BAYER2[m2(y)][m2(x)] < 1;
    case '75':
      return BAYER2[m2(y)][m2(x)] < 3;
    case 'bayer':
      return BAYER4[m4(y)][m4(x)] < mix;
  }
}

/** A set laid through a dither pattern: one mark of MAIN, one of SECOND (either left out when it has no pixels). */
export function ditherMarks(set: CellSet, pattern: DitherPattern, mix: number, main: string, second: string): PixelMark[] {
  const a = new CellSet(set.width, set.height);
  const b = new CellSet(set.width, set.height);
  for (const index of set.indexes) {
    const y = Math.floor(index / set.width);
    const x = index - y * set.width;
    (ditherMain(pattern, mix, x, y) ? a : b).add(x, y);
  }
  const marks: PixelMark[] = [];
  if (a.size > 0) marks.push({ colour: main, runs: cellsToRuns(a) });
  if (b.size > 0) marks.push({ colour: second, runs: cellsToRuns(b) });
  return marks;
}

// ── DRAW FOR A SLOT ────────────────────────────────────────────────────────────────────────────

type SlotLike = { id: string; label: string; path: string; shown: readonly (readonly [number, number])[]; k: number; placeholder?: true };

export type SlotChoice = { id: string; label: string; file: string; width: number; height: number; waiting: boolean | null };

/**
 * The art slots a pixel canvas can be made for, at the exact size `npm run art` checks a file against (`shown[0] x k`, slots.ts
 * `naturalSize`). Per-file slots (`{n}`, `{code}`) are left out: one canvas can't name many files. `waiting` is true for a placeholder
 * or a watched file the build didn't find, false for one it found, null when the build doesn't watch it. Waiting ones come first.
 */
export function slotChoices<T extends SlotLike>(
  slots: readonly T[],
  naturalSize: (slot: T) => readonly [number, number],
  onDisk: (path: string) => boolean | null,
): SlotChoice[] {
  const rows: SlotChoice[] = [];
  for (const slot of slots) {
    if (slot.path.includes('{')) continue;
    const [width, height] = naturalSize(slot);
    if (width < 1 || height < 1 || Math.max(width, height) > MAX_SLOT_SIDE) continue;
    const found = onDisk(slot.path);
    const waiting = slot.placeholder === true ? true : found === null ? null : !found;
    rows.push({ id: slot.id, label: slot.label, file: slot.path, width, height, waiting });
  }
  const rank = (row: SlotChoice) => (row.waiting === true ? 0 : row.waiting === null ? 1 : 2);
  return rows.sort((a, b) => rank(a) - rank(b));
}

/** NEW > PIXEL's size: WIDE and TALL, and which square key is lit (null once a side is typed). */
export type NewPixelForm = { width: number; height: number; square: number | null };

/** A square key pressed: both sides take its size and it stays lit. */
export function chooseSquare(n: number): NewPixelForm {
  return { width: n, height: n, square: n };
}

/** A side typed: kept to 1..512 whole pixels, and no square key is lit any more. */
export function typeSide(form: NewPixelForm, side: 'width' | 'height', value: number): NewPixelForm {
  const clamped = Math.max(1, Math.min(MAX_PIXEL_SIDE, Math.round(value) || 1));
  return { ...form, [side]: clamped, square: null };
}

/** The file name a slot's drawing is saved under: the last part of its path. */
export function slotFileName(file: string): string {
  return file.split('/').pop() ?? file;
}

// ── OUTLINE, REPLACE COLOUR, HUE and LIGHTNESS ─────────────────────────────────────────────────
// Each reads the picture's bytes and gives back ordinary pixel marks, so a replay lands on the same pixels. A pixel is solid from alpha 128,
// as `pixelHex` reads it.

export type OutlineOptions = {
  /** Outside: the line goes on the clear pixels round the drawing. Inside: on the drawing's own edge pixels. */
  inside: boolean;
  /** Corners joined: the diagonal pixels count, so a square's outline has its corners. Open: side-on only. */
  joined: boolean;
  /** TILED: a neighbour past one edge is the pixel at the other. */
  tiled: boolean;
};

const SIDE_ON: readonly Cell[] = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const WITH_CORNERS: readonly Cell[] = [...SIDE_ON, [-1, -1], [1, -1], [-1, 1], [1, 1]];

/**
 * The cells a one-pixel outline covers. With a selection, the line is drawn round the drawn pixels inside it, and stays inside it; a
 * selection that holds nothing but drawn pixels (the MAGIC WAND on a shape) has no room of its own, so there an outside line goes round it.
 */
export function outlineCells(data: Uint8ClampedArray | Uint8Array, width: number, height: number, selection: CellSet | null, options: OutlineOptions): CellSet {
  const out = new CellSet(width, height);
  const neighbours = options.joined ? WITH_CORNERS : SIDE_ON;
  const at = (x: number, y: number): number => {
    if (options.tiled) return (((y % height) + height) % height) * width + (((x % width) + width) % width);
    return x < 0 || y < 0 || x >= width || y >= height ? -1 : y * width + x;
  };
  const solid = (i: number) => i >= 0 && data[i * 4 + 3] >= 128;
  let clip = selection;
  if (selection !== null && !options.inside && [...selection.indexes].every(solid)) clip = null;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const i = y * width + x;
      if (options.inside) {
        if (!solid(i) || (selection !== null && !selection.indexes.has(i))) continue;
        if (neighbours.some(([dx, dy]) => !solid(at(x + dx, y + dy)))) out.indexes.add(i);
      } else {
        if (solid(i) || (clip !== null && !clip.indexes.has(i))) continue;
        const touches = neighbours.some(([dx, dy]) => {
          const n = at(x + dx, y + dy);
          return solid(n) && (selection === null || selection.indexes.has(n));
        });
        if (touches) out.indexes.add(i);
      }
    }
  }
  return out;
}

/** Marks giving each solid pixel (of the selection, or of all) the colour `change` says, where that is another colour; and how many. */
function recolourMarks(
  data: Uint8ClampedArray | Uint8Array,
  width: number,
  height: number,
  selection: CellSet | null,
  change: (hex: string) => string,
): { marks: PixelMark[]; count: number } {
  const byColour = new Map<string, CellSet>();
  const made = new Map<string, string>();
  let count = 0;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (selection !== null && !selection.has(x, y)) continue;
      const hex = pixelHex(data, width, x, y);
      if (hex === null) continue;
      let next = made.get(hex);
      if (next === undefined) {
        next = change(hex);
        made.set(hex, next);
      }
      if (next === hex) continue;
      let cells = byColour.get(next);
      if (cells === undefined) {
        cells = new CellSet(width, height);
        byColour.set(next, cells);
      }
      cells.add(x, y);
      count += 1;
    }
  }
  const marks = [...byColour.entries()].sort((p, q) => (p[0] < q[0] ? -1 : 1)).map(([colour, cells]) => ({ colour, runs: cellsToRuns(cells) }));
  return { marks, count };
}

/** REPLACE COLOUR: every pixel of exactly `from` becomes `to`. */
export function replaceMarks(data: Uint8ClampedArray | Uint8Array, width: number, height: number, selection: CellSet | null, from: string, to: string) {
  const a = from.toLowerCase();
  const b = to.toLowerCase();
  return recolourMarks(data, width, height, selection, (hex) => (hex === a ? b : hex));
}

/** HUE in degrees round the wheel; STRENGTH and LIGHTNESS from -100 to 100. */
export type ColourShift = { hue: number; strength: number; lightness: number };

/**
 * One colour turned and lifted, in hue, saturation and lightness, rounded once at the end. A grey has no hue and no saturation, so it stays
 * grey however far HUE or STRENGTH go. STRENGTH -100 is grey; +100 doubles it, to the full. LIGHTNESS -100 is black, +100 white.
 */
export function shiftColour(colour: string, shift: ColourShift): string {
  const [r8, g8, b8] = hexToRgba(colour);
  const r = r8 / 255;
  const g = g8 / 255;
  const b = b8 / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let l = (max + min) / 2;
  let s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d + 6) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
  }
  h = (((h * 60 + shift.hue) % 360) + 360) % 360;
  const strength = Math.max(-100, Math.min(100, shift.strength)) / 100;
  const lift = Math.max(-100, Math.min(100, shift.lightness)) / 100;
  s = Math.max(0, Math.min(1, s * (1 + strength)));
  l = lift >= 0 ? l + (1 - l) * lift : l * (1 + lift);
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  const sector = Math.floor(h / 60) % 6;
  const rgb = [
    [c, x, 0],
    [x, c, 0],
    [0, c, x],
    [0, x, c],
    [x, 0, c],
    [c, 0, x],
  ][sector];
  return `#${rgb.map((v) => Math.max(0, Math.min(255, Math.round((v + m) * 255))).toString(16).padStart(2, '0')).join('')}`;
}

/** HUE, LIGHTNESS: every solid pixel of the selection (or of all) turned and lifted together. */
export function shiftMarks(data: Uint8ClampedArray | Uint8Array, width: number, height: number, selection: CellSet | null, shift: ColourShift) {
  return recolourMarks(data, width, height, selection, (hex) => shiftColour(hex, shift));
}
