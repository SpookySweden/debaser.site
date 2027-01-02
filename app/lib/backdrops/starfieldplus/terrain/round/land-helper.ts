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
import { FLOATS, SIDE, cornersOf, kidsOf, makeNode, nameOf, type Node, type Square, type Three } from './squares';
import type { Source } from './round';
import { drawnLand, makeThings, middleOf, type Drawn, type Things1, Trees } from './things-made';
import { cutTiles } from './call-up';

/** The finest level that is grown and not made here. */
export const GROWN = 8;
/** So many bytes a helper keeps of the grown squares it was given, and of the finer ones it made; so many of finished ones wait on the page for their turn on the card (`kept.ts`). (With 30 for the given ones land came late to whoever turned; 45 is enough: TURNING in Temp/check-choose-land.cjs.) */
const GIVEN = 50e6, FINER = 40e6, WAITING = 12e6, /** ...and of trees already grown. */ GROWN_TREES = 14e6;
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
/** THINGS ANYWHERE: what stands there is asked of the same helpers: the names (`thingsName`), the first the most; in whose frame; the height their sheet is told from; and how many have come of this helper's (what is on its way isn't made again). */
export type ThingsAsked = { at: Three; base: number; want: string[]; got: number };
export type LandAsked = { give?: Square; want?: string[]; /** How many pieces of land have come from this helper so far: a list may name one that is still on its way, and that isn't made again. */ got?: number; things?: ThingsAsked };
export type LandMade = { name: string; square?: Square; row?: Row; things?: Things1; /** It hasn't (or no more) the grown square of this name. */ lacks?: string };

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
/** ...and the one under what stands there (`thingsName`: two letters before the place). */
const rootOfThings = (name: string): string => { const [l, f, i, j] = placeOf(name.slice(2)); return rootOf(l, f, i, j); };
const NOTHING = new Float32Array(0), NONE = new Uint8Array(0);

/** The helper's own side, without its thread: `take` what is said to it, `goOn` makes one piece (false: nothing is left). */
export class LandHand {
  private want: string[] = [];
  /** What it has sent and the page hadn't got yet when it last spoke, each with its number; and how many ever. */
  private readonly sent = new Map<string, number>();
  private sentEver = 0;
  private hand(m: LandMade, give: ArrayBuffer[]): void { this.sentEver += 1; this.sent.set(m.name, this.sentEver); this.say(m, give); }
  /** The grown squares that what is wanted comes out of, of the land and of what stands on it; and those given and not read yet: they stay. */
  private under = new Set<string>();
  private underThings = new Set<string>();
  private readonly unread = new Set<string>();
  private readonly grown: Kept;
  private readonly made: Kept;
  private readonly roots: Node[] = [0, 1, 2, 3, 4, 5].map((f) => makeNode(0, f, 0, 0, null));
  constructor(private readonly say: (m: LandMade, give: ArrayBuffer[]) => void) { this.made = new Kept(FINER); this.grown = new Kept(GIVEN, (name) => { this.lands.delete(name); this.say({ name: '', lacks: name }, []); }, (name) => this.under.has(name) || this.underThings.has(name) || this.unread.has(name)); }
  /* ---- THINGS ANYWHERE: a slice of a job between two pieces of land. */
  private things: ThingsAsked | null = null;
  private doing: { name: string; steps: Generator<undefined, Things1> } | null = null;
  private lands = new Map<string, { of: Square; land: Drawn; middle: Three }>();
  private trees = new Trees(GROWN_TREES);
  /** The last that were finished, and how many ever. */
  private ended: string[] = [];
  private many = 0;
  /** Milliseconds spent on what is being made. */
  private took = 0;
  private hear(m: ThingsAsked): void { const was = this.things; this.things = m; this.underThings = new Set((this.doing === null ? m.want : [this.doing.name, ...m.want]).map(rootOfThings)); /* (What is begun is finished, though others are wanted more by now: dropped half done it would be begun again and again.) */ if (was === null || was.at.some((v, c) => v !== m.at[c])) { this.doing = null; this.took = 0; this.ended.length = 0; /* (What was made for the last frame is no use in this one, on its way or not.) */ } const way = this.many - m.got; if (way > 0) { const out = this.ended.slice(-way); m.want = m.want.filter((n) => !out.includes(n)); } if (this.doing !== null) { const { name } = this.doing; m.want = m.want.filter((n) => n !== name); } }
  /** So many milliseconds of what stands there. False: nothing is left. A job that fails gives none: the ground stays bare there. */
  private stand(most: number): boolean {
    const T = this.things; if (T === null) return false; const till = performance.now() + most;
    while (performance.now() < till) {
      const began = performance.now(), name = this.doing?.name ?? T.want.shift(); if (name === undefined) return false; let made: Things1 | null = null;
      try {
        if (this.doing === null) {
          const [l, f, i, j] = placeOf(name.slice(2)), root = rootOf(l, f, i, j), [, , a, b] = placeOf(root), S = this.square(GROWN, f, a, b); if (S === null) continue; if (S.layers === undefined || S.stands === undefined) { made = { name, parts: [], cut: cutTiles({ parts: [], body: new ArrayBuffer(0) }), roof: null }; }
          else { let L = this.lands.get(root); if (L === undefined || L.of !== S) { const middle = middleOf(f, a, b); L = { of: S, land: drawnLand(S, middle), middle }; this.lands.set(root, L); if (this.lands.size > 40) this.lands.delete(this.lands.keys().next().value as string); } this.doing = { name, steps: makeThings(name, L.land, L.middle, T.at, T.base, (x, y) => this.square(10, f, x, y), this.trees) }; }
        }
        if (this.doing !== null) { let r = this.doing.steps.next(); while (r.done !== true && performance.now() < till) r = this.doing.steps.next(); if (r.done !== true) { this.took += performance.now() - began; return true; } made = r.value; }
      } catch { made = { name, parts: [], cut: cutTiles({ parts: [], body: new ArrayBuffer(0) }), roof: null }; }
      this.doing = null; if (made === null) continue; made.ms = this.took + performance.now() - began; made.at = T.at; this.took = 0; this.many += 1; this.ended.push(name); if (this.ended.length > 64) this.ended.shift(); const c = made.cut; this.say({ name, things: made }, [c.rows, c.reach, c.whose, c.box, c.from, c.big, c.part, c.first, ...(made.water === undefined ? [] : [made.water.body]), ...(made.roof === null ? [] : [made.roof.at, made.roof.sums])].map((v) => v.buffer as ArrayBuffer));
    }
    return T.want.length > 0 || this.doing !== null;
  }
  /** One piece of land, and a little of what stands on it (all of a slice, where no land is wanted). False: nothing is left. */
  goOn(): boolean { const land = this.want.length > 0 && this.piece(), things = this.stand(land ? 2 : 7); return land || things || this.want.length > 0; }
  take(m: LandAsked): void {
    if (m.things !== undefined) this.hear(m.things);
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
  private piece(): boolean {
    const name = this.want.shift(); if (name === undefined) return false; const [a, f, i, j] = placeOf(name);
    if (name.charCodeAt(0) === 67) {
      const n = this.nodeAt(a, f, i, j), up = n.parent, S = this.square(n.l, f, n.si, n.sj), A = up === null || S === null ? null : this.square(up.l, f, up.si, up.sj);
      if (S !== null && (up === null || A !== null)) { const row = new Float32Array(FLOATS), base = cornersOf(n, S, A, row); this.hand({ name, row: { row, base, low: n.low, high: n.high, off: [n.off[0], n.off[1]] } }, [row.buffer as ArrayBuffer]); }
    } else {
      const S = this.square(a, f, i, j); if (S !== null) {
        const side = sideOf(S), h = S.h.slice(), lines = S.lines.slice(), cuts = S.cuts?.slice(), L = S.layers, give = [side.both, h, lines, cuts ?? null, side.lay0, side.lay1].flatMap((v) => (v === null ? [] : [v.buffer as ArrayBuffer]));
        // (Of the layers the page needs only how they lie; their numbers stand in `side`.)
        const square: Square = { l: S.l, f: S.f, i: S.i, j: S.j, h, kind: NONE, wet: NONE, cover: NONE, lines, side }; if (cuts !== undefined) square.cuts = cuts; if (S.paper !== undefined) square.paper = NONE; if (S.courses !== undefined) { square.courses = S.courses.slice(); give.push(square.courses.buffer as ArrayBuffer); } if (S.calm !== undefined) { square.calm = S.calm.slice(); give.push(square.calm.buffer as ArrayBuffer); } if (L !== undefined) { square.layers = { ...L, top: NOTHING, soil: NOTHING, sand: NOTHING, gravel: NOTHING, sun: NOTHING, wet: NOTHING, worn: NOTHING, knots: new Float64Array(0) }; square.cut = NOTHING; square.up = NOTHING; }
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
/** Grown squares named as lacking at once. */
const LACKS = 48;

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
  /** `grown.there`, where a source can say it: whether a square lies there, without opening or unpacking it. */
  constructor(private readonly grown: Source & { there?(l: number, f: number, i: number, j: number): boolean }, start: () => LandThread, many = 2) {
    for (let k = 0; k < many; k += 1) { const t = start(); t.onmessage = (e) => this.hear(e.data, k); t.onerror = (e) => { e.preventDefault?.(); this.end(); this.failed = true; }; this.threads.push(t); this.has.push(new Set()); this.said.push(''); this.got.push(0); }
  }
  end(): void { for (const t of this.threads) { t.onmessage = null; t.terminate(); } this.threads = []; this.squares.clear(); this.rows.clear(); }
  /* ---- THINGS ANYWHERE: beside the land's own wishes, so that neither list strikes the other out. */
  /** Who takes what stands there, square by square, as it comes. */
  onThings: ((t: Things1) => void) | null = null;
  private gotThings: number[] = [];
  private saidThings: string[] = [];
  /** What is wanted, the first the most; each helper gets the first few that are its own (fields of a chessboard: a square of level 9 each, so both have work near by; for trees one of level 8, so that no tree is grown by both, and the other helper has the stones and tufts round them). */
  wishThings(at: Three, base: number, names: readonly string[], few = 4): void {
    if (this.threads.length === 0) return; // (They are gone: what lies there stays, the rest stays bare.)
    const by = this.threads.map((): string[] => []); let gift = 1; const lack: string[] = [];
    for (const n of names) { const [l, f, i, j] = placeOf(n.slice(2)), trees = 'ABGH'.includes(n[1]), d = 4 ** Math.max(0, l - (trees || 'CD'.includes(n[1]) ? 8 : 9)), k = (Math.floor(i / d) + Math.floor(j / d) + (trees ? 0 : 1)) % by.length; if (by[k].length >= few) { if (by.every((b) => b.length >= few)) break; continue; } const r = rootOf(l, f, i, j); if (!this.has[k].has(r)) { const [a, b, c, e] = placeOf(r), S = gift > 0 ? this.grown.get(a, b, c, e) : null; if (S === null) { if (gift > 0 && lack.length < 24 && !lack.includes(r)) lack.push(r); continue; } gift -= 1; this.threads[k].postMessage({ give: S }); this.has[k].add(r); } by[k].push(n); }
    if (lack.length > 0) this.grown.ask(lack); by.forEach((want, k) => { const said = `${at}|${want.join()}`; if (said === this.saidThings[k]) return; this.saidThings[k] = said; this.threads[k].postMessage({ things: { at, base, want, got: this.gotThings[k] ?? 0 } }); });
  }
  private hear(m: LandMade, k: number): void {
    if (m.things !== undefined) { this.gotThings[k] = (this.gotThings[k] ?? 0) + 1; this.onThings?.(m.things); return; }
    this.news = true; if (m.lacks !== undefined) { this.has[k].delete(m.lacks); this.saidThings[k] = ''; return; } this.told.came += 1; this.got[k] += 1;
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
  /** The grown squares last told as lacking, and which of them this picture still wants. */
  private readonly lacked = new Set<string>();
  private readonly still = new Set<string>();
  /** This piece is wanted in this picture, whether there is room on its lists or not. */
  keep(name: string): void { if (this.lacked.size > 0) for (const r of this.of(name).roots) if (this.lacked.has(r)) this.still.add(r); }
  begin(): void { this.placed.clear(); this.due = this.many = 0; this.by = this.threads.map(() => []); this.lack.length = 0; this.gifts = GIFTS; this.still.clear(); this.told.out = 0; }
  wish(name: string, skin = true): boolean {
    const { hand, roots } = this.of(name); this.keep(name); if (skin && !(name.charCodeAt(0) === 67 ? this.placeRow(name) : this.place(name, weighs(placeOf(name)[0])))) return false; let all = true;
    for (const r of roots) if (!this.has[hand].has(r)) { const [l, f, i, j] = placeOf(r), S = this.gifts > 0 ? this.grown.get(l, f, i, j) : null; if (S !== null) { this.gifts -= 1; this.threads[hand].postMessage({ give: S }); this.has[hand].add(r); } else { all = false; /* (One that lies there and waits for its turn to be handed over isn't lacking. Of a picture whose gifts were used up the rest was not looked at: the list came short, and whoever grew what it no longer named let that go half made, and began it again.) */ if (this.lack.length < LACKS && !this.lack.includes(r) && (this.gifts > 0 || this.grown.there?.(l, f, i, j) === false)) this.lack.push(r); } }
    if (all) { this.by[hand].push(name); this.told.out += 1; } return all;
  }
  send(): void {
    for (const n of this.others) if (!this.lent.has(n) && !this.squares.has(n)) this.wish(n, false);
    // (WHAT NOBODY WANTS ANY MORE IS GROWN NO FURTHER: the list is told again without it, once. Else the last list stood for good, and who stood still and then turned had the helpers grow land behind him through the whole turn: 37.7 ms in one picture of twenty for 28.8.)
    if (this.lack.length > 0) { this.grown.ask(this.lack); this.lacked.clear(); for (const n of this.lack) this.lacked.add(n); }
    else if (this.still.size < this.lacked.size) { this.grown.ask([...this.still]); this.lacked.clear(); for (const n of this.still) this.lacked.add(n); }
    // (Nothing came and nothing else is wanted: it has the list already.)
    for (let k = 0; k < this.by.length; k += 1) { const said = this.by[k].join(); if (said === this.said[k] && !this.news) continue; this.said[k] = said; this.threads[k].postMessage({ want: this.by[k], got: this.got[k] }); } this.news = false;
  }
}
