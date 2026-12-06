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
 * The zoom ladder. From 1x up every step is a whole number, so each drawing pixel is a whole number of screen pixels and stays a hard
 * square. Below 1x only halvings, for a big canvas on a small screen.
 */
export const ZOOM_STEPS = [0.25, 0.5, 1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 24, 32, 40, 48, 64] as const;
/** The pixel grid shows from this zoom up. */
export const GRID_FROM_ZOOM = 4;

/** The nearest step at or below `zoom`. */
export function snapZoom(zoom: number): number {
  let best: number = ZOOM_STEPS[0];
  for (const step of ZOOM_STEPS) if (step <= zoom + 1e-9) best = step;
  return best;
}

/** One step in or out from `zoom`. */
export function stepZoom(zoom: number, direction: 1 | -1): number {
  const at = ZOOM_STEPS.indexOf(snapZoom(zoom) as (typeof ZOOM_STEPS)[number]);
  const next = Math.max(0, Math.min(ZOOM_STEPS.length - 1, at + direction));
  return ZOOM_STEPS[next];
}

/** The biggest step at which a `width x height` sheet fits a `stageW x stageH` stage, with `margin` screen pixels round it. */
export function fitZoom(stageW: number, stageH: number, width: number, height: number, margin = 8): number {
  return snapZoom(Math.min((stageW - margin) / width, (stageH - margin) / height));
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
