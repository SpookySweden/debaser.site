import { DOTS, NUMBERS, SIDE, type ClothIndex, type StarTile, type Tile } from './cloth-file';
import type { CardSaid } from './cloth-card';
import type { ClothView, V3 } from './cloth-hand';
import { aboutWeights, BAYER, DEEP, depthOf, EVERY, FARTHEST, FIRST, GROUND, HIDDEN, inkScale, levelsNow, NEAREST, SCALE, SHINE, STAR_INKS, STEPS, SWAP, THICK, TONES, type LevelNow } from './cloth-laws';
import { KERNEL } from './cloth-kernel-code';
import { PART } from './cloth-sight';

/**
 * THE APPROACH, the floor: the same picture as `cloth-card.ts`, by plain sums on one thread (WebAssembly, four numbers at a time),
 * for whoever has no graphics card. It is slow, so the eye in motion gets a quarter of the film's fineness and the eye at rest half.
 */
const SQUARES = 3;
const COARSER = 2;
/** A piece longer than so many squares, and not thin, goes onto a picture of one square a cell. */
const BROAD = 9;

type Kernel = {
  memory: WebAssembly.Memory;
  room(bytes: number): number;
  back(to: number): void;
  zero(at: number, count: number): void;
  dots(tile: number, into: number, n: number, q: number): number;
  thick(p: number, ny: number, nx: number, weight: number, f: number, cw: number, ch: number, n: number, g: number, fine: number): void;
  through(g: number, t: number, n: number, ch: number, cw: number, own: number, k: number, t1: number, half: number): void;
  lay2(p: number, ny: number, nx: number, weight: number, w: number, h: number, t: number, n: number, f: number, cw: number, ch: number, m: number, b: number, bw: number, bh: number, big: number, hid: number, tally: number): void;
  join(m: number, b: number, w: number, h: number, f: number, cw: number, ch: number): void;
  cells(m: number, w: number, h: number, f: number, cw: number, ch: number, mo: number, ho: number, t: number): void;
};
const TILE_BYTES = DOTS * DOTS * NUMBERS * 2;
const EACH = 9;
const ease = (x: number) => x * x * (3 - 2 * x);
const clip = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

export class ClothKernel {
  private readonly x: Kernel;
  private tiles = 0;
  private slots = 0;
  /** All that is made anew when the size changes lies after this. */
  private after = 0;
  private sized: { cells: number; high: number; gw: number; gh: number; gas: number; through: number; spare: number; matter: number; broad: number; much: number; hot: number; spare2: number; tally: number; q: number; dots: number; picture: Uint8ClampedArray<ArrayBuffer>; about: number[] } | null = null;
  private readonly galaxies = new Map<string, { level: number; tile: StarTile }>();

  constructor(private readonly index: ClothIndex) {
    const text = atob(KERNEL);
    const bytes = new Uint8Array(text.length);
    for (let n = 0; n < text.length; n += 1) bytes[n] = text.charCodeAt(n);
    this.x = new WebAssembly.Instance(new WebAssembly.Module(bytes), {}).exports as unknown as Kernel;
  }

  room(tiles: number): number {
    if (this.tiles !== 0) this.x.back(this.tiles);
    this.slots = tiles;
    this.tiles = this.x.room(tiles * TILE_BYTES);
    this.after = this.x.room(0);
    const was = this.sized;
    this.sized = null;
    if (was) this.size(was.cells, was.high);
    return tiles;
  }

  put(slot: number, tile: Tile): void { new Int16Array(this.x.memory.buffer, this.tiles + slot * TILE_BYTES, tile.numbers.length).set(tile.numbers); }
  putStars(name: string, level: number, tile: StarTile): void { this.galaxies.set(name, { level, tile }); }
  dropStars(name: string): void { this.galaxies.delete(name); }

  size(cells: number, high: number): void {
    if (this.sized?.cells === cells && this.sized.high === high) return;
    const x = this.x;
    x.back(this.after);
    const n = cells * high;
    const gw = Math.ceil(cells / COARSER);
    const gh = Math.ceil(high / COARSER);
    const s = { cells, high, gw, gh, gas: x.room(gw * gh * STEPS * 4), through: x.room(gw * gh * STEPS * 4), spare: x.room(gw * gh * 16), matter: x.room(n * SQUARES * SQUARES * 32), broad: x.room(n * 32), much: x.room(n * 4), hot: x.room(n * 4), spare2: x.room(n * SQUARES * SQUARES * 32), tally: x.room(64), q: x.room(256), dots: 0, picture: new Uint8ClampedArray(n * 4), about: aboutWeights(cells) };
    s.dots = x.room(0);
    this.sized = s;
  }

  get lost(): boolean { return false; }

  draw(view: ClothView, parts: Float64Array, count: number, middles: readonly (Tile | null)[], stars: readonly (readonly [string, number])[] = []): CardSaid {
    const x = this.x;
    const s = this.sized;
    if (s === null || this.tiles === 0) throw new Error('no room made');
    const { cells, high, gw, gh } = s;
    const W = cells * SQUARES;
    const H = high * SQUARES;
    const { eye, r, d, a, wide, lens } = view;
    const depth = depthOf(view);
    const levels = levelsNow(this.index, view, W);
    x.back(s.dots);
    const laid: number[] = [];
    let pieces = 0;
    for (let n = 0; n < count; n += 1) {
      const p = n * PART;
      const tile = middles[parts[p]];
      if (!tile) continue;
      const l = levels[parts[p + 3]];
      const side = SIDE / parts[p + 4];
      const into = x.room((side + 1) * (side + 1) * EACH * 4);
      const m = [(tile.mid[0] - eye[0]) / wide, (tile.mid[1] - eye[1]) / wide, (tile.mid[2] - eye[2]) / wide];
      const on = (v: V3) => m[0] * v[0] + m[1] * v[1] + m[2] * v[2];
      const step = tile.step / wide;
      new Float32Array(x.memory.buffer, s.q, 39).set([on(r), on(d), on(a), r[0] * step, r[1] * step, r[2] * step, d[0] * step, d[1] * step, d[2] * step, a[0] * step, a[1] * step, a[2] * step, lens, depth, wide, W, W / 2, H / 2, parts[p + 6], parts[p + 7], parts[p + 4], l.rows, l.cols, l.gap, l.weight * parts[p + 5], l.comes[0], l.comes[1], l.next, l.holeX, l.holeY, this.index.vs, this.index.hs, NEAREST, FARTHEST, DEEP, THICK, FIRST, EVERY, SWAP]);
      if (x.dots(this.tiles + parts[p] * TILE_BYTES + (parts[p + 1] * DOTS + parts[p + 2]) * NUMBERS * 2, into, side, s.q) === 0) { x.back(into); continue; }
      laid.push(into, side + 1);
      pieces += side * side;
    }
    const coarse = SQUARES * COARSER;
    x.zero(s.gas, gw * gh * STEPS);
    for (let n = 0; n < laid.length; n += 2) x.thick(laid[n], laid[n + 1], laid[n + 1], 1, coarse, gw, gh, STEPS, s.gas, 1);
    x.through(s.gas, s.through, STEPS, gh, gw, 2, 1, s.spare, 1);
    x.zero(s.matter, W * H * 8);
    x.zero(s.broad, cells * high * 8);
    for (let n = 0; n < laid.length; n += 2) x.lay2(laid[n], laid[n + 1], laid[n + 1], 1, W, H, s.through, STEPS, coarse, gw, gh, s.matter, s.broad, cells, high, BROAD, HIDDEN, s.tally);
    x.join(s.matter, s.broad, W, H, SQUARES, cells, high);
    x.cells(s.matter, W, H, SQUARES, cells, high, s.much, s.hot, s.spare2);
    this.ink(view.ink);
    return { parts: laid.length / 2, pieces, galaxies: this.stars(view, depth, levels, stars) };
  }

  /** The film's inks (look.py, `paint`), the same sums as the card's. */
  private ink(depth: number): void {
    const s = this.sized;
    if (s === null) return;
    const { cells, high, picture } = s;
    const n = cells * high;
    const much = new Float32Array(this.x.memory.buffer, s.much, n);
    const hot = new Float32Array(this.x.memory.buffer, s.hot, n);
    const along = new Float32Array(n);
    const about = new Float32Array(n);
    const w = s.about;
    for (let y = 0; y < high; y += 1) for (let x = 0; x < cells; x += 1) { let v = much[y * cells + x] * w[0]; for (let k = 1; k < w.length; k += 1) v += w[k] * (much[y * cells + Math.max(0, x - k)] + much[y * cells + Math.min(cells - 1, x + k)]); along[y * cells + x] = v; }
    for (let y = 0; y < high; y += 1) for (let x = 0; x < cells; x += 1) { let v = along[y * cells + x] * w[0]; for (let k = 1; k < w.length; k += 1) v += w[k] * (along[Math.max(0, y - k) * cells + x] + along[Math.min(high - 1, y + k) * cells + x]); about[y * cells + x] = v; }
    const [thin, dense, glow, cold, heat] = inkScale(depth);
    for (let i = 0; i < n; i += 1) {
      const l = Math.log2(much[i] + 0.02);
      const t = clip((l - thin) / (dense - thin)) * glow;
      const fine = clip((l - Math.log2(about[i] + 0.02)) / 3.2);
      const warm = clip((Math.log2(hot[i] + 1e-12) - cold) / (heat - cold));
      const at = clip(0.2 * warm + 0.9 * t ** 1.55) * 6;
      const k = Math.min(5, Math.floor(at));
      const part = clip(Math.floor(Math.min(1, 0.055 + 1.02 * t ** 1.6 + 0.3 * fine * (1 - t)) * TONES + BAYER[((Math.floor(i / cells) & 3) * 4) + ((i % cells) & 3)]) / TONES);
      for (let c = 0; c < 3; c += 1) picture[i * 4 + c] = Math.round(GROUND[c] + (SCALE[k][c] + (SCALE[k + 1][c] - SCALE[k][c]) * (at - k) - GROUND[c]) * part);
      picture[i * 4 + 3] = 255;
    }
  }

  private stars(view: ClothView, depth: number, levels: readonly LevelNow[], shown: readonly (readonly [string, number])[]): number {
    const s = this.sized;
    if (s === null) return 0;
    const { cells, high, gw, gh, picture } = s;
    const { eye, r, d, a, wide, lens } = view;
    const through = new Float32Array(this.x.memory.buffer, s.through, gw * gh * STEPS);
    const N = gw * gh;
    const own = (far: number) => depth - Math.log(Math.max(far, NEAREST) / lens) / Math.log(4);
    let lit = 0;
    for (const [name, many] of shown) {
      const held = this.galaxies.get(name);
      if (!held) continue;
      const { level, tile } = held;
      const l = levels[level];
      const q = tile.numbers;
      const ox = (tile.mid[0] - eye[0]) / wide;
      const oy = (tile.mid[1] - eye[1]) / wide;
      const oz = (tile.mid[2] - eye[2]) / wide;
      const step = tile.step / wide;
      for (let n = 0, at = 0; n < many; n += 1, at += 10) {
        const fx = ox + q[at + 3] * step;
        const fy = oy + q[at + 4] * step;
        const fz = oz + q[at + 5] * step;
        const deep = own(Math.sqrt(fx * fx + fy * fy + fz * fz));
        if (deep <= 3 || deep <= l.comes[0]) continue;
        const tx = ox + q[at] * step;
        const ty = oy + q[at + 1] * step;
        const tz = oz + q[at + 2] * step;
        const glide = ease(clip((deep - l.comes[0]) / (l.comes[1] - l.comes[0])));
        const ex = fx + (tx - fx) * glide;
        const ey = fy + (ty - fy) * glide;
        const ez = fz + (tz - fz) * glide;
        const dist = Math.sqrt(ex * ex + ey * ey + ez * ez);
        const before = ex * a[0] + ey * a[1] + ez * a[2];
        if (before <= 0.3 * dist) continue;
        const near = lens / Math.max(before, 0.02);
        const x = Math.floor((ex * r[0] + ey * r[1] + ez * r[2]) * near * cells + cells / 2);
        const y = Math.floor((ex * d[0] + ey * d[1] + ez * d[2]) * near * cells + high / 2);
        if (x < 0 || y < 0 || x >= cells || y >= high) continue;
        const left = Math.min(1, lens / dist);
        const root = (q[at + 6] & 0xffff) / 65535;
        const gone = q[at + 9] !== 0 ? ease(clip((own(Math.sqrt(tx * tx + ty * ty + tz * tz)) - l.next) / 0.5)) : 0;
        let shine = clip(dist / NEAREST - 1) * clip((FARTHEST - dist) / 2) * clip((1 - (q[at + 7 + 1] & 0xffff) / 65535) * 8 + 0.5) * glide * (1 - gone) * Math.min(SHINE, 16 ** (deep - 4)) * ease(clip(deep - 3)) * left * left;
        shine *= Math.min(1, 0.055 * Math.max(root, 0.0001) ** -1.6);
        if (shine < 0.0015) continue;
        const z = Math.max(0, Math.min(STEPS - 1.001, Math.log(Math.max(dist, FIRST) / FIRST) / Math.log(EVERY)));
        const i = Math.floor(z);
        const cell = Math.min(gh - 1, Math.floor(y / COARSER)) * gw + Math.min(gw - 1, Math.floor(x / COARSER));
        shine *= through[i * N + cell] + (through[(i + 1) * N + cell] - through[i * N + cell]) * (z - i);
        if (shine < 0.0015) continue;
        const old = 1 - clip((q[at + 7] & 0xffff) / 65535 / 0.9);
        const [from, to, t] = old < 0.35 ? [STAR_INKS[0], STAR_INKS[1], old / 0.35] : old < 0.7 ? [STAR_INKS[1], STAR_INKS[2], (old - 0.35) / 0.35] : [STAR_INKS[2], STAR_INKS[3], (old - 0.7) / 0.3];
        const p = (y * cells + x) * 4;
        for (let c = 0; c < 3; c += 1) picture[p + c] = picture[p + c] + (from[c] + (to[c] - from[c]) * t - 0.4 * picture[p + c]) * shine;
        lit += 1;
      }
    }
    return lit;
  }

  read(): Uint8ClampedArray<ArrayBuffer> { return this.sized?.picture ?? new Uint8ClampedArray(0); }
  finish(): void { /* plain sums are done when they return */ }
  dispose(): void { this.galaxies.clear(); this.sized = null; }
}
