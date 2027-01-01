import { COARSE, FINENESSES, PATCH, PATCHES, SIDE, type ClothIndex, type Tile } from './cloth-file';
import type { ClothView } from './cloth-hand';
import { COMES, FARTHEST, NEAREST } from './cloth-laws';

/**
 * THE APPROACH, what is in sight: which blocks of the cloth (64 x 64 pieces) the eye sees, how finely each must be there, and
 * which tiles that asks for. Nothing is ever missing: until a finer tile has come the coarser one stands there, and when it
 * comes the one goes over into the other (`GLIDE` finenesses a second), so that nothing leaps.
 */
const GLIDE = 5;

export type Shelf = {
  /** Where a tile lies ready, or -1. `id`: `ClothSight.tile`. */
  at(id: number): number;
};

/** Eleven numbers a part of a block to lay: slot, first row and column in that tile, level's place, step 2^s, how much of it, first dot's row and column in the cloth, s, the tile's id, pieces a side. */
export const PART = 11;

export class ClothSight {
  /** All tiles in one row: for each level and fineness where it begins, and how many columns it has. */
  private readonly first: number[][] = [];
  private readonly across: number[][] = [];
  readonly tiles: number;
  private readonly from: number[] = [];
  /** The fineness each block is shown at now (-1: not in sight a picture ago). */
  private readonly shown: Float32Array;
  parts = new Float64Array(4096 * PART);
  count = 0;
  /** The patches of them that lie in the picture (`trim`). */
  cut = new Float64Array(8192 * PART);
  /** Tiles that are wanted and not there, the most wanted first. */
  wants: number[] = [];
  /** True while a block is still going over into a finer one. */
  gliding = false;
  blocks = 0;
  private readonly wanting = new Map<number, number>();

  constructor(private readonly index: ClothIndex, private readonly balls: Float32Array) {
    let tiles = 0;
    let blocks = 0;
    for (const l of index.levels) {
      this.from.push(blocks);
      blocks += l.blocks[0] * l.blocks[1];
      const firsts: number[] = [];
      const across: number[] = [];
      for (let s = 0; s < FINENESSES; s += 1) {
        const cols = Math.ceil((l.cols - 1) / (SIDE << s));
        firsts.push(tiles);
        across.push(cols);
        tiles += cols * Math.ceil((l.rows - 1) / (SIDE << s));
      }
      this.first.push(firsts);
      this.across.push(across);
    }
    if (balls.length !== blocks * 4) throw new Error('the cloth and its balls are not of one piece');
    this.tiles = tiles;
    this.shown = new Float32Array(blocks).fill(-1);
  }

  tile(level: number, s: number, i: number, j: number): number { return this.first[level][s] + i * this.across[level][s] + j; }

  /** level's place, s, row, column of a tile. */
  name(id: number): [number, number, number, number] {
    let level = this.first.length - 1;
    while (this.first[level][0] > id) level -= 1;
    let s = FINENESSES - 1;
    while (this.first[level][s] > id) s -= 1;
    const n = id - this.first[level][s];
    return [level, s, Math.floor(n / this.across[level][s]), n % this.across[level][s]];
  }

  /**
   * What this picture lays. `cells`, `high`: its size; `near`: how many cells may lie between two dots; `seconds` since the last
   * picture (Infinity: no going over, everything as it will be).
   */
  look(view: ClothView, cells: number, high: number, near: number, seconds: number, shelf: Shelf): void {
    const { eye, r, d, a, lens, wide } = view;
    const sx = 0.5 / lens;
    const sy = (0.5 * high) / cells / lens;
    const ex = Math.sqrt(1 + sx * sx);
    const ey = Math.sqrt(1 + sy * sy);
    const depth = 1 - Math.log(wide) / Math.log(4);
    this.count = 0;
    this.gliding = false;
    this.blocks = 0;
    const wanting = this.wanting;
    wanting.clear();
    this.index.levels.forEach((l, level) => {
      const comes = COMES[l.k]?.[0] ?? -99;
      const [down, across] = l.blocks;
      for (let i = 0, n = this.from[level]; i < down; i += 1) for (let j = 0; j < across; j += 1, n += 1) {
        const x0 = (this.balls[n * 4] - eye[0]) / wide;
        const y0 = (this.balls[n * 4 + 1] - eye[1]) / wide;
        const z0 = (this.balls[n * 4 + 2] - eye[2]) / wide;
        const reach = this.balls[n * 4 + 3] / wide;
        const off = Math.hypot(x0, y0, z0);
        const z = x0 * a[0] + y0 * a[1] + z0 * a[2];
        const nearest = Math.max(off - reach, NEAREST);
        if (off - reach >= FARTHEST || off + reach <= NEAREST || z + reach <= 0 || Math.abs(x0 * r[0] + y0 * r[1] + z0 * r[2]) >= z * sx + reach * ex || Math.abs(x0 * d[0] + y0 * d[1] + z0 * d[2]) >= z * sy + reach * ey || depth - Math.log(nearest / lens) / Math.log(4) <= comes) { this.shown[n] = -1; continue; }
        this.blocks += 1;
        // So many cells from dot to dot where the block is nearest; the last two fifths of a fineness run over into the next.
        const x = Math.log2((near * nearest * wide) / (l.gap * cells * lens));
        const whole = Math.max(0, Math.floor(x));
        const goal = Math.min(FINENESSES - 1, x > 0 ? whole + Math.min(1, Math.max(0, (x - whole - 0.6) / 0.4)) : 0);
        let now = this.shown[n];
        if (now < 0 || !Number.isFinite(seconds)) now = goal;
        else if (now > goal) { now = Math.max(goal, now - GLIDE * seconds); } else now = Math.min(goal, now + GLIDE * seconds);
        // Not finer than what is there.
        for (let s = Math.min(FINENESSES - 1, Math.floor(now)); s < FINENESSES; s += 1) {
          const id = this.tile(level, s, i >> s, j >> s);
          if (shelf.at(id) >= 0) { if (now < s) now = s; break; }
          const want = ((FINENESSES - s) * (s >= COARSE ? 100 : 1) * reach) / nearest;
          if (want > (wanting.get(id) ?? 0)) wanting.set(id, want);
        }
        if (goal < now) {
          const s = Math.floor(goal);
          this.gliding = true;
          for (let q = Math.min(Math.ceil(now) - 1, s + 1); q >= s; q -= 1) {
            const id = this.tile(level, q, i >> q, j >> q);
            if (shelf.at(id) < 0) { const want = ((1 + q - s) * 2 * reach) / nearest; if (want > (wanting.get(id) ?? 0)) wanting.set(id, want); }
          }
        }
        this.shown[n] = now;
        const s = Math.min(FINENESSES - 1, Math.floor(now));
        const f = now - s;
        const one = this.held(shelf, level, s, i, j);
        const two = f > 0 ? this.held(shelf, level, s + 1, i, j) : one;
        // (Between two finenesses both are laid: the coarser one is wanted as well, or a still coarser one stands for it.)
        if (f > 0 && two !== s + 1) { const id = this.tile(level, s + 1, i >> (s + 1), j >> (s + 1)); const want = reach / nearest; if (want > (wanting.get(id) ?? 0)) wanting.set(id, want); }
        if (one === two) this.add(shelf, level, one, i, j, 1);
        else { this.add(shelf, level, one, i, j, 1 - f); this.add(shelf, level, two, i, j, f); }
      }
    });
    this.wants = [...wanting.entries()].sort((p, q) => q[1] - p[1]).map(([id]) => id);
  }

  /** The fineness at hand that is nearest to the one asked for: a coarser one first. */
  private held(shelf: Shelf, level: number, s: number, i: number, j: number): number {
    for (let q = Math.min(s, FINENESSES - 1); q < FINENESSES; q += 1) if (shelf.at(this.tile(level, q, i >> q, j >> q)) >= 0) return q;
    for (let q = Math.min(s, FINENESSES) - 1; q >= 0; q -= 1) if (shelf.at(this.tile(level, q, i >> q, j >> q)) >= 0) return q;
    return -1;
  }

  private add(shelf: Shelf, level: number, s: number, i: number, j: number, part: number): void {
    if (s < 0 || part <= 0) return;
    if ((this.count + 1) * PART > this.parts.length) { const more = new Float64Array(this.parts.length * 2); more.set(this.parts); this.parts = more; }
    const side = SIDE >> s;
    const id = this.tile(level, s, i >> s, j >> s);
    const mask = (1 << s) - 1;
    const p = this.parts;
    let at = this.count * PART;
    p[at++] = shelf.at(id); p[at++] = (i & mask) * side; p[at++] = (j & mask) * side; p[at++] = level; p[at++] = 1 << s; p[at++] = part; p[at++] = i * SIDE; p[at++] = j * SIDE; p[at++] = s; p[at++] = id; p[at] = side;
    this.count += 1;
  }

  /**
   * The same parts cut into patches, without those that lie beside the picture. `tiles`: by slot. Says how many there are; they lie in `cut`.
   */
  trim(view: ClothView, cells: number, high: number, tiles: readonly (Pick<Tile, 'mid' | 'step' | 'balls'> | null)[]): number {
    const { eye, r, d, a, lens, wide } = view;
    const sx = 0.5 / lens;
    const sy = (0.5 * high) / cells / lens;
    const ex = Math.sqrt(1 + sx * sx);
    const ey = Math.sqrt(1 + sy * sy);
    const from = this.parts;
    let n = 0;
    for (let k = 0; k < this.count; k += 1) {
      const p = k * PART;
      const tile = tiles[from[p]];
      if (!tile) continue;
      if ((n + PATCHES * PATCHES) * PART > this.cut.length) { const more = new Float64Array(this.cut.length * 2); more.set(this.cut); this.cut = more; }
      const to = this.cut;
      const side = from[p + 10];
      if (side < PATCH) { for (let c = 0; c < PART; c += 1) to[n * PART + c] = from[p + c]; n += 1; continue; }
      const step = tile.step / wide;
      const x0 = (tile.mid[0] - eye[0]) / wide;
      const y0 = (tile.mid[1] - eye[1]) / wide;
      const z0 = (tile.mid[2] - eye[2]) / wide;
      for (let row = from[p + 1]; row < from[p + 1] + side; row += PATCH) for (let col = from[p + 2]; col < from[p + 2] + side; col += PATCH) {
        const b = ((row / PATCH) * PATCHES + col / PATCH) * 4;
        const x = x0 + tile.balls[b] * step;
        const y = y0 + tile.balls[b + 1] * step;
        const z = z0 + tile.balls[b + 2] * step;
        const reach = tile.balls[b + 3] * step;
        const before = x * a[0] + y * a[1] + z * a[2];
        if (before + reach <= 0 || Math.abs(x * r[0] + y * r[1] + z * r[2]) >= before * sx + reach * ex || Math.abs(x * d[0] + y * d[1] + z * d[2]) >= before * sy + reach * ey) continue;
        const o = n * PART;
        for (let c = 0; c < PART; c += 1) to[o + c] = from[p + c];
        to[o + 1] = row;
        to[o + 2] = col;
        to[o + 6] += (row - from[p + 1]) * from[p + 4];
        to[o + 7] += (col - from[p + 2]) * from[p + 4];
        to[o + 10] = PATCH;
        n += 1;
      }
    }
    return n;
  }
}
