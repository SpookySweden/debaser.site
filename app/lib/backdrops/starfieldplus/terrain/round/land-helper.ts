/**
 * CHOOSING THE LAND (docs/lanes/choose-land/BRIEF.md): the threads that make what the page only passes on to the card. A finer square is made there (`finer.ts`, 5 to 8 ms), its numbers laid side by side as the card takes them,
 * and a node's corners as a finished row. The same sums as the page's own, so the same land for everybody; nothing is read back from the card.
 *
 * Each helper has its own stretch of land (`STRETCH`), so none makes what another has. A square down to level 8 is grown elsewhere: the page gives it on once, a copy, when something under it is wanted.
 * The line that starts the thread is in `land-boot.ts`, which Node never loads.
 */
import { calmKinds } from './calm-kinds';
import { finerOf } from './finer';
import { Kept } from './kept';
import { FLOATS, SIDE, cornersOf, kidsOf, makeNode, nameOf, type Node, type Square } from './squares';
import type { Source } from './round';

/** The finest level that is grown and not made here. */
export const GROWN = 8;
/** So many bytes a helper keeps of the grown squares it was given, and of the finer ones it made; so many of finished ones wait on the page for their turn on the card (`kept.ts`). (With 30 for the given ones land came late to whoever turned; 45 is enough: TURNING in Temp/check-choose-land.cjs.) */
const GIVEN = 50e6, FINER = 40e6, WAITING = 12e6;
/** What a finished square will weigh there, by its level: from 8 on it has its bed's layers with it. */
const weighs = (l: number): number => (l < GROWN ? 0.25e6 : 0.75e6);
/** So many squares that were given and not read yet stay at the most: whoever has turned away since doesn't want them any more. */
const UNREAD = 24;
/** Whose a piece is goes by its square at this level (`BRIEF.md`, 4), like the fields of a chessboard. */
const STRETCH = 10;
const N = SIDE * SIDE;

/** What lies there, side by side as the card reads it: kind, wetness and cover; then, where METRE's layers are known, soil, sand, gravel and how deep a bed goes; sun, wet, worn and how high it lies over the water. */
export type Side = { both: Uint8Array; lay0: Float32Array | null; lay1: Float32Array | null };
export function sideOf(S: Square): Side {
  if (S.side !== undefined) return S.side;
  const both = new Uint8Array(N * 4); for (let k = 0, o = 0; k < N; k += 1, o += 4) { both[o] = S.kind[k]; both[o + 1] = S.wet[k]; both[o + 2] = S.cover[k]; if (S.paper !== undefined) both[o + 3] = S.paper[k]; }
  calmKinds(S, both); // (Never where `paper` wrote: calm-kinds.ts.)
  const L = S.layers, { cut, up } = S; if (L === undefined || cut === undefined || up === undefined) return { both, lay0: null, lay1: null };
  const A = new Float32Array(N * 4), B = new Float32Array(N * 4); for (let k = 0, o = 0; k < N; k += 1, o += 4) { A[o] = L.soil[k]; A[o + 1] = L.sand[k]; A[o + 2] = L.gravel[k]; A[o + 3] = cut[k]; B[o] = L.sun[k]; B[o + 1] = L.wet[k]; B[o + 2] = L.worn[k]; B[o + 3] = up[k]; }
  return { both, lay0: A, lay1: B };
}
/** A node's corners, finished (`cornersOf`), and what they tell of the node. */
export type Row = { row: Float32Array; base: number; low: number; high: number; off: [number, number] };
export type LandAsked = { give?: Square; want?: string[]; /** How many pieces have come from this helper so far: a list may name one that is still on its way, and that isn't made again. */ got?: number };
export type LandMade = { name: string; square?: Square; row?: Row; /** It hasn't (or no more) the grown square of this name. */ lacks?: string };

/** A square's own place from its name; `C` before it: a node's. */
const placeOf = (name: string): [number, number, number, number] => { const [a, f, i, j] = (name.charCodeAt(0) === 67 ? name.slice(1) : name).split('/'); return [Number(a), Number(f), Number(i), Number(j)]; };
/** The grown square something at level `l` comes out of. */
const rootOf = (l: number, f: number, i: number, j: number): string => { const d = 4 ** Math.max(0, l - GROWN); return nameOf(Math.min(l, GROWN), f, Math.floor(i / d), Math.floor(j / d)); };
/** ...and every grown square a wish needs: under a square its own, under a node's corners also its parent's. */
function rootsOf(name: string): string[] {
  const [a, f, i, j] = placeOf(name), node = name.charCodeAt(0) === 67, l = node ? (a === 0 ? 0 : (a - 1) >> 1) : a, k = node ? 2 ** (a - 2 * l) : 1, roots = [rootOf(l, f, Math.floor(i / k), Math.floor(j / k))];
  if (node && a > 0) { const g = a - 1, up = g === 0 ? 0 : (g - 1) >> 1, q = 2 ** (g - 2 * up), r = rootOf(up, f, Math.floor(Math.floor(i / 2) / q), Math.floor(Math.floor(j / 2) / q)); if (r !== roots[0]) roots.push(r); }
  return roots;
}
const NOTHING = new Float32Array(0), NONE = new Uint8Array(0);

/** The helper's own side, without its thread: `take` what is said to it, `goOn` makes one piece (false: nothing is left). */
export class LandHand {
  private want: string[] = [];
  /** What it has sent and the page hadn't got yet when it last spoke, each with its number; and how many ever. */
  private readonly sent = new Map<string, number>();
  private many = 0;
  private hand(m: LandMade, give: ArrayBuffer[]): void { this.many += 1; this.sent.set(m.name, this.many); this.say(m, give); }
  /** The grown squares that what is wanted comes out of; and those given and not read yet: they stay. */
  private under = new Set<string>();
  private readonly unread = new Set<string>();
  private readonly grown: Kept;
  private readonly made: Kept;
  private readonly roots: Node[] = [0, 1, 2, 3, 4, 5].map((f) => makeNode(0, f, 0, 0, null));
  constructor(private readonly say: (m: LandMade, give: ArrayBuffer[]) => void) { this.made = new Kept(FINER); this.grown = new Kept(GIVEN, (name) => this.say({ name: '', lacks: name }, []), (name) => this.under.has(name) || this.unread.has(name)); }
  take(m: LandAsked): void {
    if (m.give !== undefined) { const S = m.give, n = nameOf(S.l, S.f, S.i, S.j); this.unread.add(n); if (this.unread.size > UNREAD) this.unread.delete(this.unread.values().next().value as string); this.grown.set(n, S); }
    // (The newest wish list is the one that counts: whoever turned away wants the old one no more.)
    if (m.want !== undefined) { const got = m.got ?? Infinity; for (const [n, no] of this.sent) if (no <= got) this.sent.delete(n); this.want = this.sent.size === 0 ? m.want : m.want.filter((n) => !this.sent.has(n)); this.under = new Set(m.want.flatMap(rootsOf)); }
  }
  private square(l: number, f: number, i: number, j: number): Square | null {
    const name = nameOf(l, f, i, j), had = (l <= GROWN ? this.grown : this.made).get(name); this.unread.delete(name); if (had !== null) return had;
    if (l <= GROWN) { this.say({ name: '', lacks: name }, []); return null; }
    const P = this.square(l - 1, f, i >> 2, j >> 2); if (P === null) return null;
    return this.made.set(name, finerOf(P, i, j));
  }
  private nodeAt(g: number, f: number, i: number, j: number): Node { let n = this.roots[f]; for (let k = g - 1; k >= 0; k -= 1) { const d = 2 ** k; n = kidsOf(n)[(Math.floor(i / d) & 1) + 2 * (Math.floor(j / d) & 1)]; } return n; }
  goOn(): boolean {
    const name = this.want.shift(); if (name === undefined) return false; const [a, f, i, j] = placeOf(name);
    if (name.charCodeAt(0) === 67) {
      const n = this.nodeAt(a, f, i, j), up = n.parent, S = this.square(n.l, f, n.si, n.sj), A = up === null || S === null ? null : this.square(up.l, f, up.si, up.sj);
      if (S !== null && (up === null || A !== null)) { const row = new Float32Array(FLOATS), base = cornersOf(n, S, A, row); this.hand({ name, row: { row, base, low: n.low, high: n.high, off: [n.off[0], n.off[1]] } }, [row.buffer as ArrayBuffer]); }
    } else {
      const S = this.square(a, f, i, j); if (S !== null) {
        const side = sideOf(S), h = S.h.slice(), lines = S.lines.slice(), cuts = S.cuts?.slice(), L = S.layers, give = [side.both, h, lines, cuts ?? null, side.lay0, side.lay1].flatMap((v) => (v === null ? [] : [v.buffer as ArrayBuffer]));
        // (Of the layers the page needs only how they lie; their numbers stand in `side`.)
        const square: Square = { l: S.l, f: S.f, i: S.i, j: S.j, h, kind: NONE, wet: NONE, cover: NONE, lines, side }; if (cuts !== undefined) square.cuts = cuts; if (S.paper !== undefined) square.paper = NONE; if (S.courses !== undefined) { square.courses = S.courses.slice(); give.push(square.courses.buffer as ArrayBuffer); } if (L !== undefined) { square.layers = { ...L, top: NOTHING, soil: NOTHING, sand: NOTHING, gravel: NOTHING, sun: NOTHING, wet: NOTHING, worn: NOTHING, knots: new Float64Array(0) }; square.cut = NOTHING; square.up = NOTHING; }
        this.hand({ name, square }, give);
      }
    }
    return this.want.length > 0;
  }
}

/** What the page needs of a thread (a `Worker` is one; a check puts its own there). */
export type LandThread = { postMessage(m: LandAsked): void; onmessage: ((e: { data: LandMade }) => void) | null; onerror: ((e: ErrorEvent) => void) | null; terminate(): void };
/** The page keeps so many finished pieces that aren't on the card yet, and heights lent to whoever else asks. */
const ROWS = 1200, LENT = 60;
/** Grown squares handed over in a picture, at the most (a copy each, 0.2 ms). */
const GIFTS = 2;

/** The page's side: what the threads have made and the card hasn't got yet. It is a `Source` too, for whoever reads heights (the sun's shade). */
export class LandHelpers implements Source {
  private threads: LandThread[] = [];
  private has: Set<string>[] = [];
  /**
   * Finished squares that wait for the card. THE ROOM IS GIVEN OUT ANEW IN EACH PICTURE, the most wanted first: whatever has a place in it, there already or still being made, is not thrown away, and what has none isn't asked for. (With a limit alone the helpers made more than the card
   * takes in a picture; what came first fell out again and was made anew, up to thirty times, till everything lay there at last.)
   */
  private readonly squares = new Kept(WAITING, null, (name) => this.placed.has(name));
  private placed = new Set<string>();
  /** How many bytes of the room are given out in this picture so far. */
  private due = 0;
  /** Is there a place for this one, after all that are wanted more? */
  private place(name: string, bytes: number): boolean { if (this.placed.has(name)) return true; if (this.due > 0 && this.due + bytes > WAITING) return false; this.due += bytes; this.placed.add(name); return true; }
  /** Finished corners that wait, by the same rule: so many have a place in a picture. */
  private rows = new Map<string, Row>();
  private many = 0;
  private placeRow(name: string): boolean { if (this.placed.has(name)) return true; if (this.many >= ROWS) return false; this.many += 1; this.placed.add(name); return true; }
  private lent = new Map<string, Square>();
  private others: string[] = [];
  private whose = new Map<string, { hand: number; roots: string[] }>();
  private said: string[] = [];
  /** Pieces that have come from each. */
  private readonly got: number[] = [];
  private news = true;
  /** One of them failed: the page makes its land itself, as before there were any. */
  failed = false;
  /** Pieces that have come, and wishes that are out. */
  readonly told = { came: 0, out: 0 };
  constructor(private readonly grown: Source, start: () => LandThread, many = 2) {
    for (let k = 0; k < many; k += 1) { const t = start(); t.onmessage = (e) => this.hear(e.data, k); t.onerror = (e) => { e.preventDefault?.(); this.end(); this.failed = true; }; this.threads.push(t); this.has.push(new Set()); this.said.push(''); this.got.push(0); }
  }
  end(): void { for (const t of this.threads) { t.onmessage = null; t.terminate(); } this.threads = []; this.squares.clear(); this.rows.clear(); }
  private hear(m: LandMade, k: number): void {
    this.news = true; if (m.lacks !== undefined) { this.has[k].delete(m.lacks); return; } this.told.came += 1; this.got[k] += 1;
    if (m.row !== undefined) { this.rows.set(m.name, m.row); if (this.rows.size > ROWS) for (const n of this.rows.keys()) if (!this.placed.has(n)) { this.rows.delete(n); break; } }
    if (m.square !== undefined) { const other = this.others.includes(m.name); if (other) this.lend(m.name, m.square); if (!other || this.placed.has(m.name)) this.squares.set(m.name, m.square); /* (What only the shade reads its heights of is no skin that waits.) */ }
  }
  /** (Only its heights: whoever asks beside the skins reads no more.) */
  private lend(name: string, S: Square): void {
    // (How much wood stands there goes along: the great shadow (far.ts) lays it beside the heights. It lies in what the card reads, `sideOf`.)
    let { cover } = S; if (S.side !== undefined && cover.length === 0) { const { both } = S.side; cover = new Uint8Array(both.length / 4); for (let k = 0; k < cover.length; k += 1) cover[k] = both[k * 4 + 2]; }
    this.lent.set(name, { ...S, cover, side: undefined }); if (this.lent.size > LENT) this.lent.delete(this.lent.keys().next().value as string);
  }
  /** A finished square for a skin, or null. */
  finished(name: string): Square | null { const S = this.squares.get(name); if (S !== null) this.place(name, this.squares.weight(name)); return S; }
  row(name: string): Row | null { const r = this.rows.get(name) ?? null; if (r !== null) this.placeRow(name); return r; }
  /** It is on the card. */
  laid(name: string): void { this.squares.delete(name); this.rows.delete(name); }
  get(l: number, f: number, i: number, j: number): Square | null { return l <= GROWN ? this.grown.get(l, f, i, j) : (this.lent.get(nameOf(l, f, i, j)) ?? null); }
  ask(names: readonly string[]): void { const grown: string[] = []; this.others.length = 0; for (const n of names) if (placeOf(n)[0] <= GROWN) grown.push(n); else this.others.push(n); if (grown.length > 0) this.grown.ask(grown); }
  /** Whose piece it is, and which grown squares it needs. */
  private of(name: string): { hand: number; roots: string[] } {
    let w = this.whose.get(name); if (w !== undefined) return w;
    const [a, , i, j] = placeOf(name), node = name.charCodeAt(0) === 67, l = node ? (a === 0 ? 0 : (a - 1) >> 1) : a, k = node ? 2 ** (a - 2 * l) : 1, si = Math.floor(i / k), sj = Math.floor(j / k), roots = rootsOf(name);
    const d = 4 ** Math.max(0, l - STRETCH); w = { hand: (Math.floor(si / d) + Math.floor(sj / d)) % this.threads.length, roots }; if (this.whose.size > 20000) this.whose.clear(); this.whose.set(name, w); return w;
  }
  /** WHAT IS WANTED NOW, the first the most: `begin`, a `wish` for each, `send`; what was wanted before and isn't named is wanted no more. False: no helper can make it yet, for the grown square under it isn't there. */
  private by: string[][] = [];
  private lack: string[] = [];
  private gifts = 0;
  begin(): void { this.placed.clear(); this.due = this.many = 0; this.by = this.threads.map(() => []); this.lack.length = 0; this.gifts = GIFTS; this.told.out = 0; }
  wish(name: string, skin = true): boolean {
    const { hand, roots } = this.of(name); if (skin && !(name.charCodeAt(0) === 67 ? this.placeRow(name) : this.place(name, weighs(placeOf(name)[0])))) return false; let all = true;
    for (const r of roots) if (!this.has[hand].has(r)) { const [l, f, i, j] = placeOf(r), S = this.gifts > 0 ? this.grown.get(l, f, i, j) : null; if (S !== null) { this.gifts -= 1; this.threads[hand].postMessage({ give: S }); this.has[hand].add(r); } else { all = false; if (this.gifts > 0 && this.lack.length < 24 && !this.lack.includes(r)) this.lack.push(r); } }
    if (all) { this.by[hand].push(name); this.told.out += 1; } return all;
  }
  send(): void {
    for (const n of this.others) if (!this.lent.has(n) && !this.squares.has(n)) this.wish(n, false);
    if (this.lack.length > 0) this.grown.ask(this.lack);
    // (Nothing came and nothing else is wanted: it has the list already.)
    for (let k = 0; k < this.by.length; k += 1) { const said = this.by[k].join(); if (said === this.said[k] && !this.news) continue; this.said[k] = said; this.threads[k].postMessage({ want: this.by[k], got: this.got[k] }); } this.news = false;
  }
}
