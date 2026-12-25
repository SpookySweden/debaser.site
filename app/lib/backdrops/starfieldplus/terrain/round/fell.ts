/**
 * TREES OVER A PIT (docs/lanes/dig/BRIEF.md, 4). A tree stands on its roots. How much of the ground in its root's circle is gone, down to its root's depth, is counted at every stroke; past a share of it the tree falls, toward the side that is gone.
 *
 * A fall is told to the card as where the foot is, which way, how far over, and how far the foot has sunk: the card turns the tree's wood and leaves by it, so nothing is made anew while it falls. Once it lies, its rows are turned for good, a tile at a time,
 * and the card is told no more of it. What a tree does hangs on the strokes in their order and on the land alone, so it is the same tree in the same place for everybody; only how far it is just now is the clock's.
 */
import type { Parts } from './shade';
import type { CallUp } from './call-up';

/** `rows`: eight a tree: where it stands (three), how high it is, how wide its crown, how thick at the foot (half), 1 where it lies already, one to spare. `of`: which tree each thing is of, by its place among the things as they came, one more than the tree's own number; nought: of none. */
export type Trees = { rows: Float32Array; of: Uint16Array };
type Moved = [number, number, number, 'dug' | 'falls' | 'lies' | 'rock' | Parts][];
export type Heap = { x: number; y: number; r: number; deep: number };
/** How much of its root's ground may go before it falls; how many fall at once at the most (the rest wait a moment). */
export const SHARE = 0.4;
export const FALLS = 24;
/** How far round and how deep a tree's roots hold it, by how thick it is at the foot: a trunk of 20 cm half through 1.7 m round and 0.9 m deep. */
export const rootOf = (thick: number): { wide: number; deep: number } => ({ wide: 0.5 + 6 * Math.min(0.5, thick), deep: 0.3 + 3 * Math.min(0.3, thick) });

/** For the card: a thing's upper eight bits say which fall it is in (nought: none). uFall, two for each: the foot (east, north, up) and how far it has sunk; the way it falls (two), and the sine and the cosine of how far over it is. */
export const TURN = `uniform vec4 uFall[${FALLS * 2}]; vec3 turned(vec3 v, vec4 w) { float a = dot(v.xy, w.xy); return vec3(v.xy + w.xy * (a * w.w + v.z * w.z - a), v.z * w.w - a * w.z); }
vec3 felled(vec3 p, int n) { if (n == 0) return p; vec4 f = uFall[n * 2 - 2]; return f.xyz + turned(p - f.xyz, uFall[n * 2 - 1]) - vec3(0, 0, f.w); }
`;

type Tree = { n: number; x: number; y: number; /** Where its foot is now, and where it stood. */ z: number; stood: number; high: number; thick: number; /** The way it lies, and how far over (nought: it stands). */ wx: number; wy: number; over: number; strokes: Heap[]; move: Move | null; /** The ground there wasn't known as finely as it can be when its rest was reckoned. */ rough: boolean };
/** One turning of a tree: from how it was to where it comes to rest. `by`: how far (radians), `sink`: how far the foot goes down; `t`: seconds; `slot`: which fall on the card, -1: it waits for one; `tiles`: those that hold any of it and haven't taken it. */
type Move = { tree: Tree; by: number; sink: number; t: number; far: number; /** How far over it was when its shadow was last drawn. */ shown: number; slot: number; tiles: Set<number>; lies: boolean };

/** The points a root's circle is asked at: 61, evenly, those near the trunk counting more. */
const ASK: readonly (readonly [number, number, number])[] = (() => { const out: [number, number, number][] = [[0, 0, 1]]; for (let k = 1; k <= 4; k += 1) for (let q = 0; q < k * 6; q += 1) { const a = ((q + (k & 1) / 2) / (k * 6)) * 2 * Math.PI; out.push([(Math.cos(a) * k) / 4.5, (Math.sin(a) * k) / 4.5, 1 - (k / 4.5) ** 2 * 0.6]); } return out; })();
const goneAt = (S: readonly Heap[], x: number, y: number): number => { let z = 0; for (const s of S) { const u = 1 - ((x - s.x) ** 2 + (y - s.y) ** 2) / (s.r * s.r); if (u > 0) z += s.deep * u * u; } return z; };
/** How much of a root's ground is gone (0 to 1), and toward which side (a way, or nought where it is even all round). */
export function undermined(S: readonly Heap[], x: number, y: number, thick: number): { share: number; wx: number; wy: number } {
  const { wide, deep } = rootOf(thick); let sum = 0, all = 0, wx = 0, wy = 0; for (const [a, b, w] of ASK) { const g = Math.min(1, Math.max(0, goneAt(S, x + a * wide, y + b * wide) / deep)); sum += g * w; all += w; wx += a * g * w; wy += b * g * w; }
  const l = Math.hypot(wx, wy); return l > 0.02 * all ? { share: sum / all, wx: wx / l, wy: wy / l } : { share: sum / all, wx: 0, wy: 0 };
}

export class Fell {
  readonly told = { falling: 0, waiting: 0, lying: 0 };
  private readonly trees = new Map<number, Tree>();
  private readonly net = new Map<number, number[]>();
  private readonly moves: Move[] = [];
  private readonly slots: (Move | null)[] = Array.from({ length: FALLS }, () => null);
  private readonly rows = new Float32Array(FALLS * 8);
  /** `ground`: how high the land lies at a place now, everything dug (metres in the frame), and whether that is as finely as it is ever told; null: nobody knows yet. */
  constructor(readonly things: Trees, readonly call: CallUp, readonly ground: (x: number, y: number) => { z: number; fine: boolean } | null) {
    const T = things.rows; for (let k = 0; k * 8 < T.length; k += 1) { if (T[k * 8 + 6] === 1) continue; const c = this.cell(T[k * 8], T[k * 8 + 1]), had = this.net.get(c); if (had === undefined) this.net.set(c, [k]); else had.push(k); }
  }
  private cell(x: number, y: number): number { return Math.floor(x / 16) * 1048576 + Math.floor(y / 16); }
  private treeOf(k: number): Tree { let t = this.trees.get(k); if (t === undefined) { const T = this.things.rows, o = k * 8; this.trees.set(k, (t = { n: k + 1, x: T[o], y: T[o + 1], z: T[o + 2], stood: T[o + 2], high: T[o + 3], thick: T[o + 5], wx: 0, wy: 0, over: 0, strokes: [], move: null, rough: false })); } return t; }

  /** A stroke, in its turn: whose roots it takes the ground from, and what lies over it. */
  dug(s: Heap): void {
    const far = s.r + 3.6; for (let b = Math.floor((s.y - far) / 16); b <= Math.floor((s.y + far) / 16); b += 1) for (let a = Math.floor((s.x - far) / 16); a <= Math.floor((s.x + far) / 16); a += 1) for (const k of this.net.get(a * 1048576 + b) ?? []) {
      const T = this.things.rows, x = T[k * 8], y = T[k * 8 + 1]; if (Math.hypot(x - s.x, y - s.y) > s.r + rootOf(T[k * 8 + 5]).wide) continue; const t = this.treeOf(k); t.strokes.push(s); if (t.over !== 0 || t.move !== null) continue;
      const u = undermined(t.strokes, t.x, t.y, t.thick); if (u.share < SHARE) continue;
      // (Gone alike all round: each tree has a side of its own.)
      if (u.wx === 0 && u.wy === 0) { const w = (t.n * 2.399963) % (2 * Math.PI); t.wx = Math.cos(w); t.wy = Math.sin(w); } else { t.wx = u.wx; t.wy = u.wy; } this.move(t);
    }
    for (const t of this.trees.values()) if (t.over !== 0 && t.move === null && Math.hypot(t.x - s.x, t.y - s.y) < t.high * 1.1 + s.r) this.move(t);
  }
  /** Where a tree would come to rest on the land as it is now: its foot on the ground, its trunk on the highest there is along it. */
  private rest(t: Tree): { z: number; over: number; fine: boolean } | null {
    const foot = this.ground(t.x, t.y); if (foot === null) return null; let steep = -1.2, fine = foot.fine; const z = Math.min(t.stood, foot.z);
    for (let k = 1; k <= 24; k += 1) { const d = (k / 24) * t.high * 0.92, g = this.ground(t.x + t.wx * d, t.y + t.wy * d); if (g === null) return null; fine &&= g.fine; if (d > t.thick * 2 + 0.3) steep = Math.max(steep, (g.z + t.thick * (1 - d / t.high) * 0.7 - z) / d); }
    return { z, over: Math.max(0.15, Math.PI / 2 - Math.atan(steep)), fine };
  }
  private move(t: Tree): void {
    const r = this.rest(t), over = r === null ? 1.4 : r.over, sink = r === null ? 0 : t.z - r.z; t.rough = r === null || !r.fine; if (t.over !== 0 && Math.abs(over - t.over) * t.high < 1e-3 && Math.abs(sink) < 1e-3) return; // (Its rest hangs on the land alone, not on how often it was asked: so it lies alike for everybody.)
    const m: Move = { tree: t, by: over - t.over, sink, t: 0, far: 0, shown: 0, slot: -1, tiles: new Set(), lies: false }; t.move = m; this.moves.push(m); this.seat();
  }
  /** Those that wait get a place on the card, the first first; what of the call-up's holds any of it is loosened. */
  private seat(): void { for (const m of this.moves) { if (m.slot >= 0) continue; const k = this.slots.indexOf(null); if (k < 0) return; this.slots[k] = m; m.slot = k; const t = m.tree; this.call.fell(t.x, t.y, t.z - Math.max(0, m.sink), t.high * 1.25 + 1, t.n, k + 1, this.things.of, m.tiles); } }

  /** A moment goes by. True: something moves, or has just come to lie. */
  go(dt: number, moved: Moved = []): boolean {
    let some = false; for (const m of this.moves) {
      if (m.slot < 0 || m.lies) continue; some = true; m.t += dt; const { tree: t } = m;
      // (A rod that tips over its foot: slowly at first, then ever faster. One that lies already and shifts takes half a second.)
      if (t.over === 0) { m.far = Math.min(1, (0.035 * (Math.cosh(m.t * Math.sqrt(14.7 / Math.max(1, t.high))) - 1)) / Math.max(0.05, m.by)); } else { const q = Math.min(1, m.t / 0.5); m.far = q * q * (3 - 2 * q); }
      if (m.far >= 1) { m.far = 1; m.lies = true; } if (m.lies || Math.abs(m.by) * (m.far - m.shown) * t.high > 0.04) { m.shown = m.far; moved.push([t.x, t.y, t.high * 1.25 + 1, 'falls']); } // (Its shadow is dear: drawn anew when its top has gone four centimetres.)
    }
    this.told.falling = this.moves.length; return some;
  }
  /** The card is told, for whoever draws wood and leaves. */
  tell(gl: WebGL2RenderingContext, at: Record<string, WebGLUniformLocation | null>): void { const R = this.rows; this.slots.forEach((m, k) => { if (m !== null) this.write(m, R, k * 8); }); gl.uniform4fv(at.uFall, R); }
  private write(m: Move, R: Float32Array | number[], o: number): void { const t = m.tree, a = m.by * m.far; R[o] = t.x; R[o + 1] = t.y; R[o + 2] = t.z; R[o + 3] = m.sink * m.far; R[o + 4] = t.wx; R[o + 5] = t.wy; R[o + 6] = Math.sin(a); R[o + 7] = Math.cos(a); }

  /** THE KEEPING: of those that lie, a tile at a time while `more` says so, the first felled first. A tree all of whose tiles have it gives its place on the card back; if the ground under it has changed since, it moves again. */
  keep(more: () => boolean, moved: Moved = []): void {
    const f = [0, 0, 0, 0, 0, 0, 0, 0]; for (let q = 0; q < this.moves.length; q += 1) {
      const m = this.moves[q]; if (!m.lies) continue; const t = m.tree; this.write(m, f, 0);
      for (const k of m.tiles) { if (!more()) break; this.call.lay(k, m.slot + 1, (R, o, wood) => { const p = (at: number): void => { const x = R[at] - f[0], y = R[at + 1] - f[1], z = R[at + 2] - f[2], a = x * f[4] + y * f[5], b = a * f[7] + z * f[6] - a; R[at] = f[0] + x + f[4] * b; R[at + 1] = f[1] + y + f[5] * b; R[at + 2] = f[2] + z * f[7] - a * f[6] - f[3]; }; p(o); if (wood) { p(o + 4); return; }
        // (A leaf's own way is turned with it: two numbers of it are kept, and on which side the third lies.)
        const x = R[o + 4], y = R[o + 5], z = (R[o + 6] < 0 ? -1 : 1) * Math.sqrt(Math.max(0, 1 - x * x - y * y)), a = x * f[4] + y * f[5], b = a * f[7] + z * f[6] - a, up = z * f[7] - a * f[6]; R[o + 4] = x + f[4] * b; R[o + 5] = y + f[5] * b; R[o + 6] = (up < 0 ? -1 : 1) * Math.max(1e-6, Math.abs(R[o + 6])); }); m.tiles.delete(k); }
      if (m.tiles.size > 0) continue; this.slots[m.slot] = null; this.moves.splice(q, 1); q -= 1; t.move = null; t.over += m.by; t.z -= m.sink; this.told.lying += 1; moved.push([t.x, t.y, t.high * 1.25 + 1, 'lies']); this.move(t);
    }
    this.seat(); let left = 0; for (const m of this.moves) left += m.tiles.size; this.told.waiting = left;
    // (One whose ground was told only coarsely, from far off, is laid again once it is known.)
    if (this.moves.length === 0) for (const t of this.trees.values()) if (t.rough && t.over !== 0) { t.rough = false; this.move(t); if (t.rough) break; }
  }
}
